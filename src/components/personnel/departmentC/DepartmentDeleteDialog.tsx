"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Hash,
  LoaderCircle,
  Phone,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import { api, ApiError } from "@/lib/api";
import type { DepartmentItem } from "@/types/departmentType";

// ======================================================
// TYPES
// ======================================================

interface DepartmentDeleteDialogProps {
  department: DepartmentItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

// ======================================================
// FOCUS HELPERS
// ======================================================

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "a[href]",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

// ======================================================
// COMPONENT
// ======================================================

export default function DepartmentDeleteDialog({
  department,
  onClose,
  onSuccess,
}: DepartmentDeleteDialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  const [isDeleting, setIsDeleting] = useState(false);

  // ผูก error กับ dep_id เพื่อไม่ต้องเรียก setError(null) ใน useEffect (React 19 Safe)
  const [errorState, setErrorState] = useState<{
    depId: number;
    message: string;
  } | null>(null);

  const activeError =
    department && errorState?.depId === department.dep_id
      ? errorState.message
      : null;

  // ====================================================
  // CLOSE HANDLER
  // ====================================================

  const requestClose = useCallback(() => {
    if (isDeleting) return;
    onClose();
  }, [isDeleting, onClose]);

  // ====================================================
  // KEYBOARD / FOCUS TRAP / BODY SCROLL LOCK
  // ====================================================

  useEffect(() => {
    if (!department) return;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;

    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        requestClose();
        return;
      }

      if (event.key !== "Tab") return;

      const container = dialogRef.current;
      if (!container) return;

      const focusable = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.getClientRects().length > 0);

      if (focusable.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (!container.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown, true);

      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    };
  }, [department, requestClose]);

  // ====================================================
  // DELETE HANDLER
  // ====================================================

  const handleDelete = async () => {
    if (!department || isDeleting) return;

    const targetId = department.dep_id;
    setIsDeleting(true);
    setErrorState(null);

    try {
      await api.delete(`/auth/person/department/${targetId}`);

      toast.success("ลบข้อมูลหน่วยงานสำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });

      onSuccess();
      onClose();
    } catch (err: unknown) {
      let message = "ไม่สามารถลบข้อมูลหน่วยงานได้ กรุณาลองใหม่อีกครั้ง";

      if (err instanceof ApiError) {
        switch (err.status) {
          case 400:
            message = "รหัสหน่วยงานไม่ถูกต้อง";
            break;
          case 401:
            message = "เซสชันหมดอายุ กรุณาเข้าสู่ระบบก่อนดำเนินการ";
            break;
          case 403:
            message = "คุณไม่มีสิทธิ์ลบข้อมูลหน่วยงาน";
            break;
          case 404:
            message = "ไม่พบข้อมูลหน่วยงานนี้ในระบบ อาจถูกลบไปแล้ว";
            break;
          case 409:
            message =
              err.message ||
              "ไม่สามารถลบหน่วยงานได้ เนื่องจากยังมีบุคลากรสังกัดอยู่";
            break;
          default:
            message = err.message || "เกิดข้อผิดพลาดในการลบข้อมูลหน่วยงาน";
        }
      }

      setErrorState({ depId: targetId, message });
    } finally {
      setIsDeleting(false);
    }
  };

  if (!department) return null;

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          requestClose();
        }
      }}
      className="fixed inset-0 z-[1400] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm transition-opacity"
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="relative my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-2xl shadow-slate-950/35 dark:border-gray-800 dark:bg-gray-900"
      >
        {/* Top Danger Gradient Accent Bar (Rose -> Red -> Orange) */}
        <div className="h-1.5 w-full bg-linear-to-r from-rose-500 via-red-500 to-orange-500" />

        {/* ============================================
            HEADER
        ============================================ */}
        <div className="relative isolate overflow-hidden bg-linear-to-br from-slate-900 via-rose-950 to-red-950 px-5 py-6 sm:px-7">
          {/* Ambient Glow Decorations */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-red-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/4 h-48 w-48 rounded-full bg-rose-400/20 blur-3xl"
          />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-red-300/25 bg-linear-to-br from-rose-500/30 to-red-600/30 text-red-100 shadow-lg backdrop-blur-md">
                <AlertTriangle size={25} strokeWidth={1.9} />
              </div>

              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-300/25 bg-red-400/15 px-3 py-0.5 text-[10px] font-bold tracking-wider text-red-100 uppercase">
                  <ShieldAlert size={12} />
                  Delete Department
                </span>

                <h2
                  id={titleId}
                  className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl"
                >
                  ยืนยันการลบหน่วยงาน
                </h2>

                <p
                  id={descriptionId}
                  className="mt-1 text-xs leading-relaxed text-red-100/80 sm:text-sm"
                >
                  กรุณาตรวจสอบรายละเอียดหน่วยงานก่อนยืนยันการลบข้อมูล
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={requestClose}
              disabled={isDeleting}
              aria-label="ปิดหน้าต่าง"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* ============================================
            CONTENT
        ============================================ */}
        <div className="space-y-4 px-5 py-6 sm:px-7">
          {/* IRREVERSIBLE ACTION WARNING */}
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-linear-to-r from-amber-50/90 via-orange-50/60 to-amber-50/40 p-4 dark:border-amber-500/20 dark:from-amber-500/10 dark:via-orange-500/5 dark:to-amber-500/5">
            <AlertTriangle
              size={19}
              className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
            />

            <div>
              <p className="text-sm font-bold text-amber-900 dark:text-amber-300">
                การลบข้อมูลไม่สามารถย้อนกลับได้
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-800/85 dark:text-amber-200/80">
                เมื่อยืนยัน ระบบจะลบข้อมูลแผนกและหน่วยงานนี้ออกจากฐานข้อมูลอย่างถาวร
              </p>
            </div>
          </div>

          {/* TARGET DEPARTMENT CARD */}
          <div className="overflow-hidden rounded-2xl border border-rose-200/70 bg-linear-to-br from-rose-50/50 via-white to-orange-50/40 shadow-2xs dark:border-rose-500/20 dark:from-rose-500/10 dark:via-gray-950 dark:to-orange-500/5">
            <div className="flex items-start gap-3.5 p-4 sm:p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-rose-500 to-red-600 text-white shadow-sm shadow-rose-500/20">
                <Building2 size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold tracking-wider text-rose-600/80 uppercase dark:text-rose-400">
                  หน่วยงานที่จะลบ
                </p>

                <h3 className="mt-0.5 text-base leading-snug font-bold wrap-break-word text-gray-900 dark:text-white">
                  {department.dep_name}
                </h3>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200/80 bg-white px-2.5 py-1 font-mono text-xs font-bold text-rose-700 shadow-2xs dark:border-rose-500/25 dark:bg-gray-900 dark:text-rose-300">
                    <Hash size={12} />
                    <span>รหัส {department.dep_id}</span>
                  </span>

                  {department.dep_phone?.trim() && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200/80 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 shadow-2xs dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                      <Phone size={12} className="text-teal-600 dark:text-teal-400" />
                      <span>{department.dep_phone}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="h-1 bg-linear-to-r from-rose-500 via-red-500 to-orange-400" />
          </div>

          {/* FOREIGN KEY CONSTRAINT NOTICE */}
          <div className="flex items-start gap-3 rounded-xl border border-sky-200/70 bg-linear-to-r from-sky-50/70 to-cyan-50/50 p-3.5 dark:border-sky-500/20 dark:from-sky-500/10 dark:to-cyan-500/5">
            <ShieldAlert
              size={17}
              className="mt-0.5 shrink-0 text-sky-600 dark:text-sky-400"
            />

            <p className="text-xs leading-relaxed text-sky-900/85 dark:text-sky-200/85">
              ระบบจะไม่อนุญาตให้ลบหน่วยงานที่ยังมีบุคลากรสังกัดอยู่
              กรุณาย้ายบุคลากรไปยังหน่วยงานอื่นก่อนดำเนินการลบ
            </p>
          </div>

          {/* API ERROR ALERT */}
          {activeError && (
            <div
              role="alert"
              className="border-error-200 bg-error-50 dark:border-error-500/25 dark:bg-error-500/10 flex items-start gap-3 rounded-2xl border p-4"
            >
              <AlertCircle
                size={19}
                className="text-error-600 dark:text-error-400 mt-0.5 shrink-0"
              />

              <div className="min-w-0">
                <p className="text-error-800 dark:text-error-200 text-sm font-bold">
                  ไม่สามารถลบหน่วยงานได้
                </p>
                <p className="text-error-700 dark:text-error-300 mt-0.5 text-xs leading-relaxed wrap-break-word">
                  {activeError}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ============================================
            FOOTER BUTTONS
        ============================================ */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 bg-linear-to-r from-gray-50 via-white to-rose-50/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7 dark:border-gray-800 dark:from-gray-900 dark:via-gray-900 dark:to-rose-950/15">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={requestClose}
            disabled={isDeleting}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-sky-500 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            ยกเลิก
          </button>

          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={isDeleting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-rose-600 via-red-600 to-orange-600 px-5 text-sm font-semibold text-white shadow-md shadow-rose-500/25 transition hover:-translate-y-0.5 hover:from-rose-700 hover:via-red-700 hover:to-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:w-auto"
          >
            {isDeleting ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                <span>กำลังลบข้อมูล...</span>
              </>
            ) : (
              <>
                <Trash2 size={17} />
                <span>ยืนยันลบหน่วยงาน</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
