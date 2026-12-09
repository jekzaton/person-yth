"use client";

import { CarFront, CheckCircle2, Clock, Filter } from "lucide-react";

interface CarsStatsProps {
  totalCars: number;
  filteredCars: number;
  printedCars: number;
  unprintedCars: number;
  loading: boolean;
}

export default function CarsStats({
  totalCars,
  filteredCars,
  printedCars,
  unprintedCars,
  loading,
}: CarsStatsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="shadow-theme-xs relative overflow-hidden rounded-2xl border border-blue-200/80 bg-linear-to-br from-blue-600 via-indigo-600 to-teal-600 p-5 text-white">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-blue-100">
            ยานพาหนะทั้งหมด
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
            <CarFront size={17} />
          </span>
        </div>
        <p className="mt-3 font-mono text-2xl font-extrabold tabular-nums">
          {loading ? "..." : totalCars.toLocaleString("th-TH")}{" "}
          <span className="font-sans text-xs font-semibold text-blue-100">
            คัน
          </span>
        </p>
      </div>

      <div className="shadow-theme-xs rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            พิมพ์สติกเกอร์แล้ว (Y)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 size={17} />
          </span>
        </div>
        <p className="mt-3 font-mono text-2xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-300">
          {loading ? "..." : printedCars.toLocaleString("th-TH")}{" "}
          <span className="font-sans text-xs font-semibold text-slate-400">
            คัน
          </span>
        </p>
      </div>

      <div className="shadow-theme-xs rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            รอดำเนินการพิมพ์ (N)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
            <Clock size={17} />
          </span>
        </div>
        <p className="mt-3 font-mono text-2xl font-extrabold text-amber-600 tabular-nums dark:text-amber-300">
          {loading ? "..." : unprintedCars.toLocaleString("th-TH")}{" "}
          <span className="font-sans text-xs font-semibold text-slate-400">
            คัน
          </span>
        </p>
      </div>

      <div className="shadow-theme-xs rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            รายการที่แสดงผล
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Filter size={17} />
          </span>
        </div>
        <p className="mt-3 font-mono text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
          {loading ? "..." : filteredCars.toLocaleString("th-TH")}{" "}
          <span className="font-sans text-xs font-semibold text-slate-400">
            คัน
          </span>
        </p>
      </div>
    </div>
  );
}
