"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  CalendarClock,
  CalendarDays,
  LoaderCircle,
  Moon,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Sunset,
} from "lucide-react";
import { toast } from "react-toastify";

import { api, ApiError, BASE_PATH } from "@/lib/api";
import {
  formatThaiShortDate,
  type WorkAttendanceApiResponse,
  type WorkAttendancePagination,
  type WorkAttendanceRow,
  type WorkAttendanceSummary,
} from "@/types/attendanceType";
import WorkProfilePrintModal from "./WorkProfilePrintModal";
import WorkProfileTable from "./WorkProfileTable";

const ENDPOINT = "/attendance/my";

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentMonthRange(): { startDate: string; endDate: string } {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    startDate: toIsoDate(first),
    endDate: toIsoDate(last),
  };
}

interface WorkProfileProps {
  initialData?: WorkAttendanceApiResponse;
  initialStartDate?: string;
  initialEndDate?: string;
  ownerName?: string;
}

export default function WorkProfile({
  initialData,
  initialStartDate,
  initialEndDate,
  ownerName,
}: WorkProfileProps) {
  const defaultRange = getCurrentMonthRange();

  // REFS FOR DATE PICKER (showPicker)
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);

  // DATE FILTER STATE
  const [startDate, setStartDate] = useState(
    initialStartDate ?? defaultRange.startDate,
  );
  const [endDate, setEndDate] = useState(
    initialEndDate ?? defaultRange.endDate,
  );
  const [appliedRange, setAppliedRange] = useState({
    startDate: initialStartDate ?? defaultRange.startDate,
    endDate: initialEndDate ?? defaultRange.endDate,
  });

  // TABLE & PAGINATION STATE
  const [records, setRecords] = useState<WorkAttendanceRow[]>(
    initialData?.records ?? [],
  );
  const [summary, setSummary] = useState<WorkAttendanceSummary>(
    initialData?.summary ?? {
      totalDays: 0,
      morningCount: 0,
      afternoonCount: 0,
      nightCount: 0,
    },
  );
  const [pagination, setPagination] = useState<WorkAttendancePagination>(
    initialData?.pagination ?? {
      page: 1,
      pageSize: 10,
      totalItems: 0,
      totalPages: 1,
    },
  );

  const [page, setPage] = useState(initialData?.pagination.page ?? 1);
  const [pageSize, setPageSize] = useState(
    initialData?.pagination.pageSize ?? 10,
  );
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // PRINT MODAL STATE
  const [printOpen, setPrintOpen] = useState(false);
  const [printLoading, setPrintLoading] = useState(false);
  const [printRecords, setPrintRecords] = useState<WorkAttendanceRow[]>([]);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  const openDatePicker = useCallback(
    (inputRef: RefObject<HTMLInputElement | null>) => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      if (typeof el.showPicker === "function") {
        try {
          el.showPicker();
        } catch {
          // ป้องกันกรณีเบราว์เซอร์เปิด Picker ค้างอยู่แล้ว
        }
      }
    },
    [],
  );

  // ======================================================
  // FETCH PAGINATED ATTENDANCE FROM /api/attendance/my
  // ======================================================
  useEffect(() => {
    if (
      initialData &&
      refreshKey === 0 &&
      page === initialData.pagination.page &&
      pageSize === initialData.pagination.pageSize &&
      appliedRange.startDate === (initialStartDate ?? defaultRange.startDate) &&
      appliedRange.endDate === (initialEndDate ?? defaultRange.endDate)
    ) {
      return;
    }

    const controller = new AbortController();

    async function fetchAttendance() {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          startDate: appliedRange.startDate,
          endDate: appliedRange.endDate,
          page: String(page),
          pageSize: String(pageSize),
        });

        const res = await api.get<WorkAttendanceApiResponse>(
          `${ENDPOINT}?${params.toString()}`,
          {
            signal: controller.signal,
            cache: "no-store",
          },
        );

        if (controller.signal.aborted) return;

        if (res.data) {
          setRecords(Array.isArray(res.data.records) ? res.data.records : []);
          setSummary(res.data.summary);
          setPagination(res.data.pagination);
        }
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        if (err instanceof ApiError && err.status === 401) {
          toast.error("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่");
          window.location.replace(
            new URL(`${BASE_PATH}/`, window.location.origin).toString(),
          );
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "ไม่สามารถโหลดประวัติการลงเวลาได้",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchAttendance();
    return () => controller.abort();
  }, [
    initialData,
    initialStartDate,
    initialEndDate,
    defaultRange.startDate,
    defaultRange.endDate,
    appliedRange.startDate,
    appliedRange.endDate,
    page,
    pageSize,
    refreshKey,
  ]);

  // ======================================================
  // DATE RANGE HANDLERS & QUICK PRESETS
  // ======================================================
  const applyDateRange = (nextStart: string, nextEnd: string) => {
    if (!nextStart || !nextEnd) {
      toast.warning("กรุณาเลือกวันที่เริ่มต้นและวันที่สิ้นสุด");
      return;
    }
    const ordered =
      nextStart <= nextEnd
        ? { startDate: nextStart, endDate: nextEnd }
        : { startDate: nextEnd, endDate: nextStart };

    setStartDate(ordered.startDate);
    setEndDate(ordered.endDate);
    setAppliedRange(ordered);
    setPage(1);
  };

  const handlePreset = (
    preset: "today" | "7days" | "thisMonth" | "lastMonth",
  ) => {
    const now = new Date();
    if (preset === "today") {
      const today = toIsoDate(now);
      applyDateRange(today, today);
      return;
    }
    if (preset === "7days") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      applyDateRange(toIsoDate(start), toIsoDate(now));
      return;
    }
    if (preset === "thisMonth") {
      const range = getCurrentMonthRange();
      applyDateRange(range.startDate, range.endDate);
      return;
    }
    const firstLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    applyDateRange(toIsoDate(firstLastMonth), toIsoDate(endLastMonth));
  };

  // ======================================================
  // OPEN PRINT PREVIEW (โหลดรายการทั้งหมดในช่วงวันที่)
  // ======================================================
  const handleOpenPrint = async () => {
    if (printLoading) return;
    setPrintLoading(true);

    try {
      const params = new URLSearchParams({
        startDate: appliedRange.startDate,
        endDate: appliedRange.endDate,
        printAll: "true",
      });

      const res = await api.get<WorkAttendanceApiResponse>(
        `${ENDPOINT}?${params.toString()}`,
        { cache: "no-store" },
      );

      const list = res.data?.records ?? [];
      if (list.length === 0) {
        toast.info("ไม่มีรายการลงเวลาสำหรับสั่งพิมพ์ในช่วงวันที่ที่เลือก");
        return;
      }

      setPrintRecords(list);
      setPrintOpen(true);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "ไม่สามารถเตรียมข้อมูลสำหรับพิมพ์ได้",
      );
    } finally {
      setPrintLoading(false);
    }
  };

  const afternoonAndNightCount = summary.afternoonCount + summary.nightCount;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 pb-10">
      {/* ======================================================
          1. HERO HEADER BANNER (Read-Only View)
      ====================================================== */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-200/80 bg-linear-to-r from-blue-700 via-indigo-600 to-teal-500 p-6 text-white shadow-theme-sm sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-white/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-emerald-300/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-lg backdrop-blur-md">
              <CalendarClock size={26} strokeWidth={1.9} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                  ประวัติการลงเวลาปฏิบัติงาน
                </h1>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-0.5 text-xs font-bold backdrop-blur-md">
                  <ShieldCheck size={13} className="text-cyan-200" />
                  <span>สำหรับตรวจสอบข้อมูล</span>
                </span>
              </div>

              <p className="mt-1 text-xs leading-relaxed text-blue-100 sm:text-sm">
                {ownerName
                  ? `บันทึกเวลาเข้า-ออกงานของ ${ownerName} (ช่วงวันที่ ${formatThaiShortDate(appliedRange.startDate)} – ${formatThaiShortDate(appliedRange.endDate)})`
                  : "ตรวจสอบประวัติบันทึกเวลาเข้า-ออกปฏิบัติงานตามช่วงวันที่ และสั่งพิมพ์รายงานได้ทันที"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={triggerRefresh}
              title="รีเฟรชข้อมูล"
              aria-label="รีเฟรชประวัติการลงเวลา"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>

            <button
              type="button"
              disabled={loading || printLoading || summary.totalDays === 0}
              onClick={() => void handleOpenPrint()}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-xs font-extrabold text-blue-700 shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-blue-50 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
            >
              {printLoading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Printer size={17} />
              )}
              <span>พิมพ์รายงาน (A4)</span>
            </button>
          </div>
        </div>
      </section>

      {/* ======================================================
          2. DATE RANGE FILTER BAR (รองรับ showPicker)
      ====================================================== */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          {/* Date Inputs */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              applyDateRange(startDate, endDate);
            }}
            className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end"
          >
            {/* ตั้งแต่วันที่ */}
            <div className="space-y-1.5">
              <label
                htmlFor="att-start-date"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                ตั้งแต่วันที่
              </label>
              <div className="relative">
                <input
                  ref={startDateRef}
                  id="att-start-date"
                  type="date"
                  value={startDate}
                  onClick={() => openDatePicker(startDateRef)}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="h-10.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-3.5 text-sm font-medium text-slate-800 transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white [&::-webkit-calendar-picker-indicator]:opacity-0"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="เปิดปฏิทินเลือกวันที่เริ่มต้น"
                  onClick={() => openDatePicker(startDateRef)}
                  className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-700"
                >
                  <CalendarDays size={16} />
                </button>
              </div>
            </div>

            {/* ถึงวันที่ */}
            <div className="space-y-1.5">
              <label
                htmlFor="att-end-date"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                ถึงวันที่
              </label>
              <div className="relative">
                <input
                  ref={endDateRef}
                  id="att-end-date"
                  type="date"
                  value={endDate}
                  onClick={() => openDatePicker(endDateRef)}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="h-10.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-3.5 text-sm font-medium text-slate-800 transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white [&::-webkit-calendar-picker-indicator]:opacity-0"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="เปิดปฏิทินเลือกวันที่สิ้นสุด"
                  onClick={() => openDatePicker(endDateRef)}
                  className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-700"
                >
                  <CalendarDays size={16} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10.5 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 px-5 text-xs font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-60"
            >
              <Search size={15} />
              <span>แสดงข้อมูลตามช่วงวันที่</span>
            </button>
          </form>

          {/* Quick Date Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">
              เลือกด่วน:
            </span>
            <button
              type="button"
              onClick={() => handlePreset("today")}
              className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={() => handlePreset("7days")}
              className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              7 วันล่าสุด
            </button>
            <button
              type="button"
              onClick={() => handlePreset("thisMonth")}
              className="h-9 rounded-xl border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
            >
              เดือนนี้
            </button>
            <button
              type="button"
              onClick={() => handlePreset("lastMonth")}
              className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              เดือนที่แล้ว
            </button>
          </div>
        </div>
      </section>

      {/* ======================================================
          3. SUMMARY STATS CARDS (ตามเวร เช้า / บ่าย / ดึก)
      ====================================================== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              จำนวนวันที่มาปฏิบัติงาน
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
              <CalendarDays size={18} />
            </span>
          </div>
          <p className="font-mono mt-3 text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
            {loading ? "..." : summary.totalDays.toLocaleString("th-TH")}{" "}
            <span className="font-sans text-xs font-semibold text-slate-400">
              วัน
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              เข้างานเวรเช้า
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
              <Sun size={18} />
            </span>
          </div>
          <p className="font-mono mt-3 text-2xl font-extrabold text-sky-700 tabular-nums dark:text-sky-300">
            {loading ? "..." : summary.morningCount.toLocaleString("th-TH")}{" "}
            <span className="font-sans text-xs font-semibold text-slate-400">
              ครั้ง
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              เข้างานเวรบ่าย / เวรดึก
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              {summary.nightCount > 0 ? (
                <Moon size={18} />
              ) : (
                <Sunset size={18} />
              )}
            </span>
          </div>
          <p className="font-mono mt-3 text-2xl font-extrabold text-indigo-700 tabular-nums dark:text-indigo-300">
            {loading ? "..." : afternoonAndNightCount.toLocaleString("th-TH")}{" "}
            <span className="font-sans text-xs font-semibold text-slate-400">
              ครั้ง (บ่าย {summary.afternoonCount} / ดึก {summary.nightCount})
            </span>
          </p>
        </div>
      </div>

      {/* ======================================================
          4. READ-ONLY ATTENDANCE TABLE + PAGINATION
      ====================================================== */}
      <WorkProfileTable
        records={records}
        pagination={pagination}
        loading={loading}
        error={error}
        onPageChange={setPage}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setPage(1);
        }}
      />

      {/* ======================================================
          5. A4 PRINT PREVIEW MODAL
      ====================================================== */}
      <WorkProfilePrintModal
        isOpen={printOpen}
        records={printRecords}
        summary={summary}
        startDate={appliedRange.startDate}
        endDate={appliedRange.endDate}
        onClose={() => setPrintOpen(false)}
      />
    </div>
  );
}
