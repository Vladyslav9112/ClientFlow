import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  workspaceName: z.string().min(2, "Workspace name must be at least 2 characters"),
});

export const clientSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().optional(),
  company: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "LEAD", "VIP"]).default("ACTIVE"),
  notes: z.string().optional(),
  tags: z.array(z.string()).default([]),
});

export const appointmentSchema = z.object({
  title: z.string().min(2, "Title is required"),
  description: z.string().optional(),
  clientId: z.string().optional(),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  status: z
    .enum(["PENDING", "CONFIRMED", "CANCELED", "COMPLETED", "NO_SHOW"])
    .default("PENDING"),
  location: z.string().optional(),
  price: z.number().min(0).optional(),
  notes: z.string().optional(),
  color: z.string().optional(),
});

export const taskSchema = z.object({
  title: z.string().min(2, "Title is required"),
  description: z.string().optional(),
  clientId: z.string().optional(),
  assigneeId: z.string().optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE", "CANCELED"]).default("TODO"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  dueDate: z.string().optional(),
  tags: z.array(z.string()).default([]),
});

export const transactionSchema = z.object({
  title: z.string().min(2, "Title is required"),
  description: z.string().optional(),
  amount: z.number().positive("Amount must be positive"),
  type: z.enum(["INCOME", "EXPENSE"]),
  categoryId: z.string().optional(),
  clientId: z.string().optional(),
  date: z.string().min(1, "Date is required"),
  reference: z.string().optional(),
  paymentMethod: z.string().optional(),
});

export const workspaceSchema = z.object({
  name: z.string().min(2, "Name is required"),
  description: z.string().optional(),
  currency: z.string().default("USD"),
  timezone: z.string().default("UTC"),
});

export const categorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  color: z.string().default("#6366f1"),
  icon: z.string().optional(),
  type: z.enum(["INCOME", "EXPENSE"]),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ClientInput = z.infer<typeof clientSchema>;
export type AppointmentInput = z.infer<typeof appointmentSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type WorkspaceInput = z.infer<typeof workspaceSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
