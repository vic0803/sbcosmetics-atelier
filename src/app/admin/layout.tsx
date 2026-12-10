import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminUser } from "@/lib/admin-auth";

export const metadata: Metadata = {
  title: "Admin — Sophie Bilynska Atelier",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const adminUser = await getAdminUser();

  if (!adminUser) {
    return <AdminLoginClient />;
  }

  return <AdminShell user={adminUser}>{children}</AdminShell>;
}
