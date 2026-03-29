"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Plus,
  Search,
  CheckSquare,
  Circle,
  Clock,
  XCircle,
  Edit3,
  Trash2,
  MoreHorizontal,
  Flag,
  User,
  CalendarDays,
  GripVertical,
} from "lucide-react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { taskSchema, type TaskInput } from "@/lib/validations";
import { formatDate, PRIORITY_COLORS, cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { TaskWithRelations, Client } from "@/types";

const COLUMNS = [
  { id: "TODO", label: "To Do", Icon: Circle, color: "text-slate-400" },
  {
    id: "IN_PROGRESS",
    label: "In Progress",
    Icon: Clock,
    color: "text-amber-500",
  },
  { id: "DONE", label: "Done", Icon: CheckSquare, color: "text-emerald-500" },
  { id: "CANCELED", label: "Canceled", Icon: XCircle, color: "text-slate-400" },
] as const;

const PRIORITY_ICONS: Record<string, { label: string; color: string }> = {
  LOW: { label: "Low", color: "text-slate-400" },
  MEDIUM: { label: "Medium", color: "text-amber-500" },
  HIGH: { label: "High", color: "text-orange-500" },
  URGENT: { label: "Urgent", color: "text-red-500" },
};

function TaskForm({
  onSubmit,
  defaultValues,
  isLoading,
  clients,
}: {
  onSubmit: (data: TaskInput) => Promise<void>;
  defaultValues?: Partial<TaskInput>;
  isLoading: boolean;
  clients: Client[];
}) {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<TaskInput>({
    resolver: zodResolver(taskSchema),
    defaultValues: { status: "TODO", priority: "MEDIUM", ...defaultValues },
  });

  return (
    <form
      id="task-form"
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4"
    >
      <div className="space-y-1.5">
        <Label>Title *</Label>
        <Input placeholder="Task title" {...register("title")} />
        {errors.title && (
          <p className="text-destructive text-xs">{errors.title.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label>Description</Label>
        <Textarea
          placeholder="Task details..."
          rows={2}
          {...register("description")}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Priority</Label>
          <Select
            defaultValue={defaultValues?.priority ?? "MEDIUM"}
            onValueChange={(v) =>
              setValue("priority", v as TaskInput["priority"])
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PRIORITY_ICONS).map(([val, { label }]) => (
                <SelectItem key={val} value={val}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select
            defaultValue={defaultValues?.status ?? "TODO"}
            onValueChange={(v) => setValue("status", v as TaskInput["status"])}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COLUMNS.map((col) => (
                <SelectItem key={col.id} value={col.id}>
                  {col.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Due Date</Label>
          <Input type="date" {...register("dueDate")} />
        </div>
        <div className="space-y-1.5">
          <Label>Client</Label>
          <Select
            defaultValue={defaultValues?.clientId ?? "none"}
            onValueChange={(v) => setValue("clientId", v === "none" ? "" : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="No client" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No client</SelectItem>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </form>
  );
}

interface TaskCardProps {
  task: TaskWithRelations;
  onEdit: (task: TaskWithRelations) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: string) => void;
  isDragging?: boolean;
}

function TaskCard({
  task,
  onEdit,
  onDelete,
  onStatusChange,
  isDragging,
}: TaskCardProps) {
  const prio = PRIORITY_ICONS[task.priority] ?? PRIORITY_ICONS.MEDIUM;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.5 : 1,
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={cn(
        "bg-background border rounded-xl p-3 shadow-sm hover:shadow-md transition-shadow group",
        isDragging && "opacity-50",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 flex-1 min-w-0">
          <button
            {...attributes}
            {...listeners}
            className="mt-0.5 cursor-grab active:cursor-grabbing touch-none shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <GripVertical className="size-4 text-muted-foreground" />
          </button>
          <p
            className={cn(
              "text-sm font-medium leading-snug",
              task.status === "DONE" && "line-through text-muted-foreground",
            )}
          >
            {task.title}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-6 shrink-0 opacity-0 group-hover:opacity-100"
            >
              <MoreHorizontal className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(task)}>
              <Edit3 className="size-3.5 mr-2" /> Edit
            </DropdownMenuItem>
            {COLUMNS.filter((c) => c.id !== task.status).map((col) => (
              <DropdownMenuItem
                key={col.id}
                onClick={() => onStatusChange(task.id, col.id)}
              >
                <col.Icon className="size-3.5 mr-2" /> Move to {col.label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => onDelete(task.id)}
            >
              <Trash2 className="size-3.5 mr-2" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {task.description && (
        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 ml-6">
          {task.description}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5 mt-3 ml-6">
        <span
          className={cn(
            "flex items-center gap-0.5 text-[10px] font-medium",
            prio.color,
          )}
        >
          <Flag className="size-3" /> {prio.label}
        </span>
        {task.client && (
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground bg-muted rounded px-1.5 py-0.5">
            <User className="size-3" /> {task.client.name}
          </span>
        )}
        {task.dueDate && (
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <CalendarDays className="size-3" /> {formatDate(task.dueDate)}
          </span>
        )}
      </div>
    </motion.div>
  );
}

interface DroppableColumnProps {
  column: (typeof COLUMNS)[number];
  tasks: TaskWithRelations[];
  onEdit: (task: TaskWithRelations) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: string) => void;
}

function DroppableColumn({
  column,
  tasks,
  onEdit,
  onDelete,
  onStatusChange,
}: DroppableColumnProps) {
  const { setNodeRef } = useSortable({ id: column.id });

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 px-1">
        <column.Icon className={cn("size-4", column.color)} />
        <span className="text-sm font-semibold">{column.label}</span>
        <span className="ml-auto text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5">
          {tasks.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "rounded-xl p-2 min-h-[200px] space-y-2",
          "bg-muted/30 border border-dashed",
        )}
      >
        <SortableContext
          items={tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          <AnimatePresence>
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEdit}
                onDelete={onDelete}
                onStatusChange={onStatusChange}
              />
            ))}
          </AnimatePresence>
        </SortableContext>
        {tasks.length === 0 && (
          <div className="flex items-center justify-center h-full min-h-[120px] text-xs text-muted-foreground">
            Drop tasks here
          </div>
        )}
      </div>
    </div>
  );
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskWithRelations[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskWithRelations | null>(
    null,
  );
  const [formLoading, setFormLoading] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      pageSize: "200",
      ...(search && { search }),
      ...(priorityFilter && { priority: priorityFilter }),
    });
    const res = await fetch(`/api/tasks?${params}`);
    if (res.ok) {
      const json = await res.json();
      setTasks(json.data ?? []);
    }
    setLoading(false);
  }, [search, priorityFilter]);

  useEffect(() => {
    fetchTasks();
    fetch("/api/clients?pageSize=100")
      .then((r) => r.json())
      .then((j) => setClients(j.data ?? []));
  }, [fetchTasks]);

  const handleCreate = async (data: TaskInput) => {
    setFormLoading(true);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast({ title: "Task created", variant: "success" });
      setIsCreateOpen(false);
      fetchTasks();
    } else {
      const json = await res.json();
      toast({
        title: "Error",
        description: json.error,
        variant: "destructive",
      });
    }
    setFormLoading(false);
  };

  const handleEdit = async (data: TaskInput) => {
    if (!editingTask) return;
    setFormLoading(true);
    const res = await fetch(`/api/tasks/${editingTask.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast({ title: "Task updated", variant: "success" });
      setEditingTask(null);
      fetchTasks();
    } else {
      const json = await res.json();
      toast({
        title: "Error",
        description: json.error,
        variant: "destructive",
      });
    }
    setFormLoading(false);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Task deleted", variant: "success" });
      fetchTasks();
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    const res = await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      fetchTasks();
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    // Check if dropped over a column
    const targetColumn = COLUMNS.find((col) => col.id === overId);
    if (targetColumn) {
      handleStatusChange(taskId, targetColumn.id);
      return;
    }

    // Check if dropped over another task
    const overTask = tasks.find((t) => t.id === overId);
    if (overTask && overTask.status) {
      const task = tasks.find((t) => t.id === taskId);
      if (task && task.status !== overTask.status) {
        handleStatusChange(taskId, overTask.status);
      }
    }
  };

  const getColumnTasks = (status: string) =>
    tasks.filter((t) => t.status === status);

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tasks</h2>
          <p className="text-muted-foreground">{tasks.length} total</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="size-4" /> New Task
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={priorityFilter || "all"}
          onValueChange={(v) => setPriorityFilter(v === "all" ? "" : v)}
        >
          <SelectTrigger className="w-36">
            <Flag className="size-3.5 mr-1" />
            <SelectValue placeholder="All Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priority</SelectItem>
            {Object.entries(PRIORITY_ICONS).map(([val, { label }]) => (
              <SelectItem key={val} value={val}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Kanban board */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {COLUMNS.map((col) => (
            <div key={col.id} className="space-y-3">
              <div className="h-5 bg-muted rounded animate-pulse w-24" />
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className="h-24 bg-muted rounded-xl animate-pulse"
                />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            {COLUMNS.map((col) => {
              const colTasks = getColumnTasks(col.id);
              return (
                <DroppableColumn
                  key={col.id}
                  column={col}
                  tasks={colTasks}
                  onEdit={setEditingTask}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                />
              );
            })}
          </div>
          <DragOverlay>
            {activeTask ? (
              <TaskCard
                task={activeTask}
                onEdit={() => {}}
                onDelete={() => {}}
                onStatusChange={() => {}}
                isDragging
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Task</DialogTitle>
          </DialogHeader>
          <TaskForm
            onSubmit={handleCreate}
            isLoading={formLoading}
            clients={clients}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="task-form" loading={formLoading}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={!!editingTask}
        onOpenChange={(open) => !open && setEditingTask(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          {editingTask && (
            <TaskForm
              onSubmit={handleEdit}
              isLoading={formLoading}
              clients={clients}
              defaultValues={{
                title: editingTask.title,
                description: editingTask.description ?? "",
                status: editingTask.status as TaskInput["status"],
                priority: editingTask.priority as TaskInput["priority"],
                clientId: editingTask.clientId ?? "",
                dueDate: editingTask.dueDate
                  ? format(new Date(editingTask.dueDate), "yyyy-MM-dd")
                  : "",
              }}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingTask(null)}>
              Cancel
            </Button>
            <Button type="submit" form="task-form" loading={formLoading}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
