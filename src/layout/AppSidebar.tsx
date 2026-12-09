"use client";

import Image from "next/image";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  CarFront,
  ChevronDown,
  ClockFading,
  DollarSign,
  FileClock,
  LogOut,
  MoreHorizontal,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "react-toastify";

import {
  canSeeMenu,
  ROLE_PERMISSIONS,
  type SidebarMenuKey,
} from "@/config/rolePermissions";
import { useSidebar } from "@/context/SidebarContext";
import { Link, usePathname } from "@/i18n/navigation";
import { api, BASE_PATH } from "@/lib/api";
import type { PersonRole } from "@/types/personType";
import { cn } from "@/utils";

type NavSubItem = {
  key: SidebarMenuKey;
  path: string;
  pro?: boolean;
  new?: boolean;
  target?: string;
};

type NavItem = {
  key: SidebarMenuKey;
  icon: ReactNode;
  path?: string;
  new?: boolean;
  target?: string;
  subItems?: NavSubItem[];
};

const NAV_ITEMS: NavItem[] = [
  {
    icon: <UserCircle size={19} strokeWidth={1.9} />,
    key: "userProfile",
    path: "/profile",
  },
  {
    icon: <ClockFading size={19} strokeWidth={1.9} />,
    key: "workProfile",
    path: "/work-profile",
  },
  {
    icon: <DollarSign size={19} strokeWidth={1.9} />,
    key: "finProfile",
    subItems: [
      { key: "fin", path: "/fin", pro: false },
      { key: "fin-ot", path: "/fin-ot", pro: false },
    ],
  },
  {
    icon: <UserCircle size={19} strokeWidth={1.9} />,
    key: "carProfile",
    path: "/car-profile",
  },
];

const OTHERS_ITEMS: NavItem[] = [
  {
    icon: <Users size={19} strokeWidth={1.9} />,
    key: "person",
    subItems: [
      { key: "personnel", path: "/personnel", pro: false },
      { key: "position", path: "/position", pro: false },
      { key: "department", path: "/department", pro: false },
      { key: "positionType", path: "/positionType", pro: false },
    ],
  },
  {
    icon: <FileClock size={19} strokeWidth={1.9} />,
    key: "workgroup",
    path: "/workgroup",
  },
  {
    icon: <CarFront size={19} strokeWidth={1.9} />,
    key: "carmanage",
    path: "/cars",
  },
];

function matchPath(currentPathname: string, targetPath: string): boolean {
  if (currentPathname === targetPath) return true;
  if (targetPath === "/" || targetPath === "/cars") return false;
  return currentPathname.startsWith(`${targetPath}/`);
}

function findActiveMenuKey(currentPathname: string): string | null {
  const groups: { type: "main" | "others"; items: NavItem[] }[] = [
    { type: "main", items: NAV_ITEMS },
    { type: "others", items: OTHERS_ITEMS },
  ];

  for (const group of groups) {
    for (const item of group.items) {
      if (item.subItems?.some((sub) => matchPath(currentPathname, sub.path))) {
        return `${group.type}-${item.key}`;
      }
    }
  }
  return null;
}

function filterMenusByRole(items: NavItem[], userRole: PersonRole): NavItem[] {
  return items
    .filter((item) => canSeeMenu(userRole, item.key))
    .map((item) => ({
      ...item,
      subItems: item.subItems?.filter((sub) => canSeeMenu(userRole, sub.key)),
    }))
    .filter((item) => Boolean(item.path) || Boolean(item.subItems?.length));
}

interface AppSidebarProps {
  userRole?: PersonRole;
}

