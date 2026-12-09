"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  Building2,
  CalendarDays,
  FileSpreadsheet,
  LoaderCircle,
  Moon,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Sunset,
  Users,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import SearchableDropdown, {
  type DropdownOption,
} from "@/components/common/SearchableDropdown";
import { api, ApiError, BASE_PATH } from "@/lib/api";
import type {
  DepartmentOption,
  GroupAttendanceApiResponse,
  GroupAttendanceSummary,
} from "@/lib/attendance-query";
import {
  formatThaiShortDate,
  type WorkAttendancePagination,
  type WorkAttendanceRow,
} from "@/types/attendanceType";
import WorkProfileTable from "../workProfile/WorkProfileTable";
import WorkGroupPrintModal from "./WorkGroupPrintModal";

const ENDPOINT = "/attendance/group";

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

interface WorkGroupProps {
  userRole: "admin" | "member" | "user";
  preparedBy?: string;
  initialData?: GroupAttendanceApiResponse;
  initialDepId?: number | null;
  initialStartDate?: string;
  initialEndDate?: string;
}

export default function WorkGroup({
  userRole,
  preparedBy,
  initialData,
  initialDepId,
  initialStartDate,
  initialEndDate,
}: WorkGroupProps) {
  const canAccess = userRole === "admin" || userRole === "member";
  const defaultRange = getCurrentMonthRange();

  // DATE PICKER REFS (showPicker)
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);

  // DEPARTMENTS & FILTERS
  const [departments, setDepartments] = useState<DepartmentOption[]>(
    initialData?.departments ?? [],
  );
  const [selectedDepId, setSelectedDepId] = useState<string>(
    initialDepId != null
      ? String(initialDepId)
      : initialData?.department?.dep_id != null
        ? String(initialData.department.dep_id)
        : "",
  );
  const [activeDepartment, setActiveDepartment] =
    useState<DepartmentOption | null>(initialData?.department ?? null);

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

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // TABLE & PAGINATION
  const [records, setRecords] = useState<WorkAttendanceRow[]>(
    initialData?.records ?? [],
  );
  const [summary, setSummary] = useState<GroupAttendanceSummary>(
    initialData?.summary ?? {
      totalRecords: 0,
      uniqueStaffCount: 0,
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
  const [accessDenied, setAccessDenied] = useState(!canAccess);
  const [refreshKey, setRefreshKey] = useState(0);

  // PRINT MODAL STATE
  const [printOpen, setPrintOpen] = useState(false);
  const [printLoading, setPrintLoading] = useState(false);
  const [printRecords, setPrintRecords] = useState<WorkAttendanceRow[]>([]);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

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
          // ignore if already open
        }
      }
    },
    [],
  );

  // ======================================================
  // FETCH DEPARTMENT ATTENDANCE FROM /api/attendance/group
  // ======================================================
  useEffect(() => {
    if (!canAccess) return;

    const isInitialExactMatch =
      initialData &&
      refreshKey === 0 &&
      page === initialData.pagination.page &&
      pageSize === initialData.pagination.pageSize &&
      debouncedSearch === "" &&
      selectedDepId ===
        (initialDepId != null
          ? String(initialDepId)
          : initialData.department?.dep_id != null
            ? String(initialData.department.dep_id)
            : "") &&
      appliedRange.startDate === (initialStartDate ?? defaultRange.startDate) &&
      appliedRange.endDate === (initialEndDate ?? defaultRange.endDate);

    if (isInitialExactMatch) return;

    const controller = new AbortController();

    async function fetchGroupAttendance() {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          startDate: appliedRange.startDate,
          endDate: appliedRange.endDate,
          page: String(page),
          pageSize: String(pageSize),
        });

        if (selectedDepId) {
          params.set("depId", selectedDepId);
        }
        if (debouncedSearch) {
          params.set("search", debouncedSearch);
        }

        const res = await api.get<GroupAttendanceApiResponse>(
          `${ENDPOINT}?${params.toString()}`,
          {
            signal: controller.signal,
            cache: "no-store",
          },
        );

        if (controller.signal.aborted) return;

        if (res.data) {
          if (Array.isArray(res.data.departments)) {
            setDepartments(res.data.departments);
          }
          setActiveDepartment(res.data.department ?? null);
          if (!selectedDepId && res.data.department?.dep_id) {
            setSelectedDepId(String(res.data.department.dep_id));
          }
          setRecords(Array.isArray(res.data.records) ? res.data.records : []);
          setSummary(res.data.summary);
          setPagination(res.data.pagination);
        }

        setAccessDenied(false);
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        if (err instanceof ApiError) {
          if (err.status === 401) {
            toast.error("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่");
            window.location.replace(
              new URL(`${BASE_PATH}/`, window.location.origin).toString(),
            );
            return;
          }
          if (err.status === 403) {
            setAccessDenied(true);
            return;
          }
          setError(err.message);
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "ไม่สามารถโหลดรายงานการลงเวลาตามแผนกได้",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchGroupAttendance();
    return () => controller.abort();
  }, [
    canAccess,
    initialData,
    initialDepId,
    initialStartDate,
    initialEndDate,
    defaultRange.startDate,
    defaultRange.endDate,
    selectedDepId,
    appliedRange.startDate,
    appliedRange.endDate,
    debouncedSearch,
    page,
    pageSize,
    refreshKey,
  ]);

  const departmentOptions = useMemo<DropdownOption[]>(() => {
    return departments.map((dept) => ({
      value: String(dept.dep_id),
      label: dept.dep_name,
    }));
  }, [departments]);

  const currentDepartmentName = useMemo(() => {
    if (activeDepartment?.dep_name) return activeDepartment.dep_name;
    const found = departments.find((d) => String(d.dep_id) === selectedDepId);
    return found?.dep_name ?? "หน่วยงาน / แผนก";
  }, [activeDepartment, departments, selectedDepId]);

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
  // OPEN PRINT PREVIEW (โหลดรายการทั้งแผนกในช่วงวันที่)
  // ======================================================
  const handleOpenPrint = async () => {
    if (printLoading || !selectedDepId) return;
    setPrintLoading(true);

    try {
      const params = new URLSearchParams({
        depId: selectedDepId,
        startDate: appliedRange.startDate,
        endDate: appliedRange.endDate,
        printAll: "true",
      });

      if (debouncedSearch) {
        params.set("search", debouncedSearch);
      }

      const res = await api.get<GroupAttendanceApiResponse>(
        `${ENDPOINT}?${params.toString()}`,
        { cache: "no-store" },
      );

      const list = res.data?.records ?? [];
      if (list.length === 0) {
        toast.info("ไม่มีรายการลงเวลาของแผนกนี้ในช่วงวันที่ที่เลือก");
        return;
      }

      setPrintRecords(list);
      setPrintOpen(true);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "ไม่สามารถเตรียมรายงานสำหรับสั่งพิมพ์ได้",
      );
    } finally {
      setPrintLoading(false);
    }
  };

  // ======================================================
  // ACCESS DENIED VIEW (สำหรับ ac_role === "user")
  // ======================================================
  if (accessDenied) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-rose-200 bg-white p-10 text-center shadow-sm dark:border-rose-900/50 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
          <ShieldAlert size={30} />
        </div>
        <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
          ไม่มีสิทธิ์เข้าถึงรายงานการลงเวลาประจำแผนก
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm dark:text-slate-400">
          หน้านี้สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) และหัวหน้างาน /
          เจ้าหน้าที่ประจำหน่วยงาน (Member) เท่านั้น
        </p>
      </div>
    );
  }

  const afternoonAndNightCount = summary.afternoonCount + summary.nightCount;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 pb-10">
      {/* ======================================================
          1. HERO HEADER BANNER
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
              <FileSpreadsheet size={26} strokeWidth={1.9} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                  รายงานการลงเวลาปฏิบัติงานประจำแผนก
                </h1>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-0.5 text-xs font-bold backdrop-blur-md">
                  <ShieldCheck size={13} className="text-cyan-200" />
                  <span className="uppercase">{userRole}</span>
                </span>
              </div>

              <p className="mt-1 text-xs leading-relaxed text-blue-100 sm:text-sm">
                หน่วยงาน:{" "}
                <strong className="font-extrabold text-white">
                  {currentDepartmentName}
                </strong>{" "}
                • ช่วงวันที่ {formatThaiShortDate(appliedRange.startDate)} –{" "}
                {formatThaiShortDate(appliedRange.endDate)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={triggerRefresh}
              title="รีเฟรชข้อมูล"
              aria-label="รีเฟรชรายงานประจำแผนก"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>

            <button
              type="button"
              disabled={
                loading ||
                printLoading ||
                !selectedDepId ||
                summary.totalRecords === 0
              }
              onClick={() => void handleOpenPrint()}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-xs font-extrabold text-blue-700 shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-blue-50 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
            >
              {printLoading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Printer size={17} />
              )}
              <span>พิมพ์รายงานแผนก (A4)</span>
            </button>
          </div>
        </div>
      </section>

      {/* ======================================================
          2. DEPARTMENT SELECTOR & DATE RANGE FILTER BAR
      ====================================================== */}
      <section className="space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
          {/* เลือกแผนก / ฝ่าย */}
          <div className="space-y-1.5 lg:col-span-4">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              เลือกแผนก / ฝ่าย <span className="text-rose-500">*</span>
            </label>
            <SearchableDropdown
              value={selectedDepId}
              onChange={(val) => {
                setSelectedDepId(val);
                setPage(1);
              }}
              options={departmentOptions}
              placeholder="-- เลือกแผนก / ฝ่าย --"
              searchPlaceholder="พิมพ์ค้นหาชื่อแผนก..."
              emptyMessage="ไม่พบแผนกที่ค้นหา"
              clearable={false}
              disabled={loading && departments.length === 0}
              leadingIcon={<Building2 size={16} className="text-indigo-600" />}
            />
          </div>

          {/* ช่วงวันที่ */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              applyDateRange(startDate, endDate);
            }}
            className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end lg:col-span-8"
          >
            {/* ตั้งแต่วันที่ */}
            <div className="space-y-1.5">
              <label
                htmlFor="group-start-date"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                ตั้งแต่วันที่
              </label>
              <div className="relative">
                <input
                  ref={startDateRef}
                  id="group-start-date"
                  type="date"
                  value={startDate}
                  onClick={() => openDatePicker(startDateRef)}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="h-11 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-3.5 text-sm font-medium text-slate-800 transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white [&::-webkit-calendar-picker-indicator]:opacity-0"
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
                htmlFor="group-end-date"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                ถึงวันที่
              </label>
              <div className="relative">
                <input
                  ref={endDateRef}
                  id="group-end-date"
                  type="date"
                  value={endDate}
                  onClick={() => openDatePicker(endDateRef)}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="h-11 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-3.5 text-sm font-medium text-slate-800 transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white [&::-webkit-calendar-picker-indicator]:opacity-0"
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
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 px-5 text-xs font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-60"
            >
              <Search size={15} />
              <span>แสดงข้อมูลตามช่วงวันที่</span>
            </button>
          </form>
        </div>

        {/* แถวล่าง: ปุ่มเลือกช่วงวันที่ด่วน + ช่องค้นหาชื่อเจ้าหน้าที่ */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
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

          <div className="relative w-full sm:w-80">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-blue-500"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="ค้นหาชื่อ-สกุล หรือตำแหน่งในแผนก..."
              aria-label="ค้นหาเจ้าหน้าที่ในแผนก"
              className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-8 pl-9 text-xs font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="ล้างคำค้นหา"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-blue-600"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ======================================================
          3. SUMMARY STATS CARDS
      ====================================================== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              เจ้าหน้าที่ที่มาปฏิบัติงาน
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Users size={18} />
            </span>
          </div>
          <p className="font-mono mt-3 text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
            {loading ? "..." : summary.uniqueStaffCount.toLocaleString("th-TH")}{" "}
            <span className="font-sans text-xs font-semibold text-slate-400">
              คน
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-theme-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              รายการลงเวลาทั้งหมด
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
              <CalendarDays size={18} />
            </span>
          </div>
          <p className="font-mono mt-3 text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
            {loading ? "..." : summary.totalRecords.toLocaleString("th-TH")}{" "}
            <span className="font-sans text-xs font-semibold text-slate-400">
              รายการ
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
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
              {summary.nightCount > 0 ? (
                <Moon size={18} />
              ) : (
                <Sunset size={18} />
              )}
            </span>
          </div>
          <p className="font-mono mt-3 text-2xl font-extrabold text-amber-600 tabular-nums dark:text-amber-300">
            {loading ? "..." : afternoonAndNightCount.toLocaleString("th-TH")}{" "}
            <span className="font-sans text-xs font-semibold text-slate-400">
              ครั้ง (บ่าย {summary.afternoonCount} / ดึก {summary.nightCount})
            </span>
          </p>
        </div>
      </div>

      {/* ======================================================
          4. DEPARTMENT ATTENDANCE TABLE + PAGINATION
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
          5. A4 DEPARTMENT PRINT MODAL
      ====================================================== */}
      <WorkGroupPrintModal
        isOpen={printOpen}
        departmentName={currentDepartmentName}
        records={printRecords}
        summary={summary}
        startDate={appliedRange.startDate}
        endDate={appliedRange.endDate}
        preparedBy={preparedBy}
        onClose={() => setPrintOpen(false)}
      />
    </div>
  );
}
