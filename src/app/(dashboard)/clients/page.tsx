"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Mail,
  Phone,
  Building2,
  MapPin,
  Edit3,
  Trash2,
  Users,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { clientSchema, type ClientInput } from "@/lib/validations";
import { getInitials, formatCurrency, formatDate, STATUS_COLORS, cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { ClientWithStats } from "@/types";

const STATUS_OPTIONS = ["ACTIVE", "INACTIVE", "LEAD", "VIP"];

function ClientForm({
  onSubmit,
  defaultValues,
  isLoading,
}: {
  onSubmit: (data: ClientInput) => Promise<void>;
  defaultValues?: Partial<ClientInput>;
  isLoading: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ClientInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: { status: "ACTIVE", tags: [], ...defaultValues },
  });

  return (
    <form id="client-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1.5">
          <Label>Full Name *</Label>
          <Input placeholder="Sarah Mitchell" {...register("name")} />
          {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Email</Label>
          <Input type="email" placeholder="sarah@example.com" {...register("email")} />
          {errors.email && <p className="text-destructive text-xs">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Phone</Label>
          <Input placeholder="+1 (555) 000-0000" {...register("phone")} />
        </div>

        <div className="space-y-1.5">
          <Label>Company</Label>
          <Input placeholder="ACME Corp" {...register("company")} />
        </div>

        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select
            defaultValue={defaultValues?.status ?? "ACTIVE"}
            onValueChange={(v) => setValue("status", v as ClientInput["status"])}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>City</Label>
          <Input placeholder="New York" {...register("city")} />
        </div>

        <div className="space-y-1.5">
          <Label>Country</Label>
          <Input placeholder="USA" {...register("country")} />
        </div>

        <div className="col-span-2 space-y-1.5">
          <Label>Notes</Label>
          <Textarea placeholder="Any notes about this client..." rows={3} {...register("notes")} />
        </div>
      </div>
    </form>
  );
}

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientWithStats[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen, ] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientWithStats | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: "12",
      ...(search && { search }),
      ...(statusFilter && { status: statusFilter }),
    });
    const res = await fetch(`/api/clients?${params}`);
    if (res.ok) {
      const json = await res.json();
      setClients(json.data);
      setTotal(json.total);
    }
    setLoading(false);
  }, [page, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(fetchClients, 300);
    return () => clearTimeout(t);
  }, [fetchClients]);

  const handleCreate = async (data: ClientInput) => {
    setFormLoading(true);
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast({ title: "Client created", variant: "success" });
      setIsCreateOpen(false);
      fetchClients();
    } else {
      const json = await res.json();
      toast({ title: "Error", description: json.error, variant: "destructive" });
    }
    setFormLoading(false);
  };

  const handleEdit = async (data: ClientInput) => {
    if (!editingClient) return;
    setFormLoading(true);
    const res = await fetch(`/api/clients/${editingClient.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast({ title: "Client updated", variant: "success" });
      setEditingClient(null);
      fetchClients();
    } else {
      const json = await res.json();
      toast({ title: "Error", description: json.error, variant: "destructive" });
    }
    setFormLoading(false);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    const res = await fetch(`/api/clients/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Client deleted", variant: "success" });
      fetchClients();
    } else {
      toast({ title: "Error deleting client", variant: "destructive" });
    }
    setDeletingId(null);
  };

  const pageCount = Math.ceil(total / 12);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Clients</h2>
          <p className="text-muted-foreground">{total} total clients</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="size-4" />
          Add Client
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search clients..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter || "all"} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-36">
            <Filter className="size-3.5 mr-1" />
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <div className="animate-pulse space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="size-10 bg-muted rounded-full" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 bg-muted rounded w-24" />
                      <div className="h-3 bg-muted rounded w-16" />
                    </div>
                  </div>
                  <div className="h-3 bg-muted rounded w-full" />
                  <div className="h-3 bg-muted rounded w-3/4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-muted mb-4">
            <Users className="size-8 text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-lg mb-1">No clients found</h3>
          <p className="text-muted-foreground mb-4 max-w-xs">
            {search || statusFilter ? "Try adjusting your filters" : "Add your first client to get started"}
          </p>
          {!search && !statusFilter && (
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="size-4" /> Add Client
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence>
              {clients.map((client, i) => (
                <motion.div
                  key={client.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Card className="hover:shadow-md transition-shadow group">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="size-10">
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
                              {getInitials(client.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-sm leading-tight">{client.name}</p>
                            {client.company && (
                              <p className="text-xs text-muted-foreground">{client.company}</p>
                            )}
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditingClient(client)}>
                              <Edit3 className="size-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => handleDelete(client.id)}
                              disabled={deletingId === client.id}
                            >
                              <Trash2 className="size-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      <div className="space-y-1.5 mb-3">
                        {client.email && (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Mail className="size-3.5 shrink-0" />
                            <span className="truncate">{client.email}</span>
                          </div>
                        )}
                        {client.phone && (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Phone className="size-3.5 shrink-0" />
                            <span>{client.phone}</span>
                          </div>
                        )}
                        {(client.city || client.country) && (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <MapPin className="size-3.5 shrink-0" />
                            <span>{[client.city, client.country].filter(Boolean).join(", ")}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t">
                        <span
                          className={cn(
                            "text-xs px-2 py-0.5 rounded-full font-medium",
                            STATUS_COLORS[client.status as keyof typeof STATUS_COLORS]
                          )}
                        >
                          {client.status === "VIP" && <Star className="size-2.5 inline mr-0.5" />}
                          {client.status}
                        </span>
                        {client.totalSpent > 0 && (
                          <span className="text-xs font-semibold text-emerald-600">
                            {formatCurrency(client.totalSpent)}
                          </span>
                        )}
                      </div>

                      <div className="flex gap-3 mt-3 pt-3 border-t text-center">
                        <div className="flex-1">
                          <p className="text-sm font-semibold">{client._count.appointments}</p>
                          <p className="text-xs text-muted-foreground">appts</p>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold">{client._count.tasks}</p>
                          <p className="text-xs text-muted-foreground">tasks</p>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold">{client._count.transactions}</p>
                          <p className="text-xs text-muted-foreground">txns</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Pagination */}
          {pageCount > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * 12 + 1}–{Math.min(page * 12, total)} of {total}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= pageCount}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Client</DialogTitle>
          </DialogHeader>
          <ClientForm onSubmit={handleCreate} isLoading={formLoading} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="client-form" loading={formLoading}>
              Create Client
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingClient} onOpenChange={(open) => !open && setEditingClient(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Client</DialogTitle>
          </DialogHeader>
          {editingClient && (
            <ClientForm
              onSubmit={handleEdit}
              isLoading={formLoading}
              defaultValues={{
                name: editingClient.name,
                email: editingClient.email ?? "",
                phone: editingClient.phone ?? "",
                company: editingClient.company ?? "",
                city: editingClient.city ?? "",
                country: editingClient.country ?? "",
                status: editingClient.status as ClientInput["status"],
                notes: editingClient.notes ?? "",
                tags: editingClient.tags,
              }}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingClient(null)}>Cancel</Button>
            <Button type="submit" form="client-form" loading={formLoading}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
