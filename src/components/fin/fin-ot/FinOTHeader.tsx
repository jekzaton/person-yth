"use client";

import { Clock, UserRound } from "lucide-react";

interface FinOTHeaderProps {
  fullName: string;
  departmentName: string;
  positionName: string;
}

export default function FinOTHeader({
  fullName,
  departmentName,
  positionName,
}: FinOTHeaderProps) {
  return (
    <div className="shadow-theme-sm relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Top Multi-stop Gradient Accent Line */}
      <div className="h-1.5 w-full bg-linear-to-r from-indigo-600 via-blue-500 to-teal-500" />

      {/* Soft Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-indigo-400/15 blur-3xl"
      />

      <div className="relative flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-6">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 via-blue-600 to-teal-500 text-white shadow-md shadow-indigo-500/20">
            <Clock size={24} strokeWidth={1.9} />
          </div>

          <div className="min-w-0">
            <h1 className="bg-linear-to-r from-slate-900 via-indigo-950 to-blue-950 bg-clip-text text-xl font-extrabold tracking-tight text-transparent sm:text-2xl dark:from-white dark:via-indigo-100 dark:to-blue-200">
              ใบรับรองการจ่ายเงินค่าตอบแทน (OT)
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
              ตรวจสอบรายละเอียดค่าตอบแทน ฉ.11 พ.ต.ส. รายการหัก และสั่งพิมพ์ใบรับรอง A4
            </p>
          </div>
        </div>

        {fullName !== "-" && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-indigo-100/90 bg-indigo-50/70 px-3.5 py-2 text-xs dark:border-indigo-500/20 dark:bg-indigo-500/10">
            <UserRound
              size={15}
              className="shrink-0 text-indigo-600 dark:text-indigo-300"
            />
            <span className="font-bold text-slate-800 dark:text-white">
              {fullName}
            </span>
            {positionName !== "-" && (
              <>
                <span className="hidden text-slate-400 sm:inline">•</span>
                <span className="hidden font-medium text-indigo-700 sm:inline dark:text-indigo-300">
                  {positionName}
                </span>
              </>
            )}
            {departmentName !== "-" && (
              <>
                <span className="hidden text-slate-400 lg:inline">•</span>
                <span className="hidden font-medium text-teal-700 lg:inline dark:text-teal-300">
                  {departmentName}
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
