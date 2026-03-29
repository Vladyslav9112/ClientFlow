import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { appointmentSchema } from "@/lib/validations";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const appointment = await prisma.appointment.findUnique({
      where: { id, workspaceId: session.workspaceId },
      include: { client: true },
    });
    if (!appointment) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ data: appointment });
  } catch (error) {
    console.error("[APPOINTMENT GET]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const body = await request.json();
    const parsed = appointmentSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }
    const appointment = await prisma.appointment.update({
      where: { id, workspaceId: session.workspaceId },
      data: {
        ...parsed.data,
        ...(parsed.data.startTime && { startTime: new Date(parsed.data.startTime) }),
        ...(parsed.data.endTime && { endTime: new Date(parsed.data.endTime) }),
      },
      include: { client: true },
    });
    return NextResponse.json({ data: appointment });
  } catch (error) {
    console.error("[APPOINTMENT PATCH]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    await prisma.appointment.delete({ where: { id, workspaceId: session.workspaceId } });
    return NextResponse.json({ message: "Deleted successfully" });
  } catch (error) {
    console.error("[APPOINTMENT DELETE]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