export default function AppSidebar({ userRole = "user" }: AppSidebarProps) {
  const pathname = usePathname();
  const t = useTranslations("sidebar");

  const { isExpanded, isMobileOpen, toggleSidebar, closeMobileSidebar } =
    useSidebar();

  const [toggleState, setToggleState] = useState<{
    path: string;
    key: string | null;
  } | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const routeMatchedKey = findActiveMenuKey(pathname);
  const openSubmenu =
    toggleState && toggleState.path === pathname
      ? toggleState.key
      : routeMatchedKey;

  const isCompact = !isExpanded;

  const isActive = useCallback(
    (path: string): boolean => matchPath(pathname, path),
    [pathname],
  );

  useEffect(() => {
    closeMobileSidebar();
  }, [pathname, closeMobileSidebar]);

  useEffect(() => {
    if (!isMobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMobileSidebar();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isMobileOpen, closeMobileSidebar]);

  const handleToggleSubmenu = (menuKey: string) => {
    if (!isExpanded && window.innerWidth >= 1024) {
      toggleSidebar();
    }

    setToggleState({
      path: pathname,
      key: openSubmenu === menuKey ? null : menuKey,
    });
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;

    try {
      setIsLoggingOut(true);
      await api.post("/auth/signout");

      toast.success("ออกจากระบบสำเร็จ", {
        autoClose: 1200,
      });

      window.location.replace(
        new URL(`${BASE_PATH}/`, window.location.origin).toString(),
      );
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("ไม่สามารถออกจากระบบได้ กรุณาลองใหม่");
      setIsLoggingOut(false);
    }
  };

  const visibleMainItems = filterMenusByRole(NAV_ITEMS, userRole);
  const visibleOthersItems = filterMenusByRole(OTHERS_ITEMS, userRole);
  const currentRoleInfo = ROLE_PERMISSIONS[userRole] ?? ROLE_PERMISSIONS.user;

  const renderMenuItems = (items: NavItem[], menuType: "main" | "others") => (
    <ul className="flex flex-col gap-1.5">
      {items.map((nav) => {
        const menuKey = `${menuType}-${nav.key}`;
        const hasSubmenu = Boolean(nav.subItems?.length);
        const isOpen = openSubmenu === menuKey;

        const isSelected =
          (nav.path ? isActive(nav.path) : false) ||
          Boolean(nav.subItems?.some((sub) => isActive(sub.path)));

        const menuClass = cn(
          "group relative flex min-h-11.5 w-full min-w-0 items-center",
          "gap-3 rounded-xl px-2.5 py-2 text-sm font-semibold",
          "transition-all duration-200",
          "focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none",

          isSelected
            ? "border border-blue-200/80 bg-linear-to-r from-blue-50/95 via-indigo-50/75 to-teal-50/70 text-blue-800 shadow-2xs dark:border-blue-500/25 dark:from-blue-500/15 dark:via-indigo-500/10 dark:to-teal-500/10 dark:text-blue-200"
            : "border border-transparent text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800/70 dark:hover:text-white",

          isCompact
            ? "lg:justify-center lg:gap-0 lg:px-2"
            : "lg:justify-start lg:gap-3",
        );

        const iconWrapperClass = cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-200",
          isSelected
            ? "bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-sm shadow-blue-500/25"
            : "bg-gray-100/90 text-gray-500 group-hover:bg-white group-hover:text-blue-600 group-hover:shadow-2xs dark:bg-gray-800 dark:text-gray-400 dark:group-hover:bg-gray-700 dark:group-hover:text-blue-400",
        );

        return (
          <li key={menuKey} className="min-w-0">
            {hasSubmenu ? (
              <button
                type="button"
                aria-expanded={isOpen}
                title={isCompact ? t(`items.${nav.key}`) : undefined}
                onClick={() => handleToggleSubmenu(menuKey)}
                className={menuClass}
              >
                <span className={iconWrapperClass}>{nav.icon}</span>

                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-left",
                    isCompact && "lg:hidden",
                  )}
                >
                  {t(`items.${nav.key}`)}
                </span>

                <ChevronDown
                  size={16}
                  className={cn(
                    "ml-auto shrink-0 text-gray-400 transition-transform duration-200",
                    isOpen && "rotate-180 text-blue-600 dark:text-blue-400",
                    isCompact && "lg:hidden",
                  )}
                />
              </button>
            ) : nav.path ? (
              <Link
                href={nav.path}
                target={nav.target}
                onClick={closeMobileSidebar}
                aria-current={isSelected ? "page" : undefined}
                title={isCompact ? t(`items.${nav.key}`) : undefined}
                className={menuClass}
              >
                <span className={iconWrapperClass}>{nav.icon}</span>

                <span
                  className={cn("min-w-0 truncate", isCompact && "lg:hidden")}
                >
                  {t(`items.${nav.key}`)}
                </span>
              </Link>
            ) : null}

            {hasSubmenu && (
              <div
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-300 ease-in-out",
                  isCompact && "lg:hidden",
                  isOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0",
                )}
              >
                <div className="min-h-0 overflow-hidden">
                  <ul className="ms-6 mt-1.5 space-y-1 border-s-2 border-blue-100/90 ps-3.5 dark:border-gray-800">
                    {nav.subItems?.map((sub) => {
                      const subActive = isActive(sub.path);
                      return (
                        <li key={sub.key}>
                          <Link
                            href={sub.path}
                            target={sub.target}
                            onClick={closeMobileSidebar}
                            aria-current={subActive ? "page" : undefined}
                            className={cn(
                              "group/sub flex min-h-9.5 items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm transition-all duration-150",
                              subActive
                                ? "bg-linear-to-r from-sky-50 to-teal-50/80 font-bold text-teal-800 shadow-2xs dark:from-sky-500/15 dark:to-teal-500/10 dark:text-teal-300"
                                : "font-medium text-gray-500 hover:bg-gray-100/75 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800/60 dark:hover:text-white",
                            )}
                          >
                            <span
                              className={cn(
                                "h-1.5 w-1.5 shrink-0 rounded-full transition-all duration-200",
                                subActive
                                  ? "scale-125 bg-linear-to-r from-blue-600 to-emerald-500"
                                  : "bg-gray-300 group-hover/sub:bg-blue-400 dark:bg-gray-700",
                              )}
                            />

                            <span className="min-w-0 flex-1 truncate">
                              {t(`items.${sub.key}`)}
                            </span>

                            {sub.new && (
                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                                {t("badges.new")}
                              </span>
                            )}

                            {sub.pro && (
                              <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300">
                                {t("badges.pro")}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  const renderGroup = (
    title: string,
    items: NavItem[],
    type: "main" | "others",
  ) => (
    <section className="mb-6 last:mb-0">
      <div
        className={cn(
          "mb-2.5 flex min-h-6 items-center px-3",
          isCompact ? "lg:justify-center" : "justify-between",
        )}
      >
        <h2
          className={cn(
            "text-[11px] font-bold tracking-widest text-gray-400 uppercase dark:text-gray-500",
            isCompact && "lg:hidden",
          )}
        >
          {title}
        </h2>

        {isCompact && (
          <span className="hidden text-gray-400 lg:block">
            <MoreHorizontal size={18} />
          </span>
        )}
      </div>

      {renderMenuItems(items, type)}
    </section>
  );

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          aria-label="ปิดเมนูด้านข้าง"
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        aria-label="เมนูหลัก"
        className={cn(
          "fixed inset-y-0 left-0 z-50",
          "flex h-dvh flex-col",
          "border-r border-gray-200/90 bg-white/95 backdrop-blur-md",
          "transition-[width,transform] duration-300 ease-in-out",
          "dark:border-gray-800 dark:bg-gray-900/95",
          "w-[min(292px,calc(100vw-24px))]",
          isMobileOpen ? "translate-x-0" : "-translate-x-full",
          "lg:translate-x-0",
          isExpanded ? "lg:w-72.5" : "lg:w-22.5",
        )}
      >
        {/* Top Multi-stop Gradient Accent Line */}
        <div className="h-0.5 w-full shrink-0 bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

        {/* Brand Header */}
        <div className="relative flex h-20 shrink-0 items-center overflow-hidden border-b border-gray-100 bg-linear-to-r from-blue-50/75 via-indigo-50/35 to-teal-50/55 px-3.5 dark:border-gray-800 dark:from-blue-500/10 dark:via-indigo-500/5 dark:to-teal-500/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-teal-400/15 blur-2xl"
          />

          <Link
            href="/profile"
            onClick={closeMobileSidebar}
            className={cn(
              "group relative flex min-w-0 flex-1 items-center gap-3",
              isCompact && "lg:justify-center",
            )}
          >
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl",
                "border border-blue-200/80 bg-white shadow-sm shadow-blue-500/10",
                "transition-transform duration-200 group-hover:scale-105",
                "dark:border-blue-500/25 dark:bg-gray-800",
              )}
            >
              <Image
                src={`${BASE_PATH}/images/logo/logo-icon.svg`}
                alt="Hospital logo"
                width={36}
                height={36}
                className="h-9 w-9 shrink-0 object-contain"
                priority
              />
            </div>

            <div className={cn("min-w-0 flex-1", isCompact && "lg:hidden")}>
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-extrabold tracking-tight text-gray-900 dark:text-white">
                  ระบบบุคลากร รพ.
                </p>
                <span className="inline-flex shrink-0 items-center rounded-md bg-linear-to-r from-teal-600 to-emerald-600 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-white shadow-2xs">
                  YTH
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] font-medium text-gray-500 dark:text-gray-400">
                Yangtalad Hospital HR
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={closeMobileSidebar}
            aria-label="ปิดเมนู"
            className="relative ms-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200/80 bg-white/80 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 lg:hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
          >
            <X size={19} />
          </button>
        </div>

        {/* Scrollable Navigation */}
        <div className="min-h-0 flex-1 scrollbar-thin overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-5">
          <nav>
            {visibleMainItems.length > 0 &&
              renderGroup(t("groups.menu"), visibleMainItems, "main")}

            {visibleOthersItems.length > 0 &&
              renderGroup(t("groups.others"), visibleOthersItems, "others")}
          </nav>
        </div>

        {/* Footer Role Indicator & Sign-Out Button */}
        <div className="shrink-0 space-y-2.5 border-t border-gray-100 bg-linear-to-r from-gray-50/80 via-white to-rose-50/40 p-3 dark:border-gray-800 dark:from-gray-900 dark:via-gray-900 dark:to-rose-950/15">
          {!isCompact && (
            <div className="flex items-center justify-between rounded-xl border border-indigo-100/80 bg-linear-to-r from-blue-50/70 via-indigo-50/50 to-teal-50/60 px-3 py-2 dark:border-indigo-500/20 dark:from-blue-500/10 dark:via-indigo-500/10 dark:to-teal-500/10">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                <ShieldCheck
                  size={14}
                  className="text-indigo-600 dark:text-indigo-400"
                />
                <span>สิทธิ์การใช้งาน</span>
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-indigo-700 uppercase shadow-2xs dark:bg-gray-900 dark:text-indigo-300">
                {currentRoleInfo.labelEn}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={isLoggingOut}
            aria-label="ออกจากระบบ"
            title={isCompact ? "ออกจากระบบ" : undefined}
            className={cn(
              "group flex min-h-11 w-full items-center gap-3 rounded-xl",
              "border border-rose-200/80 bg-linear-to-r from-rose-50 via-red-50/80 to-orange-50/60 px-3 py-2.5",
              "text-sm font-bold text-rose-700 shadow-2xs",
              "transition-all duration-200",
              "hover:border-rose-300 hover:from-rose-600 hover:via-red-600 hover:to-orange-600 hover:text-white hover:shadow-md hover:shadow-rose-500/20",
              "focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-none",
              "active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
              "dark:border-rose-500/25 dark:from-rose-500/15 dark:via-red-500/10 dark:to-orange-500/10",
              "dark:text-rose-300 dark:hover:from-rose-600 dark:hover:via-red-600 dark:hover:to-orange-600 dark:hover:text-white",
              isCompact && "lg:justify-center lg:px-2",
            )}
          >
            <LogOut
              size={19}
              className={cn(
                "shrink-0 transition-transform duration-200",
                !isLoggingOut && "group-hover:-translate-x-0.5",
                isLoggingOut && "animate-pulse",
              )}
            />

            {!isCompact && (
              <>
                <span className="flex-1 text-left">
                  {isLoggingOut ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
                </span>

                {!isLoggingOut && (
                  <ArrowRight
                    size={16}
                    className="opacity-65 transition-transform group-hover:translate-x-1 group-hover:opacity-100"
                  />
                )}
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
