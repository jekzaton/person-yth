"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CircleAlert,
  Hash,
  LoaderCircle,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import { api, ApiError } from "@/lib/api";
import type { PositionItem } from "@/types/positionType";

interface Props {
  position: PositionItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PositionDeleteDialog({
  position,
  onClose,
  onSuccess,
}: Props) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!position) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isDeleting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [position, isDeleting, onClose]);

  if (!position) return null;

  const handleDelete = async () => {
    if (isDeleting) return;

    setIsDeleting(true);
    setError(null);

    try {
      await api.delete(`/auth/person/position/${position.ps_id}`);

      toast.success("ลบข้อมูลตำแหน่งสำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });
      onSuccess();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("ไม่สามารถลบข้อมูลตำแหน่งได้ กรุณาลองใหม่อีกครั้ง");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isDeleting) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[1400] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm transition-opacity"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="position-delete-title"
        aria-describedby="position-delete-description"
        className="my-auto w-full max-w-md overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
      >
        {/* Top Danger Gradient Accent Bar */}
        <div className="h-1.5 w-full bg-linear-to-r from-rose-500 via-red-500 to-orange-500" />

        {/* Modal Header */}
        <div className="border-b border-gray-100 bg-linear-to-r from-rose-50/80 via-red-50/40 to-transparent px-6 py-5 dark:border-gray-800 dark:from-rose-500/10 dark:via-red-500/5 dark:to-transparent">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-rose-600 to-red-600 text-white shadow-md shadow-rose-500/25">
                <AlertTriangle size={22} />
              </div>

              <div>
                <h2
                  id="position-delete-title"
                  className="text-lg font-bold tracking-tight text-gray-900 dark:text-white"
                >
                  ยืนยันการลบตำแหน่ง
                </h2>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  การดำเนินการนี้ไม่สามารถย้อนกลับได้
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              aria-label="ปิดหน้าต่าง"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200/80 bg-white/80 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="space-y-4 p-6">
          <p
            id="position-delete-description"
            className="text-sm text-gray-600 dark:text-gray-300"
          >
            คุณต้องการลบตำแหน่งงานรายการนี้ออกจากระบบใช่หรือไม่?
          </p>

          {/* Target Position Card */}
          <div className="rounded-2xl border border-rose-200/70 bg-linear-to-r from-rose-50/60 via-white to-orange-50/40 p-4 dark:border-rose-500/20 dark:from-rose-500/10 dark:via-gray-950 dark:to-orange-500/5">
            <p className="text-base font-bold wrap-break-word text-gray-900 dark:text-white">
              {position.ps_name}
            </p>
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold text-gray-500 shadow-2xs dark:bg-gray-900 dark:text-gray-400">
              <Hash size={12} />
              <span>รหัสตำแหน่ง {position.ps_id}</span>
            </div>
          </div>

          {/* Reference Constraint Warning */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 dark:border-amber-500/20 dark:bg-amber-500/10">
            <ShieldAlert
              size={16}
              className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
            />
            <p className="text-xs leading-5 text-amber-800 dark:text-amber-200">
              หากตำแหน่งนี้ถูกใช้งานโดยบุคลากรในระบบแล้ว
              ระบบจะปฏิเสธการลบเพื่อป้องกันข้อมูลอ้างอิงเสียหาย
            </p>
          </div>

          {/* API Error Message */}
          {error && (
            <div
              role="alert"
              className="border-error-200 bg-error-50 text-error-700 dark:border-error-500/25 dark:bg-error-500/10 dark:text-error-300 flex items-start gap-2 rounded-xl border p-3 text-xs font-medium"
            >
              <CircleAlert size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 bg-gray-50/80 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-950/50">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            ยกเลิก
          </button>

          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={isDeleting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-rose-600 via-red-600 to-orange-600 px-5 text-sm font-semibold text-white shadow-md shadow-rose-500/25 transition hover:-translate-y-0.5 hover:from-rose-700 hover:via-red-700 hover:to-orange-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {isDeleting ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                <span>กำลังลบข้อมูล...</span>
              </>
            ) : (
              <>
                <Trash2 size={17} />
                <span>ยืนยันการลบ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
