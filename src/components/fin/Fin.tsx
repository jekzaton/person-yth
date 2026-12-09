"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Banknote,
  CalendarDays,
  Clock,
  Eye,
  FileSpreadsheet,
  LoaderCircle,
  Printer,
  RefreshCw,
  Search,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import TablePagination from "@/components/common/TablePagination";
import { api, ApiError, BASE_PATH } from "@/lib/api";
import FinCertificateModal from "./FinCertificateModal";
import {
  buildOtCertificateData,
  buildSalaryCertificateData,
  calculateOtSummary,
  calculateSalarySummary,
  extractBuddhistYear,
  formatMoney,
  formatThaiFullDate,
  formatThaiMonthYear,
  resolveBankName,
  type CertificateDocumentData,
  type FinOtRecord,
  type FinPersonProfile,
  type FinSalaryRecord,
} from "./finUtils";

type FinTab = "salary" | "ot";

interface FinApiResponse {
  success?: boolean;
  message?: string;
  data?: FinSalaryRecord[];
  otData?: FinOtRecord[];
  profile?: FinPersonProfile | null;
}

interface FinProps {
  initialSalaries?: FinSalaryRecord[];
  initialOts?: FinOtRecord[];
  defaultTab?: FinTab;
  person?: FinPersonProfile | null;
  bankAccountNumber?: string | null;
  bankName?: string | null;
  endpoint?: string;
}

const FIN_PAGE_SIZES = [10, 20, 50, 100] as const;

