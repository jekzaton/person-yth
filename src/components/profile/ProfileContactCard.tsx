"use client";

import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckCircle2,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import { api } from "@/lib/api";
import type { PersonItem } from "@/types/personType";
import { formatPhone, formatPhoneInput } from "@/utils/formatter";

const contactSchema = z.object({
  ac_nickname: z
    .string()
    .trim()
    .max(150, "ชื่อเล่นต้องไม่เกิน 150 ตัวอักษร")
    .optional(),
  ac_phone_number: z
    .string()
    .trim()
    .max(15, "เบอร์โทรศัพท์ไม่ถูกต้อง")
    .optional(),
  ac_email: z
    .string()
    .trim()
    .email("รูปแบบอีเมลไม่ถูกต้อง")
    .max(255, "อีเมลต้องไม่เกิน 255 ตัวอักษร")
    .or(z.literal(""))
    .optional(),
  ac_address: z
    .string()
    .trim()
    .max(500, "ที่อยู่ต้องไม่เกิน 500 ตัวอักษร")
    .optional(),
});

type ContactFormValues = z.infer<typeof contactSchema>;

interface ProfileContactCardProps {
  profile: PersonItem;
  onUpdated: (updatedFields: Partial<PersonItem>) => void;
}

export default function ProfileContactCard({
  profile,
  onUpdated,
}: ProfileContactCardProps) {
  const [isEditing, setIsEditing] = useState(false);

  const formValues = useMemo<ContactFormValues>(
    () => ({
      ac_nickname: profile.ac_nickname ?? "",
      ac_phone_number: profile.ac_phone_number ?? "",
      ac_email: profile.ac_email ?? "",
      ac_address: profile.ac_address ?? "",
    }),
    [
      profile.ac_nickname,
      profile.ac_phone_number,
      profile.ac_email,
      profile.ac_address,
    ],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    values: formValues,
  });

  const onSubmit = async (values: ContactFormValues) => {
    try {
      const payload = {
        ac_nickname: values.ac_nickname?.trim() || null,
        ac_phone_number:
          values.ac_phone_number?.replace(/\D/g, "").trim() || null,
        ac_email: values.ac_email?.trim() || null,
        ac_address: values.ac_address?.trim() || null,
      };

      const result = await api.put<PersonItem>(
        `/auth/person/${profile.ac_id}`,
        payload,
      );

      onUpdated({
        ...payload,
        ...(result.data ?? {}),
      });

      setIsEditing(false);
      toast.success("บันทึกข้อมูลการติดต่อสำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "ไม่สามารถบันทึกข้อมูลได้",
      );
    }
  };

  return (
    <section className="shadow-theme-xs overflow-hidden rounded-2xl border border-gray-200/90 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Top Multi-stop Gradient Accent Bar (Sky -> Cyan -> Teal) */}
      <div className="h-1.5 w-full bg-linear-to-r from-sky-500 via-cyan-500 to-teal-500" />

      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-linear-to-r from-sky-50/80 via-cyan-50/40 to-transparent px-5 py-4 sm:px-6 dark:border-gray-800 dark:from-sky-500/10 dark:via-cyan-500/5 dark:to-transparent">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-500 to-teal-500 text-white shadow-sm shadow-teal-500/20">
            <Phone size={19} />
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              ข้อมูลการติดต่อส่วนตัว
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              ชื่อเล่น เบอร์โทรศัพท์ อีเมล และที่อยู่ปัจจุบัน
            </p>
          </div>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3.5 text-xs font-semibold text-sky-700 shadow-2xs transition hover:bg-sky-50 dark:border-sky-500/30 dark:bg-gray-800 dark:text-sky-300 dark:hover:bg-sky-500/15"
          >
            <Pencil size={14} />
            <span>แก้ไขข้อมูล</span>
          </button>
        )}
      </div>

      {isEditing ? (
        <form
          onSubmit={(e) => {
            void handleSubmit(onSubmit)(e);
          }}
          noValidate
          className="space-y-4 p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                ชื่อเล่น
              </label>
              <input
                {...register("ac_nickname")}
                placeholder="ระบุชื่อเล่น"
                disabled={isSubmitting}
                className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />
              {errors.ac_nickname && (
                <p className="text-error-500 mt-1 text-xs">
                  {errors.ac_nickname.message}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                เบอร์โทรศัพท์
              </label>
              <Controller
                name="ac_phone_number"
                control={control}
                render={({ field }) => (
                  <input
                    ref={field.ref}
                    name={field.name}
                    onBlur={field.onBlur}
                    value={formatPhoneInput(field.value ?? "")}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value.replace(/\D/g, "").slice(0, 10),
                      )
                    }
                    inputMode="numeric"
                    maxLength={12}
                    placeholder="08x-xxx-xxxx"
                    disabled={isSubmitting}
                    className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                  />
                )}
              />
            </div>
          </div>

          <div className="min-w-0">
            <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              อีเมล
            </label>
            <input
              {...register("ac_email")}
              type="email"
              placeholder="example@hospital.go.th"
              disabled={isSubmitting}
              className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
            {errors.ac_email && (
              <p className="text-error-500 mt-1 text-xs">
                {errors.ac_email.message}
              </p>
            )}
          </div>

          <div className="min-w-0">
            <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              ที่อยู่ปัจจุบัน
            </label>
            <textarea
              {...register("ac_address")}
              rows={3}
              placeholder="บ้านเลขที่ หมู่ ถนน ตำบล อำเภอ จังหวัด"
              disabled={isSubmitting}
              className="w-full rounded-xl border border-gray-200 bg-white p-3.5 text-sm text-gray-900 transition outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-gray-100 pt-3 dark:border-gray-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                reset(formValues);
                setIsEditing(false);
              }}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <X size={15} />
              <span>ยกเลิก</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-linear-to-r from-sky-600 to-teal-600 px-5 text-xs font-semibold text-white shadow-sm transition hover:from-sky-700 hover:to-teal-700 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  <span>กำลังบันทึก...</span>
                </>
              ) : (
                <>
                  <Save size={15} />
                  <span>บันทึกข้อมูลติดต่อ</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="divide-y divide-gray-100 px-5 py-2 sm:px-6 dark:divide-gray-800">
          <div className="flex items-start gap-3 py-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
              <UserRound size={15} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                ชื่อเล่น
              </p>
              <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                {profile.ac_nickname || "-"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 py-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400">
              <Phone size={15} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                หมายเลขโทรศัพท์
              </p>
              <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                {formatPhone(profile.ac_phone_number)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 py-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400">
              <Mail size={15} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                อีเมล
              </p>
              <p className="mt-0.5 text-sm font-semibold wrap-break-word text-gray-900 dark:text-white">
                {profile.ac_email || "-"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 py-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <MapPin size={15} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                ที่อยู่ปัจจุบัน
              </p>
              <p className="mt-0.5 text-sm font-semibold wrap-break-word text-gray-900 dark:text-white">
                {profile.ac_address || "-"}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
