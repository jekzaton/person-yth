"use client";

import {
  AlertCircle,
  CalendarDays,
  Clock,
  Eye,
  FileSpreadsheet,
  LoaderCircle,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

import TablePagination from "@/components/common/TablePagination";
import type { FinOtSlipRecord } from "../FinSalarySlipModal";
import {
  formatMoney,
  formatThaiFullDate,
  formatThaiMonthYear,
  resolveBankName,
  toNum,
} from "../finUtils";

export const FIN_OT_PAGE_SIZES = [10, 20, 50, 100] as const;

interface FinOTTableProps {
  rows: FinOtSlipRecord[];
  totalItems: number;
  isLoading: boolean;
  error: string | null;
  selectedYear: string;
  availableYears: string[];
  onYearChange: (year: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => void;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onSelectOt: (item: FinOtSlipRecord) => void;
  fallbackBankName?: string | null;
}

function summarizeOtRow(item: FinOtSlipRecord) {
  const otAmount = toNum(item.gMoneyOt);
  const c11Amount = toNum(item.gMoneyC11);
  const notPracmed = toNum(item.gMoneyNotPracmed);
  const ptsAmount = toNum(item.gMoneyPtsA) + toNum(item.gMoneyPtsB);
  const otherIncome =
    toNum(item.gMoneyCoffers) +
    toNum(item.gMoneyEduChild) +
    toNum(item.gMoneyPostmortemExam);

  const baseSum = otAmount + c11Amount + notPracmed + ptsAmount + otherIncome;
  const rawSum = toNum(item.gMoneySum);
  const totalIncome = rawSum > 0 ? rawSum : baseSum;

  const totalDeduction =
    toNum(item.dMoneyTax) +
    toNum(item.dMoneyInsurance) +
    toNum(item.dMoneyCooperative) +
    toNum(item.dMoneyElectricWater) +
    toNum(item.dMoneyFlatCable) +
    toNum(item.dMoneyMinimart);

  const bankNet = toNum(item.netIncomeKtb) + toNum(item.netIncomeScb);
  const netIncome =
    bankNet > 0 ? bankNet : Math.max(0, totalIncome - totalDeduction);

  return {
    otAmount,
    c11Amount,
    ptsAmount,
    totalIncome,
    totalDeduction,
    netIncome,
  };
}

export default function FinOTTable({
  rows,
  totalItems,
  isLoading,
  error,
  selectedYear,
  availableYears,
  onYearChange,
  search,
  onSearchChange,
  onRefresh,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onSelectOt,
  fallbackBankName,
}: FinOTTableProps) {
  const safePage = Math.max(1, page);
  const safePageSize = Math.max(1, pageSize);
  const startIndex = (safePage - 1) * safePageSize;
  const hasActiveFilter = Boolean(search.trim()) || selectedYear !== "all";

  const handleResetFilters = () => {
    onSelectedYearReset();
    onSearchChange("");
    onPageChange(1);
  };

  function onSelectedYearReset() {
    if (selectedYear !== "all") {
      onYearChange("all");
    }
  }

  return (
    <section className="shadow-theme-xs overflow-hidden rounded-3xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Top Multi-stop Gradient Accent Line */}
      <div className="h-1.5 w-full bg-linear-to-r from-indigo-600 via-blue-500 to-teal-500" />

      {/* Table Header & Controls */}
      <div className="border-b border-indigo-100/80 bg-linear-to-r from-indigo-50/85 via-blue-50/50 to-teal-50/60 px-5 py-4.5 sm:px-6 dark:border-slate-800 dark:from-indigo-950/35 dark:via-blue-950/25 dark:to-teal-950/15">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 via-blue-600 to-teal-500 text-white shadow-2xs">
              <FileSpreadsheet size={20} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                  รายการจ่ายค่าตอบแทน (OT) รายเดือน
                </h2>
                <span className="rounded-full border border-indigo-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {totalItems.toLocaleString("th-TH")} งวด
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                กดเลือกชื่อเดือนเพื่อเปิดใบรับรองและสั่งพิมพ์เอกสารขนาด A4
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              aria-label="กรองตามปี พ.ศ."
              value={selectedYear}
              onChange={(event) => onYearChange(event.target.value)}
              className="h-10.5 rounded-xl border border-indigo-100 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-2xs outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">ทุกปี พ.ศ.</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  ปี พ.ศ. {y}
                </option>
              ))}
            </select>

            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-initial">
              <Search
                size={16}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-indigo-500"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="ค้นหาเดือน, วันที่โอนเงิน..."
                aria-label="ค้นหารายการค่าตอบแทน"
                className="h-10.5 w-full rounded-xl border border-indigo-100 bg-white pr-8 pl-9.5 text-sm text-slate-800 shadow-2xs outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="ล้างคำค้นหา"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-700"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={onRefresh}
              title="รีเฟรชข้อมูล"
              aria-label="รีเฟรชข้อมูลค่าตอบแทน"
              className="inline-flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-indigo-700 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 dark:hover:bg-slate-700"
            >
              <RefreshCw
                size={16}
                className={isLoading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="mx-5 mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table Content */}
      <div className="overflow-x-auto" aria-busy={isLoading}>
        <table className="w-full min-w-[900px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-indigo-200/60 bg-linear-to-r from-indigo-50/90 via-blue-50/70 to-teal-50/60 text-xs font-bold text-slate-700 dark:border-slate-800 dark:from-slate-800 dark:via-indigo-950/30 dark:to-teal-950/20 dark:text-slate-300">
              <th scope="col" className="w-20 px-5 py-3.5">
                ลำดับ
              </th>
              <th scope="col" className="px-5 py-3.5">
                ประจำเดือน (คลิกเพื่อดูใบรับรอง)
              </th>
              <th scope="col" className="px-5 py-3.5">
                โอนเงินเข้าวันที่
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                ค่าตอบแทน OT
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                รวมรับ
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                รวมหัก
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                รับสุทธิ
              </th>
              <th scope="col" className="w-40 px-5 py-3.5 text-center">
                เอกสาร
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-16 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <LoaderCircle
                      size={30}
                      className="animate-spin text-indigo-600"
                    />
                    <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                      กำลังโหลดข้อมูลค่าตอบแทน (OT)...
                    </p>
                  </div>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Clock size={26} />
                  </div>
                  <p className="mt-3 text-sm font-extrabold text-slate-800 dark:text-white">
                    ไม่พบข้อมูลค่าตอบแทน (OT)
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {hasActiveFilter
                      ? "ลองเปลี่ยนปี พ.ศ. หรือล้างคำค้นหาเพื่อดูรายการทั้งหมด"
                      : "ยังไม่มีข้อมูลการจ่ายค่าตอบแทนในระบบ"}
                  </p>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-4 inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300"
                    >
                      <RotateCcw size={14} />
                      <span>ล้างตัวกรองทั้งหมด</span>
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => {
                const rowNumber = startIndex + index + 1;
                const calc = summarizeOtRow(row);
                const monthLabel = formatThaiMonthYear(row.gMonth);

                return (
                  <tr
                    key={row.otId}
                    className={`group transition-colors hover:bg-indigo-50/60 dark:hover:bg-indigo-950/20 ${
                      index % 2 === 0
                        ? "bg-white dark:bg-slate-900"
                        : "bg-slate-50/50 dark:bg-slate-900/80"
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg border border-indigo-100 bg-indigo-50/80 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
                        #{rowNumber}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => onSelectOt(row)}
                        className="group/btn inline-flex items-center gap-2.5 text-left"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 via-blue-600 to-teal-500 text-white shadow-2xs transition-transform group-hover/btn:scale-105">
                          <CalendarDays size={16} />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm font-extrabold text-indigo-700 underline-offset-4 group-hover/btn:underline dark:text-indigo-300">
                            {monthLabel}
                          </span>
                          <span className="block truncate text-[11px] text-slate-400">
                            {resolveBankName(row, fallbackBankName)}
                          </span>
                        </div>
                      </button>
                    </td>

                    <td className="px-5 py-3.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {formatThaiFullDate(row.otDatePay)}
                    </td>

                    <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                      {formatMoney(calc.otAmount)}
                    </td>

                    <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                      {formatMoney(calc.totalIncome)}
                    </td>

                    <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-rose-600 tabular-nums dark:text-rose-300">
                      {formatMoney(calc.totalDeduction)}
                    </td>

                    <td className="px-5 py-3.5 text-right font-mono text-sm font-extrabold text-slate-900 tabular-nums dark:text-white">
                      {formatMoney(calc.netIncome)}
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => onSelectOt(row)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200/90 bg-linear-to-r from-indigo-50 to-blue-50 px-3 text-xs font-bold text-indigo-700 shadow-2xs transition hover:-translate-y-0.5 hover:from-indigo-600 hover:to-blue-600 hover:text-white dark:border-indigo-500/25 dark:from-indigo-500/15 dark:to-blue-500/15 dark:text-indigo-300"
                      >
                        <Eye size={14} />
                        <span>ใบรับรอง</span>
                        <Printer size={13} className="opacity-75" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <TablePagination
        page={safePage}
        pageSize={safePageSize}
        totalItems={totalItems}
        pageSizeOptions={FIN_OT_PAGE_SIZES}
        isLoading={isLoading}
        itemLabel="งวด"
        ariaLabel="แบ่งหน้ารายการค่าตอบแทน"
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </section>
  );
}
