"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AtSign,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Hash,
  IdCard,
  Layers,
  LoaderCircle,
  Pencil,
  Radio,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import SearchableDropdown, {
  type DropdownOption,
} from "@/components/common/SearchableDropdown";
import { api, ApiError } from "@/lib/api";
import type { DepartmentItem } from "@/types/departmentType";
import type { PersonItem, PersonRole } from "@/types/personType";
import type { PositionTypeItem } from "@/types/positionType";
import {
  dateTextMysqlThai,
  formatCid,
  formatDate,
  normalizeCid,
} from "@/utils/formatter";

const personalEditSchema = z.object({
  ac_username: z
    .string()
    .trim()
    .max(100, "ชื่อผู้ใช้งานต้องไม่เกิน 100 ตัวอักษร")
    .optional(),
  ac_cid: z
    .string()
    .trim()
    .refine((val) => val.replace(/\D/g, "").length === 13, {
      message: "กรุณากรอกเลขบัตรประชาชนให้ครบ 13 หลัก",
    }),
  ac_hn: z
    .string()
    .trim()
    .max(20, "เลข HN ต้องไม่เกิน 20 ตัวอักษร")
    .optional(),
  ac_birthday: z.string().trim().optional(),

  ac_pname: z
    .string()
    .trim()
    .max(50, "คำนำหน้าต้องไม่เกิน 50 ตัวอักษร")
    .optional(),
  ac_fname: z
    .string()
    .trim()
    .min(1, "กรุณากรอกชื่อจริงภาษาไทย")
    .max(150, "ชื่อจริงต้องไม่เกิน 150 ตัวอักษร"),
  ac_lname: z
    .string()
    .trim()
    .min(1, "กรุณากรอกนามสกุลภาษาไทย")
    .max(150, "นามสกุลต้องไม่เกิน 150 ตัวอักษร"),

  ac_pname_eng: z
    .string()
    .trim()
    .max(50, "คำนำหน้าอังกฤษต้องไม่เกิน 50 ตัวอักษร")
    .optional(),
  ac_fname_eng: z
    .string()
    .trim()
    .max(150, "ชื่อภาษาอังกฤษต้องไม่เกิน 150 ตัวอักษร")
    .optional(),
  ac_lname_eng: z
    .string()
    .trim()
    .max(150, "นามสกุลภาษาอังกฤษต้องไม่เกิน 150 ตัวอักษร")
    .optional(),

  dep_id: z.string().trim().optional(),
  ps_id: z.string().trim().optional(),
  ps_type_id: z.string().trim().optional(),
  ac_certificate_number: z
    .string()
    .trim()
    .max(100, "เลขใบประกอบวิชาชีพต้องไม่เกิน 100 ตัวอักษร")
    .optional(),
  rfid: z
    .string()
    .trim()
    .max(100, "รหัสบัตร RFID ต้องไม่เกิน 100 ตัวอักษร")
    .optional(),
});

type PersonalFormValues = z.infer<typeof personalEditSchema>;

interface PositionOption {
  ps_id: number;
  ps_name: string;
}

const THAI_PREFIX_PRESETS = [
  "นาย",
  "นาง",
  "นางสาว",
  "นพ.",
  "พญ.",
  "ทพ.",
  "ทพญ.",
  "ภก.",
  "ภญ.",
  "พว.",
];

const ENG_PREFIX_PRESETS = ["Mr.", "Mrs.", "Ms.", "Dr."];

const ROLE_LABELS: Record<PersonRole, string> = {
  admin: "ผู้ดูแลระบบ (Admin)",
  member: "สมาชิก (Member)",
  user: "ผู้ใช้งานทั่วไป (User)",
};

function toOptionalString(val?: string | null): string | null {
  const trimmed = val?.trim();
  return trimmed ? trimmed : null;
}

