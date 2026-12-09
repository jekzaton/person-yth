"use client";

import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  LoaderCircle,
  Moon,
  Sun,
  Sunset,
  UserRound,
} from "lucide-react";

import TablePagination from "@/components/common/TablePagination";
import {
  ATTENDANCE_PAGE_SIZES,
  formatThaiShortDate,
  formatWorkTime,
  type WorkAttendancePagination,
  type WorkAttendanceRow,
} from "@/types/attendanceType";

interface WorkProfileTableProps {
  records: WorkAttendanceRow[];
  pagination: WorkAttendancePagination;
  loading: boolean;
  error: string | null;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

function ShiftTimeBadge({
  timeValue,
  variant,
}: {
  timeValue: string | null;
  variant: "morning" | "afternoon" | "night" | "out";
}) {
  const formatted = formatWorkTime(timeValue);
  if (formatted === "-") {
    return (
      <span className="text-xs font-medium text-slate-300 dark:text-slate-600">
        -
      </span>
    );
  }

  const styles = {
    morning:
      "border-sky-200/90 bg-sky-50/90 text-sky-700 dark:border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300",
    afternoon:
      "border-amber-200/90 bg-amber-50/90 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300",
    night:
      "border-indigo-200/90 bg-indigo-50/90 text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300",
    out: "border-emerald-200/90 bg-emerald-50/90 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300",
  }[variant];

  return (
    <span
      className={`font-mono inline-flex items-center justify-center rounded-lg border px-2.5 py-1 text-xs font-extrabold tabular-nums ${styles}`}
    >
      {formatted} น.
    </span>
  );
}

export default function WorkProfileTable({
  records,
  pagination,
  loading,
  error,
  onPageChange,
  onPageSizeChange,
}: WorkProfileTableProps) {
  const { page, pageSize, totalItems, totalPages } = pagination;
  const startIndex = (page - 1) * pageSize;
  const isEmpty = loading || records.length === 0;

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

      {error && (
        <div
          role="alert"
          className="mx-5 mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* DATA TABLE */}
      <div
        aria-busy={loading}
        className={`overflow-x-auto transition-all duration-200 ${
          isEmpty ? "min-h-[340px]" : "min-h-0"
        }`}
      >
        <table className="w-full min-w-[960px] border-collapse text-left text-sm">
          <thead>
            {/* แถวหัวตารางชั้นที่ 1 */}
            <tr className="border-b border-blue-200/60 bg-linear-to-r from-blue-50/90 via-indigo-50/70 to-teal-50/60 text-xs font-bold text-slate-700 dark:border-slate-800 dark:from-slate-800 dark:via-blue-950/30 dark:to-teal-950/20 dark:text-slate-300">
              <th
                scope="col"
                rowSpan={2}
                className="w-18 border-r border-blue-100/80 px-4 py-3 text-center dark:border-slate-800"
              >
                ลำดับ
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="min-w-[190px] border-r border-blue-100/80 px-4 py-3 dark:border-slate-800"
              >
                ชื่อ-สกุล
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="min-w-[220px] border-r border-blue-100/80 px-4 py-3 dark:border-slate-800"
              >
                ตำแหน่ง / แผนก
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="w-36 border-r border-blue-100/80 px-4 py-3 whitespace-nowrap dark:border-slate-800"
              >
                วันที่
              </th>
              <th
                scope="col"
                colSpan={3}
                className="border-r border-b border-blue-200/70 bg-blue-100/40 px-4 py-2 text-center text-blue-800 dark:border-slate-700 dark:bg-blue-950/40 dark:text-blue-300"
              >
                เวลาเข้างาน
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="w-32 px-4 py-3 text-center whitespace-nowrap"
              >
                เวลาออก
              </th>
            </tr>

            {/* แถวหัวตารางชั้นที่ 2 (เช้า / บ่าย / ดึก) */}
            <tr className="border-b border-blue-200/60 bg-slate-50/90 text-[11px] font-extrabold text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
              <th
                scope="col"
                className="w-28 border-r border-blue-100/80 px-3 py-2 text-center dark:border-slate-800"
              >
                <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300">
                  <Sun size={12} />
                  <span>เช้า</span>
                </span>
              </th>
              <th
                scope="col"
                className="w-28 border-r border-blue-100/80 px-3 py-2 text-center dark:border-slate-800"
              >
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                  <Sunset size={12} />
                  <span>บ่าย</span>
                </span>
              </th>
              <th
                scope="col"
                className="w-28 border-r border-blue-100/80 px-3 py-2 text-center dark:border-slate-800"
              >
                <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
                  <Moon size={12} />
                  <span>ดึก</span>
                </span>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-0">
                  <div className="flex h-[290px] flex-col items-center justify-center px-6 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-blue-50 via-indigo-50 to-teal-100 dark:from-blue-950 dark:via-indigo-950 dark:to-teal-950">
                      <LoaderCircle
                        size={28}
                        className="animate-spin text-blue-600 dark:text-blue-400"
                      />
                    </div>
                    <p className="mt-3.5 text-sm font-bold text-slate-700 dark:text-slate-200">
                      กำลังดึงประวัติการลงเวลาปฏิบัติงาน...
                    </p>
                  </div>
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-0">
                  <div className="flex h-[290px] flex-col items-center justify-center px-6 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-linear-to-br from-sky-50 via-blue-50 to-teal-100 text-blue-600 dark:border-blue-900 dark:from-blue-950 dark:via-indigo-950 dark:to-teal-950 dark:text-blue-300">
                      <CalendarDays size={28} strokeWidth={1.7} />
                    </div>
                    <h3 className="mt-4 text-sm font-extrabold text-slate-800 dark:text-white">
                      ไม่พบข้อมูลการลงเวลาในช่วงวันที่ที่เลือก
                    </h3>
                    <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                      ลองปรับช่วงวันที่เริ่มต้นหรือวันที่สิ้นสุดด้านบนเพื่อตรวจสอบข้อมูลย้อนหลัง
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              records.map((row, index) => {
                const rowNumber = startIndex + index + 1;

                return (
                  <tr
                    key={`${row.att_date}-${index}`}
                    className={`transition-colors duration-150 hover:bg-blue-50/60 dark:hover:bg-blue-950/20 ${
                      index % 2 === 0
                        ? "bg-white dark:bg-slate-900"
                        : "bg-slate-50/50 dark:bg-slate-900/80"
                    }`}
                  >
                    {/* 1. ลำดับ */}
                    <td className="px-4 py-3.5 text-center">
                      <span className="font-mono inline-flex rounded-lg border border-blue-100 bg-blue-50/80 px-2.5 py-1 text-xs font-bold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                        #{rowNumber.toLocaleString("th-TH")}
                      </span>
                    </td>

                    {/* 2. ชื่อ-สกุล */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
                          <UserRound size={16} />
                        </div>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {row.full_name}
                        </span>
                      </div>
                    </td>

                    {/* 3. ตำแหน่ง / แผนก (อยู่ช่องเดียวกัน) */}
                    <td className="px-4 py-3.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                          <BriefcaseBusiness
                            size={13}
                            className="shrink-0 text-indigo-500"
                          />
                          <span>{row.ps_name || "-"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <Building2
                            size={12}
                            className="shrink-0 text-teal-600 dark:text-teal-400"
                          />
                          <span>{row.dep_name || "-"}</span>
                        </div>
                      </div>
                    </td>

                    {/* 4. วันที่ */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                        <CalendarDays
                          size={14}
                          className="shrink-0 text-blue-500"
                        />
                        {formatThaiShortDate(row.att_date)}
                      </span>
                    </td>

                    {/* 5. เวลาเข้างาน: เช้า */}
                    <td className="px-3 py-3.5 text-center whitespace-nowrap">
                      <ShiftTimeBadge
                        timeValue={row.morning_in}
                        variant="morning"
                      />
                    </td>

                    {/* 6. เวลาเข้างาน: บ่าย */}
                    <td className="px-3 py-3.5 text-center whitespace-nowrap">
                      <ShiftTimeBadge
                        timeValue={row.afternoon_in}
                        variant="afternoon"
                      />
                    </td>

                    {/* 7. เวลาเข้างาน: ดึก */}
                    <td className="px-3 py-3.5 text-center whitespace-nowrap">
                      <ShiftTimeBadge
                        timeValue={row.night_in}
                        variant="night"
                      />
                    </td>

                    {/* 8. เวลาออก */}
                    <td className="px-4 py-3.5 text-center whitespace-nowrap">
                      <ShiftTimeBadge timeValue={row.time_out} variant="out" />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* PAGINATION FOOTER */}
      <TablePagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        totalPages={totalPages}
        pageSizeOptions={[...ATTENDANCE_PAGE_SIZES]}
        isLoading={loading}
        itemLabel="วัน"
        ariaLabel="แบ่งหน้าประวัติการลงเวลาปฏิบัติงาน"
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </section>
  );
}
