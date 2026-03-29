import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Plans
  const starterPlan = await prisma.plan.upsert({
    where: { slug: "starter" },
    update: {},
    create: {
      name: "Starter",
      slug: "starter",
      description: "Perfect for freelancers just getting started",
      price: 0,
      interval: "MONTHLY",
      features: [
        "Up to 10 clients",
        "Basic appointments",
        "Simple finances",
        "1 workspace member",
      ],
      maxClients: 10,
      maxMembers: 1,
      isPopular: false,
    },
  });

  const proPlan = await prisma.plan.upsert({
    where: { slug: "pro" },
    update: {},
    create: {
      name: "Pro",
      slug: "pro",
      description: "For growing businesses and teams",
      price: 29,
      interval: "MONTHLY",
      features: [
        "Unlimited clients",
        "Advanced appointments",
        "Full finance suite",
        "Up to 5 workspace members",
        "Analytics & reports",
        "Priority support",
      ],
      maxClients: -1,
      maxMembers: 5,
      isPopular: true,
    },
  });

  const businessPlan = await prisma.plan.upsert({
    where: { slug: "business" },
    update: {},
    create: {
      name: "Business",
      slug: "business",
      description: "For established businesses with full needs",
      price: 79,
      interval: "MONTHLY",
      features: [
        "Everything in Pro",
        "Unlimited workspace members",
        "Custom integrations",
        "White-label option",
        "Dedicated support",
        "SLA guarantee",
      ],
      maxClients: -1,
      maxMembers: -1,
      isPopular: false,
    },
  });

  // Demo user
  const hashedPassword = await bcrypt.hash("Demo1234!", 12);

  const demoUser = await prisma.user.upsert({
    where: { email: "demo@clientflow.app" },
    update: {},
    create: {
      email: "demo@clientflow.app",
      name: "Alex Johnson",
      password: hashedPassword,
      role: "ADMIN",
      emailVerified: true,
    },
  });

  // Demo workspace
  const workspace = await prisma.workspace.upsert({
    where: { slug: "alex-studio" },
    update: {},
    create: {
      name: "Alex Studio",
      slug: "alex-studio",
      description: "My freelance design studio",
      currency: "USD",
      timezone: "America/New_York",
    },
  });

  // Workspace member
  await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: demoUser.id,
        workspaceId: workspace.id,
      },
    },
    update: {},
    create: {
      userId: demoUser.id,
      workspaceId: workspace.id,
      role: "OWNER",
    },
  });

  // Subscription
  await prisma.subscription.upsert({
    where: { workspaceId: workspace.id },
    update: {},
    create: {
      workspaceId: workspace.id,
      planId: proPlan.id,
      status: "TRIALING",
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  // Categories
  const incomeCategories = await Promise.all([
    prisma.category.upsert({
      where: {
        workspaceId_name_type: {
          workspaceId: workspace.id,
          name: "Design Services",
          type: "INCOME",
        },
      },
      update: {},
      create: {
        workspaceId: workspace.id,
        name: "Design Services",
        color: "#6366f1",
        icon: "palette",
        type: "INCOME",
      },
    }),
    prisma.category.upsert({
      where: {
        workspaceId_name_type: {
          workspaceId: workspace.id,
          name: "Consulting",
          type: "INCOME",
        },
      },
      update: {},
      create: {
        workspaceId: workspace.id,
        name: "Consulting",
        color: "#22c55e",
        icon: "briefcase",
        type: "INCOME",
      },
    }),
    prisma.category.upsert({
      where: {
        workspaceId_name_type: {
          workspaceId: workspace.id,
          name: "Development",
          type: "INCOME",
        },
      },
      update: {},
      create: {
        workspaceId: workspace.id,
        name: "Development",
        color: "#3b82f6",
        icon: "code",
        type: "INCOME",
      },
    }),
  ]);

  const expenseCategories = await Promise.all([
    prisma.category.upsert({
      where: {
        workspaceId_name_type: {
          workspaceId: workspace.id,
          name: "Software & Tools",
          type: "EXPENSE",
        },
      },
      update: {},
      create: {
        workspaceId: workspace.id,
        name: "Software & Tools",
        color: "#f59e0b",
        icon: "tool",
        type: "EXPENSE",
      },
    }),
    prisma.category.upsert({
      where: {
        workspaceId_name_type: {
          workspaceId: workspace.id,
          name: "Marketing",
          type: "EXPENSE",
        },
      },
      update: {},
      create: {
        workspaceId: workspace.id,
        name: "Marketing",
        color: "#ef4444",
        icon: "megaphone",
        type: "EXPENSE",
      },
    }),
  ]);

  // Clients
  const clients = await Promise.all([
    prisma.client.create({
      data: {
        workspaceId: workspace.id,
        name: "Sarah Mitchell",
        email: "sarah@techcorp.com",
        phone: "+1 (555) 123-4567",
        company: "TechCorp Inc.",
        city: "New York",
        country: "USA",
        status: "VIP",
        totalSpent: 15400,
        tags: ["vip", "long-term"],
        notes: "Key stakeholder, prefers morning meetings.",
      },
    }),
    prisma.client.create({
      data: {
        workspaceId: workspace.id,
        name: "Marcus Webb",
        email: "marcus@startuplab.io",
        phone: "+1 (555) 234-5678",
        company: "StartupLab",
        city: "San Francisco",
        country: "USA",
        status: "ACTIVE",
        totalSpent: 8200,
        tags: ["startup", "branding"],
      },
    }),
    prisma.client.create({
      data: {
        workspaceId: workspace.id,
        name: "Emma Rodriguez",
        email: "emma@boutique.co",
        phone: "+1 (555) 345-6789",
        company: "Boutique Co.",
        city: "Miami",
        country: "USA",
        status: "ACTIVE",
        totalSpent: 5600,
        tags: ["retail", "e-commerce"],
      },
    }),
    prisma.client.create({
      data: {
        workspaceId: workspace.id,
        name: "James Patterson",
        email: "james@mediagroup.com",
        phone: "+1 (555) 456-7890",
        company: "Media Group",
        city: "Los Angeles",
        country: "USA",
        status: "LEAD",
        totalSpent: 0,
        tags: ["media", "potential"],
      },
    }),
    prisma.client.create({
      data: {
        workspaceId: workspace.id,
        name: "Olivia Chen",
        email: "olivia@designhub.com",
        phone: "+1 (555) 567-8901",
        company: "DesignHub",
        city: "Seattle",
        country: "USA",
        status: "ACTIVE",
        totalSpent: 3800,
        tags: ["design", "agency"],
      },
    }),
  ]);

  // Appointments (next 30 days)
  const now = new Date();
  await Promise.all([
    prisma.appointment.create({
      data: {
        workspaceId: workspace.id,
        clientId: clients[0].id,
        title: "Brand Identity Review",
        description: "Monthly brand consistency check",
        startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0),
        endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 30),
        status: "CONFIRMED",
        price: 250,
        color: "#6366f1",
      },
    }),
    prisma.appointment.create({
      data: {
        workspaceId: workspace.id,
        clientId: clients[1].id,
        title: "Logo Design Consultation",
        startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 0),
        endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 0),
        status: "PENDING",
        price: 150,
        color: "#22c55e",
      },
    }),
    prisma.appointment.create({
      data: {
        workspaceId: workspace.id,
        clientId: clients[2].id,
        title: "Website Redesign Kickoff",
        startTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
        status: "CONFIRMED",
        price: 500,
        color: "#3b82f6",
      },
    }),
    prisma.appointment.create({
      data: {
        workspaceId: workspace.id,
        clientId: clients[3].id,
        title: "Discovery Call",
        startTime: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
        status: "PENDING",
        price: 0,
        color: "#f59e0b",
      },
    }),
  ]);

  // Transactions (last 6 months)
  const transactions = [];
  for (let i = 5; i >= 0; i--) {
    const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
    // Income
    transactions.push(
      prisma.transaction.create({
        data: {
          workspaceId: workspace.id,
          clientId: clients[0].id,
          categoryId: incomeCategories[0].id,
          title: "Design retainer - TechCorp",
          amount: 2500 + Math.random() * 500,
          type: "INCOME",
          date: new Date(month.getFullYear(), month.getMonth(), 5),
          paymentMethod: "PayPal",
        },
      }),
      prisma.transaction.create({
        data: {
          workspaceId: workspace.id,
          clientId: clients[1].id,
          categoryId: incomeCategories[2].id,
          title: "Web development - StartupLab",
          amount: 1800 + Math.random() * 800,
          type: "INCOME",
          date: new Date(month.getFullYear(), month.getMonth(), 12),
          paymentMethod: "Bank Transfer",
        },
      }),
      prisma.transaction.create({
        data: {
          workspaceId: workspace.id,
          clientId: clients[2].id,
          categoryId: incomeCategories[1].id,
          title: "Strategy consulting",
          amount: 1200 + Math.random() * 300,
          type: "INCOME",
          date: new Date(month.getFullYear(), month.getMonth(), 20),
          paymentMethod: "PayPal",
        },
      }),
      // Expenses
      prisma.transaction.create({
        data: {
          workspaceId: workspace.id,
          categoryId: expenseCategories[0].id,
          title: "Adobe Creative Cloud",
          amount: 54.99,
          type: "EXPENSE",
          date: new Date(month.getFullYear(), month.getMonth(), 1),
          paymentMethod: "Credit Card",
        },
      }),
      prisma.transaction.create({
        data: {
          workspaceId: workspace.id,
          categoryId: expenseCategories[1].id,
          title: "LinkedIn Ads",
          amount: 150 + Math.random() * 100,
          type: "EXPENSE",
          date: new Date(month.getFullYear(), month.getMonth(), 15),
          paymentMethod: "Credit Card",
        },
      })
    );
  }
  await Promise.all(transactions);

  // Tasks
  await Promise.all([
    prisma.task.create({
      data: {
        workspaceId: workspace.id,
        creatorId: demoUser.id,
        assigneeId: demoUser.id,
        clientId: clients[0].id,
        title: "Finalize brand guidelines document",
        description: "Complete the brand style guide with typography and color palette",
        status: "IN_PROGRESS",
        priority: "HIGH",
        dueDate: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
        tags: ["design", "branding"],
      },
    }),
    prisma.task.create({
      data: {
        workspaceId: workspace.id,
        creatorId: demoUser.id,
        assigneeId: demoUser.id,
        clientId: clients[1].id,
        title: "Create logo variations",
        description: "Prepare 3 logo concepts for client review",
        status: "TODO",
        priority: "HIGH",
        dueDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
        tags: ["logo", "design"],
      },
    }),
    prisma.task.create({
      data: {
        workspaceId: workspace.id,
        creatorId: demoUser.id,
        assigneeId: demoUser.id,
        title: "Update portfolio website",
        description: "Add recent projects to showcase",
        status: "TODO",
        priority: "MEDIUM",
        dueDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        tags: ["portfolio"],
      },
    }),
    prisma.task.create({
      data: {
        workspaceId: workspace.id,
        creatorId: demoUser.id,
        assigneeId: demoUser.id,
        clientId: clients[2].id,
        title: "Send invoice for June work",
        description: "Generate and send invoice for boutique project",
        status: "DONE",
        priority: "URGENT",
        completedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
        tags: ["finance", "invoice"],
      },
    }),
    prisma.task.create({
      data: {
        workspaceId: workspace.id,
        creatorId: demoUser.id,
        assigneeId: demoUser.id,
        title: "Schedule Q4 client reviews",
        description: "Set up quarterly review meetings with all active clients",
        status: "TODO",
        priority: "LOW",
        dueDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
        tags: ["planning"],
      },
    }),
  ]);

  console.log("✅ Seed completed successfully!");
  console.log("\n📧 Demo credentials:");
  console.log("   Email: demo@clientflow.app");
  console.log("   Password: Demo1234!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
