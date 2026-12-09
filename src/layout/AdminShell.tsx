"use client";

import type { ReactNode } from "react";

import { useSidebar } from "@/context/SidebarContext";
import AppFooter from "@/layout/AppFooter";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import type { PersonItem } from "@/types/personType";
import { cn } from "@/utils";

interface AdminShellProps {
  currentUser: PersonItem | null;
  children: ReactNode;
}

export default function AdminShell({
  currentUser,
  children,
}: AdminShellProps) {
  const { isExpanded } = useSidebar();

  // ความกว้างตรงกับ AppSidebar (lg:w-72.5 = 290px, lg:w-22.5 = 90px)
  const mainContentMargin = isExpanded ? "lg:ml-72.5" : "lg:ml-22.5";

  return (
    <div className="min-h-dvh bg-gray-50 dark:bg-gray-950">
      {/* SIDEBAR (กรองเมนูตาม ac_role อัตโนมัติ) */}
      <AppSidebar userRole={currentUser?.ac_role} />

      {/* MAIN LAYOUT */}
      <div
        className={cn(
          "flex min-h-dvh min-w-0 flex-col",
          "transition-[margin] duration-300 ease-in-out",
          mainContentMargin,
        )}
      >
        {/* HEADER */}
        <AppHeader />

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>

        {/* FOOTER - ALWAYS BOTTOM */}
        <AppFooter />
      </div>
    </div>
  );
}
