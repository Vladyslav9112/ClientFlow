"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Plus,
  Search,
  Calendar,
  Clock,
  User,
  MapPin,
  DollarSign,
  Edit3,
  Trash2,
  MoreHorizontal,
  Filter,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  isToday,
} from "date-fns";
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
import { appointmentSchema, type AppointmentInput } from "@/lib/validations";
import { formatDateTime, STATUS_COLORS, cn, formatCurrency } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { AppointmentWithClient, Client } from "@/types";

const STATUS_OPTIONS = ["PENDING", "CONFIRMED", "CANCELED", "COMPLETED", "NO_SHOW"];

function AppointmentForm({
  onSubmit,
  defaultValues,
  isLoading,
  clients,
}: {
  onSubmit: (data: AppointmentInput) => Promise<void>;
  defaultValues?: Partial<AppointmentInput>;
  isLoading: boolean;
  clients: Client[];
}) {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<AppointmentInput>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: { status: "PENDING", ...defaultValues },
  });

  return (
    <form id="appt-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Title *</Label>
        <Input placeholder="Consultation call" {...register("title")} />
        {errors.title && <p className="text-destructive text-xs">{errors.title.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Start Time *</Label>
          <Input type="datetime-local" {...register("startTime")} />
          {errors.startTime && <p className="text-destructive text-xs">{errors.startTime.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>End Time *</Label>
          <Input type="datetime-local" {...register("endTime")} />
          {errors.endTime && <p className="text-destructive text-xs">{errors.endTime.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Client</Label>
          <Select
            defaultValue={defaultValues?.clientId ?? "none"}
            onValueChange={(v) => setValue("clientId", v === "none" ? "" : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select client" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No client</SelectItem>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select
            defaultValue={defaultValues?.status ?? "PENDING"}
            onValueChange={(v) => setValue("status", v as AppointmentInput["status"])}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Location</Label>
          <Input placeholder="Google Meet / Office" {...register("location")} />
        </div>
        <div className="space-y-1.5">
          <Label>Price ($)</Label>
          <Input
            type="number"
            step="0.01"
            placeholder="0.00"
            {...register("price", { valueAsNumber: true })}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Description</Label>
        <Textarea placeholder="Additional notes..." rows={2} {...register("description")} />
      </div>
    </form>
  );
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentWithClient[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState<AppointmentWithClient | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: "20",
      ...(search && { search }),
      ...(statusFilter && { status: statusFilter }),
    });
    const res = await fetch(`/api/appointments?${params}`);
    if (res.ok) {
      const json = await res.json();
      setAppointments(json.data);
      setTotal(json.total);
    }
    setLoading(false);
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchAppointments();
    fetch("/api/clients?pageSize=100").then((r) => r.json()).then((j) => setClients(j.data ?? []));
  }, [fetchAppointments]);

  const handleCreate = async (data: AppointmentInput) => {
    setFormLoading(true);
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast({ title: "Appointment created", variant: "success" });
      setIsCreateOpen(false);
      fetchAppointments();
    } else {
      const json = await res.json();
      toast({ title: "Error", description: json.error, variant: "destructive" });
    }
    setFormLoading(false);
  };

  const handleEdit = async (data: AppointmentInput) => {
    if (!editingAppt) return;
    setFormLoading(true);
    const res = await fetch(`/api/appointments/${editingAppt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast({ title: "Appointment updated", variant: "success" });
      setEditingAppt(null);
      fetchAppointments();
    } else {
      const json = await res.json();
      toast({ title: "Error", description: json.error, variant: "destructive" });
    }
    setFormLoading(false);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/appointments/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Appointment deleted", variant: "success" });
      fetchAppointments();
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast({ title: "Status updated", variant: "success" });
      fetchAppointments();
    }
  };

  // Calendar helpers
  const calendarDays = eachDayOfInterval({
    start: startOfWeek(startOfMonth(currentMonth)),
    end: endOfWeek(endOfMonth(currentMonth)),
  });

  const getApptForDay = (day: Date) =>
    appointments.filter((a) => isSameDay(new Date(a.startTime), day));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Appointments</h2>
          <p className="text-muted-foreground">{total} total</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border overflow-hidden">
            <Button
              variant={view === "list" ? "default" : "ghost"}
              size="sm"
              className="rounded-none"
              onClick={() => setView("list")}
            >
              List
            </Button>
            <Button
              variant={view === "calendar" ? "default" : "ghost"}
              size="sm"
              className="rounded-none"
              onClick={() => setView("calendar")}
            >
              Calendar
            </Button>
          </div>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="size-4" /> New Appointment
          </Button>
        </div>
      </div>

      {view === "list" ? (
        <>
          {/* Filters */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search appointments..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter || "all"} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-40">
                <Filter className="size-3.5 mr-1" />
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {loading ? (
            <Card>
              <CardContent className="p-0">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4 p-4 border-b animate-pulse">
                    <div className="size-10 bg-muted rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 bg-muted rounded w-48" />
                      <div className="h-3 bg-muted rounded w-32" />
                    </div>
                    <div className="h-6 bg-muted rounded w-20" />
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : appointments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Calendar className="size-12 text-muted-foreground/30 mb-4" />
              <h3 className="font-semibold text-lg mb-1">No appointments found</h3>
              <p className="text-muted-foreground mb-4">Create your first appointment</p>
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus className="size-4" /> New Appointment
              </Button>
            </div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="divide-y">
                  {appointments.map((appt, i) => (
                    <motion.div
                      key={appt.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors group"
                    >
                      <div
                        className="size-3 rounded-full shrink-0"
                        style={{ background: appt.color ?? "#6366f1" }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{appt.title}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="size-3" />
                            {formatDateTime(appt.startTime)}
                          </span>
                          {appt.client && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <User className="size-3" />
                              {appt.client.name}
                            </span>
                          )}
                          {appt.location && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="size-3" />
                              {appt.location}
                            </span>
                          )}
                          {appt.price != null && appt.price > 0 && (
                            <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                              <DollarSign className="size-3" />
                              {formatCurrency(appt.price)}
                            </span>
                          )}
                        </div>
                      </div>
                      <Select
                        value={appt.status}
                        onValueChange={(v) => handleStatusChange(appt.id, v)}
                      >
                        <SelectTrigger className={cn("w-32 h-7 text-xs", STATUS_COLORS[appt.status as keyof typeof STATUS_COLORS])}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8 opacity-0 group-hover:opacity-100">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditingAppt(appt)}>
                            <Edit3 className="size-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => handleDelete(appt.id)}
                          >
                            <Trash2 className="size-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        /* Calendar View */
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                {format(currentMonth, "MMMM yyyy")}
              </CardTitle>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="size-8" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                  <ChevronLeft className="size-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(new Date())}>
                  Today
                </Button>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Day headers */}
            <div className="grid grid-cols-7 border-b">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground">
                  {d}
                </div>
              ))}
            </div>
            {/* Days */}
            <div className="grid grid-cols-7">
              {calendarDays.map((day) => {
                const dayAppts = getApptForDay(day);
                const _isToday = isToday(day);
                const _isCurrentMonth = isSameMonth(day, currentMonth);
                return (
                  <div
                    key={day.toISOString()}
                    onClick={() => setSelectedDay(isSameDay(day, selectedDay ?? new Date(0)) ? null : day)}
                    className={cn(
                      "min-h-[80px] border-b border-r p-1.5 cursor-pointer transition-colors",
                      !_isCurrentMonth && "bg-muted/30",
                      _isToday && "bg-primary/5",
                      "hover:bg-muted/50"
                    )}
                  >
                    <div className={cn(
                      "size-6 flex items-center justify-center rounded-full text-xs font-medium mb-1",
                      _isToday && "bg-primary text-primary-foreground",
                      !_isCurrentMonth && "text-muted-foreground",
                    )}>
                      {format(day, "d")}
                    </div>
                    <div className="space-y-0.5">
                      {dayAppts.slice(0, 2).map((a) => (
                        <div
                          key={a.id}
                          className="text-[10px] truncate rounded px-1 py-0.5 text-white font-medium"
                          style={{ background: a.color ?? "#6366f1" }}
                          onClick={(e) => { e.stopPropagation(); setEditingAppt(a); }}
                        >
                          {format(new Date(a.startTime), "HH:mm")} {a.title}
                        </div>
                      ))}
                      {dayAppts.length > 2 && (
                        <p className="text-[10px] text-muted-foreground pl-1">+{dayAppts.length - 2} more</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Appointment</DialogTitle>
          </DialogHeader>
          <AppointmentForm onSubmit={handleCreate} isLoading={formLoading} clients={clients} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="appt-form" loading={formLoading}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingAppt} onOpenChange={(open) => !open && setEditingAppt(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Appointment</DialogTitle>
          </DialogHeader>
          {editingAppt && (
            <AppointmentForm
              onSubmit={handleEdit}
              isLoading={formLoading}
              clients={clients}
              defaultValues={{
                title: editingAppt.title,
                description: editingAppt.description ?? "",
                clientId: editingAppt.clientId ?? "",
                startTime: format(new Date(editingAppt.startTime), "yyyy-MM-dd'T'HH:mm"),
                endTime: format(new Date(editingAppt.endTime), "yyyy-MM-dd'T'HH:mm"),
                status: editingAppt.status as AppointmentInput["status"],
                location: editingAppt.location ?? "",
                price: editingAppt.price ?? undefined,
                notes: editingAppt.notes ?? "",
              }}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingAppt(null)}>Cancel</Button>
            <Button type="submit" form="appt-form" loading={formLoading}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
