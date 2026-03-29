import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id: session.workspaceId },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatar: true, role: true } },
          },
        },
        subscription: { include: { plan: true } },
        _count: { select: { clients: true, appointments: true, tasks: true, transactions: true } },
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    return NextResponse.json({ workspace });
  } catch (error) {
    console.error("[WORKSPACE GET]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    const workspace = await prisma.workspace.update({
      where: { id: session.workspaceId },
      data: {
        name: body.name,
        description: body.description,
        currency: body.currency,
        timezone: body.timezone,
        logo: body.logo,
      },
    });

    return NextResponse.json({ workspace });
  } catch (error) {
    console.error("[WORKSPACE PATCH]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
