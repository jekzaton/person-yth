"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BriefcaseBusiness,
  CheckCircle2,
  CircleAlert,
  FilePenLine,
  Hash,
  LoaderCircle,
  Save,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import { api, ApiError } from "@/lib/api";
import type { PositionItem } from "@/types/positionType";

const MAX_POSITION_LENGTH = 255;

const schema = z.object({
  ps_name: z
    .string()
    .trim()
    .min(1, "กรุณากรอกชื่อตำแหน่ง")
    .max(MAX_POSITION_LENGTH, `ชื่อตำแหน่งต้องไม่เกิน ${MAX_POSITION_LENGTH} ตัวอักษร`),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  position: PositionItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PositionEditDialog({
  position,
  onClose,
  onSuccess,
}: Props) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { ps_name: position?.ps_name ?? "" },
  });

  const currentName = useWatch({ control, name: "ps_name" }) ?? "";

  useEffect(() => {
    reset({ ps_name: position?.ps_name ?? "" });
  }, [position, reset]);

  useEffect(() => {
    if (!position) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [position, isSubmitting, onClose]);

  if (!position) return null;

  const onSubmit = async (values: FormValues) => {
    try {
      await api.put(`/auth/person/position/${position.ps_id}`, values);

      toast.success("แก้ไขข้อมูลตำแหน่งสำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });
      onSuccess();
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          const details = error.details as Record<string, string[]> | undefined;

          setError("ps_name", {
            type: "server",
            message: details?.ps_name?.[0] ?? "ชื่อตำแหน่งนี้มีอยู่ในระบบแล้ว",
          });
          return;
        }

        toast.error(error.message);
      } else {
        toast.error("ไม่สามารถแก้ไขข้อมูลตำแหน่งได้");
      }
    }
  };

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[1400] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm transition-opacity"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="position-edit-title"
        className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
      >
        {/* Top Gradient Accent Bar */}
        <div className="h-1.5 w-full bg-linear-to-r from-indigo-600 via-violet-500 to-purple-500" />

        {/* Modal Header */}
        <div className="border-b border-gray-100 bg-linear-to-r from-indigo-50/80 via-violet-50/40 to-transparent px-6 py-5 dark:border-gray-800 dark:from-indigo-500/10 dark:via-violet-500/5 dark:to-transparent">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
                <FilePenLine size={21} />
              </div>

              <div>
                <h2
                  id="position-edit-title"
                  className="text-lg font-bold tracking-tight text-gray-900 dark:text-white"
                >
                  แก้ไขข้อมูลตำแหน่ง
                </h2>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  ปรับปรุงชื่อตำแหน่งบุคลากรโรงพยาบาลยางตลาด
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="ปิดหน้าต่าง"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200/80 bg-white/80 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-4 p-6">
            {/* Reference ID Pill */}
            <div className="flex items-center justify-between rounded-xl border border-indigo-200/70 bg-linear-to-r from-indigo-50/80 via-violet-50/40 to-blue-50/60 px-4 py-2.5 dark:border-indigo-500/20 dark:from-indigo-500/10 dark:via-violet-500/5 dark:to-blue-500/10">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                <BriefcaseBusiness size={14} />
                รหัสอ้างอิงตำแหน่ง
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-700 shadow-2xs dark:bg-gray-900 dark:text-indigo-300">
                <Hash size={12} />
                {position.ps_id}
              </span>
            </div>

            {/* Position Name Input */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="edit-ps-name"
                  className="text-sm font-semibold text-gray-700 dark:text-gray-200"
                >
                  ชื่อตำแหน่ง <span className="text-error-500">*</span>
                </label>
                <span className="font-mono text-[11px] text-gray-400">
                  {currentName.length}/{MAX_POSITION_LENGTH}
                </span>
              </div>

              <input
                id="edit-ps-name"
                {...register("ps_name")}
                maxLength={MAX_POSITION_LENGTH}
                autoFocus
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.ps_name)}
                aria-describedby={
                  errors.ps_name ? "edit-ps-name-error" : undefined
                }
                placeholder="เช่น นายแพทย์ชำนาญการ, พยาบาลวิชาชีพ..."
                className={`h-12 w-full rounded-xl border bg-white px-4 text-sm text-gray-900 transition outline-none placeholder:text-gray-400 focus:ring-4 disabled:opacity-60 dark:bg-gray-950 dark:text-white ${
                  errors.ps_name
                    ? "border-error-400 focus:border-error-500 focus:ring-error-500/15"
                    : "border-gray-200 focus:border-indigo-500 focus:ring-indigo-500/15 dark:border-gray-700"
                }`}
              />
            </div>

            {/* Validation / Server Error */}
            {errors.ps_name?.message && (
              <p
                id="edit-ps-name-error"
                role="alert"
                className="border-error-200 bg-error-50 text-error-700 dark:border-error-500/25 dark:bg-error-500/10 dark:text-error-300 flex items-start gap-2 rounded-xl border p-3 text-xs font-medium"
              >
                <CircleAlert size={16} className="mt-0.5 shrink-0" />
                <span>{errors.ps_name.message}</span>
              </p>
            )}
          </div>

          {/* Modal Footer */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 bg-gray-50/80 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-950/50">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              ยกเลิก
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 via-violet-600 to-purple-600 px-5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:-translate-y-0.5 hover:from-indigo-700 hover:via-violet-700 hover:to-purple-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  <span>กำลังบันทึก...</span>
                </>
              ) : (
                <>
                  <Save size={17} />
                  <span>บันทึกการแก้ไข</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
