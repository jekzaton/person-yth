"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  ChevronRight,
  Globe,
  LoaderCircle,
  LogOut,
  ShieldCheck,
  UserCog,
  UserRound,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "react-toastify";

import { useClickOutside } from "@/hooks/useClickOutside";
import { getLanguage, languages } from "@/i18n/languages";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { api, ApiError, BASE_PATH } from "@/lib/api";
import type { PersonItem, PersonRole } from "@/types/personType";
import { cn } from "@/utils";
import { getProfileImageUrl } from "@/utils/getProfile";

import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";

const ROLE_CONFIG: Record<
  PersonRole,
  {
    labelTh: string;
    labelEn: string;
    badgeClass: string;
  }
> = {
  admin: {
    labelTh: "ผู้ดูแลระบบ",
    labelEn: "ADMIN",
    badgeClass:
      "border-indigo-200/90 bg-linear-to-r from-indigo-50 to-violet-50 text-indigo-700 dark:border-indigo-500/30 dark:from-indigo-500/15 dark:to-violet-500/15 dark:text-indigo-300",
  },
  member: {
    labelTh: "สมาชิก",
    labelEn: "MEMBER",
    badgeClass:
      "border-teal-200/90 bg-linear-to-r from-sky-50 to-teal-50 text-teal-700 dark:border-teal-500/30 dark:from-sky-500/15 dark:to-teal-500/15 dark:text-teal-300",
  },
  user: {
    labelTh: "ผู้ใช้งาน",
    labelEn: "USER",
    badgeClass:
      "border-blue-200/90 bg-blue-50/80 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300",
  },
};

function getFullName(user: PersonItem | null): string {
  if (!user) return "กำลังโหลดข้อมูล...";
  const fullName = [user.ac_pname, user.ac_fname, user.ac_lname]
    .filter(Boolean)
    .join(" ");
  return fullName || user.ac_username || "ผู้ใช้งานระบบ";
}

function getCompactFullName(user: PersonItem | null): string {
  if (!user) return "ผู้ใช้งานระบบ";
  const name = [user.ac_fname, user.ac_lname].filter(Boolean).join(" ");
  return name || user.ac_username || "ผู้ใช้งานระบบ";
}

function AvatarBadge({
  src,
  alt,
  sizeClass = "h-10 w-10",
  iconSize = 18,
}: {
  src: string | null;
  alt: string;
  sizeClass?: string;
  iconSize?: number;
}) {
  const [hasError, setHasError] = useState(false);
  const showImage = Boolean(src) && !hasError;

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        "bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white",
        "ring-2 ring-blue-500/25 dark:ring-blue-400/25",
        sizeClass,
      )}
    >
      {showImage ? (
        <Image
          src={src!}
          alt={alt}
          fill
          sizes="48px"
          unoptimized
          className="object-cover"
          onError={() => setHasError(true)}
        />
      ) : (
        <UserRound size={iconSize} strokeWidth={2} />
      )}
    </span>
  );
}

interface UserDropdownProps {
  initialUser?: PersonItem | null;
}

