import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientSchema } from "@/lib/validations";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const client = await prisma.client.findUnique({
      where: { id, workspaceId: session.workspaceId },
      include: {
        appointments: {
          orderBy: { startTime: "desc" },
          take: 5,
        },
        transactions: {
          orderBy: { date: "desc" },
          take: 5,
          include: { category: true },
        },
        tasks: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        _count: {
          select: { appointments: true, transactions: true, tasks: true },
        },
      },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return NextResponse.json({ data: client });
  } catch (error) {
    console.error("[CLIENT GET]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = clientSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const client = await prisma.client.update({
      where: { id, workspaceId: session.workspaceId },
      data: parsed.data,
    });

    return NextResponse.json({ data: client });
  } catch (error) {
    console.error("[CLIENT PATCH]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    await prisma.client.delete({
      where: { id, workspaceId: session.workspaceId },
    });

    return NextResponse.json({ message: "Client deleted successfully" });
  } catch (error) {
    console.error("[CLIENT DELETE]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
