"use client";

import { AlertTriangle, LoaderCircle, ShieldAlert, Trash2 } from "lucide-react";

import { Modal } from "@/components/ui/modal";
import type { CarLicenseRow } from "@/types/carType";

interface CarProfileDeleteModalProps {
  target: CarLicenseRow | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function CarProfileDeleteModal({
  target,
  deleting,
  onClose,
  onConfirm,
}: CarProfileDeleteModalProps) {
  return (
    <Modal
      isOpen={target !== null}
      onClose={() => {
        if (!deleting) onClose();
      }}
      className="mx-3 w-full max-w-[440px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      showCloseButton={false}
    >
      <div className="overflow-hidden">
        <div className="h-1.5 w-full bg-linear-to-r from-rose-500 via-red-500 to-orange-500" />

        <div className="p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
            <AlertTriangle size={28} />
          </div>

          <h3 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
            ยืนยันการลบทะเบียนรถ?
          </h3>

          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            คุณต้องการลบทะเบียน{" "}
            <strong className="font-extrabold text-rose-600">
              {target?.car_license}
            </strong>
            {target?.car_province ? ` จังหวัด ${target.car_province}` : ""}{" "}
            ออกจากรายการรถของคุณใช่หรือไม่?
          </p>

          <div className="mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/75 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
            <ShieldAlert size={15} className="shrink-0" />
            <span>การลบรายการนี้ไม่สามารถย้อนกลับได้</span>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="h-10.5 rounded-xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              ยกเลิก
            </button>

            <button
              type="button"
              disabled={deleting}
              onClick={onConfirm}
              className="inline-flex h-10.5 items-center justify-center gap-1.5 rounded-xl bg-linear-to-r from-rose-600 via-red-600 to-orange-600 px-5 text-xs font-bold text-white shadow-md shadow-rose-500/25 transition hover:brightness-110 disabled:opacity-50"
            >
              {deleting ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Trash2 size={15} />
              )}
              <span>ยืนยันลบข้อมูล</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
