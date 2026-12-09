"use client";

import { CarFront, CheckCircle2, Clock } from "lucide-react";

interface CarProfileStatsProps {
  totalCars: number;
  printedCars: number;
  unprintedCars: number;
  loading: boolean;
}

export default function CarProfileStats({
  totalCars,
  printedCars,
  unprintedCars,
  loading,
}: CarProfileStatsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {/* 1. รถของฉันทั้งหมด */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            รถที่ลงทะเบียนไว้ทั้งหมด
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
            <CarFront size={18} />
          </span>
        </div>
        <p className="font-mono mt-3 text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
          {loading ? "..." : totalCars.toLocaleString("th-TH")}{" "}
          <span className="font-sans text-xs font-semibold text-slate-400">
            คัน
          </span>
        </p>
      </div>

      {/* 2. ออกสติกเกอร์แล้ว */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            พิมพ์สติกเกอร์แล้ว (รับบัตรได้)
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 size={18} />
          </span>
        </div>
        <p className="font-mono mt-3 text-2xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-300">
          {loading ? "..." : printedCars.toLocaleString("th-TH")}{" "}
          <span className="font-sans text-xs font-semibold text-slate-400">
            คัน
          </span>
        </p>
      </div>

      {/* 3. รอดำเนินการพิมพ์ */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            รอดำเนินการพิมพ์สติกเกอร์
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
            <Clock size={18} />
          </span>
        </div>
        <p className="font-mono mt-3 text-2xl font-extrabold text-amber-600 tabular-nums dark:text-amber-300">
          {loading ? "..." : unprintedCars.toLocaleString("th-TH")}{" "}
          <span className="font-sans text-xs font-semibold text-slate-400">
            คัน
          </span>
        </p>
      </div>
    </div>
  );
}
