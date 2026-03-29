import type {
  User,
  Workspace,
  WorkspaceMember,
  Client,
  Appointment,
  Task,
  Transaction,
  Category,
  Subscription,
  Plan,
  Notification,
} from "@prisma/client";

// Re-export Prisma types
export type {
  User,
  Workspace,
  WorkspaceMember,
  Client,
  Appointment,
  Task,
  Transaction,
  Category,
  Subscription,
  Plan,
  Notification,
};

// Extended types with relations
export type ClientWithStats = Client & {
  _count: {
    appointments: number;
    transactions: number;
    tasks: number;
  };
};

export type AppointmentWithClient = Appointment & {
  client: Client | null;
};

export type TaskWithRelations = Task & {
  client: Client | null;
  assignee: Pick<User, "id" | "name" | "avatar"> | null;
  creator: Pick<User, "id" | "name" | "avatar">;
};

export type TransactionWithRelations = Transaction & {
  client: Client | null;
  category: Category | null;
};

export type WorkspaceWithMembers = Workspace & {
  members: (WorkspaceMember & {
    user: Pick<User, "id" | "name" | "email" | "avatar">;
  })[];
  subscription: (Subscription & { plan: Plan }) | null;
};

export type WorkspaceMemberWithUser = WorkspaceMember & {
  user: Pick<User, "id" | "name" | "email" | "avatar" | "role">;
};

export type SubscriptionWithPlan = Subscription & {
  plan: Plan;
};

// Dashboard Stats
export interface DashboardStats {
  totalRevenue: number;
  monthlyRevenue: number;
  revenueChange: number;
  totalClients: number;
  newClientsThisMonth: number;
  clientsChange: number;
  todayAppointments: number;
  pendingAppointments: number;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  monthlyExpenses: number;
  netIncome: number;
}

export interface RevenueChartData {
  month: string;
  income: number;
  expenses: number;
  net: number;
}

export interface ActivityItem {
  id: string;
  type: "client_added" | "appointment_scheduled" | "payment_received" | "task_completed";
  title: string;
  description: string;
  time: string;
  avatar?: string;
}

// API Response types
export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Filter types
export interface ClientFilters {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface AppointmentFilters {
  search?: string;
  status?: string;
  clientId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface TransactionFilters {
  search?: string;
  type?: string;
  categoryId?: string;
  clientId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface TaskFilters {
  search?: string;
  status?: string;
  priority?: string;
  clientId?: string;
  assigneeId?: string;
  page?: number;
  pageSize?: number;
}

// Auth context
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar?: string | null;
  role: string;
  workspaceId: string;
  workspaceName: string;
  workspaceSlug: string;
  memberRole: string;
}
