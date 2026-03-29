import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { registerSchema } from "@/lib/validations";
import { generateSlug } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const { name, email, password, workspaceName } = parsed.data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user + workspace + member in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          emailVerified: true,
        },
      });

      let slug = generateSlug(workspaceName);
      // Ensure unique slug
      const existingWorkspace = await tx.workspace.findUnique({ where: { slug } });
      if (existingWorkspace) {
        slug = `${slug}-${Date.now()}`;
      }

      const workspace = await tx.workspace.create({
        data: {
          name: workspaceName,
          slug,
        },
      });

      await tx.workspaceMember.create({
        data: {
          userId: user.id,
          workspaceId: workspace.id,
          role: "OWNER",
        },
      });

      // Get the starter plan
      const starterPlan = await tx.plan.findUnique({ where: { slug: "starter" } });
      if (starterPlan) {
        await tx.subscription.create({
          data: {
            workspaceId: workspace.id,
            planId: starterPlan.id,
            status: "TRIALING",
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          },
        });
      }

      return { user, workspace };
    });

    await createSession({
      userId: result.user.id,
      email: result.user.email,
      workspaceId: result.workspace.id,
    });

    return NextResponse.json(
      {
        message: "Account created successfully",
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          workspaceId: result.workspace.id,
          workspaceName: result.workspace.name,
          workspaceSlug: result.workspace.slug,
          memberRole: "OWNER",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[AUTH REGISTER]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
