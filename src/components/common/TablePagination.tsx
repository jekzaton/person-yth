"use client";

import { useId, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

export const DEFAULT_PAGE_SIZES = [10, 20, 50, 100] as const;

export interface TablePaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages?: number;
  pageSizeOptions?: readonly number[];
  defaultPageSize?: number;
  isLoading?: boolean;
  itemLabel?: string;
  ariaLabel?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  className?: string;
}

function getVisiblePages(
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | "ellipsis")[] = [1];

  if (currentPage > 3) {
    pages.push("ellipsis");
  }

  const rangeStart = Math.max(2, currentPage - 1);
  const rangeEnd = Math.min(totalPages - 1, currentPage + 1);

  for (let p = rangeStart; p <= rangeEnd; p++) {
    pages.push(p);
  }

  if (currentPage < totalPages - 2) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

export default function TablePagination({
  page,
  pageSize,
  totalItems,
  totalPages: explicitTotalPages,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  defaultPageSize = 10,
  isLoading = false,
  itemLabel = "รายการ",
  ariaLabel = "การแบ่งหน้าตารางข้อมูล",
  onPageChange,
  onPageSizeChange,
  className = "",
}: TablePaginationProps) {
  const selectId = useId();

  const validOptions = useMemo(() => {
    const filtered = pageSizeOptions.filter(
      (n) => Number.isInteger(n) && n > 0,
    );
    return filtered.length > 0 ? filtered : [...DEFAULT_PAGE_SIZES];
  }, [pageSizeOptions]);

  const fallbackPageSize = validOptions.includes(defaultPageSize)
    ? defaultPageSize
    : validOptions[0];

  const safePageSize = validOptions.includes(pageSize)
    ? pageSize
    : fallbackPageSize;

  const safeTotalItems = Math.max(0, totalItems);
  const computedTotalPages =
    explicitTotalPages !== undefined
      ? Math.max(1, explicitTotalPages)
      : Math.max(1, Math.ceil(safeTotalItems / safePageSize));

  const currentPage = Math.min(Math.max(1, page || 1), computedTotalPages);

  const start = safeTotalItems > 0 ? (currentPage - 1) * safePageSize + 1 : 0;
  const end =
    safeTotalItems > 0
      ? Math.min(currentPage * safePageSize, safeTotalItems)
      : 0;

  const visiblePages = useMemo(
    () => getVisiblePages(currentPage, computedTotalPages),
    [currentPage, computedTotalPages],
  );

  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= computedTotalPages;

  const goToPage = (targetPage: number) => {
    if (isLoading) return;
    const clamped = Math.min(Math.max(1, targetPage), computedTotalPages);
    if (clamped !== currentPage) {
      onPageChange(clamped);
    }
  };

  return (
    <div
      className={`border-t border-blue-100/90 bg-linear-to-r from-slate-50/90 via-blue-50/50 to-teal-50/40 px-5 py-4 sm:px-6 dark:border-gray-800 dark:from-gray-900 dark:via-blue-950/15 dark:to-teal-950/15 ${className}`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Summary & Page Size Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
          <span className="text-xs text-gray-600 dark:text-gray-400">
            แสดง{" "}
            <strong className="font-bold text-blue-700 tabular-nums dark:text-blue-300">
              {start.toLocaleString("th-TH")}–{end.toLocaleString("th-TH")}
            </strong>{" "}
            จากทั้งหมด{" "}
            <strong className="font-bold text-blue-700 tabular-nums dark:text-blue-300">
              {safeTotalItems.toLocaleString("th-TH")}
            </strong>{" "}
            {itemLabel}
          </span>

          {onPageSizeChange && (
            <>
              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-gray-200 sm:block dark:bg-gray-700"
              />

              <div className="flex items-center gap-2">
                <label
                  htmlFor={selectId}
                  className="text-xs text-gray-500 dark:text-gray-400"
                >
                  แสดงต่อหน้า
                </label>

                <select
                  id={selectId}
                  value={safePageSize}
                  onChange={(event) => {
                    const nextSize = Number(event.target.value);
                    if (Number.isInteger(nextSize) && nextSize > 0) {
                      onPageSizeChange(nextSize);
                      onPageChange(1);
                    }
                  }}
                  disabled={isLoading}
                  className="h-9 rounded-xl border border-blue-100 bg-white px-3 text-xs font-semibold text-blue-700 shadow-2xs transition outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-blue-300"
                >
                  {validOptions.map((size) => (
                    <option key={size} value={size}>
                      {size} {itemLabel}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        {/* Right: Navigation Controls */}
        <nav
          aria-label={ariaLabel}
          className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-end"
        >
          {/* First Page */}
          <button
            type="button"
            disabled={isLoading || isFirstPage}
            onClick={() => goToPage(1)}
            aria-label="หน้าแรก"
            title="หน้าแรก"
            className="hidden h-9.5 w-9.5 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 sm:inline-flex dark:border-gray-700 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-gray-700"
          >
            <ChevronsLeft size={16} />
          </button>

          {/* Previous Page */}
          <button
            type="button"
            disabled={isLoading || isFirstPage}
            onClick={() => goToPage(currentPage - 1)}
            aria-label="หน้าก่อนหน้า"
            title="หน้าก่อนหน้า"
            className="inline-flex h-9.5 w-9.5 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-gray-700"
          >
            <ChevronLeft size={17} />
          </button>

          {/* Page Number Pills (Desktop / Tablet) */}
          <div className="hidden items-center gap-1 sm:flex">
            {visiblePages.map((item, idx) =>
              item === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="flex h-9.5 w-8 items-center justify-center text-xs font-semibold text-gray-400 select-none"
                >
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  disabled={isLoading}
                  onClick={() => goToPage(item)}
                  aria-current={item === currentPage ? "page" : undefined}
                  className={`inline-flex h-9.5 min-w-9.5 items-center justify-center rounded-xl px-2.5 text-xs font-bold tabular-nums transition ${
                    item === currentPage
                      ? "bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 text-white shadow-sm shadow-blue-500/25"
                      : "border border-transparent bg-white text-gray-600 hover:border-blue-100 hover:bg-blue-50/70 hover:text-blue-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                  }`}
                >
                  {item.toLocaleString("th-TH")}
                </button>
              ),
            )}
          </div>

          {/* Mobile Compact Page Indicator */}
          <div className="flex h-9.5 min-w-22 items-center justify-center rounded-xl border border-blue-100 bg-white px-3.5 text-xs font-bold text-gray-700 tabular-nums shadow-2xs sm:hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
            <span className="text-blue-600 dark:text-blue-400">
              {currentPage}
            </span>
            <span className="mx-1.5 text-gray-400">/</span>
            <span>{computedTotalPages}</span>
          </div>

          {/* Next Page */}
          <button
            type="button"
            disabled={isLoading || isLastPage}
            onClick={() => goToPage(currentPage + 1)}
            aria-label="หน้าถัดไป"
            title="หน้าถัดไป"
            className="inline-flex h-9.5 w-9.5 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-gray-700"
          >
            <ChevronRight size={17} />
          </button>

          {/* Last Page */}
          <button
            type="button"
            disabled={isLoading || isLastPage}
            onClick={() => goToPage(computedTotalPages)}
            aria-label="หน้าสุดท้าย"
            title="หน้าสุดท้าย"
            className="hidden h-9.5 w-9.5 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 sm:inline-flex dark:border-gray-700 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-gray-700"
          >
            <ChevronsRight size={16} />
          </button>
        </nav>
      </div>
    </div>
  );
}
