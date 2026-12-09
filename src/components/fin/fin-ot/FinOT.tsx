"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

import { api, ApiError, BASE_PATH } from "@/lib/api";
import FinSalarySlipModal from "../FinSalarySlipModal";
import {
  calculateOtSummary,
  extractBuddhistYear,
  formatThaiFullDate,
  formatThaiMonthYear,
  resolveBankName,
  type FinOtRecord,
  type FinPersonProfile,
} from "../finUtils";
import FinOTHeader from "./FinOTHeader";
import FinOTStats from "./FinOTStats";
import FinOTTable from "./FinOTTable";

interface FinOtApiResponse {
  success?: boolean;
  message?: string;
  data?: FinOtRecord[];
  profile?: FinPersonProfile | null;
}

interface FinOTProps {
  initialOts?: FinOtRecord[];
  person?: FinPersonProfile | null;
  bankAccountNumber?: string | null;
  bankName?: string | null;
  endpoint?: string;
}

export default function FinOT({
  initialOts,
  person = null,
  bankAccountNumber = null,
  bankName = null,
  endpoint = "/fin/ot",
}: FinOTProps) {
  const [ots, setOts] = useState<FinOtRecord[]>(initialOts ?? []);
  const [profile, setProfile] = useState<FinPersonProfile | null>(person);
  const [isLoading, setIsLoading] = useState(!initialOts);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedOt, setSelectedOt] = useState<FinOtRecord | null>(null);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (initialOts && refreshKey === 0) return;

    const controller = new AbortController();

    async function loadOtRecords() {
      setIsLoading(true);
      setError(null);

      try {
        const res = await api.get<FinOtRecord[]>(endpoint, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (controller.signal.aborted) return;

        const payload = res as unknown as FinOtApiResponse;
        setOts(Array.isArray(payload.data) ? payload.data : []);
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
            : "ไม่สามารถโหลดข้อมูลค่าตอบแทน (OT) ได้ในขณะนี้",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadOtRecords();
    return () => controller.abort();
  }, [initialOts, refreshKey, endpoint]);

  const sortedOts = useMemo(() => {
    return [...ots].sort((a, b) => {
      const dateA = a.gMonth || a.otDatePay || "";
      const dateB = b.gMonth || b.otDatePay || "";
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return b.otId - a.otId;
    });
  }, [ots]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const row of sortedOts) {
      const y = extractBuddhistYear(row.gMonth || row.otDatePay);
      if (y) years.add(y);
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [sortedOts]);

  const filteredOts = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("th-TH");

    return sortedOts.filter((row) => {
      const rowYear = extractBuddhistYear(row.gMonth || row.otDatePay);
      if (selectedYear !== "all" && rowYear !== selectedYear) {
        return false;
      }

      if (!keyword) return true;

      const monthText = formatThaiMonthYear(row.gMonth);
      const payDateText = formatThaiFullDate(row.otDatePay);
      const bankText = resolveBankName(row, bankName);

      return `${monthText} ${payDateText} ${bankText}`
        .toLocaleLowerCase("th-TH")
        .includes(keyword);
    });
  }, [sortedOts, selectedYear, search, bankName]);

  const kpiStats = useMemo(() => {
    let sumIncome = 0;
    let sumDeduction = 0;
    let latestNet = 0;

    filteredOts.forEach((row, idx) => {
      const calc = calculateOtSummary(row);
      sumIncome += calc.totalIncome;
      sumDeduction += calc.totalDeduction;
      if (idx === 0) {
        latestNet = calc.netIncome;
      }
    });

    return {
      latestNet,
      latestMonth: filteredOts[0]
        ? formatThaiMonthYear(filteredOts[0].gMonth)
        : "-",
      sumIncome,
      sumDeduction,
      count: filteredOts.length,
    };
  }, [filteredOts]);

  const totalPages = Math.max(1, Math.ceil(filteredOts.length / pageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const startIndex = (safePage - 1) * pageSize;
  const visibleRows = filteredOts.slice(startIndex, startIndex + pageSize);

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

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <FinOTHeader
        fullName={personFullName}
        departmentName={personDepartment}
        positionName={personPosition}
      />

      <FinOTStats
        latestNet={kpiStats.latestNet}
        latestMonth={kpiStats.latestMonth}
        sumIncome={kpiStats.sumIncome}
        sumDeduction={kpiStats.sumDeduction}
        count={kpiStats.count}
        selectedYear={selectedYear}
        isLoading={isLoading}
      />

      <FinOTTable
        rows={visibleRows}
        totalItems={filteredOts.length}
        isLoading={isLoading}
        error={error}
        selectedYear={selectedYear}
        availableYears={availableYears}
        onYearChange={(year) => {
          setSelectedYear(year);
          setPage(1);
        }}
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onRefresh={triggerRefresh}
        page={safePage}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        onSelectOt={setSelectedOt}
        fallbackBankName={resolvedFallbackBank}
      />

      <FinSalarySlipModal
        ot={selectedOt}
        fullName={personFullName}
        departmentName={personDepartment}
        accountNumber={resolvedAccountNumber}
        fallbackBankName={resolvedFallbackBank}
        onClose={() => setSelectedOt(null)}
      />
    </div>
  );
}
