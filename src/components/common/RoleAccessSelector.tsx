"use client";

import {
  CheckCircle2,
  Eye,
  EyeOff,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserRound,
} from "lucide-react";

import {
  ALL_ROLES,
  ROLE_PERMISSIONS,
  type SidebarMenuKey,
} from "@/config/rolePermissions";
import type { PersonRole } from "@/types/personType";

const MENU_DISPLAY_LABELS: { key: SidebarMenuKey; label: string; group: string }[] = [
  { key: "userProfile", label: "ข้อมูลส่วนตัว (Profile)", group: "เมนูหลัก" },
  { key: "dashboard", label: "แดชบอร์ดภาพรวม (Dashboard)", group: "เมนูหลัก" },
  { key: "personnel", label: "จัดการข้อมูลบุคลากร", group: "การจัดการบุคลากร" },
  { key: "department", label: "จัดการหน่วยงาน / แผนก", group: "การจัดการบุคลากร" },
  { key: "position", label: "จัดการตำแหน่ง", group: "การจัดการบุคลากร" },
  { key: "positionType", label: "จัดการประเภทตำแหน่ง", group: "การจัดการบุคลากร" },
  { key: "cars", label: "จัดการข้อมูลรถ", group: "ระบบยานพาหนะ" },
  { key: "carType", label: "จัดการประเภทรถ", group: "ระบบยานพาหนะ" },
  { key: "carbrand", label: "จัดการยี่ห้อรถ", group: "ระบบยานพาหนะ" },
];

const ROLE_VISUALS: Record<
  PersonRole,
  {
    icon: typeof ShieldCheck;
    activeBorder: string;
    activeBg: string;
    iconBg: string;
    badge: string;
  }
> = {
  admin: {
    icon: ShieldAlert,
    activeBorder: "border-indigo-500 ring-4 ring-indigo-500/15",
    activeBg:
      "bg-linear-to-br from-indigo-50/90 via-violet-50/50 to-white dark:from-indigo-500/15 dark:via-violet-500/10 dark:to-gray-900",
    iconBg: "bg-linear-to-br from-indigo-600 to-violet-600 text-white",
    badge:
      "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
  },
  member: {
    icon: UserCheck,
    activeBorder: "border-teal-500 ring-4 ring-teal-500/15",
    activeBg:
      "bg-linear-to-br from-sky-50/90 via-teal-50/50 to-white dark:from-sky-500/15 dark:via-teal-500/10 dark:to-gray-900",
    iconBg: "bg-linear-to-br from-sky-600 to-teal-600 text-white",
    badge:
      "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
  },
  user: {
    icon: UserRound,
    activeBorder: "border-blue-500 ring-4 ring-blue-500/15",
    activeBg:
      "bg-linear-to-br from-blue-50/90 via-cyan-50/40 to-white dark:from-blue-500/15 dark:via-cyan-500/10 dark:to-gray-900",
    iconBg: "bg-linear-to-br from-blue-600 to-cyan-600 text-white",
    badge:
      "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  },
};

interface RoleAccessSelectorProps {
  value: PersonRole;
  onChange: (role: PersonRole) => void;
  disabled?: boolean;
  showMenuPreview?: boolean;
}

export default function RoleAccessSelector({
  value,
  onChange,
  disabled = false,
  showMenuPreview = true,
}: RoleAccessSelectorProps) {
  const selectedConfig = ROLE_PERMISSIONS[value] ?? ROLE_PERMISSIONS.user;

  return (
    <div className="space-y-4">
      {/* 1. Role Selection Cards (admin / member / user) */}
      <div
        role="radiogroup"
        aria-label="เลือกสถานะสิทธิ์ผู้ใช้งาน"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {ALL_ROLES.map((roleKey) => {
          const config = ROLE_PERMISSIONS[roleKey];
          const visual = ROLE_VISUALS[roleKey];
          const Icon = visual.icon;
          const isSelected = value === roleKey;

          return (
            <button
              key={roleKey}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(roleKey)}
              className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? `${visual.activeBorder} ${visual.activeBg} shadow-sm`
                  : "border-gray-200/90 bg-white hover:border-gray-300 hover:bg-gray-50/70 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs transition-transform group-hover:scale-105 ${
                      isSelected
                        ? visual.iconBg
                        : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    <Icon size={18} />
                  </div>

                  {isSelected ? (
                    <CheckCircle2
                      size={18}
                      className="text-emerald-600 dark:text-emerald-400"
                    />
                  ) : (
                    <span className="h-4.5 w-4.5 rounded-full border border-gray-300 dark:border-gray-700" />
                  )}
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <p className="text-sm font-bold text-gray-900 dark:text-white">
                    {config.labelTh}
                  </p>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${visual.badge}`}
                  >
                    {config.labelEn}
                  </span>
                </div>

                <p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                  {config.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* 2. Live Preview: เมนูที่สถานะนี้มองเห็นได้ */}
      {showMenuPreview && (
        <div className="overflow-hidden rounded-2xl border border-gray-200/90 bg-gray-50/60 dark:border-gray-800 dark:bg-gray-950/60">
          <div className="flex items-center justify-between border-b border-gray-200/80 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-2">
              <Shield
                size={15}
                className="text-indigo-600 dark:text-indigo-400"
              />
              <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                รายการเมนูที่สิทธิ์{" "}
                <span className="text-indigo-600 uppercase dark:text-indigo-400">
                  {selectedConfig.labelEn}
                </span>{" "}
                สามารถมองเห็นได้
              </span>
            </div>

            <span className="text-[11px] font-semibold text-gray-500">
              เปิดใช้งาน{" "}
              {
                MENU_DISPLAY_LABELS.filter((m) =>
                  selectedConfig.allowedMenus.includes(m.key),
                ).length
              }
              /{MENU_DISPLAY_LABELS.length} เมนูหลัก
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {MENU_DISPLAY_LABELS.map((item) => {
              const isAllowed = selectedConfig.allowedMenus.includes(item.key);

              return (
                <div
                  key={item.key}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                    isAllowed
                      ? "border-emerald-200/80 bg-white font-semibold text-gray-800 shadow-2xs dark:border-emerald-500/20 dark:bg-gray-900 dark:text-gray-200"
                      : "border-gray-200/60 bg-gray-100/60 text-gray-400 line-through dark:border-gray-800 dark:bg-gray-900/40 dark:text-gray-600"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {isAllowed ? (
                    <Eye
                      size={14}
                      className="shrink-0 text-emerald-600 dark:text-emerald-400"
                    />
                  ) : (
                    <EyeOff size={14} className="shrink-0 text-gray-400" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
