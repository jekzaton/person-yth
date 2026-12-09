"use client";

import { useMemo } from "react";
import {
  AlertCircle,
  CarFront,
  CheckCircle2,
  Clock,
  LoaderCircle,
  MapPin,
  PencilLine,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import TablePagination from "@/components/common/TablePagination";
import {
  CARS_PAGE_SIZES,
  type CarLicenseRow,
  type CarPrintStatus,
  type LookupOption,
} from "@/types/carType";

interface CarsTableProps {
  cars: CarLicenseRow[];
  accounts: LookupOption[];
  search: string;
  onSearchChange: (value: string) => void;
  printFilter: "all" | CarPrintStatus;
  onPrintFilterChange: (value: "all" | CarPrintStatus) => void;
  loading: boolean;
  error: string | null;
  togglingId?: number | null;
  onRefresh: () => void;
  onEdit: (car: CarLicenseRow) => void;
  onDelete: (car: CarLicenseRow) => void;
  onTogglePrintStatus: (car: CarLicenseRow) => void;
  page: number;
  onPageChange: (page: number) => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
}

export default function CarsTable({
  cars,
  accounts,
  search,
  onSearchChange,
  printFilter,
  onPrintFilterChange,
  loading,
  error,
  togglingId = null,
  onRefresh,
  onEdit,
  onDelete,
  onTogglePrintStatus,
  page,
  onPageChange,
  pageSize,
  onPageSizeChange,
}: CarsTableProps) {
  const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 10;
  const totalPages = Math.max(1, Math.ceil(cars.length / safePageSize));
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const startIndex = (currentPage - 1) * safePageSize;
  const visibleCars = cars.slice(startIndex, startIndex + safePageSize);

  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts],
  );

  return (
    <section className="shadow-theme-xs overflow-hidden rounded-3xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

      {/* Header & Search */}
      <div className="border-b border-blue-100/80 bg-linear-to-r from-blue-50/85 via-indigo-50/50 to-teal-50/60 px-5 py-4.5 sm:px-6 dark:border-slate-800 dark:from-blue-950/35 dark:via-indigo-950/25 dark:to-teal-950/15">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-2xs">
              <CarFront size={20} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                  ทะเบียนยานพาหนะบุคลากร
                </h2>
                <span className="rounded-full border border-blue-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300">
                  {cars.length.toLocaleString("th-TH")} คัน
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                ค้นหาเลขทะเบียน ยี่ห้อ ประเภท และสถานะการพิมพ์สติกเกอร์
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              aria-label="กรองสถานะการพิมพ์"
              value={printFilter}
              onChange={(event) =>
                onPrintFilterChange(event.target.value as "all" | CarPrintStatus)
              }
              className="h-10.5 rounded-xl border border-blue-100 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-2xs outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">สถานะพิมพ์ทั้งหมด</option>
              <option value="Y">พิมพ์แล้ว (Y)</option>
              <option value="N">ยังไม่พิมพ์ (N)</option>
            </select>

            <div className="relative min-w-0 sm:w-72">
              <Search
                size={16}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-blue-500"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="ค้นหาทะเบียน, ยี่ห้อ, ชื่อเจ้าของรถ..."
                aria-label="ค้นหาทะเบียนรถ"
                className="h-10.5 w-full rounded-xl border border-blue-100 bg-white pr-8 pl-9.5 text-sm text-slate-800 shadow-2xs outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="ล้างคำค้นหา"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-blue-600"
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
              aria-label="รีเฟรชข้อมูลทะเบียนรถ"
              className="inline-flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mx-5 mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto" aria-busy={loading}>
        <table className="w-full min-w-[1020px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-blue-200/60 bg-linear-to-r from-blue-50/90 via-indigo-50/70 to-teal-50/60 text-xs font-bold text-slate-700 dark:border-slate-800 dark:from-slate-800 dark:via-blue-950/30 dark:to-teal-950/20 dark:text-slate-300">
              <th scope="col" className="w-20 px-5 py-3.5">
                ลำดับ
              </th>
              <th scope="col" className="px-5 py-3.5">
                ทะเบียน / จังหวัด
              </th>
              <th scope="col" className="px-5 py-3.5">
                ยี่ห้อ / รุ่น / สี
              </th>
              <th scope="col" className="px-5 py-3.5">
                ประเภทรถ
              </th>
              <th scope="col" className="px-5 py-3.5">
                ผู้ถือครองรถ
              </th>
              <th scope="col" className="w-40 px-5 py-3.5 text-center">
                สถานะพิมพ์
              </th>
              <th scope="col" className="w-44 px-5 py-3.5 text-center">
                จัดการ
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-16 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <LoaderCircle
                      size={30}
                      className="animate-spin text-blue-600"
                    />
                    <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                      กำลังโหลดข้อมูลทะเบียนรถ...
                    </p>
                  </div>
                </td>
              </tr>
            ) : visibleCars.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
                    <CarFront size={26} />
                  </div>
                  <p className="mt-3 text-sm font-extrabold text-slate-800 dark:text-white">
                    ไม่พบข้อมูลทะเบียนรถ
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {search.trim() || printFilter !== "all"
                      ? "ลองเปลี่ยนคำค้นหาหรือตัวกรองเพื่อดูรายการทั้งหมด"
                      : "ยังไม่มีข้อมูลทะเบียนรถในระบบ"}
                  </p>
                </td>
              </tr>
            ) : (
              visibleCars.map((car, index) => {
                const rowNumber = startIndex + index + 1;
                const isPrinted = car.print_status === "Y";
                const isToggling = togglingId === car.car_license_id;
                const mappedOwner =
                  car.ac_id != null ? accountMap.get(car.ac_id) : undefined;
                const ownerDisplay =
                  car.owner_name || mappedOwner?.name || "-";
                const deptDisplay =
                  car.dep_name || mappedOwner?.description || "";

                return (
                  <tr
                    key={car.car_license_id}
                    className={`group transition-colors hover:bg-blue-50/60 dark:hover:bg-blue-950/20 ${
                      index % 2 === 0
                        ? "bg-white dark:bg-slate-900"
                        : "bg-slate-50/50 dark:bg-slate-900/80"
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg border border-blue-100 bg-blue-50/80 px-2.5 py-1 font-mono text-xs font-bold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                        #{rowNumber}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <p className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                        {car.car_license}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <MapPin size={12} className="shrink-0 text-blue-500" />
                        <span>{car.car_province || "-"}</span>
                      </p>
                    </td>

                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-800 dark:text-slate-100">
                        {[car.car_brand, car.car_model]
                          .filter(Boolean)
                          .join(" ") || "-"}
                      </p>
                      {car.car_color && (
                        <span className="mt-0.5 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          สี{car.car_color}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
                        {car.car_type || "-"}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-start gap-2">
                        <UserRound
                          size={15}
                          className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-400"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                            {ownerDisplay}
                          </p>
                          {deptDisplay && (
                            <p className="truncate text-[11px] text-slate-400">
                              {deptDisplay}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <button
                        type="button"
                        disabled={isToggling}
                        onClick={() => onTogglePrintStatus(car)}
                        title="คลิกเพื่อเปลี่ยนสถานะการพิมพ์สติกเกอร์"
                        className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition disabled:opacity-50 ${
                          isPrinted
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                        }`}
                      >
                        {isToggling ? (
                          <LoaderCircle size={13} className="animate-spin" />
                        ) : isPrinted ? (
                          <CheckCircle2 size={13} />
                        ) : (
                          <Clock size={13} />
                        )}
                        <span>{isPrinted ? "พิมพ์แล้ว (Y)" : "ยังไม่พิมพ์ (N)"}</span>
                      </button>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(car)}
                          aria-label={`แก้ไข ${car.car_license}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-200/80 bg-linear-to-r from-amber-50 to-orange-50 px-3 text-xs font-bold text-amber-700 shadow-2xs transition hover:-translate-y-0.5 hover:from-amber-500 hover:to-orange-500 hover:text-white dark:border-amber-500/20 dark:from-amber-500/10 dark:to-orange-500/10 dark:text-amber-300"
                        >
                          <PencilLine size={14} />
                          <span>แก้ไข</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(car)}
                          aria-label={`ลบ ${car.car_license}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200/80 bg-linear-to-r from-rose-50 to-red-50 px-3 text-xs font-bold text-rose-600 shadow-2xs transition hover:-translate-y-0.5 hover:from-rose-600 hover:to-red-600 hover:text-white dark:border-rose-500/25 dark:from-rose-500/15 dark:to-red-500/15 dark:text-rose-300"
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

      {/* Pagination */}
      <TablePagination
        page={currentPage}
        pageSize={safePageSize}
        totalItems={cars.length}
        totalPages={totalPages}
        pageSizeOptions={CARS_PAGE_SIZES}
        isLoading={loading}
        itemLabel="คัน"
        ariaLabel="แบ่งหน้าทะเบียนยานพาหนะ"
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </section>
  );
}