export default function Fin({
  initialSalaries,
  initialOts,
  defaultTab = "salary",
  person = null,
  bankAccountNumber = null,
  bankName = null,
  endpoint = "/fin/salary",
}: FinProps) {
  const [activeTab, setActiveTab] = useState<FinTab>(defaultTab);
  const [salaries, setSalaries] = useState<FinSalaryRecord[]>(
    initialSalaries ?? [],
  );
  const [ots, setOts] = useState<FinOtRecord[]>(initialOts ?? []);
  const [profile, setProfile] = useState<FinPersonProfile | null>(person);

  const [isLoading, setIsLoading] = useState(!initialSalaries);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [certificateData, setCertificateData] =
    useState<CertificateDocumentData | null>(null);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  // ======================================================
  // FETCH SALARY & OT DATA
  // ======================================================
  useEffect(() => {
    if (initialSalaries && refreshKey === 0) return;

    const controller = new AbortController();

    async function loadFinData() {
      setIsLoading(true);
      setError(null);

      try {
        const res = await api.get<FinSalaryRecord[]>(endpoint, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (controller.signal.aborted) return;

        const payload = res as unknown as FinApiResponse;
        setSalaries(Array.isArray(payload.data) ? payload.data : []);
        setOts(Array.isArray(payload.otData) ? payload.otData : []);
        if (payload.profile) {
          setProfile((prev) => prev ?? payload.profile ?? null);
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
            : "ไม่สามารถโหลดข้อมูลการเงินได้ในขณะนี้",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadFinData();
    return () => controller.abort();
  }, [initialSalaries, refreshKey, endpoint]);

  const personFullName = useMemo(() => {
    if (!profile) return "-";
    return (
      [profile.ac_pname, profile.ac_fname, profile.ac_lname]
        .filter(Boolean)
        .join(" ") || "-"
    );
  }, [profile]);

  const personPosition = profile?.ps_name?.trim() || "-";
  const personDepartment = profile?.dep_name?.trim() || "-";
  const resolvedAccountNumber =
    bankAccountNumber?.trim() || profile?.bank_account?.trim() || "";
  const resolvedFallbackBank =
    bankName?.trim() || profile?.bank_name?.trim() || null;

  // ======================================================
  // NORMALIZE ACTIVE TAB ROWS
  // ======================================================
  const unifiedRows = useMemo(() => {
    if (activeTab === "salary") {
      return [...salaries]
        .sort((a, b) => {
          const dA = a.gMonth || a.salaryDatePay || "";
          const dB = b.gMonth || b.salaryDatePay || "";
          if (dA !== dB) return dB.localeCompare(dA);
          return b.salaryId - a.salaryId;
        })
        .map((row) => {
          const s = calculateSalarySummary(row);
          return {
            key: `sal-${row.salaryId}`,
            gMonth: row.gMonth,
            payDate: row.salaryDatePay,
            bankLabel: resolveBankName(row, resolvedFallbackBank),
            totalIncome: s.totalIncome,
            totalDeduction: s.totalDeduction,
            netIncome: s.netIncome,
            openCertificate: () =>
              setCertificateData(
                buildSalaryCertificateData(row, {
                  fullName: personFullName,
                  positionName: personPosition,
                  departmentName: personDepartment,
                  accountNumber: resolvedAccountNumber,
                  fallbackBankName: resolvedFallbackBank,
                }),
              ),
          };
        });
    }

    return [...ots]
      .sort((a, b) => {
        const dA = a.gMonth || a.otDatePay || "";
        const dB = b.gMonth || b.otDatePay || "";
        if (dA !== dB) return dB.localeCompare(dA);
        return b.otId - a.otId;
      })
      .map((row) => {
        const s = calculateOtSummary(row);
        return {
          key: `ot-${row.otId}`,
          gMonth: row.gMonth,
          payDate: row.otDatePay,
          bankLabel: resolveBankName(row, resolvedFallbackBank),
          totalIncome: s.totalIncome,
          totalDeduction: s.totalDeduction,
          netIncome: s.netIncome,
          openCertificate: () =>
            setCertificateData(
              buildOtCertificateData(row, {
                fullName: personFullName,
                positionName: personPosition,
                departmentName: personDepartment,
                accountNumber: resolvedAccountNumber,
                fallbackBankName: resolvedFallbackBank,
              }),
            ),
        };
      });
  }, [
    activeTab,
    salaries,
    ots,
    personFullName,
    personPosition,
    personDepartment,
    resolvedAccountNumber,
    resolvedFallbackBank,
  ]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const row of unifiedRows) {
      const y = extractBuddhistYear(row.gMonth || row.payDate);
      if (y) years.add(y);
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [unifiedRows]);

  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("th-TH");

    return unifiedRows.filter((row) => {
      const rowYear = extractBuddhistYear(row.gMonth || row.payDate);
      if (selectedYear !== "all" && rowYear !== selectedYear) {
        return false;
      }

      if (!keyword) return true;

      const monthText = formatThaiMonthYear(row.gMonth);
      const payDateText = formatThaiFullDate(row.payDate);

      return `${monthText} ${payDateText} ${row.bankLabel}`
        .toLocaleLowerCase("th-TH")
        .includes(keyword);
    });
  }, [unifiedRows, selectedYear, search]);

  const kpiStats = useMemo(() => {
    const latest = filteredRows[0];
    let sumIncome = 0;
    let sumDeduction = 0;

    for (const row of filteredRows) {
      sumIncome += row.totalIncome;
      sumDeduction += row.totalDeduction;
    }

    return {
      latestNet: latest?.netIncome ?? 0,
      latestMonth: latest ? formatThaiMonthYear(latest.gMonth) : "-",
      sumIncome,
      sumDeduction,
      count: filteredRows.length,
    };
  }, [filteredRows]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const startIndex = (safePage - 1) * pageSize;
  const visibleRows = filteredRows.slice(startIndex, startIndex + pageSize);

  const handleTabChange = (tab: FinTab) => {
    setActiveTab(tab);
    setSelectedYear("all");
    setSearch("");
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      {/* ======================================================
          1. HERO HEADER BANNER + TABS (เงินเดือน / ค่าตอบแทน OT)
      ====================================================== */}
      <div className="shadow-theme-sm relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-teal-400/15 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-6">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/20">
              <Wallet size={24} strokeWidth={1.9} />
            </div>

            <div className="min-w-0">
              <h1 className="bg-linear-to-r from-slate-900 via-blue-950 to-indigo-950 bg-clip-text text-xl font-extrabold tracking-tight text-transparent sm:text-2xl dark:from-white dark:via-blue-100 dark:to-indigo-200">
                ใบรับรองการจ่ายเงินเดือน
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                คลิกที่ชื่อเดือนเพื่อเปิดใบรับรองและสั่งพิมพ์เอกสารขนาด A4
              </p>
            </div>
          </div>

          {personFullName !== "-" && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-blue-100/90 bg-blue-50/70 px-3.5 py-2 text-xs dark:border-blue-500/20 dark:bg-blue-500/10">
              <UserRound
                size={15}
                className="text-blue-600 dark:text-blue-300"
              />
              <span className="font-bold text-slate-800 dark:text-white">
                {personFullName}
              </span>
              {personDepartment !== "-" && (
                <>
                  <span className="hidden text-slate-400 sm:inline">•</span>
                  <span className="hidden font-medium text-blue-700 sm:inline dark:text-blue-300">
                    {personDepartment}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Switch Tabs: เงินเดือน vs ค่าตอบแทน OT */}
        {/* <div className="flex gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={() => handleTabChange("salary")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              activeTab === "salary"
                ? "bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <Banknote size={15} />
            <span>เงินเดือน ({salaries.length})</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("ot")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              activeTab === "ot"
                ? "bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <Clock size={15} />
            <span>ค่าตอบแทน / OT ({ots.length})</span>
          </button>
        </div> */}
      </div>

      {/* ======================================================
          2. KPI SUMMARY CARDS
      ====================================================== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="shadow-theme-xs relative overflow-hidden rounded-2xl border border-blue-200/80 bg-linear-to-br from-blue-600 via-indigo-600 to-teal-600 p-5 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-100">
              รับสุทธิงวดล่าสุด
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
              <Banknote size={17} />
            </span>
          </div>
          <p className="mt-3 font-mono text-2xl font-extrabold tabular-nums">
            {formatMoney(kpiStats.latestNet)}
          </p>
          <p className="mt-1 text-[11px] text-blue-100">
            ประจำเดือน {kpiStats.latestMonth}
          </p>
        </div>

        <div className="shadow-theme-xs rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              รวมรับ{selectedYear === "all" ? "ทั้งหมด" : `ปี ${selectedYear}`}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <ArrowUpCircle size={17} />
            </span>
          </div>
          <p className="mt-3 font-mono text-xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-300">
            {formatMoney(kpiStats.sumIncome)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">บาท</p>
        </div>

        <div className="shadow-theme-xs rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              รวมหัก{selectedYear === "all" ? "ทั้งหมด" : `ปี ${selectedYear}`}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
              <ArrowDownCircle size={17} />
            </span>
          </div>
          <p className="mt-3 font-mono text-xl font-extrabold text-rose-600 tabular-nums dark:text-rose-300">
            {formatMoney(kpiStats.sumDeduction)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">บาท</p>
        </div>

        <div className="shadow-theme-xs rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              จำนวนงวดที่แสดง
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <FileSpreadsheet size={17} />
            </span>
          </div>
          <p className="mt-3 font-mono text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
            {kpiStats.count.toLocaleString("th-TH")}{" "}
            <span className="font-sans text-xs font-semibold text-slate-400">
              งวด
            </span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            รองรับการสั่งพิมพ์ขนาด A4
          </p>
        </div>
      </div>

      {/* ======================================================
          3. DATA TABLE & PAGINATION
      ====================================================== */}
      <section className="shadow-theme-xs overflow-hidden rounded-3xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

        <div className="border-b border-blue-100/80 bg-linear-to-r from-blue-50/85 via-indigo-50/50 to-teal-50/60 px-5 py-4.5 sm:px-6 dark:border-slate-800 dark:from-blue-950/35 dark:via-indigo-950/25 dark:to-teal-950/15">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-2xs">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                    {activeTab === "salary"
                      ? "รายการจ่ายเงินเดือนรายเดือน"
                      : "รายการจ่ายค่าตอบแทน (OT) รายเดือน"}
                  </h2>
                  <span className="rounded-full border border-blue-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300">
                    {filteredRows.length.toLocaleString("th-TH")} งวด
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  กดเลือกชื่อเดือนเพื่อดูใบรับรองและสั่งพิมพ์เอกสาร
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <select
                aria-label="กรองตามปี พ.ศ."
                value={selectedYear}
                onChange={(event) => {
                  setSelectedYear(event.target.value);
                  setPage(1);
                }}
                className="h-10.5 rounded-xl border border-blue-100 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-2xs outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="all">ทุกปี พ.ศ.</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    ปี พ.ศ. {y}
                  </option>
                ))}
              </select>

              <div className="relative min-w-0 sm:w-64">
                <Search
                  size={16}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-blue-500"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="ค้นหาเดือน, วันที่โอนเงิน..."
                  aria-label="ค้นหารายการ"
                  className="h-10.5 w-full rounded-xl border border-blue-100 bg-white pr-8 pl-9.5 text-sm text-slate-800 shadow-2xs outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    aria-label="ล้างคำค้นหา"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-blue-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={triggerRefresh}
                title="รีเฟรชข้อมูล"
                aria-label="รีเฟรชข้อมูล"
                className="inline-flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
              >
                <RefreshCw
                  size={16}
                  className={isLoading ? "animate-spin" : ""}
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

        <div className="overflow-x-auto" aria-busy={isLoading}>
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-blue-200/60 bg-linear-to-r from-blue-50/90 via-indigo-50/70 to-teal-50/60 text-xs font-bold text-slate-700 dark:border-slate-800 dark:from-slate-800 dark:via-blue-950/30 dark:to-teal-950/20 dark:text-slate-300">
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
                  <td colSpan={7} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <LoaderCircle
                        size={30}
                        className="animate-spin text-blue-600"
                      />
                      <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                        กำลังโหลดข้อมูล...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
                      <Wallet size={26} />
                    </div>
                    <p className="mt-3 text-sm font-extrabold text-slate-800 dark:text-white">
                      {activeTab === "salary"
                        ? "ไม่พบข้อมูลเงินเดือน"
                        : "ไม่พบข้อมูลค่าตอบแทน (OT)"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {search.trim() || selectedYear !== "all"
                        ? "ลองเปลี่ยนปี พ.ศ. หรือล้างคำค้นหาเพื่อดูรายการทั้งหมด"
                        : "ยังไม่มีข้อมูลในระบบ"}
                    </p>
                  </td>
                </tr>
              ) : (
                visibleRows.map((row, index) => {
                  const rowNumber = startIndex + index + 1;
                  const monthLabel = formatThaiMonthYear(row.gMonth);

                  return (
                    <tr
                      key={row.key}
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
                        <button
                          type="button"
                          onClick={row.openCertificate}
                          className="group/btn inline-flex items-center gap-2.5 text-left"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-2xs transition-transform group-hover/btn:scale-105">
                            <CalendarDays size={16} />
                          </span>
                          <div>
                            <span className="block text-sm font-extrabold text-blue-700 underline-offset-4 group-hover/btn:underline dark:text-blue-300">
                              {monthLabel}
                            </span>
                            <span className="block text-[11px] text-slate-400">
                              {row.bankLabel}
                            </span>
                          </div>
                        </button>
                      </td>

                      <td className="px-5 py-3.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {formatThaiFullDate(row.payDate)}
                      </td>

                      <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                        {formatMoney(row.totalIncome)}
                      </td>

                      <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-rose-600 tabular-nums dark:text-rose-300">
                        {formatMoney(row.totalDeduction)}
                      </td>

                      <td className="px-5 py-3.5 text-right font-mono text-sm font-extrabold text-slate-900 tabular-nums dark:text-white">
                        {formatMoney(row.netIncome)}
                      </td>

                      <td className="px-5 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={row.openCertificate}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-blue-200/90 bg-linear-to-r from-blue-50 to-indigo-50 px-3 text-xs font-bold text-blue-700 shadow-2xs transition hover:-translate-y-0.5 hover:from-blue-600 hover:to-indigo-600 hover:text-white dark:border-blue-500/25 dark:from-blue-500/15 dark:to-indigo-500/15 dark:text-blue-300"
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

        <TablePagination
          page={safePage}
          pageSize={pageSize}
          totalItems={filteredRows.length}
          pageSizeOptions={FIN_PAGE_SIZES}
          isLoading={isLoading}
          itemLabel="งวด"
          ariaLabel="แบ่งหน้ารายการ"
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </section>

      {/* ======================================================
          4. UNIFIED CERTIFICATE MODAL + PRINT (SALARY & OT)
      ====================================================== */}
      <FinCertificateModal
        data={certificateData}
        onClose={() => setCertificateData(null)}
      />
    </div>
  );
}
