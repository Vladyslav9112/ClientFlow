import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { startOfMonth, endOfMonth, subMonths, startOfDay, endOfDay } from "date-fns";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const now = new Date();
    const startOfCurrentMonth = startOfMonth(now);
    const endOfCurrentMonth = endOfMonth(now);
    const startOfLastMonth = startOfMonth(subMonths(now, 1));
    const endOfLastMonth = endOfMonth(subMonths(now, 1));
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    const wid = session.workspaceId;

    const [
      totalClients,
      newClientsThisMonth,
      newClientsLastMonth,
      todayAppointments,
      pendingAppointments,
      allTasks,
      currentMonthTransactions,
      lastMonthTransactions,
      recentClients,
      recentTransactions,
      chartData,
    ] = await Promise.all([
      prisma.client.count({ where: { workspaceId: wid } }),
      prisma.client.count({ where: { workspaceId: wid, createdAt: { gte: startOfCurrentMonth } } }),
      prisma.client.count({ where: { workspaceId: wid, createdAt: { gte: startOfLastMonth, lte: endOfLastMonth } } }),
      prisma.appointment.count({ where: { workspaceId: wid, startTime: { gte: todayStart, lte: todayEnd } } }),
      prisma.appointment.count({ where: { workspaceId: wid, status: "PENDING" } }),
      prisma.task.findMany({
        where: { workspaceId: wid },
        select: { status: true, dueDate: true },
      }),
      prisma.transaction.groupBy({
        by: ["type"],
        where: { workspaceId: wid, date: { gte: startOfCurrentMonth, lte: endOfCurrentMonth } },
        _sum: { amount: true },
      }),
      prisma.transaction.groupBy({
        by: ["type"],
        where: { workspaceId: wid, date: { gte: startOfLastMonth, lte: endOfLastMonth } },
        _sum: { amount: true },
      }),
      prisma.client.findMany({
        where: { workspaceId: wid },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, name: true, email: true, avatar: true, createdAt: true, status: true },
      }),
      prisma.transaction.findMany({
        where: { workspaceId: wid },
        orderBy: { date: "desc" },
        take: 5,
        include: { client: { select: { name: true } }, category: true },
      }),
      // Monthly chart for last 6 months
      Promise.all(
        Array.from({ length: 6 }, (_, i) => {
          const month = subMonths(now, 5 - i);
          return prisma.transaction.groupBy({
            by: ["type"],
            where: {
              workspaceId: wid,
              date: { gte: startOfMonth(month), lte: endOfMonth(month) },
            },
            _sum: { amount: true },
          }).then((data) => ({
            month: month.toLocaleString("en", { month: "short" }) + " " + month.getFullYear(),
            income: data.find((d) => d.type === "INCOME")?._sum.amount ?? 0,
            expenses: data.find((d) => d.type === "EXPENSE")?._sum.amount ?? 0,
          }));
        })
      ),
    ]);

    const currentIncome = currentMonthTransactions.find((t) => t.type === "INCOME")?._sum.amount ?? 0;
    const currentExpenses = currentMonthTransactions.find((t) => t.type === "EXPENSE")?._sum.amount ?? 0;
    const lastIncome = lastMonthTransactions.find((t) => t.type === "INCOME")?._sum.amount ?? 0;

    const completedTasks = allTasks.filter((t) => t.status === "DONE").length;
    const overdueTasks = allTasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== "DONE" && t.status !== "CANCELED"
    ).length;

    const revenueChange = lastIncome === 0 ? 100 : ((currentIncome - lastIncome) / lastIncome) * 100;
    const clientsChange = newClientsLastMonth === 0 ? 100 : ((newClientsThisMonth - newClientsLastMonth) / newClientsLastMonth) * 100;

    return NextResponse.json({
      stats: {
        totalRevenue: currentIncome,
        monthlyRevenue: currentIncome,
        revenueChange,
        totalClients,
        newClientsThisMonth,
        clientsChange,
        todayAppointments,
        pendingAppointments,
        totalTasks: allTasks.length,
        completedTasks,
        overdueTasks,
        monthlyExpenses: currentExpenses,
        netIncome: currentIncome - currentExpenses,
      },
      chartData: chartData.map((d) => ({ ...d, net: d.income - d.expenses })),
      recentClients,
      recentTransactions,
    });
  } catch (error) {
    console.error("[DASHBOARD GET]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
