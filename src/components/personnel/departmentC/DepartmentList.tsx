"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Building2, RefreshCw } from "lucide-react";

import { api, ApiError } from "@/lib/api";
import type { DepartmentItem } from "@/types/departmentType";

import DepartmentHeader from "./DepartmentHeader";
import DepartmentTable from "./DepartmentTable";
import DepartmentDialog from "./DepartmentDialog";
import DepartmentDeleteDialog from "./DepartmentDeleteDialog";
import DepartmentCreateDialog from "./DepartmentCreateDialog";

const DEPARTMENT_ENDPOINT = "/auth/person/department";

export default function DepartmentList() {
  // ====================================================
  // STATE
  // ====================================================

  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [filteredCount, setFilteredCount] = useState(0);

  const [editingDepartment, setEditingDepartment] =
    useState<DepartmentItem | null>(null);

  const [deletingDepartment, setDeletingDepartment] =
    useState<DepartmentItem | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // ====================================================
  // TRIGGER REFRESH
  // ====================================================

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  // ====================================================
  // FETCH DEPARTMENTS (Safe AbortController Lifecycle)
  // ====================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadDepartments() {
      if (!hasLoaded) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      setError(null);

      try {
        const response = await api.get<DepartmentItem[]>(DEPARTMENT_ENDPOINT, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (controller.signal.aborted) return;

        if (!Array.isArray(response.data)) {
          throw new Error("รูปแบบข้อมูลแผนกไม่ถูกต้อง");
        }

        setDepartments(response.data);
        setHasLoaded(true);
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        if (err instanceof ApiError) {
          switch (err.status) {
            case 401:
              setError("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง");
              break;
            case 403:
              setError("คุณไม่มีสิทธิ์เข้าถึงข้อมูลแผนกและหน่วยงาน");
              break;
            case 404:
              setError("ไม่พบ API สำหรับจัดการข้อมูลแผนก");
              break;
            case 500:
              setError("เซิร์ฟเวอร์ขัดข้อง กรุณาลองใหม่อีกครั้ง");
              break;
            default:
              setError(err.message || "ไม่สามารถโหลดข้อมูลแผนกได้");
          }
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "เกิดข้อผิดพลาดในการโหลดข้อมูลแผนก",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    void loadDepartments();

    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  // ====================================================
  // CALLBACKS
  // ====================================================

  const handleFilteredCountChange = useCallback((count: number) => {
    setFilteredCount(count);
  }, []);

  const handleEdit = useCallback((department: DepartmentItem) => {
    setEditingDepartment(department);
  }, []);

  const handleDelete = useCallback((department: DepartmentItem) => {
    setDeletingDepartment(department);
  }, []);

  const handleOpenCreate = useCallback(() => {
    setIsCreateOpen(true);
  }, []);

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div className="relative mx-auto w-full max-w-[1600px] space-y-6 pb-10">
      {/* Ambient Top Gradient Decoration (Sky -> Cyan -> Teal) */}
      <div className="pointer-events-none absolute inset-x-0 -top-4 -z-10 h-44 rounded-3xl bg-linear-to-r from-sky-500/8 via-cyan-500/8 to-teal-500/8 blur-2xl dark:from-sky-500/12 dark:via-cyan-500/10 dark:to-teal-500/12" />

      {/* HEADER / STATISTICS / ADD BUTTON */}
      <DepartmentHeader
        totalDepartments={departments.length}
        filteredDepartments={filteredCount}
        isLoading={isLoading}
        hasError={Boolean(error)}
        onRefresh={triggerRefresh}
        onAdd={handleOpenCreate}
      />

      {/* REFRESH INDICATOR */}
      {isRefreshing && !isLoading && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-cyan-200/80 bg-linear-to-r from-sky-50/90 via-cyan-50/70 to-teal-50/60 px-4 py-3 text-xs font-semibold text-cyan-800 shadow-2xs dark:border-cyan-500/25 dark:from-sky-500/15 dark:via-cyan-500/10 dark:to-teal-500/10 dark:text-cyan-300"
        >
          <RefreshCw className="h-4 w-4 animate-spin text-cyan-600 dark:text-cyan-400" />
          <span>กำลังอัปเดตข้อมูลแผนกและหน่วยงานล่าสุด...</span>
        </div>
      )}

      {/* INLINE ERROR BANNER */}
      {error && !isLoading && (
        <div
          role="alert"
          className="overflow-hidden rounded-2xl border border-rose-200/80 bg-linear-to-r from-rose-50 via-red-50/70 to-orange-50/50 shadow-xs dark:border-rose-500/25 dark:from-rose-500/15 dark:via-red-500/10 dark:to-orange-500/10"
        >
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
                <AlertCircle className="h-4 w-4" />
              </div>

              <div>
                <p className="text-sm font-bold text-rose-800 dark:text-rose-200">
                  ไม่สามารถโหลดข้อมูลแผนกได้
                </p>
                <p className="mt-0.5 text-xs text-rose-600 dark:text-rose-300">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={triggerRefresh}
              disabled={isLoading || isRefreshing}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 text-xs font-semibold text-rose-700 shadow-2xs transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-500/30 dark:bg-gray-900 dark:text-rose-300 dark:hover:bg-rose-500/15"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>ลองใหม่อีกครั้ง</span>
            </button>
          </div>
        </div>
      )}

      {/* DEPARTMENT TABLE CARD */}
      <div className="shadow-theme-sm overflow-hidden rounded-3xl border border-gray-200/90 bg-white dark:border-gray-800 dark:bg-gray-900">
        {/* Top Gradient Accent Strip */}
        <div className="h-1 w-full bg-linear-to-r from-sky-500 via-cyan-500 to-teal-500" />

        <DepartmentTable
          departments={departments}
          isLoading={isLoading}
          error={error}
          onRefresh={triggerRefresh}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onFilteredCountChange={handleFilteredCountChange}
        />
      </div>

      {/* FOOTER */}
      <div className="flex flex-col items-start justify-between gap-2 border-t border-gray-100 pt-4 text-xs text-gray-400 sm:flex-row sm:items-center dark:border-gray-800">
        <span className="inline-flex items-center gap-1.5">
          <Building2 size={14} className="text-cyan-600 dark:text-cyan-400" />
          <span>ระบบจัดการข้อมูลแผนกและหน่วยงาน · โรงพยาบาลยางตลาด</span>
        </span>

        <span className="font-medium text-gray-400/80">
          Department Management System
        </span>
      </div>

      {/* CREATE DIALOG */}
      {isCreateOpen && (
        <DepartmentCreateDialog
          onClose={() => setIsCreateOpen(false)}
          onSuccess={triggerRefresh}
        />
      )}

      {/* EDIT DIALOG */}
      {editingDepartment && (
        <DepartmentDialog
          department={editingDepartment}
          onClose={() => setEditingDepartment(null)}
          onSuccess={triggerRefresh}
        />
      )}

      {/* DELETE DIALOG */}
      {deletingDepartment && (
        <DepartmentDeleteDialog
          department={deletingDepartment}
          onClose={() => setDeletingDepartment(null)}
          onSuccess={triggerRefresh}
        />
      )}
    </div>
  );
}