export default function UserDropdown({ initialUser = null }: UserDropdownProps) {
  const t = useTranslations("userDropdown");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<PersonItem | null>(initialUser);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubDropdownOpen, setIsSubDropdownOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const subDropdownRef = useRef<HTMLLIElement>(null);

  const currentLang = getLanguage(locale);
  const CurrentFlagIcon = currentLang.FlagIcon;

  useClickOutside(subDropdownRef, () => {
    setIsSubDropdownOpen(false);
  });

  useEffect(() => {
    if (initialUser) return;

    const controller = new AbortController();

    async function loadUser() {
      try {
        const result = await api.get<PersonItem>("/auth/profile", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!controller.signal.aborted && result.data) {
          setUser(result.data);
        }
      } catch {
        // ข้ามการแจ้งเตือนหากเซสชันยังไม่พร้อม
      }
    }

    void loadUser();
    return () => controller.abort();
  }, [initialUser]);

  const toggleDropdown = () => {
    setIsOpen((prev) => {
      if (prev) setIsSubDropdownOpen(false);
      return !prev;
    });
  };

  const closeDropdown = () => {
    setIsOpen(false);
    setIsSubDropdownOpen(false);
  };

  const handleSelectLanguage = (id: Locale) => {
    router.replace(pathname, { locale: id });
    setIsSubDropdownOpen(false);
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      const result = await api.post("/auth/signout");

      if (result.success) {
        window.location.replace(
          new URL(`${BASE_PATH}/`, window.location.origin).toString(),
        );
        return;
      }

      throw new Error(result.message || "ไม่สามารถออกจากระบบได้");
    } catch (error) {
      setIsSigningOut(false);
      toast.error(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "ไม่สามารถออกจากระบบได้",
      );
    }
  };

  const avatarUrl = getProfileImageUrl(user?.img_profile);
  const fullName = getFullName(user);
  const compactName = getCompactFullName(user);
  const positionTitle =
    user?.ps_name?.trim() || user?.dep_name?.trim() || "บุคลากรโรงพยาบาลยางตลาด";
  const roleInfo = user ? ROLE_CONFIG[user.ac_role] : ROLE_CONFIG.user;

  return (
    <div className="relative">
      {/* ======================================================
          TRIGGER BUTTON (แสดงรูป + ชื่อ-สกุล + ตำแหน่ง + ac_role)
      ====================================================== */}
      <button
        type="button"
        onClick={toggleDropdown}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={cn(
          "dropdown-toggle group flex items-center gap-3 rounded-2xl border border-transparent py-1.5 pr-3 pl-1.5",
          "transition-all duration-200",
          "hover:border-blue-200/80 hover:bg-linear-to-r hover:from-blue-50/70 hover:to-teal-50/50",
          "dark:hover:border-gray-800 dark:hover:bg-gray-800/70",
          isOpen &&
            "border-blue-200 bg-linear-to-r from-blue-50/80 to-indigo-50/60 shadow-2xs dark:border-blue-500/25 dark:from-blue-500/15 dark:to-indigo-500/10",
        )}
      >
        <div className="relative">
          <AvatarBadge
            key={avatarUrl ?? "trigger-avatar"}
            src={avatarUrl}
            alt={fullName}
            sizeClass="h-10 w-10"
            iconSize={18}
          />
          <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-gray-900" />
        </div>

        <div className="hidden min-w-0 text-left sm:block">
          <div className="flex items-center gap-1.5">
            <span className="block max-w-40 truncate text-xs font-bold text-gray-900 lg:max-w-48 dark:text-white">
              {compactName}
            </span>

            {user && (
              <span
                className={cn(
                  "inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.2 text-[9px] font-extrabold tracking-wider uppercase",
                  roleInfo.badgeClass,
                )}
              >
                {roleInfo.labelEn}
              </span>
            )}
          </div>

          <span className="mt-0.5 block max-w-48 truncate text-[11px] font-medium text-gray-500 lg:max-w-56 dark:text-gray-400">
            {positionTitle}
          </span>
        </div>

        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-gray-400 transition-transform duration-200 group-hover:text-blue-600 dark:text-gray-500",
            isOpen && "rotate-180 text-blue-600 dark:text-blue-400",
          )}
        />
      </button>

      {/* ======================================================
          DROPDOWN PANEL
      ====================================================== */}
      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="shadow-theme-lg dark:bg-gray-dark absolute mt-3 flex w-80 flex-col overflow-hidden rounded-3xl border border-gray-200/90 bg-white p-0 ltr:right-0 rtl:right-auto rtl:left-0 dark:border-gray-800"
      >
        {/* Top Multi-stop Gradient Accent */}
        <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

        {/* User Profile Header Card */}
        <div className="border-b border-gray-100 bg-linear-to-br from-blue-50/85 via-indigo-50/45 to-teal-50/55 p-4 dark:border-gray-800 dark:from-blue-500/10 dark:via-indigo-500/5 dark:to-teal-500/10">
          <div className="flex items-start gap-3">
            <AvatarBadge
              key={avatarUrl ?? "menu-avatar"}
              src={avatarUrl}
              alt={fullName}
              sizeClass="h-12 w-12"
              iconSize={22}
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-gray-900 dark:text-white">
                {fullName}
              </p>

              {/* ตำแหน่ง (Position) */}
              <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <BriefcaseBusiness size={13} className="shrink-0" />
                <span className="truncate">
                  {user?.ps_name?.trim() || "ยังไม่ระบุตำแหน่ง"}
                </span>
              </div>

              {/* สิทธิ์การใช้งาน (ac_role) */}
              {user && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-2xs",
                      roleInfo.badgeClass,
                    )}
                  >
                    <ShieldCheck size={11} />
                    <span>
                      {roleInfo.labelTh} ({roleInfo.labelEn})
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* หน่วยงาน (Department) */}
          {user?.dep_name?.trim() && (
            <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-teal-200/70 bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-teal-800 shadow-2xs dark:border-teal-500/20 dark:bg-gray-900/85 dark:text-teal-300">
              <Building2
                size={13}
                className="shrink-0 text-teal-600 dark:text-teal-400"
              />
              <span className="truncate">{user.dep_name.trim()}</span>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <div className="p-2">
          <ul className="flex flex-col gap-1 border-b border-gray-100 pb-2 dark:border-gray-800">
            <li>
              <DropdownItem
                onItemClick={closeDropdown}
                tag="a"
                href="/profile"
                className="group flex items-center gap-3 rounded-xl px-3! py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-blue-50/70 hover:text-blue-700 dark:text-gray-300 dark:hover:bg-blue-500/10 dark:hover:text-blue-300"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white dark:bg-blue-500/15 dark:text-blue-400">
                  <UserCog size={16} />
                </span>
                <span className="flex-1">แก้ไขโปรไฟล์</span>
                <ChevronRight
                  size={15}
                  className="text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600"
                />
              </DropdownItem>
            </li>

            {/* Language Sub-dropdown */}
            {/* <li className="relative" ref={subDropdownRef}>
              <button
                type="button"
                onClick={() => setIsSubDropdownOpen((prev) => !prev)}
                className={cn(
                  "group flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                  isSubDropdownOpen
                    ? "bg-indigo-50/80 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "text-gray-700 hover:bg-gray-100/80 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white",
                )}
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                    <Globe size={16} />
                  </span>
                  <span>{t("language")}</span>
                </span>

                <span className="flex items-center gap-1.5 rounded-lg border border-gray-200/90 bg-gray-50 px-2 py-1 text-xs font-bold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                  <span>{currentLang.shortName}</span>
                  <CurrentFlagIcon className="size-3.5 shrink-0 overflow-hidden rounded-full" />
                </span>
              </button>

              {isSubDropdownOpen && (
                <div className="shadow-theme-lg dark:bg-gray-dark absolute top-12 z-50 w-56 rounded-2xl border border-gray-200 bg-white p-1.5 md:top-0 ltr:left-0 ltr:md:right-[calc(100%+10px)] ltr:md:left-auto rtl:right-0 rtl:md:right-auto rtl:md:left-[calc(100%+10px)] dark:border-gray-800">
                  <ul className="flex flex-col gap-1">
                    {languages.map((language) => {
                      const isSelected = locale === language.id;
                      const FlagIcon = language.FlagIcon;

                      return (
                        <li key={language.id}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectLanguage(language.id);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs font-semibold transition-colors",
                              isSelected
                                ? "bg-linear-to-r from-blue-50 to-indigo-50 text-blue-700 dark:from-blue-500/15 dark:to-indigo-500/15 dark:text-blue-300"
                                : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5",
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "size-1.5 shrink-0 rounded-full transition-opacity",
                                  isSelected
                                    ? "bg-blue-600 opacity-100 dark:bg-blue-400"
                                    : "opacity-0",
                                )}
                              />
                              <FlagIcon className="size-4 shrink-0 overflow-hidden rounded-full" />
                              <span className="truncate">{language.name}</span>
                            </span>

                            {language.badge && (
                              <span className="bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-warning-400 rounded px-1.5 py-0.5 text-[10px] font-bold">
                                {language.badge}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </li> */}
          </ul>

          {/* Sign Out Action */}
          <div className="pt-2">
            <button
              type="button"
              disabled={isSigningOut}
              onClick={() => void handleSignOut()}
              className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left transition-all duration-200 hover:border-rose-200/80 hover:bg-linear-to-r hover:from-rose-50 hover:to-red-50/70 active:scale-[0.98] disabled:opacity-60 dark:hover:border-rose-500/25 dark:hover:from-rose-500/15 dark:hover:to-red-500/10"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 transition-colors group-hover:bg-rose-600 group-hover:text-white dark:bg-rose-500/15 dark:text-rose-400">
                {isSigningOut ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <LogOut size={16} strokeWidth={2} />
                )}
              </span>

              <span className="flex-1 text-sm font-semibold text-gray-800 group-hover:text-rose-700 dark:text-gray-200 dark:group-hover:text-rose-300">
                {isSigningOut ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
              </span>

              <ChevronRight
                size={15}
                className="text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-rose-500"
              />
            </button>
          </div>
        </div>
      </Dropdown>
    </div>
  );
}
