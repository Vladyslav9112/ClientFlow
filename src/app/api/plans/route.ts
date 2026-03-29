import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { price: "asc" },
    });
    return NextResponse.json({ data: plans });
  } catch (error) {
    console.error("[PLANS GET]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
