"use client";

import { useEffect, useMemo } from "react";
import {
  AlertCircle,
  Bike,
  CarFront,
  CheckCircle2,
  Clock,
  LoaderCircle,
  MapPin,
  Palette,
  PencilLine,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";

import TablePagination from "@/components/common/TablePagination";
import {
  CARS_PAGE_SIZES,
  type CarLicenseRow,
  type CarPrintStatus,
} from "@/types/carType";

interface CarProfileTableProps {
  cars: CarLicenseRow[];
  totalOwnedCars: number;
  search: string;
  onSearchChange: (value: string) => void;
  printFilter: "all" | CarPrintStatus;
  onPrintFilterChange: (value: "all" | CarPrintStatus) => void;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onAdd: () => void;
  onEdit: (car: CarLicenseRow) => void;
  onDelete: (car: CarLicenseRow) => void;
  page: number;
  onPageChange: (page: number) => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
}

function isMotorcycle(carType: string | null | undefined): boolean {
  if (!carType) return false;
  return /จักรยานยนต์|มอเตอร์ไซค์|มอเตอร์ไซ/i.test(carType);
}

function formatColorText(color: string | null | undefined): string | null {
  if (!color?.trim()) return null;
  const trimmed = color.trim();
  return trimmed.startsWith("สี") ? trimmed : `สี${trimmed}`;
}

export default function CarProfileTable({
  cars,
  totalOwnedCars,
  search,
  onSearchChange,
  printFilter,
  onPrintFilterChange,
  loading,
  error,
  onRefresh,
  onAdd,
  onEdit,
  onDelete,
  page,
  onPageChange,
  pageSize,
  onPageSizeChange,
}: CarProfileTableProps) {
  const safePageSize =
    Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 10;

  const pageSizeOptions = useMemo(() => {
    const base: number[] = [...CARS_PAGE_SIZES];
    if (!base.includes(safePageSize)) {
      base.push(safePageSize);
      base.sort((a, b) => a - b);
    }
    return base;
  }, [safePageSize]);

  const totalPages = Math.max(1, Math.ceil(cars.length / safePageSize));
  const currentPage = Math.max(1, Math.min(page, totalPages));

  useEffect(() => {
    if (!loading && page !== currentPage) {
      onPageChange(currentPage);
    }
  }, [loading, page, currentPage, onPageChange]);

  const startIndex = (currentPage - 1) * safePageSize;
  const visibleCars = cars.slice(startIndex, startIndex + safePageSize);
  const isEmptyTable = loading || visibleCars.length === 0;
  const hasFilter = search.trim().length > 0 || printFilter !== "all";

  const handlePageSizeChange = (newSize: number) => {
    onPageSizeChange(newSize);
    if (currentPage !== 1) {
      onPageChange(1);
    }
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
      {/* Top Gradient Accent Bar */}
      <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

      {/* ================= TABLE HEADER & FILTER ================= */}
      <div className="relative overflow-hidden border-b border-blue-100/80 bg-linear-to-r from-blue-50/85 via-indigo-50/50 to-teal-50/60 px-5 py-4.5 sm:px-6 dark:border-slate-800 dark:from-blue-950/35 dark:via-indigo-950/25 dark:to-teal-950/15">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-14 h-44 w-44 rounded-full bg-teal-400/15 blur-3xl"
        />

        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Title & Count */}
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/20">
              <CarFront size={22} strokeWidth={1.9} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                  รายการยานพาหนะของฉัน
                </h2>

                <span className="rounded-full border border-blue-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 shadow-2xs dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300">
                  {cars.length.toLocaleString("th-TH")} คัน
                </span>
              </div>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                ตรวจสอบรายละเอียดทะเบียนรถและสถานะการพิมพ์สติกเกอร์จอดรถ
              </p>
            </div>
          </div>

          {/* Search, Status Filter & Refresh */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              aria-label="กรองสถานะการพิมพ์สติกเกอร์"
              value={printFilter}
              onChange={(event) => {
                onPrintFilterChange(
                  event.target.value as "all" | CarPrintStatus,
                );
                if (currentPage !== 1) onPageChange(1);
              }}
              className="h-10.5 rounded-xl border border-blue-100 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-2xs transition outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">สถานะพิมพ์ทั้งหมด</option>
              <option value="Y">พิมพ์สติกเกอร์แล้ว</option>
              <option value="N">รอดำเนินการพิมพ์</option>
            </select>

            <div className="relative min-w-0 sm:w-72">
              <Search
                size={16}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-blue-500"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  onSearchChange(event.target.value);
                  if (currentPage !== 1) onPageChange(1);
                }}
                placeholder="ค้นหาเลขทะเบียน, ยี่ห้อ, รุ่นรถ..."
                aria-label="ค้นหายานพาหนะของฉัน"
                className="h-10.5 w-full rounded-xl border border-blue-100 bg-white pr-8 pl-9.5 text-sm text-slate-800 shadow-2xs transition outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange("");
                    if (currentPage !== 1) onPageChange(1);
                  }}
                  aria-label="ล้างคำค้นหา"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-700"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              title="รีเฟรชข้อมูล"
              aria-label="รีเฟรชข้อมูลยานพาหนะ"
              className="inline-flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
      </div>

      {/* ================= ERROR ALERT ================= */}
      {error && (
        <div
          role="alert"
          className="mx-5 mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ================= DATA TABLE ================= */}
      <div
        aria-busy={loading}
        className={`overflow-x-auto transition-all duration-300 ${
          isEmptyTable ? "min-h-[320px]" : "min-h-0"
        }`}
      >
        <table className="w-full min-w-[840px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-blue-200/60 bg-linear-to-r from-blue-50/90 via-indigo-50/70 to-teal-50/60 text-xs font-bold text-slate-700 dark:border-slate-800 dark:from-slate-800 dark:via-blue-950/30 dark:to-teal-950/20 dark:text-slate-300">
              <th scope="col" className="w-20 px-5 py-3.5 text-center">
                ลำดับ
              </th>
              <th scope="col" className="w-52 px-5 py-3.5">
                ป้ายทะเบียน / จังหวัด
              </th>
              <th scope="col" className="min-w-[240px] px-5 py-3.5">
                ยี่ห้อ / รุ่น / ประเภทรถ
              </th>
              <th scope="col" className="w-36 px-5 py-3.5">
                สีรถ
              </th>
              <th scope="col" className="w-48 px-5 py-3.5 text-center">
                สถานะสติกเกอร์
              </th>
              <th scope="col" className="w-44 px-5 py-3.5 text-center">
                จัดการ
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-0">
                  <div className="flex h-[272px] flex-col items-center justify-center px-6 text-center">
                    <div className="flex h-15 w-15 items-center justify-center rounded-2xl bg-linear-to-br from-blue-50 via-indigo-50 to-teal-100 dark:from-blue-950 dark:via-indigo-950 dark:to-teal-950">
                      <LoaderCircle
                        size={28}
                        className="animate-spin text-blue-600 dark:text-blue-400"
                      />
                    </div>
                    <p className="mt-3.5 text-sm font-bold text-slate-700 dark:text-slate-200">
                      กำลังโหลดข้อมูลยานพาหนะของคุณ...
                    </p>
                  </div>
                </td>
              </tr>
            ) : visibleCars.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-0">
                  <div className="flex h-[272px] flex-col items-center justify-center px-6 text-center">
                    <div className="flex h-15 w-15 items-center justify-center rounded-2xl border border-blue-100 bg-linear-to-br from-sky-50 via-blue-50 to-teal-100 text-blue-600 dark:border-blue-900 dark:from-blue-950 dark:via-indigo-950 dark:to-teal-950 dark:text-blue-300">
                      {hasFilter ? (
                        <Search size={28} strokeWidth={1.7} />
                      ) : (
                        <CarFront size={30} strokeWidth={1.7} />
                      )}
                    </div>

                    <h3 className="mt-4 text-sm font-extrabold text-slate-800 dark:text-white">
                      {hasFilter
                        ? "ไม่พบยานพาหนะที่ตรงกับเงื่อนไข"
                        : "คุณยังไม่ได้ลงทะเบียนยานพาหนะ"}
                    </h3>

                    <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                      {hasFilter
                        ? "ลองเปลี่ยนคำค้นหาหรือตัวกรองสถานะเพื่อดูรายการทั้งหมด"
                        : "เริ่มต้นลงทะเบียนรถยนต์หรือรถจักรยานยนต์ของคุณได้จากปุ่มด้านล่าง"}
                    </p>

                    {hasFilter ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSearchChange("");
                          onPrintFilterChange("all");
                          onPageChange(1);
                        }}
                        className="mt-4 inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                      >
                        <X size={14} />
                        <span>ล้างตัวกรองทั้งหมด</span>
                      </button>
                    ) : totalOwnedCars === 0 ? (
                      <button
                        type="button"
                        onClick={onAdd}
                        className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 px-5 text-xs font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110"
                      >
                        <Plus size={15} />
                        <span>เพิ่มทะเบียนรถคันแรก</span>
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ) : (
              visibleCars.map((car, index) => {
                const rowNumber = startIndex + index + 1;
                const isPrinted = car.print_status === "Y";
                const moto = isMotorcycle(car.car_type);
                const colorLabel = formatColorText(car.car_color);
                const brandModelText =
                  [car.car_brand, car.car_model].filter(Boolean).join(" ") ||
                  "ไม่ระบุยี่ห้อ/รุ่น";

                return (
                  <tr
                    key={car.car_license_id}
                    className={`group transition-colors duration-150 hover:bg-blue-50/60 dark:hover:bg-blue-950/20 ${
                      index % 2 === 0
                        ? "bg-white dark:bg-slate-900"
                        : "bg-slate-50/50 dark:bg-slate-900/80"
                    }`}
                  >
                    {/* 1. ลำดับ */}
                    <td className="px-5 py-4 text-center">
                      <span className="font-mono inline-flex rounded-lg border border-blue-100 bg-blue-50/80 px-2.5 py-1 text-xs font-bold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                        #{rowNumber}
                      </span>
                    </td>

                    {/* 2. ป้ายทะเบียนจำลอง + จังหวัด */}
                    <td className="px-5 py-4">
                      <div className="inline-block min-w-[152px] rounded-xl border-2 border-blue-300 bg-linear-to-b from-white to-slate-50 px-3.5 py-1.5 text-center shadow-2xs transition-transform duration-150 group-hover:scale-[1.02] dark:border-slate-600 dark:from-slate-800 dark:to-slate-900">
                        <p className="font-mono text-sm font-black tracking-wide text-slate-900 dark:text-white">
                          {car.car_license}
                        </p>
                        <p className="mt-0.5 flex items-center justify-center gap-1 text-[11px] font-bold text-blue-700 dark:text-blue-300">
                          <MapPin size={10} className="shrink-0" />
                          <span className="truncate">
                            {car.car_province || "ไม่ระบุจังหวัด"}
                          </span>
                        </p>
                      </div>
                    </td>

                    {/* 3. ยี่ห้อ / รุ่น / ประเภทรถ (รวมในช่องเดียว ไม่แสดงรหัสอ้างอิง) */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-2xs shadow-blue-500/20">
                          {moto ? (
                            <Bike size={20} strokeWidth={1.8} />
                          ) : (
                            <CarFront size={20} strokeWidth={1.8} />
                          )}
                        </div>

                        <div className="min-w-0 space-y-1.5">
                          <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                            {brandModelText}
                          </p>

                          <div>
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 bg-indigo-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
                              <Tag size={11} />
                              <span>{car.car_type || "ไม่ระบุประเภท"}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 4. สีรถ */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      {colorLabel ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <Palette size={12} className="text-slate-400" />
                          <span>{colorLabel}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>

                    {/* 5. สถานะสติกเกอร์ */}
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                          isPrinted
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300"
                        }`}
                      >
                        {isPrinted ? (
                          <CheckCircle2 size={13} />
                        ) : (
                          <Clock size={13} />
                        )}
                        <span>
                          {isPrinted
                            ? "พิมพ์สติกเกอร์แล้ว"
                            : "รอดำเนินการพิมพ์"}
                        </span>
                      </span>
                    </td>

                    {/* 6. จัดการ */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(car)}
                          aria-label={`แก้ไข ${car.car_license}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-200/80 bg-linear-to-r from-amber-50 to-orange-50 px-3 text-xs font-bold text-amber-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:from-amber-500 hover:to-orange-500 hover:text-white dark:border-amber-500/20 dark:from-amber-500/10 dark:to-orange-500/10 dark:text-amber-300"
                        >
                          <PencilLine size={14} />
                          <span>แก้ไข</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(car)}
                          aria-label={`ลบ ${car.car_license}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200/80 bg-linear-to-r from-rose-50 to-red-50 px-3 text-xs font-bold text-rose-600 shadow-2xs transition hover:-translate-y-0.5 hover:border-rose-400 hover:from-rose-600 hover:to-red-600 hover:text-white dark:border-rose-500/25 dark:from-rose-500/15 dark:to-red-500/15 dark:text-rose-300"
                        >
                          <Trash2 size={14} />
                          <span>ลบ</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ================= PAGINATION FOOTER ================= */}
      <TablePagination
        page={currentPage}
        pageSize={safePageSize}
        totalItems={cars.length}
        totalPages={totalPages}
        pageSizeOptions={pageSizeOptions}
        isLoading={loading}
        itemLabel="คัน"
        ariaLabel="แบ่งหน้ารายการยานพาหนะของฉัน"
        onPageChange={onPageChange}
        onPageSizeChange={handlePageSizeChange}
      />
    </section>
  );
}
