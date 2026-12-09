"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { toast } from "react-toastify";

import { api } from "@/lib/api";

const passwordSchema = z
  .object({
    new_password: z
      .string()
      .min(6, "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร")
      .max(100, "รหัสผ่านต้องไม่เกิน 100 ตัวอักษร"),
    confirm_password: z.string().min(1, "กรุณายืนยันรหัสผ่านใหม่"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน",
    path: ["confirm_password"],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

interface ProfilePasswordCardProps {
  accountId: number;
}

export default function ProfilePasswordCard({
  accountId,
}: ProfilePasswordCardProps) {
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      new_password: "",
      confirm_password: "",
    },
  });

  const watchedPassword = useWatch({ control, name: "new_password" }) ?? "";
  const isLengthValid = watchedPassword.length >= 6;

  const onSubmit = async (values: PasswordFormValues) => {
    try {
      await api.put(`/auth/person/${accountId}`, {
        ac_password: values.new_password,
      });

      reset();
      setShowPassword(false);
      toast.success("ตั้งรหัสผ่านใหม่สำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "ไม่สามารถเปลี่ยนรหัสผ่านได้",
      );
    }
  };

  return (
    <section className="shadow-theme-xs overflow-hidden rounded-2xl border border-gray-200/90 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Top Multi-stop Gradient Accent Bar */}
      <div className="h-1.5 w-full bg-linear-to-r from-indigo-600 via-violet-500 to-purple-500" />

      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-linear-to-r from-indigo-50/80 via-violet-50/40 to-transparent px-5 py-4 sm:px-6 dark:border-gray-800 dark:from-indigo-500/10 dark:via-violet-500/5 dark:to-transparent">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25">
            <KeyRound size={19} />
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              ตั้งค่า / เปลี่ยนรหัสผ่านใหม่
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              กำหนดรหัสผ่านใหม่สำหรับเข้าสู่ระบบได้ทันที
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-indigo-200/80 bg-white px-2.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-gray-800 dark:text-indigo-300 dark:hover:bg-indigo-500/15"
        >
          {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
          <span>{showPassword ? "ซ่อน" : "แสดง"}</span>
        </button>
      </div>

      {/* Form */}
      <form
        onSubmit={(e) => {
          void handleSubmit(onSubmit)(e);
        }}
        noValidate
        className="space-y-4 p-5 sm:p-6"
      >
        {/* New Password */}
        <div className="min-w-0">
          <label
            htmlFor="profile-new-password"
            className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300"
          >
            รหัสผ่านใหม่ <span className="text-error-500">*</span>
          </label>
          <div className="relative">
            <KeyRound
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-indigo-500 dark:text-indigo-400"
            />
            <input
              id="profile-new-password"
              {...register("new_password")}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="กรอกรหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.new_password)}
              className={`h-11 w-full rounded-xl border bg-white pr-4 pl-10 text-sm text-gray-900 transition outline-none focus:ring-4 disabled:opacity-60 dark:bg-gray-950 dark:text-white ${
                errors.new_password
                  ? "border-error-400 focus:border-error-500 focus:ring-error-500/15"
                  : "border-gray-200 focus:border-indigo-500 focus:ring-indigo-500/15 dark:border-gray-700"
              }`}
            />
          </div>
          {errors.new_password && (
            <p role="alert" className="text-error-500 mt-1 text-xs font-medium">
              {errors.new_password.message}
            </p>
          )}
        </div>

        {/* Confirm New Password */}
        <div className="min-w-0">
          <label
            htmlFor="profile-confirm-password"
            className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300"
          >
            ยืนยันรหัสผ่านใหม่ <span className="text-error-500">*</span>
          </label>
          <div className="relative">
            <LockKeyhole
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-violet-500 dark:text-violet-400"
            />
            <input
              id="profile-confirm-password"
              {...register("confirm_password")}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.confirm_password)}
              className={`h-11 w-full rounded-xl border bg-white pr-4 pl-10 text-sm text-gray-900 transition outline-none focus:ring-4 disabled:opacity-60 dark:bg-gray-950 dark:text-white ${
                errors.confirm_password
                  ? "border-error-400 focus:border-error-500 focus:ring-error-500/15"
                  : "border-gray-200 focus:border-violet-500 focus:ring-violet-500/15 dark:border-gray-700"
              }`}
            />
          </div>
          {errors.confirm_password && (
            <p role="alert" className="text-error-500 mt-1 text-xs font-medium">
              {errors.confirm_password.message}
            </p>
          )}
        </div>

        {/* Hint + Submit Footer */}
        <div className="flex flex-col gap-3 rounded-xl border border-indigo-100 bg-linear-to-r from-indigo-50/70 via-violet-50/40 to-purple-50/50 p-3.5 dark:border-indigo-500/20 dark:from-indigo-500/10 dark:via-violet-500/5 dark:to-purple-500/10">
          <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
            <Info
              size={15}
              className="shrink-0 text-indigo-600 dark:text-indigo-400"
            />
            <span>
              ความยาวอย่างน้อย 6 ตัวอักษร{" "}
              {watchedPassword.length > 0 && (
                <strong
                  className={
                    isLengthValid
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }
                >
                  ({watchedPassword.length}/6 ตัวอักษร)
                </strong>
              )}
            </span>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 via-violet-600 to-purple-600 px-5 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:via-violet-700 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle size={15} className="animate-spin" />
                <span>กำลังบันทึก...</span>
              </>
            ) : (
              <>
                <ShieldCheck size={15} />
                <span>บันทึกรหัสผ่านใหม่</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
