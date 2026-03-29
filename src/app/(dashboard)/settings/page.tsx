"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  User,
  Building2,
  CreditCard,
  Check,
  Zap,
  Crown,
  Sparkles,
  Shield,
  Save,
  Camera,
  X,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { workspaceSchema, type WorkspaceInput } from "@/lib/validations";
import { getInitials, formatCurrency, cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { useAuthStore } from "@/store";

type Tab = "profile" | "workspace" | "subscription";

interface Plan {
  id: string;
  name: string;
  price: number;
  interval: string;
  features: string[];
  isPopular?: boolean;
}

const PLAN_ICONS: Record<string, React.ElementType> = {
  Starter: Zap,
  Pro: Crown,
  Business: Sparkles,
};

const CURRENCIES = ["USD", "EUR", "GBP", "UAH", "PLN", "CAD", "AUD"];
const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "America/Chicago",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Europe/Kiev",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Australia/Sydney",
];

export default function SettingsPage() {
  const { user, setUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [workspace, setWorkspace] = useState<WorkspaceInput & { id?: string }>(
    {} as WorkspaceInput,
  );
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<{
    planId: string;
    status: string;
    plan?: Plan;
  } | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user?.avatar ?? null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile form
  const profileForm = useForm({
    defaultValues: { name: user?.name ?? "", email: user?.email ?? "" },
  });

  // Workspace form
  const workspaceForm = useForm<WorkspaceInput>({
    resolver: zodResolver(workspaceSchema),
  });

  useEffect(() => {
    fetch("/api/workspace")
      .then((r) => r.json())
      .then((d) => {
        if (d.data) {
          const ws = d.data;
          setWorkspace(ws);
          workspaceForm.reset({
            name: ws.name ?? "",
            description: ws.description ?? "",
            currency: ws.currency ?? "USD",
            timezone: ws.timezone ?? "UTC",
          });
          if (ws.subscription) {
            setSubscription(ws.subscription);
          }
        }
      });
    fetch("/api/plans")
      .then((r) => r.json())
      .then((d) => setPlans(d.data ?? []));
  }, [workspaceForm]);

  // Update profile when user changes
  useEffect(() => {
    if (user) {
      profileForm.reset({ name: user.name ?? "", email: user.email ?? "" });
      setAvatarPreview(user.avatar ?? null);
    }
  }, [user, profileForm]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "File size must be less than 2MB",
        variant: "destructive",
      });
      return;
    }

    // Check file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Error",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    setAvatarPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleProfileSave = async (data: { name: string; email: string }) => {
    setProfileLoading(true);

    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        avatar: avatarPreview,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      setUser({ ...user!, ...json.user });
      toast({ title: "Profile saved", variant: "success" });
    } else {
      const json = await res.json();
      toast({
        title: "Error",
        description: json.error,
        variant: "destructive",
      });
    }

    setProfileLoading(false);
  };

  const handleWorkspaceSave = async (data: WorkspaceInput) => {
    setWorkspaceLoading(true);
    const res = await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast({ title: "Workspace updated", variant: "success" });
    } else {
      const json = await res.json();
      toast({
        title: "Error",
        description: json.error,
        variant: "destructive",
      });
    }
    setWorkspaceLoading(false);
  };

  const tabs: { id: Tab; label: string; Icon: React.ElementType }[] = [
    { id: "profile", label: "Profile", Icon: User },
    { id: "workspace", label: "Workspace", Icon: Building2 },
    { id: "subscription", label: "Subscription", Icon: CreditCard },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-muted-foreground">
          Manage your account and workspace preferences
        </p>
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 border-b">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
              activeTab === id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Profile tab */}
      {activeTab === "profile" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Profile Information</CardTitle>
              <CardDescription>Update your personal details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="relative group">
                  <Avatar className="size-20">
                    {avatarPreview && <AvatarImage src={avatarPreview} />}
                    <AvatarFallback className="text-xl bg-primary text-primary-foreground">
                      {getInitials(user?.name ?? "U")}
                    </AvatarFallback>
                  </Avatar>
                  {avatarPreview && (
                    <button
                      onClick={handleRemoveAvatar}
                      className="absolute -top-1 -right-1 size-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110"
                      title="Remove avatar"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{user?.name}</p>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                  <Badge variant="outline" className="mt-1 text-xs capitalize">
                    {user?.role?.toLowerCase()}
                  </Badge>
                  <div className="flex items-center gap-2 mt-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="size-3.5 mr-1.5" />
                      {avatarPreview ? "Change Photo" : "Upload Photo"}
                    </Button>
                    {avatarPreview && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleRemoveAvatar}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    JPG, PNG or GIF. Max size 2MB.
                  </p>
                </div>
              </div>

              <form
                onSubmit={profileForm.handleSubmit(handleProfileSave)}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Name</Label>
                    <Input {...profileForm.register("name")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input type="email" {...profileForm.register("email")} />
                  </div>
                </div>
                <Button
                  type="submit"
                  loading={profileLoading}
                  className="w-full sm:w-auto"
                >
                  <Save className="size-4" /> Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Change Password</CardTitle>
              <CardDescription>Keep your account secure</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Current Password</Label>
                <Input type="password" placeholder="••••••••" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>New Password</Label>
                  <Input type="password" placeholder="••••••••" />
                </div>
                <div className="space-y-1.5">
                  <Label>Confirm Password</Label>
                  <Input type="password" placeholder="••••••••" />
                </div>
              </div>
              <Button variant="outline" className="w-full sm:w-auto">
                <Shield className="size-4" /> Update Password
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Workspace tab */}
      {activeTab === "workspace" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Workspace Settings</CardTitle>
              <CardDescription>
                Manage your workspace configuration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={workspaceForm.handleSubmit(handleWorkspaceSave)}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label>Workspace Name *</Label>
                  <Input {...workspaceForm.register("name")} />
                  {workspaceForm.formState.errors.name && (
                    <p className="text-destructive text-xs">
                      {workspaceForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Textarea
                    rows={3}
                    placeholder="What does your workspace do?"
                    {...workspaceForm.register("description")}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Currency</Label>
                    <Select
                      defaultValue={workspace.currency ?? "USD"}
                      onValueChange={(v) =>
                        workspaceForm.setValue("currency", v)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Timezone</Label>
                    <Select
                      defaultValue={workspace.timezone ?? "UTC"}
                      onValueChange={(v) =>
                        workspaceForm.setValue("timezone", v)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIMEZONES.map((tz) => (
                          <SelectItem key={tz} value={tz}>
                            {tz}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button
                  type="submit"
                  loading={workspaceLoading}
                  className="w-full sm:w-auto"
                >
                  <Save className="size-4" /> Save Workspace
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Subscription tab */}
      {activeTab === "subscription" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Current plan */}
          {subscription && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="size-10 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Crown className="size-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Current Plan</p>
                  <p className="font-semibold">
                    {subscription.plan?.name ?? "Plan"}
                  </p>
                </div>
                <Badge className="ml-auto capitalize">
                  {subscription.status.toLowerCase()}
                </Badge>
              </CardContent>
            </Card>
          )}

          {/* Plans grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan, i) => {
              const PlanIcon = PLAN_ICONS[plan.name] ?? Zap;
              const isCurrent = subscription?.planId === plan.id;
              const features: string[] = Array.isArray(plan.features)
                ? plan.features
                : typeof plan.features === "string"
                  ? JSON.parse(plan.features)
                  : [];

              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card
                    className={cn(
                      "relative h-full flex flex-col",
                      plan.name === "Pro" &&
                        "border-primary shadow-md shadow-primary/10",
                      isCurrent && "ring-2 ring-primary",
                    )}
                  >
                    {plan.name === "Pro" && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="bg-primary text-primary-foreground text-xs">
                          Most Popular
                        </Badge>
                      </div>
                    )}
                    <CardHeader className="pb-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center">
                          <PlanIcon className="size-4 text-primary" />
                        </div>
                        <CardTitle className="text-base">{plan.name}</CardTitle>
                      </div>
                      <div className="flex items-end gap-1">
                        <span className="text-3xl font-bold">
                          {formatCurrency(plan.price)}
                        </span>
                        {plan.price > 0 && (
                          <span className="text-sm text-muted-foreground mb-1">
                            / {plan.interval.toLowerCase()}
                          </span>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col gap-4">
                      <ul className="space-y-2.5 flex-1">
                        {features.map((f, fi) => (
                          <li
                            key={fi}
                            className="flex items-start gap-2 text-sm"
                          >
                            <Check className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                      {isCurrent ? (
                        <Button disabled variant="outline" className="w-full">
                          <Check className="size-4" /> Current Plan
                        </Button>
                      ) : (
                        <Button
                          variant={plan.name === "Pro" ? "default" : "outline"}
                          className="w-full"
                          onClick={() =>
                            toast({
                              title: "Upgrade",
                              description: "PayPal integration coming soon!",
                            })
                          }
                        >
                          {plan.price === 0 ? "Downgrade" : "Upgrade"}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* PayPal note */}
          <Card className="bg-muted/40">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">
                Payments are securely processed via <strong>PayPal</strong>.
                Upgrade or downgrade anytime — changes take effect immediately.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
