"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import {
  Plus,
  Search,
  TrendingUp,
  TrendingDown,
  Wallet,
  Filter,
  Edit3,
  Trash2,
  MoreHorizontal,
  Tag,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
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
import { transactionSchema, type TransactionInput } from "@/lib/validations";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { TransactionWithRelations, Client } from "@/types";

interface Category {
  id: string;
  name: string;
  type: string;
  color: string | null;
}

interface Summary {
  income: number;
  expenses: number;
  balance: number;
}

const CHART_COLORS = [
  "#6366f1",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
];

function TransactionForm({
  onSubmit,
  defaultValues,
  isLoading,
  clients,
  categories,
}: {
  onSubmit: (data: TransactionInput) => Promise<void>;
  defaultValues?: Partial<TransactionInput>;
  isLoading: boolean;
  clients: Client[];
  categories: Category[];
}) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TransactionInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: { type: "INCOME", ...defaultValues },
  });

  const txType = watch("type");

  return (
    <form id="tx-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Title *</Label>
        <Input placeholder="Invoice payment" {...register("title")} />
        {errors.title && (
          <p className="text-destructive text-xs">{errors.title.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Amount *</Label>
          <Input
            type="number"
            step="0.01"
            placeholder="0.00"
            {...register("amount", { valueAsNumber: true })}
          />
          {errors.amount && (
            <p className="text-destructive text-xs">{errors.amount.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Type *</Label>
          <Select
            defaultValue={defaultValues?.type ?? "INCOME"}
            onValueChange={(v) => setValue("type", v as "INCOME" | "EXPENSE")}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INCOME">Income</SelectItem>
              <SelectItem value="EXPENSE">Expense</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select
            defaultValue={defaultValues?.categoryId ?? "none"}
            onValueChange={(v) => setValue("categoryId", v === "none" ? "" : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No category</SelectItem>
              {categories
                .filter((c) => c.type === txType || c.type === "BOTH")
                .map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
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
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Date</Label>
          <Input type="date" {...register("date")} />
        </div>
        <div className="space-y-1.5">
          <Label>Payment Method</Label>
          <Input
            placeholder="Cash / Card / Transfer"
            {...register("paymentMethod")}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Notes</Label>
        <Textarea
          placeholder="Additional notes..."
          rows={2}
          {...register("description")}
        />
      </div>
    </form>
  );
}

export default function FinancePage() {
  const [transactions, setTransactions] = useState<TransactionWithRelations[]>(
    [],
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [summary, setSummary] = useState<Summary>({
    income: 0,
    expenses: 0,
    balance: 0,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionWithRelations | null>(
    null,
  );
  const [formLoading, setFormLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: "20",
      ...(search && { search }),
      ...(typeFilter && { type: typeFilter }),
    });
    const res = await fetch(`/api/transactions?${params}`);
    if (res.ok) {
      const json = await res.json();
      setTransactions(json.data);
      setTotal(json.total);
      setTotalPages(json.totalPages);
      setSummary({
        income: json.summary?.income ?? 0,
        expenses: json.summary?.expenses ?? 0,
        balance: json.summary?.balance ?? 0,
      });
    }
    setLoading(false);
  }, [page, search, typeFilter]);

  useEffect(() => {
    fetchData();
    fetch("/api/clients?pageSize=100")
      .then((r) => r.json())
      .then((j) => setClients(j.data ?? []));
    fetch("/api/categories")
      .then((r) => r.json())
      .then((j) => setCategories(j.data ?? []));
  }, [fetchData]);

  const handleCreate = async (data: TransactionInput) => {
    setFormLoading(true);
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast({ title: "Transaction added", variant: "success" });
      setIsCreateOpen(false);
      fetchData();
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

  const handleEdit = async (data: TransactionInput) => {
    if (!editingTx) return;
    setFormLoading(true);
    const res = await fetch(`/api/transactions/${editingTx.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast({ title: "Transaction updated", variant: "success" });
      setEditingTx(null);
      fetchData();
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
    const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Transaction deleted", variant: "success" });
      fetchData();
    }
  };

  // Build pie chart data from categories
  const pieData = categories
    .filter((c) => c.type === "INCOME" || c.type === "EXPENSE")
    .map((cat) => ({
      name: cat.name,
      value: transactions
        .filter((t) => t.categoryId === cat.id)
        .reduce((sum, t) => sum + t.amount, 0),
    }))
    .filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Finance</h2>
          <p className="text-muted-foreground">{total} transactions</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="size-4" /> New Transaction
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            label: "Total Income",
            value: summary.income,
            Icon: TrendingUp,
            color: "text-emerald-600",
            bg: "bg-emerald-50 dark:bg-emerald-950/40",
          },
          {
            label: "Total Expenses",
            value: summary.expenses,
            Icon: TrendingDown,
            color: "text-red-500",
            bg: "bg-red-50 dark:bg-red-950/40",
          },
          {
            label: "Net Balance",
            value: summary.balance,
            Icon: Wallet,
            color: summary.balance >= 0 ? "text-primary" : "text-red-500",
            bg: "bg-primary/5",
          },
        ].map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card>
              <CardContent className="p-5 flex items-center gap-4">
                <div
                  className={cn(
                    "size-12 rounded-xl flex items-center justify-center",
                    item.bg,
                  )}
                >
                  <item.Icon className={cn("size-5", item.color)} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                  <p className={cn("text-xl font-bold", item.color)}>
                    {formatCurrency(item.value)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts row */}
      {pieData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Category Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => formatCurrency(v)}
                  contentStyle={{
                    background: "var(--background)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Legend iconType="circle" iconSize={8} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={typeFilter || "all"}
          onValueChange={(v) => {
            setTypeFilter(v === "all" ? "" : v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-36">
            <Filter className="size-3.5 mr-1" />
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="INCOME">Income</SelectItem>
            <SelectItem value="EXPENSE">Expense</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Transactions list */}
      {loading ? (
        <Card>
          <CardContent className="p-0">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-4 p-4 border-b animate-pulse"
              >
                <div className="size-9 bg-muted rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 bg-muted rounded w-40" />
                  <div className="h-3 bg-muted rounded w-24" />
                </div>
                <div className="h-5 bg-muted rounded w-20" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Wallet className="size-12 text-muted-foreground/30 mb-4" />
          <h3 className="font-semibold text-lg mb-1">No transactions</h3>
          <p className="text-muted-foreground mb-4">
            Record your first transaction
          </p>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="size-4" /> New Transaction
          </Button>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y">
              {transactions.map((tx, i) => (
                <motion.div
                  key={tx.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.025 }}
                  className="flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors group"
                >
                  <div
                    className={cn(
                      "size-9 rounded-full flex items-center justify-center",
                      tx.type === "INCOME"
                        ? "bg-emerald-100 dark:bg-emerald-950"
                        : "bg-red-100 dark:bg-red-950",
                    )}
                  >
                    {tx.type === "INCOME" ? (
                      <TrendingUp className="size-4 text-emerald-600" />
                    ) : (
                      <TrendingDown className="size-4 text-red-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{tx.title}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-muted-foreground">
                        {formatDate(tx.date)}
                      </span>
                      {tx.category && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Tag className="size-3" />
                          {tx.category.name}
                        </span>
                      )}
                      {tx.client && (
                        <span className="text-xs text-muted-foreground">
                          {tx.client.name}
                        </span>
                      )}
                    </div>
                  </div>
                  <p
                    className={cn(
                      "font-semibold text-sm",
                      tx.type === "INCOME"
                        ? "text-emerald-600"
                        : "text-red-500",
                    )}
                  >
                    {tx.type === "INCOME" ? "+" : "-"}
                    {formatCurrency(tx.amount)}
                  </p>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 opacity-0 group-hover:opacity-100"
                      >
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditingTx(tx)}>
                        <Edit3 className="size-4 mr-2" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => handleDelete(tx.id)}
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span className="flex items-center text-sm px-2">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Transaction</DialogTitle>
          </DialogHeader>
          <TransactionForm
            onSubmit={handleCreate}
            isLoading={formLoading}
            clients={clients}
            categories={categories}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="tx-form" loading={formLoading}>
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={!!editingTx}
        onOpenChange={(open) => !open && setEditingTx(null)}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
          </DialogHeader>
          {editingTx && (
            <TransactionForm
              onSubmit={handleEdit}
              isLoading={formLoading}
              clients={clients}
              categories={categories}
              defaultValues={{
                title: editingTx.title,
                amount: editingTx.amount,
                type: editingTx.type as "INCOME" | "EXPENSE",
                categoryId: editingTx.categoryId ?? "",
                clientId: editingTx.clientId ?? "",
                paymentMethod: editingTx.paymentMethod ?? "",
                description: editingTx.description ?? "",
                reference: editingTx.reference ?? "",
                date: format(new Date(editingTx.date), "yyyy-MM-dd"),
              }}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingTx(null)}>
              Cancel
            </Button>
            <Button type="submit" form="tx-form" loading={formLoading}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
