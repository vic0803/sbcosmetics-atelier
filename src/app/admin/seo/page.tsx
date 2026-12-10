import { AdminSeoClient } from "@/components/admin/AdminSeoClient";
import { CONTENT_ROLES, requireAdminPage } from "@/lib/admin-auth";
import { getSiteSeoConfig } from "@/lib/seo-config";

export const dynamic = "force-dynamic";

export default async function AdminSeoPage() {
  const admin = await requireAdminPage(CONTENT_ROLES);
  if (!admin) return null;

  const config = await getSiteSeoConfig();
  return <AdminSeoClient initialConfig={config} />;
}
