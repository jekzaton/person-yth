"use client";

import {
  ArrowDownCircle,
  ArrowUpCircle,
  Banknote,
  FileSpreadsheet,
} from "lucide-react";

import { formatMoney } from "../finUtils";

interface FinOTStatsProps {
  latestNet: number;
  latestMonth: string;
  sumIncome: number;
  sumDeduction: number;
  count: number;
  selectedYear: string;
  isLoading: boolean;
}

export default function FinOTStats({
  latestNet,
  latestMonth,
  sumIncome,
  sumDeduction,
  count,
  selectedYear,
  isLoading,
}: FinOTStatsProps) {
  const periodLabel = selectedYear === "all" ? "ทั้งหมด" : `ปี ${selectedYear}`;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Card 1: รับสุทธิงวดล่าสุด */}
      <div className="shadow-theme-xs relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-linear-to-br from-indigo-600 via-blue-600 to-teal-600 p-5 text-white">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-indigo-100">
            รับสุทธิงวดล่าสุด
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
            <Banknote size={17} />
          </span>
        </div>

        <p className="mt-3 font-mono text-2xl font-extrabold tabular-nums">
          {isLoading ? "..." : formatMoney(latestNet)}
        </p>

        <p className="mt-1 text-[11px] text-indigo-100">
          ประจำเดือน {latestMonth}
        </p>
      </div>

      {/* Card 2: รวมรับสะสม */}
      <div className="shadow-theme-xs rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            รวมรับค่าตอบแทน{periodLabel}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <ArrowUpCircle size={17} />
          </span>
        </div>

        <p className="mt-3 font-mono text-xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-300">
          {isLoading ? "..." : formatMoney(sumIncome)}
        </p>

        <p className="mt-1 text-[11px] text-slate-400">บาท</p>
      </div>

      {/* Card 3: รวมหักสะสม */}
      <div className="shadow-theme-xs rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            รวมรายการหัก{periodLabel}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
            <ArrowDownCircle size={17} />
          </span>
        </div>

        <p className="mt-3 font-mono text-xl font-extrabold text-rose-600 tabular-nums dark:text-rose-300">
          {isLoading ? "..." : formatMoney(sumDeduction)}
        </p>

        <p className="mt-1 text-[11px] text-slate-400">บาท</p>
      </div>

      {/* Card 4: จำนวนงวด */}
      <div className="shadow-theme-xs rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            จำนวนงวดที่แสดง
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
            <FileSpreadsheet size={17} />
          </span>
        </div>

        <p className="mt-3 font-mono text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
          {isLoading ? "..." : count.toLocaleString("th-TH")}{" "}
          <span className="font-sans text-xs font-semibold text-slate-400">
            งวด
          </span>
        </p>

        <p className="mt-1 text-[11px] text-slate-400">
          รองรับการสั่งพิมพ์ขนาด A4
        </p>
      </div>
    </div>
  );
}
