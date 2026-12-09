"use client";

import {
  BriefcaseBusiness,
  CircleX,
  FilePenLine,
  Layers,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import TablePagination from "@/components/common/TablePagination";

// ======================================================
// TYPES
// ======================================================

export interface PositionTypeItem {
  ps_type_id: number;
  ps_name_type: string;
}

interface PositionTypeTableProps {
  items: PositionTypeItem[];
  total: number;
  isLoading: boolean;

  search: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => void;

  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;

  onEdit: (item: PositionTypeItem) => void;
  onDelete: (item: PositionTypeItem) => void;

  canManage?: boolean;
}

const actionButton =
  "inline-flex h-9.5 w-9.5 items-center justify-center rounded-xl border shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

// ======================================================
// COMPONENT
// ======================================================

export default function PositionTypeTable({
  items,
  total,
  isLoading,
  search,
  onSearchChange,
  onRefresh,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onEdit,
  onDelete,
  canManage = false,
}: PositionTypeTableProps) {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const hasSearch = search.trim().length > 0;

  return (
    <section className="shadow-theme-xs overflow-hidden rounded-3xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-gray-900">
      {/* Top Multi-stop Gradient Accent Line */}
      <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

      {/* ====================================================
          TABLE HEADER / SEARCH
      ==================================================== */}
      <div className="relative overflow-hidden border-b border-blue-100/80 bg-linear-to-r from-blue-50/85 via-indigo-50/50 to-teal-50/60 p-5 sm:px-6 dark:border-slate-800 dark:from-blue-950/35 dark:via-indigo-950/25 dark:to-teal-950/15">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-8 h-36 w-36 rounded-full bg-teal-300/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/20">
              <ShieldCheck size={21} strokeWidth={1.9} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                  รายการประเภทตำแหน่ง
                </h2>

                <span className="rounded-full border border-blue-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 shadow-2xs dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300">
                  {total.toLocaleString("th-TH")} รายการ
                </span>
              </div>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                โครงสร้างประเภทตำแหน่งบุคลากรโรงพยาบาลยางตลาด
              </p>
            </div>
          </div>

          {/* SEARCH + REFRESH */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative min-w-0 sm:w-72">
              <Search
                size={17}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-blue-500"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="ค้นหาชื่อหรือรหัสประเภทตำแหน่ง..."
                aria-label="ค้นหาประเภทตำแหน่ง"
                className="h-10.5 w-full rounded-xl border border-blue-100 bg-white pr-9 pl-10 text-sm text-slate-800 shadow-2xs transition outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />

              {hasSearch && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="ล้างคำค้นหา"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-blue-600"
                >
                  <CircleX size={16} />
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={onRefresh}
              aria-label="รีเฟรชข้อมูล"
              title="รีเฟรชข้อมูล"
              className="inline-flex h-10.5 items-center justify-center gap-2 rounded-xl border border-blue-100 bg-white px-3.5 text-xs font-semibold text-blue-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700"
            >
              <RefreshCw
                size={16}
                className={isLoading ? "animate-spin" : ""}
              />
              <span className="sm:hidden">รีเฟรชข้อมูล</span>
            </button>
          </div>
        </div>
      </div>

      {/* ====================================================
          TABLE BODY
      ==================================================== */}
      <div className="overflow-x-auto" aria-busy={isLoading}>
        <table className="w-full min-w-[580px] text-left">
          <thead className="border-b border-blue-200/60 bg-linear-to-r from-blue-50/90 via-indigo-50/70 to-teal-50/60 text-xs font-bold text-slate-700 dark:border-slate-800 dark:from-slate-800 dark:via-blue-950/30 dark:to-teal-950/20 dark:text-slate-300">
            <tr>
              <th scope="col" className="w-28 px-5 py-3.5">
                ลำดับ
              </th>

              <th scope="col" className="px-5 py-3.5">
                <div className="flex items-center gap-1.5">
                  <Layers size={15} className="text-indigo-600" />
                  <span>ชื่อประเภทตำแหน่ง</span>
                </div>
              </th>

              {canManage && (
                <th scope="col" className="w-40 px-5 py-3.5 text-center">
                  จัดการ
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {/* LOADING */}
            {isLoading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <tr key={`skeleton-${index}`}>
                  {Array.from({
                    length: canManage ? 3 : 2,
                  }).map((_, col) => (
                    <td key={col} className="px-5 py-4">
                      <div className="h-8 animate-pulse rounded-xl bg-blue-100/60 dark:bg-slate-800" />
                    </td>
                  ))}
                </tr>
              ))
            ) : items.length === 0 ? (
              /* EMPTY STATE */
              <tr>
                <td
                  colSpan={canManage ? 3 : 2}
                  className="px-5 py-16 text-center"
                >
                  <div className="mx-auto mb-3.5 flex h-15 w-15 items-center justify-center rounded-2xl bg-linear-to-br from-blue-100 via-indigo-100 to-teal-100 text-blue-600 shadow-2xs dark:from-blue-500/15 dark:via-indigo-500/15 dark:to-teal-500/15 dark:text-blue-300">
                    <Search size={26} />
                  </div>

                  <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                    ไม่พบประเภทตำแหน่ง
                  </p>

                  <p className="mt-1.5 text-xs text-slate-400">
                    {hasSearch
                      ? "ลองเปลี่ยนคำค้นหาเพื่อค้นหาข้อมูล"
                      : "ยังไม่มีข้อมูลประเภทตำแหน่งในระบบ"}
                  </p>

                  {hasSearch && (
                    <button
                      type="button"
                      onClick={() => onSearchChange("")}
                      className="mt-4 inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-300"
                    >
                      <CircleX size={14} />
                      <span>ล้างคำค้นหา</span>
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              /* DATA ROWS */
              items.map((item, index) => {
                const rowNumber = (safePage - 1) * pageSize + index + 1;

                return (
                  <tr
                    key={item.ps_type_id}
                    className={`group transition-colors duration-150 hover:bg-blue-50/60 dark:hover:bg-blue-950/20 ${
                      index % 2
                        ? "bg-slate-50/50 dark:bg-slate-900/60"
                        : "bg-white dark:bg-gray-900"
                    }`}
                  >
                    {/* ROW NUMBER */}
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg border border-blue-100 bg-blue-50/80 px-2.5 py-1 font-mono text-xs font-bold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                        #{rowNumber}
                      </span>
                    </td>

                    {/* POSITION TYPE NAME */}
                    <td className="px-5 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 via-blue-500 to-teal-500 text-white shadow-2xs shadow-indigo-500/20">
                          <BriefcaseBusiness size={18} />
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-bold wrap-break-word text-slate-900 dark:text-white">
                            {item.ps_name_type}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                            รหัสอ้างอิง #{item.ps_type_id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* ADMIN ACTIONS */}
                    {canManage && (
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            title="แก้ไขประเภทตำแหน่ง"
                            aria-label={`แก้ไข ${item.ps_name_type}`}
                            className={`${actionButton} border-amber-200/80 bg-linear-to-br from-amber-50 to-orange-50 text-amber-700 hover:border-amber-500 hover:from-amber-500 hover:to-orange-500 hover:text-white dark:border-amber-500/20 dark:from-amber-500/10 dark:to-orange-500/10 dark:text-amber-300`}
                          >
                            <FilePenLine size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            title="ลบประเภทตำแหน่ง"
                            aria-label={`ลบ ${item.ps_name_type}`}
                            className={`${actionButton} border-rose-200/80 bg-linear-to-br from-rose-50 to-red-50 text-rose-700 hover:border-rose-500 hover:from-rose-600 hover:to-red-600 hover:text-white dark:border-rose-500/20 dark:from-rose-500/10 dark:to-red-500/10 dark:text-rose-300`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ====================================================
          REUSABLE PAGINATION
      ==================================================== */}
      <TablePagination
        page={page}
        pageSize={pageSize}
        totalItems={total}
        isLoading={isLoading}
        itemLabel="รายการ"
        ariaLabel="แบ่งหน้ารายการประเภทตำแหน่ง"
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </section>
  );
}
