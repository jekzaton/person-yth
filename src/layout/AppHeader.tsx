"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  Building2,
  EllipsisVertical,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import NotificationDropdown from "@/components/header/NotificationDropdown";
import UserDropdown from "@/components/header/UserDropdown";
import { useSidebar } from "@/context/SidebarContext";
import { Link } from "@/i18n/navigation";
import { BASE_PATH } from "@/lib/api";
import { cn } from "@/utils";

export default function AppHeader() {
  const t = useTranslations("header");
  const [isApplicationMenuOpen, setApplicationMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const { isExpanded, isMobileOpen, toggleSidebar, toggleMobileSidebar } =
    useSidebar();

  const handleToggleSidebar = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      toggleSidebar();
    } else {
      toggleMobileSidebar();
    }
  };

  useEffect(() => {
    if (!isApplicationMenuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setApplicationMenuOpen(false);
      }
    };

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setApplicationMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isApplicationMenuOpen]);

  return (
    <header
      ref={headerRef}
      className={cn(
        "sticky top-0 z-30 flex w-full flex-col",
        "border-b border-gray-200/80 bg-white/90 backdrop-blur-md",
        "transition-colors duration-200",
        "dark:border-gray-800/90 dark:bg-gray-900/90",
      )}
    >
      {/* Top Multi-stop Gradient Accent Line */}
      <div className="h-0.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

      <div className="flex w-full min-w-0 flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:px-6">
        {/* ======================================================
            LEFT BAR: SIDEBAR TOGGLE, BRAND & MOBILE MENU TRIGGER
        ====================================================== */}
        <div
          className={cn(
            "flex w-full min-w-0 items-center justify-between gap-3",
            "px-3 py-3",
            "lg:w-auto lg:flex-1 lg:justify-start lg:px-0 lg:py-3.5",
          )}
        >
          <div className="flex min-w-0 items-center gap-3.5">
            {/* Sidebar Toggle Button */}
            <button
              type="button"
              onClick={handleToggleSidebar}
              aria-label={t("toggleSidebar")}
              aria-expanded={isMobileOpen}
              className={cn(
                "group flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                "border border-gray-200/90 bg-linear-to-b from-white to-gray-50/80",
                "text-gray-600 shadow-2xs transition-all duration-200",
                "hover:border-blue-300 hover:from-blue-50/60 hover:to-indigo-50/60 hover:text-blue-600",
                "focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none",
                "lg:h-11 lg:w-11",
                "dark:border-gray-700/80 dark:from-gray-800 dark:to-gray-800/70",
                "dark:text-gray-300 dark:hover:border-blue-500/40 dark:hover:text-blue-400",
              )}
            >
              {/* Mobile / Tablet */}
              <span className="lg:hidden">
                {isMobileOpen ? <X size={21} /> : <Menu size={21} />}
              </span>

              {/* Desktop */}
              <span className="hidden lg:flex">
                {isExpanded ? (
                  <PanelLeftClose
                    size={21}
                    className="transition-transform group-hover:-translate-x-0.5"
                  />
                ) : (
                  <PanelLeftOpen
                    size={21}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                )}
              </span>
            </button>

            {/* Desktop System Title Badge */}
            <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-xs shadow-blue-500/20">
                <Building2 size={18} />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold tracking-tight text-gray-900 dark:text-white">
                    ระบบสารสนเทศบุคลากร
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-linear-to-r from-teal-50 to-emerald-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-700 dark:border-emerald-500/25 dark:from-teal-500/15 dark:to-emerald-500/15 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    YTH
                  </span>
                </div>
                <p className="truncate text-[11px] font-medium text-gray-500 dark:text-gray-400">
                  โรงพยาบาลยางตลาด · Yangtalad Hospital
                </p>
              </div>
            </div>
          </div>

          {/* Mobile / Tablet Center Logo */}
          <Link
            href="/"
            className="flex shrink-0 items-center transition-opacity hover:opacity-90 lg:hidden"
          >
            <Image
              width={148}
              height={32}
              priority
              className="dark:hidden"
              src={`${BASE_PATH}/images/logo/logo.svg`}
              alt="โรงพยาบาลยางตลาด"
            />
            <Image
              width={148}
              height={32}
              priority
              className="hidden dark:block"
              src={`${BASE_PATH}/images/logo/logo-dark.svg`}
              alt="โรงพยาบาลยางตลาด"
            />
          </Link>

          {/* Mobile User Controls Toggle */}
          <button
            type="button"
            onClick={() => setApplicationMenuOpen((prev) => !prev)}
            aria-label={
              isApplicationMenuOpen ? "ปิดเมนูผู้ใช้" : "เปิดเมนูผู้ใช้"
            }
            aria-expanded={isApplicationMenuOpen}
            aria-controls="header-user-menu"
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              "border border-transparent text-gray-600 transition-colors",
              "hover:border-gray-200 hover:bg-gray-100/80 lg:hidden",
              "dark:text-gray-300 dark:hover:border-gray-700 dark:hover:bg-gray-800",
              isApplicationMenuOpen &&
                "border-blue-200 bg-blue-50/70 text-blue-600 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400",
            )}
          >
            {isApplicationMenuOpen ? (
              <X size={21} />
            ) : (
              <EllipsisVertical size={22} strokeWidth={2.2} />
            )}
          </button>
        </div>

        {/* ======================================================
            RIGHT BAR: THEME, NOTIFICATIONS & USER DROPDOWN
        ====================================================== */}
        <div
          id="header-user-menu"
          className={cn(
            // Mobile / Tablet: Floating Dropdown Panel
            "absolute inset-x-0 top-full z-40",
            "items-center justify-end gap-3",
            "border-b border-gray-200/90 bg-white/95 px-4 py-3.5 backdrop-blur-md",
            "shadow-xl shadow-slate-900/10",
            "dark:border-gray-800 dark:bg-gray-900/95",

            // Desktop: Inline Right Controls
            "lg:static lg:ml-auto lg:flex lg:w-auto lg:shrink-0",
            "lg:items-center lg:justify-end",
            "lg:border-0 lg:bg-transparent lg:px-0 lg:py-0",
            "lg:shadow-none lg:backdrop-blur-none",

            // Toggle Visibility on Mobile
            isApplicationMenuOpen ? "flex" : "hidden",
          )}
        >
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end sm:gap-3.5">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <ThemeToggleButton />
              {/* <NotificationDropdown /> */}
            </div>

            <div className="hidden h-6 w-px bg-gray-200 sm:block dark:bg-gray-800" />

            <UserDropdown />
          </div>
        </div>
      </div>
    </header>
  );
}
