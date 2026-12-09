import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import AdminShell from "@/layout/AdminShell";
import { getCurrentUserProfile } from "@/lib/current-user";

interface AdminLayoutProps {
  children: ReactNode;
  params: Promise<{
    locale: string;
  }>;
}

export default async function AdminLayout({
  children,
  params,
}: AdminLayoutProps) {
  const { locale } = await params;
  const currentUser = await getCurrentUserProfile();

  // ป้องกันอีกชั้นกรณีไม่พบข้อมูลผู้ใช้หรือบัญชีถูกระงับการใช้งาน
  if (!currentUser || currentUser.ac_active !== 1) {
    redirect(`/${locale}`);
  }

  return <AdminShell currentUser={currentUser}>{children}</AdminShell>;
}