function toOptionalPositiveInt(val?: string | null): number | null {
  if (!val || !val.trim()) return null;
  const num = Number(val);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function toDateInputValue(rawDate?: string | null): string {
  if (!rawDate) return "";
  const match = rawDate.match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : "";
}

interface ProfilePersonalCardProps {
  profile: PersonItem;
  onUpdated: (updatedFields: Partial<PersonItem>) => void;
}

export default function ProfilePersonalCard({
  profile,
  onUpdated,
}: ProfilePersonalCardProps) {
  const thaiDatalistId = useId();
  const engDatalistId = useId();

  const [isEditing, setIsEditing] = useState(false);

  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [positionTypes, setPositionTypes] = useState<PositionTypeItem[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);

  useEffect(() => {
    if (!isEditing) return;

    const controller = new AbortController();

    async function loadMasterOptions() {
      setIsLoadingOptions(true);
      try {
        const [depRes, posRes, typeRes] = await Promise.all([
          api.get<DepartmentItem[]>("/auth/person/department", {
            signal: controller.signal,
            cache: "no-store",
          }),
          api.get<PositionOption[]>("/auth/person/position", {
            signal: controller.signal,
            cache: "no-store",
          }),
          api.get<PositionTypeItem[]>("/auth/person/position-type", {
            signal: controller.signal,
            cache: "no-store",
          }),
        ]);

        if (controller.signal.aborted) return;

        setDepartments(Array.isArray(depRes.data) ? depRes.data : []);
        setPositions(Array.isArray(posRes.data) ? posRes.data : []);
        setPositionTypes(Array.isArray(typeRes.data) ? typeRes.data : []);
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error("Failed to load master options:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingOptions(false);
        }
      }
    }

    void loadMasterOptions();
    return () => controller.abort();
  }, [isEditing]);

  const departmentOptions = useMemo<DropdownOption[]>(
    () =>
      departments.map((d) => ({
        value: String(d.dep_id),
        label: d.dep_name,
      })),
    [departments],
  );

  const positionOptions = useMemo<DropdownOption[]>(
    () =>
      positions.map((p) => ({
        value: String(p.ps_id),
        label: p.ps_name,
      })),
    [positions],
  );

  const positionTypeOptions = useMemo<DropdownOption[]>(
    () =>
      positionTypes.map((t) => ({
        value: String(t.ps_type_id),
        label: t.ps_name_type,
      })),
    [positionTypes],
  );

  const formValues = useMemo<PersonalFormValues>(
    () => ({
      ac_username: profile.ac_username ?? "",
      ac_cid: profile.ac_cid ? formatCid(profile.ac_cid) : "",
      ac_hn: profile.ac_hn ?? "",
      ac_birthday: toDateInputValue(profile.ac_birthday),
      ac_pname: profile.ac_pname ?? "",
      ac_fname: profile.ac_fname ?? "",
      ac_lname: profile.ac_lname ?? "",
      ac_pname_eng: profile.ac_pname_eng ?? "",
      ac_fname_eng: profile.ac_fname_eng ?? "",
      ac_lname_eng: profile.ac_lname_eng ?? "",
      dep_id: profile.dep_id ? String(profile.dep_id) : "",
      ps_id: profile.ps_id ? String(profile.ps_id) : "",
      ps_type_id: profile.ps_type_id ? String(profile.ps_type_id) : "",
      ac_certificate_number: profile.ac_certificate_number ?? "",
      rfid: profile.rfid ?? "",
    }),
    [profile],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PersonalFormValues>({
    resolver: zodResolver(personalEditSchema),
    values: formValues,
  });

  const onSubmit = async (values: PersonalFormValues) => {
    try {
      const cleanCid = normalizeCid(values.ac_cid);
      const depId = toOptionalPositiveInt(values.dep_id);
      const psId = toOptionalPositiveInt(values.ps_id);
      const psTypeId = toOptionalPositiveInt(values.ps_type_id);

      const payload = {
        ac_username: toOptionalString(values.ac_username),
        ac_cid: cleanCid,
        ac_hn: toOptionalString(values.ac_hn),
        ac_birthday: toOptionalString(values.ac_birthday),

        ac_pname: toOptionalString(values.ac_pname),
        ac_fname: values.ac_fname.trim(),
        ac_lname: values.ac_lname.trim(),

        ac_pname_eng: toOptionalString(values.ac_pname_eng),
        ac_fname_eng: toOptionalString(values.ac_fname_eng),
        ac_lname_eng: toOptionalString(values.ac_lname_eng),

        dep_id: depId,
        ps_id: psId,
        ps_type_id: psTypeId,
        ac_certificate_number: toOptionalString(values.ac_certificate_number),
        rfid: toOptionalString(values.rfid),
      };

      const result = await api.put<PersonItem>(
        `/auth/person/${profile.ac_id}`,
        payload,
      );

      const matchedDepName =
        depId === null
          ? null
          : (departments.find((d) => d.dep_id === depId)?.dep_name ??
            profile.dep_name);
      const matchedPsName =
        psId === null
          ? null
          : (positions.find((p) => p.ps_id === psId)?.ps_name ??
            profile.ps_name);
      const matchedPsTypeName =
        psTypeId === null
          ? null
          : (positionTypes.find((t) => t.ps_type_id === psTypeId)
              ?.ps_name_type ?? profile.ps_name_type);

      onUpdated({
        ...payload,
        ac_username: payload.ac_username ?? "",
        dep_name: matchedDepName,
        ps_name: matchedPsName,
        ps_name_type: matchedPsTypeName,
        ...(result.data ?? {}),
      });

      setIsEditing(false);
      toast.success("บันทึกข้อมูลส่วนตัวและสังกัดสำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        if (err.message.includes("บัตรประชาชน")) {
          setError("ac_cid", {
            type: "server",
            message: err.message,
          });
        } else if (
          err.message.toLowerCase().includes("username") ||
          err.message.includes("ชื่อผู้ใช้งาน")
        ) {
          setError("ac_username", {
            type: "server",
            message: err.message,
          });
        }
      }

      toast.error(
        err instanceof Error ? err.message : "ไม่สามารถบันทึกข้อมูลได้",
      );
    }
  };

  return (
    <section className="shadow-theme-xs overflow-hidden rounded-2xl border border-gray-200/90 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* Top Multi-stop Gradient Accent Bar */}
      <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-violet-500" />

      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-linear-to-r from-blue-50/80 via-indigo-50/40 to-transparent px-5 py-4 sm:px-6 dark:border-gray-800 dark:from-blue-500/10 dark:via-indigo-500/5 dark:to-transparent">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-500/25">
            <IdCard size={19} />
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              ข้อมูลส่วนตัวและสังกัดหน่วยงาน
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {isEditing
                ? "แก้ไขชื่อ-นามสกุล ข้อมูลทะเบียนประวัติ และสังกัดได้ทั้งหมด"
                : "ข้อมูลชื่อ-สกุล เลขบัตรประชาชน ตำแหน่ง และหน่วยงานที่สังกัด"}
            </p>
          </div>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 text-xs font-semibold text-blue-700 shadow-2xs transition hover:bg-blue-50 dark:border-blue-500/30 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-blue-500/15"
          >
            <Pencil size={14} />
            <span>แก้ไขข้อมูลส่วนตัว</span>
          </button>
        )}
      </div>

      {isEditing ? (
        <form
          onSubmit={(e) => {
            void handleSubmit(onSubmit)(e);
          }}
          noValidate
          className="space-y-5 p-5 sm:p-6"
        >
          {/* GROUP 1: THAI FULL NAME */}
          <div className="space-y-3.5 rounded-2xl border border-blue-100/80 bg-linear-to-br from-blue-50/40 via-white to-indigo-50/30 p-4 sm:p-5 dark:border-blue-500/20 dark:from-blue-500/5 dark:via-gray-950 dark:to-indigo-500/5">
            <p className="text-xs font-bold tracking-wide text-blue-700 uppercase dark:text-blue-300">
              1. ชื่อ - นามสกุล (ภาษาไทย)
            </p>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
              <div className="min-w-0 sm:col-span-3">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  คำนำหน้า
                </label>
                <input
                  {...register("ac_pname")}
                  list={thaiDatalistId}
                  placeholder="นาย / นาง"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
                <datalist id={thaiDatalistId}>
                  {THAI_PREFIX_PRESETS.map((prefix) => (
                    <option key={prefix} value={prefix} />
                  ))}
                </datalist>
              </div>

              <div className="min-w-0 sm:col-span-4">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  ชื่อจริง (ไทย) <span className="text-error-500">*</span>
                </label>
                <input
                  {...register("ac_fname")}
                  placeholder="ระบุชื่อจริง"
                  disabled={isSubmitting}
                  className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:ring-4 dark:bg-gray-950 dark:text-white ${
                    errors.ac_fname
                      ? "border-error-400 focus:border-error-500 focus:ring-error-500/15"
                      : "border-gray-200 focus:border-blue-500 focus:ring-blue-500/10 dark:border-gray-700"
                  }`}
                />
                {errors.ac_fname && (
                  <p className="text-error-500 mt-1 text-xs">
                    {errors.ac_fname.message}
                  </p>
                )}
              </div>

              <div className="min-w-0 sm:col-span-5">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  นามสกุล (ไทย) <span className="text-error-500">*</span>
                </label>
                <input
                  {...register("ac_lname")}
                  placeholder="ระบุนามสกุล"
                  disabled={isSubmitting}
                  className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:ring-4 dark:bg-gray-950 dark:text-white ${
                    errors.ac_lname
                      ? "border-error-400 focus:border-error-500 focus:ring-error-500/15"
                      : "border-gray-200 focus:border-blue-500 focus:ring-blue-500/10 dark:border-gray-700"
                  }`}
                />
                {errors.ac_lname && (
                  <p className="text-error-500 mt-1 text-xs">
                    {errors.ac_lname.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* GROUP 2: ENGLISH FULL NAME */}
          <div className="space-y-3.5 rounded-2xl border border-indigo-100/80 bg-linear-to-br from-indigo-50/40 via-white to-violet-50/30 p-4 sm:p-5 dark:border-indigo-500/20 dark:from-indigo-500/5 dark:via-gray-950 dark:to-violet-500/5">
            <p className="text-xs font-bold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">
              2. ชื่อ - นามสกุล (ภาษาอังกฤษ)
            </p>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
              <div className="min-w-0 sm:col-span-3">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Title
                </label>
                <input
                  {...register("ac_pname_eng")}
                  list={engDatalistId}
                  placeholder="Mr. / Ms."
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
                <datalist id={engDatalistId}>
                  {ENG_PREFIX_PRESETS.map((prefix) => (
                    <option key={prefix} value={prefix} />
                  ))}
                </datalist>
              </div>

              <div className="min-w-0 sm:col-span-4">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  First Name
                </label>
                <input
                  {...register("ac_fname_eng")}
                  placeholder="First Name"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>

              <div className="min-w-0 sm:col-span-5">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Last Name
                </label>
                <input
                  {...register("ac_lname_eng")}
                  placeholder="Last Name"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* GROUP 3: IDENTITY & REGISTRATION */}
          <div className="space-y-3.5 rounded-2xl border border-gray-200/80 bg-gray-50/40 p-4 sm:p-5 dark:border-gray-800 dark:bg-gray-950/40">
            <p className="text-xs font-bold tracking-wide text-gray-700 uppercase dark:text-gray-300">
              3. ข้อมูลทะเบียนประวัติและรหัสประจำตัว
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  เลขบัตรประชาชน 13 หลัก <span className="text-error-500">*</span>
                </label>
                <Controller
                  name="ac_cid"
                  control={control}
                  render={({ field }) => (
                    <input
                      ref={field.ref}
                      name={field.name}
                      onBlur={field.onBlur}
                      value={formatCid(field.value ?? "")}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value.replace(/\D/g, "").slice(0, 13),
                        )
                      }
                      inputMode="numeric"
                      maxLength={17}
                      placeholder="x-xxxx-xxxxx-xx-x"
                      disabled={isSubmitting}
                      className={`h-11 w-full rounded-xl border bg-white px-3.5 font-mono text-sm text-gray-900 transition outline-none focus:ring-4 dark:bg-gray-950 dark:text-white ${
                        errors.ac_cid
                          ? "border-error-400 focus:border-error-500 focus:ring-error-500/15"
                          : "border-gray-200 focus:border-blue-500 focus:ring-blue-500/10 dark:border-gray-700"
                      }`}
                    />
                  )}
                />
                {errors.ac_cid && (
                  <p className="text-error-500 mt-1 text-xs">
                    {errors.ac_cid.message}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  ชื่อผู้ใช้งาน (Username)
                </label>
                <input
                  {...register("ac_username")}
                  placeholder="ระบุชื่อผู้ใช้งาน"
                  disabled={isSubmitting}
                  className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:ring-4 dark:bg-gray-950 dark:text-white ${
                    errors.ac_username
                      ? "border-error-400 focus:border-error-500 focus:ring-error-500/15"
                      : "border-gray-200 focus:border-blue-500 focus:ring-blue-500/10 dark:border-gray-700"
                  }`}
                />
                {errors.ac_username && (
                  <p className="text-error-500 mt-1 text-xs">
                    {errors.ac_username.message}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  วันเดือนปีเกิด
                </label>
                <input
                  {...register("ac_birthday")}
                  type="date"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>

              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  เลขประจำตัวผู้ป่วย (HN)
                </label>
                <input
                  {...register("ac_hn")}
                  placeholder="ระบุเลข HN (ถ้ามี)"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 font-mono text-sm text-gray-900 transition outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>

              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  เลขใบประกอบวิชาชีพ
                </label>
                <input
                  {...register("ac_certificate_number")}
                  placeholder="ระบุเลขใบประกอบวิชาชีพ"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>

              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  รหัสบัตร RFID
                </label>
                <input
                  {...register("rfid")}
                  placeholder="ระบุรหัสบัตร RFID"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 font-mono text-sm text-gray-900 transition outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* GROUP 4: DEPARTMENT & POSITION (Full-width Stacked SearchableDropdowns รองรับชื่อยาว) */}
          <div className="space-y-4 rounded-2xl border border-teal-100/80 bg-linear-to-br from-sky-50/40 via-white to-teal-50/40 p-4 sm:p-5 dark:border-teal-500/20 dark:from-sky-500/5 dark:via-gray-950 dark:to-teal-500/5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold tracking-wide text-teal-700 uppercase dark:text-teal-300">
                4. ข้อมูลสังกัดหน่วยงานและตำแหน่งงาน
              </p>
              {isLoadingOptions && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-teal-600">
                  <LoaderCircle size={13} className="animate-spin" />
                  กำลังโหลดรายการ...
                </span>
              )}
            </div>

            <div className="space-y-3.5">
              {/* หน่วยงานที่สังกัด */}
              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  หน่วยงานที่สังกัด
                </label>
                <Controller
                  name="dep_id"
                  control={control}
                  render={({ field }) => (
                    <SearchableDropdown
                      options={departmentOptions}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="-- เลือกหน่วยงานที่สังกัด --"
                      searchPlaceholder="พิมพ์ค้นหาชื่อหน่วยงาน..."
                      disabled={isSubmitting}
                      isLoading={isLoadingOptions}
                      leadingIcon={
                        <Building2 size={16} className="text-teal-600" />
                      }
                    />
                  )}
                />
              </div>

              {/* ตำแหน่ง */}
              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  ตำแหน่ง
                </label>
                <Controller
                  name="ps_id"
                  control={control}
                  render={({ field }) => (
                    <SearchableDropdown
                      options={positionOptions}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="-- เลือกตำแหน่ง --"
                      searchPlaceholder="พิมพ์ค้นหาตำแหน่ง..."
                      disabled={isSubmitting}
                      isLoading={isLoadingOptions}
                      leadingIcon={
                        <BriefcaseBusiness
                          size={16}
                          className="text-indigo-600"
                        />
                      }
                    />
                  )}
                />
              </div>

              {/* ประเภทตำแหน่ง */}
              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  ประเภทตำแหน่ง
                </label>
                <Controller
                  name="ps_type_id"
                  control={control}
                  render={({ field }) => (
                    <SearchableDropdown
                      options={positionTypeOptions}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="-- เลือกประเภทตำแหน่ง --"
                      searchPlaceholder="พิมพ์ค้นหาประเภทตำแหน่ง..."
                      disabled={isSubmitting}
                      isLoading={isLoadingOptions}
                      leadingIcon={
                        <Layers size={16} className="text-violet-600" />
                      }
                    />
                  )}
                />
              </div>
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex flex-col-reverse justify-end gap-2.5 border-t border-gray-100 pt-4 sm:flex-row dark:border-gray-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                reset(formValues);
                setIsEditing(false);
              }}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <X size={15} />
              <span>ยกเลิก</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 px-5 text-xs font-semibold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-700 hover:via-indigo-700 hover:to-teal-700 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  <span>กำลังบันทึกข้อมูล...</span>
                </>
              ) : (
                <>
                  <Save size={15} />
                  <span>บันทึกข้อมูลส่วนตัว</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* ======================================================
           READ-ONLY VIEW (จัดพื้นที่สังกัดให้กว้างและอ่านง่ายแม้ชื่อยาว)
        ====================================================== */
        <div className="space-y-4 p-5 sm:p-6">
          {/* 1. DEDICATED AFFILIATION & POSITION BLOCK */}
          <div className="rounded-2xl border border-teal-100/90 bg-linear-to-br from-sky-50/60 via-indigo-50/35 to-teal-50/60 p-4 sm:p-5 dark:border-teal-500/20 dark:from-sky-500/10 dark:via-indigo-500/5 dark:to-teal-500/10">
            <div className="space-y-4">
              {/* Row 1: หน่วยงานที่สังกัด (Full Width) */}
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-600 shadow-2xs dark:bg-gray-900 dark:text-teal-400">
                  <Building2 size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold tracking-wide text-teal-700/80 uppercase dark:text-teal-300/80">
                    หน่วยงานที่สังกัด
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed font-bold wrap-break-word text-gray-900 sm:text-[15px] dark:text-white">
                    {profile.dep_name || "ยังไม่ระบุหน่วยงาน"}
                  </p>
                </div>
              </div>

              {/* Row 2: ตำแหน่ง & ประเภทตำแหน่ง (2 คอลัมน์สมดุล) */}
              <div className="grid grid-cols-1 gap-4 border-t border-teal-200/50 pt-3.5 sm:grid-cols-2 dark:border-teal-500/15">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs dark:bg-gray-900 dark:text-indigo-400">
                    <BriefcaseBusiness size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold tracking-wide text-indigo-700/80 uppercase dark:text-indigo-300/80">
                      ตำแหน่ง
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed font-bold wrap-break-word text-gray-900 dark:text-white">
                      {profile.ps_name || "ยังไม่ระบุตำแหน่ง"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-2xs dark:bg-gray-900 dark:text-violet-400">
                    <Layers size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold tracking-wide text-violet-700/80 uppercase dark:text-violet-300/80">
                      ประเภทตำแหน่ง
                    </p>
                    {profile.ps_name_type ? (
                      <span className="mt-1 inline-flex items-center rounded-lg border border-violet-200/80 bg-white/90 px-2.5 py-1 text-xs leading-snug font-bold wrap-break-word text-violet-700 shadow-2xs dark:border-violet-500/25 dark:bg-gray-900 dark:text-violet-300">
                        {profile.ps_name_type}
                      </span>
                    ) : (
                      <p className="mt-0.5 text-sm font-semibold text-gray-500">
                        -
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. PERSONAL & REGISTRATION DETAILS LIST */}
          <div className="divide-y divide-gray-100 rounded-2xl border border-gray-100 px-4 py-1 dark:divide-gray-800 dark:border-gray-800">
            <div className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  <UserRound size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    ชื่อ - นามสกุล (ไทย)
                  </p>
                  <p className="mt-0.5 text-sm font-semibold wrap-break-word text-gray-900 dark:text-white">
                    {[profile.ac_pname, profile.ac_fname, profile.ac_lname]
                      .filter(Boolean)
                      .join(" ") || "-"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  <UserRound size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    ชื่อ - นามสกุล (อังกฤษ)
                  </p>
                  <p className="mt-0.5 text-sm font-semibold wrap-break-word text-gray-900 dark:text-white">
                    {[
                      profile.ac_pname_eng,
                      profile.ac_fname_eng,
                      profile.ac_lname_eng,
                    ]
                      .filter(Boolean)
                      .join(" ") || "-"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  <IdCard size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    เลขบัตรประชาชน
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-gray-900 dark:text-white">
                    {formatCid(profile.ac_cid)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
                  <AtSign size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    ชื่อผู้ใช้งาน (Username)
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                    {profile.ac_username || "-"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400">
                  <CalendarDays size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    วันเดือนปีเกิด
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                    {formatDate(profile.ac_birthday)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400">
                  <Hash size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    เลขประจำตัวผู้ป่วย (HN)
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-gray-900 dark:text-white">
                    {profile.ac_hn || "-"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                  <BadgeCheck size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    เลขใบประกอบวิชาชีพ
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                    {profile.ac_certificate_number || "-"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-500/10 dark:text-purple-400">
                  <Radio size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    รหัสบัตร RFID
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-gray-900 dark:text-white">
                    {profile.rfid || "-"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  <ShieldCheck size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    ระดับสิทธิ์การใช้งาน
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                    Level {profile.level} • {ROLE_LABELS[profile.ac_role]}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                  <CalendarDays size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    อัปเดตข้อมูลล่าสุด
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                    {profile.updatedAt
                      ? `${dateTextMysqlThai(profile.updatedAt)} น.`
                      : "-"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
