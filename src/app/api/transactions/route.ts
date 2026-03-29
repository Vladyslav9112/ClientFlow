import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const type = searchParams.get("type") || "";
    const categoryId = searchParams.get("categoryId") || "";
    const clientId = searchParams.get("clientId") || "";
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "20");

    const where = {
      workspaceId: session.workspaceId,
      ...(search && {
        OR: [
          { title: { contains: search, mode: "insensitive" as const } },
          { description: { contains: search, mode: "insensitive" as const } },
        ],
      }),
      ...(type && { type: type as never }),
      ...(categoryId && { categoryId }),
      ...(clientId && { clientId }),
      ...(from || to
        ? {
            date: {
              ...(from && { gte: new Date(from) }),
              ...(to && { lte: new Date(to) }),
            },
          }
        : {}),
    };

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: {
          client: { select: { id: true, name: true, avatar: true } },
          category: true,
        },
        orderBy: { date: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.transaction.count({ where }),
    ]);

    // Aggregate totals
    const totals = await prisma.transaction.groupBy({
      by: ["type"],
      where: { workspaceId: session.workspaceId },
      _sum: { amount: true },
    });

    const income = totals.find((t) => t.type === "INCOME")?._sum.amount ?? 0;
    const expenses = totals.find((t) => t.type === "EXPENSE")?._sum.amount ?? 0;

    return NextResponse.json({
      data: transactions,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      summary: { income, expenses, balance: income - expenses },
    });
  } catch (error) {
    console.error("[TRANSACTIONS GET]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = transactionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 },
      );
    }

    const transaction = await prisma.transaction.create({
      data: {
        ...parsed.data,
        workspaceId: session.workspaceId,
        date: new Date(parsed.data.date),
        clientId: parsed.data.clientId || null,
        categoryId: parsed.data.categoryId || null,
      },
      include: {
        client: { select: { id: true, name: true, avatar: true } },
        category: true,
      },
    });

    // Update client total spent if income
    if (parsed.data.clientId && parsed.data.type === "INCOME") {
      await prisma.client.update({
        where: { id: parsed.data.clientId },
        data: { totalSpent: { increment: parsed.data.amount } },
      });
    }

    return NextResponse.json({ data: transaction }, { status: 201 });
  } catch (error) {
    console.error("[TRANSACTIONS POST]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
