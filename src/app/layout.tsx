import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "ClientFlow — CRM & Booking SaaS",
    template: "%s | ClientFlow",
  },
  description:
    "ClientFlow is a modern CRM, booking, and finance SaaS platform for freelancers and small businesses.",
  keywords: ["CRM", "booking", "finance", "saas", "freelancer", "small business"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
      </head>
      <body className={inter.className}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
