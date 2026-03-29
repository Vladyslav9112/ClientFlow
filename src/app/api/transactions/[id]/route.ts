import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/validations";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const body = await request.json();
    const parsed = transactionSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const transaction = await prisma.transaction.update({
      where: { id, workspaceId: session.workspaceId },
      data: {
        ...parsed.data,
        ...(parsed.data.date && { date: new Date(parsed.data.date) }),
      },
      include: { client: { select: { id: true, name: true, avatar: true } }, category: true },
    });

    return NextResponse.json({ data: transaction });
  } catch (error) {
    console.error("[TRANSACTION PATCH]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    await prisma.transaction.delete({ where: { id, workspaceId: session.workspaceId } });
    return NextResponse.json({ message: "Deleted successfully" });
  } catch (error) {
    console.error("[TRANSACTION DELETE]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
