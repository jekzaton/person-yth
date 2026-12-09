"use client";

import {
  Award,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Filter,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

import type { PersonStats } from "@/types/personType";

interface PersonnelStatsPanelProps {
  stats: PersonStats;
  isLoading: boolean;
  selectedPsTypeId: string;
  onSelectPsTypeId: (psTypeId: string) => void;
}

const TYPE_VISUAL_STYLES = [
  {
    gradient: "from-blue-600 via-indigo-600 to-blue-700",
    softBg:
      "border-blue-200/80 bg-linear-to-br from-blue-50/85 via-indigo-50/40 to-white dark:border-blue-500/25 dark:from-blue-950/35 dark:via-indigo-950/20 dark:to-slate-900",
    activeRing: "ring-3 ring-blue-500/25 border-blue-500",
    bar: "bg-linear-to-r from-blue-600 to-indigo-600",
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
    icon: Award,
  },
  {
    gradient: "from-teal-600 via-emerald-600 to-cyan-600",
    softBg:
      "border-teal-200/80 bg-linear-to-br from-teal-50/85 via-emerald-50/40 to-white dark:border-teal-500/25 dark:from-teal-950/35 dark:via-emerald-950/20 dark:to-slate-900",
    activeRing: "ring-3 ring-teal-500/25 border-teal-500",
    bar: "bg-linear-to-r from-teal-600 to-emerald-500",
    badge: "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
    icon: BriefcaseBusiness,
  },
  {
    gradient: "from-violet-600 via-purple-600 to-indigo-600",
    softBg:
      "border-violet-200/80 bg-linear-to-br from-violet-50/85 via-purple-50/40 to-white dark:border-violet-500/25 dark:from-violet-950/35 dark:via-purple-950/25 dark:to-slate-900",
    activeRing: "ring-3 ring-violet-500/25 border-violet-500",
    bar: "bg-linear-to-r from-violet-600 to-purple-500",
    badge:
      "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
    icon: BadgeCheck,
  },
  {
    gradient: "from-sky-600 via-cyan-600 to-blue-600",
    softBg:
      "border-sky-200/80 bg-linear-to-br from-sky-50/85 via-cyan-50/40 to-white dark:border-sky-500/25 dark:from-sky-950/35 dark:via-cyan-950/20 dark:to-slate-900",
    activeRing: "ring-3 ring-sky-500/25 border-sky-500",
    bar: "bg-linear-to-r from-sky-600 to-cyan-500",
    badge: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
    icon: Building2,
  },
  {
    gradient: "from-amber-500 via-orange-500 to-amber-600",
    softBg:
      "border-amber-200/80 bg-linear-to-br from-amber-50/85 via-orange-50/40 to-white dark:border-amber-500/25 dark:from-amber-950/35 dark:via-orange-950/25 dark:to-slate-900",
    activeRing: "ring-3 ring-amber-500/25 border-amber-500",
    bar: "bg-linear-to-r from-amber-500 to-orange-500",
    badge:
      "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
    icon: Users,
  },
] as const;

export default function PersonnelStatsPanel({
  stats,
  isLoading,
  selectedPsTypeId,
  onSelectPsTypeId,
}: PersonnelStatsPanelProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      {/* Subtle Decorative Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 h-48 w-48 rounded-full bg-blue-400/10 blur-3xl"
      />

      {/* Section Header */}
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/20">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
              จำนวนบุคลากรแยกตามประเภทตำแหน่ง
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              คลิกที่การ์ดประเภทตำแหน่งเพื่อกรองรายชื่อบุคลากรในตารางได้ทันที
            </p>
          </div>
        </div>

        {selectedPsTypeId !== "all" && (
          <button
            type="button"
            onClick={() => onSelectPsTypeId("all")}
            className="inline-flex h-9 items-center gap-1.5 self-start rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 sm:self-auto dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
          >
            <X size={14} />
            <span>แสดงทุกประเภท</span>
          </button>
        )}
      </div>

      {/* Position Type Cards Grid */}
      {stats.positionTypeCounts.length === 0 ? (
        <div className="mt-5 flex items-center justify-center rounded-2xl border border-dashed border-slate-200 py-8 text-xs text-slate-400 dark:border-slate-800">
          {isLoading
            ? "กำลังประมวลผลสัดส่วนประเภทตำแหน่ง..."
            : "ไม่พบข้อมูลประเภทตำแหน่งในระบบ"}
        </div>
      ) : (
        <div className="relative mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {stats.positionTypeCounts.map((item, idx) => {
            const filterKey =
              item.ps_type_id === null ? "unassigned" : String(item.ps_type_id);
            const isSelected = selectedPsTypeId === filterKey;
            const visual = TYPE_VISUAL_STYLES[idx % TYPE_VISUAL_STYLES.length];
            const Icon = visual.icon;
            const pct =
              stats.total > 0
                ? Math.round((item.count / stats.total) * 100)
                : 0;

            return (
              <button
                key={filterKey}
                type="button"
                onClick={() => onSelectPsTypeId(isSelected ? "all" : filterKey)}
                className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  visual.softBg
                } ${isSelected ? visual.activeRing : ""}`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${visual.gradient} text-white shadow-xs`}
                    >
                      <Icon size={17} />
                    </div>
                    <p className="line-clamp-2 text-xs leading-snug font-extrabold text-slate-800 dark:text-slate-100">
                      {item.ps_name_type}
                    </p>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${visual.badge}`}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 size={11} />
                        <span>กรองอยู่</span>
                      </>
                    ) : (
                      <>
                        <Filter size={10} />
                        <span>{pct}%</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="mt-4">
                  <p className="font-mono text-2xl font-black text-slate-900 tabular-nums dark:text-white">
                    {item.count.toLocaleString("th-TH")}{" "}
                    <span className="font-sans text-xs font-semibold text-slate-400">
                      คน
                    </span>
                  </p>

                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-slate-800">
                    <div
                      style={{ width: `${Math.max(4, pct)}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${visual.bar}`}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
