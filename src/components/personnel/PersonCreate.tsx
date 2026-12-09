"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Hash,
  IdCard,
  ImagePlus,
  Info,
  Layers,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  Radio,
  Save,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserRound,
  UserRoundPlus,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";

import SearchableDropdown, {
  type DropdownOption,
} from "@/components/common/SearchableDropdown";
import ProfileImageCropper, {
  type ProfileImageCropperRef,
} from "@/components/form/ProfileImageCropper";
import type { SelectOption } from "@/components/form/SearchableSelect";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError, BASE_PATH } from "@/lib/api";
import {
  formatCid,
  formatPhoneInput,
  normalizeCid,
} from "@/utils/formatter";
import {
  personCreateDefaults,
  personCreateSchema,
  type PersonCreateFormValues,
} from "@/validations/personSchema";
import { TextInput } from "../form/input/TextInput";
import PnameSelect from "../form/PnameSelect";
import PnameSelectEng from "../form/PnameSelectEng";

// ======================================================
// VALIDATION & TYPES
// ======================================================

const personCreateWithNicknameSchema = personCreateSchema.extend({
  ac_nickname: z
    .string()
    .trim()
    .min(1, "กรุณากรอกชื่อเล่น")
    .max(150, "ชื่อเล่นต้องไม่เกิน 150 ตัวอักษร"),
});

type RawOptionItem =
  | SelectOption
  | {
      id?: string | number;
      name?: string;
      value?: string | number;
      label?: string;
      description?: string;
      disabled?: boolean;
    };

type PersonCreateProps = {
  departments: RawOptionItem[];
  positions: RawOptionItem[];
  positionTypes: RawOptionItem[];
};

const MAX_PROFILE_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function toDropdownOptions(items: readonly RawOptionItem[]): DropdownOption[] {
  const seen = new Set<string>();
  const result: DropdownOption[] = [];

  for (const item of items) {
    const rawValue =
      "value" in item && item.value !== undefined && item.value !== null
        ? item.value
        : "id" in item && item.id !== undefined && item.id !== null
          ? item.id
          : "";

    const rawLabel =
      "label" in item && typeof item.label === "string"
        ? item.label
        : "name" in item && typeof item.name === "string"
          ? item.name
          : "";

    const value = String(rawValue).trim();
    const label = rawLabel.trim();

    if (!value || !label || seen.has(value)) continue;
    seen.add(value);

    result.push({
      value,
      label,
      description: "description" in item ? item.description : undefined,
      disabled: "disabled" in item ? item.disabled : undefined,
    });
  }

  return result;
}

function toOptionalString(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

function toOptionalInt(
  value: string | number | null | undefined,
): number | null {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    throw new Error("รหัสหน่วยงาน ตำแหน่ง หรือประเภทตำแหน่งไม่ถูกต้อง");
  }

  return id;
}

// ======================================================
// UI SUB-COMPONENTS
// ======================================================

interface FormSectionProps {
  icon: typeof UserRound;
  stepNumber: string;
  title: string;
  description: string;
  accentBarClass: string;
  headerBgClass: string;
  iconBoxClass: string;
  badgeClass: string;
  children: ReactNode;
}

function FormSection({
  icon: Icon,
  stepNumber,
  title,
  description,
  accentBarClass,
  headerBgClass,
  iconBoxClass,
  badgeClass,
  children,
}: FormSectionProps) {
  return (
    <section className="shadow-theme-sm relative overflow-hidden rounded-2xl border border-gray-200/90 bg-white transition-all duration-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      <div className={`h-1.5 w-full ${accentBarClass}`} />

      <div
        className={`flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6 dark:border-gray-800 ${headerBgClass}`}
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${iconBoxClass}`}
          >
            <Icon size={20} strokeWidth={2} />
          </div>

          <div className="min-w-0">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              {title}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
              {description}
            </p>
          </div>
        </div>

        <span
          className={`hidden shrink-0 rounded-full px-3 py-1 text-[11px] font-bold tracking-wider uppercase sm:inline-flex ${badgeClass}`}
        >
          ส่วนที่ {stepNumber}
        </span>
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function Field({
  label,
  required = false,
  error,
  children,
  className = "",
}: {
  label?: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      {label && (
        <label className="mb-1.5 block text-xs font-semibold text-gray-700 sm:text-sm sm:font-medium dark:text-gray-300">
          {label}
          {required && <span className="text-error-500 ml-1">*</span>}
        </label>
      )}

      {children}

      {error && (
        <p role="alert" className="text-error-500 mt-1.5 text-xs font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

const textareaClass =
  "focus:border-brand-500 focus:ring-brand-500/10 block w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-800 transition outline-none placeholder:text-gray-400 focus:ring-4 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:border-brand-500";

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function PersonCreate({
  departments,
  positions,
  positionTypes,
}: PersonCreateProps) {
  const router = useRouter();

  const departmentOptions = useMemo(
    () => toDropdownOptions(departments),
    [departments],
  );
  const positionOptions = useMemo(
    () => toDropdownOptions(positions),
    [positions],
  );
  const positionTypeOptions = useMemo(
    () => toDropdownOptions(positionTypes),
    [positionTypes],
  );

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PersonCreateFormValues>({
    resolver: zodResolver(personCreateWithNicknameSchema),
    defaultValues: {
      ...personCreateDefaults,
      ac_nickname: personCreateDefaults.ac_nickname ?? "",
    },
    mode: "onChange",
    reValidateMode: "onChange",
    shouldFocusError: true,
  });

  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [profileError, setProfileError] = useState<string>("");
  const cropperRef = useRef<ProfileImageCropperRef>(null);

  const profilePreview = useMemo(() => {
    if (!profileFile) return "";
    return URL.createObjectURL(profileFile);
  }, [profileFile]);

  useEffect(() => {
    return () => {
      if (profilePreview) {
        URL.revokeObjectURL(profilePreview);
      }
    };
  }, [profilePreview]);

  const handleProfileFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setProfileError("รองรับเฉพาะไฟล์รูปภาพ JPG, PNG และ WebP เท่านั้น");
      return;
    }

    if (file.size > MAX_PROFILE_SIZE) {
      setProfileError("ขนาดไฟล์รูปภาพต้องไม่เกิน 2 MB");
      return;
    }

    setProfileError("");
    setProfileFile(file);
  };

  const removeProfileFile = () => {
    setProfileFile(null);
    setProfileError("");
  };

  const onSubmit = async (values: PersonCreateFormValues) => {
    try {
      const cid = normalizeCid(values.ac_cid);
      if (!/^\d{13}$/.test(cid)) {
        setError("ac_cid", {
          type: "manual",
          message: "กรุณากรอกเลขบัตรประชาชนให้ครบ 13 หลัก",
        });
        toast.warning("กรุณาตรวจสอบเลขบัตรประชาชน");
        return;
      }

      const nickname = values.ac_nickname?.trim() ?? "";
      if (!nickname) {
        setError("ac_nickname", {
          type: "manual",
          message: "กรุณากรอกชื่อเล่น",
        });
        toast.warning("กรุณากรอกชื่อเล่น");
        return;
      }

      const payload = {
        ac_cid: cid,
        ac_hn: toOptionalString(values.ac_hn),
        ac_birthday: values.ac_birthday,

        ac_pname: toOptionalString(values.ac_pname),
        ac_fname: values.ac_fname.trim(),
        ac_lname: values.ac_lname.trim(),
        ac_nickname: nickname,

        ac_pname_eng: toOptionalString(values.ac_pname_eng),
        ac_fname_eng: toOptionalString(values.ac_fname_eng),
        ac_lname_eng: toOptionalString(values.ac_lname_eng),

        ac_email: toOptionalString(values.ac_email),
        ac_phone_number: toOptionalString(
          values.ac_phone_number?.replace(/\D/g, ""),
        ),
        ac_address: toOptionalString(values.ac_address),

        dep_id: toOptionalInt(values.dep_id),
        ps_id: toOptionalInt(values.ps_id),
        ps_type_id: toOptionalInt(values.ps_type_id),
        ac_certificate_number: toOptionalString(values.ac_certificate_number),

        img_profile: null as string | null,
        rfid: toOptionalString(values.rfid),
      };

      if (profileFile) {
        const croppedFile = await cropperRef.current?.getCroppedFile();

        if (!croppedFile) {
          throw new Error(
            "ไม่สามารถเตรียมรูปโปรไฟล์ได้ กรุณาเลือกรูปใหม่อีกครั้ง",
          );
        }

        const uploadData = new FormData();
        uploadData.append("file", croppedFile);

        const uploadResponse = await fetch(
          `${BASE_PATH}/api/auth/person/upload-profile`,
          {
            method: "POST",
            body: uploadData,
            credentials: "same-origin",
          },
        );

        let uploadResult: {
          success?: boolean;
          message?: string;
          data?: { url?: string };
        };

        try {
          uploadResult = await uploadResponse.json();
        } catch {
          throw new Error(
            "เซิร์ฟเวอร์ส่งข้อมูลตอบกลับการอัปโหลดรูปภาพไม่ถูกต้อง",
          );
        }

        if (
          !uploadResponse.ok ||
          !uploadResult.success ||
          !uploadResult.data?.url
        ) {
          throw new Error(
            uploadResult.message ?? "ไม่สามารถอัปโหลดรูปโปรไฟล์ได้",
          );
        }

        payload.img_profile = uploadResult.data.url;
      }

      const result = await api.post("/auth/person", payload);

      if (!result.success) {
        throw new Error(result.message || "ไม่สามารถเพิ่มข้อมูลบุคลากรได้");
      }

      toast.success("เพิ่มข้อมูลบุคลากรสำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });

      router.replace("/personnel");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.details && typeof error.details === "object") {
          const fieldErrors = error.details as Record<string, unknown>;

          for (const [field, messages] of Object.entries(fieldErrors)) {
            if (
              Object.prototype.hasOwnProperty.call(
                personCreateDefaults,
                field,
              ) &&
              Array.isArray(messages) &&
              typeof messages[0] === "string"
            ) {
              setError(field as keyof PersonCreateFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }

        if (error.status === 409) {
          if (error.message.includes("เลขบัตรประชาชน")) {
            setError("ac_cid", {
              type: "server",
              message: "เลขบัตรประชาชนนี้มีอยู่ในระบบแล้ว",
            });
          }
          toast.error(error.message);
          return;
        }

        toast.error(error.message);
        return;
      }

      console.error("CREATE PERSON ERROR:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "ไม่สามารถบันทึกข้อมูลบุคลากรได้",
      );
    }
  };

  return (
    <form
      onSubmit={(e) => {
        void handleSubmit(onSubmit, () => {
          toast.warning("กรุณาตรวจสอบข้อมูลที่กรอกให้ครบถ้วน");
        })(e);
      }}
      noValidate
      className="mx-auto max-w-6xl space-y-6 pb-12"
    >
      {/* ======================================================
          PAGE HEADER
      ====================================================== */}
      <div className="shadow-theme-sm relative overflow-hidden rounded-2xl border border-gray-200/90 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-linear-to-br from-blue-500/15 via-indigo-500/10 to-teal-500/15 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <button
              type="button"
              onClick={() => router.push("/personnel")}
              className="group mb-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 transition hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400"
            >
              <ArrowLeft
                size={15}
                className="transition-transform group-hover:-translate-x-0.5"
              />
              <span>กลับไปหน้ารายชื่อบุคลากร</span>
            </button>

            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/25">
                <UserRoundPlus size={24} />
              </div>

              <div>
                <h1 className="bg-linear-to-r from-gray-900 via-blue-950 to-indigo-950 bg-clip-text text-xl font-extrabold tracking-tight text-transparent sm:text-2xl dark:from-white dark:via-blue-100 dark:to-indigo-200">
                  เพิ่มข้อมูลบุคลากรใหม่
                </h1>
                <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-gray-400">
                  บันทึกประวัติบุคลากรเข้าสู่ระบบสารสนเทศโรงพยาบาลยางตลาด
                </p>
              </div>
            </div>
          </div>

          <div className="self-start sm:self-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-linear-to-r from-amber-50 to-orange-50 px-3.5 py-1.5 text-xs font-semibold text-amber-700 shadow-2xs dark:border-amber-500/25 dark:from-amber-500/10 dark:to-orange-500/10 dark:text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              ช่องที่มีเครื่องหมาย * จำเป็นต้องกรอก
            </span>
          </div>
        </div>
      </div>

      {/* ======================================================
          1. PERSONAL INFORMATION
      ====================================================== */}
      <FormSection
        icon={IdCard}
        stepNumber="01"
        title="ข้อมูลส่วนบุคคล"
        description="ข้อมูลระบุตัวตน เลขบัตรประชาชน ชื่อภาษาไทย และชื่อภาษาอังกฤษ"
        accentBarClass="bg-linear-to-r from-blue-600 via-blue-500 to-indigo-500"
        headerBgClass="bg-linear-to-r from-blue-50/80 via-indigo-50/40 to-transparent dark:from-blue-500/10 dark:via-indigo-500/5 dark:to-transparent"
        iconBoxClass="bg-linear-to-br from-blue-600 to-indigo-600 shadow-blue-500/25"
        badgeClass="border border-blue-200/80 bg-linear-to-r from-blue-50 to-indigo-50 text-blue-700 dark:border-blue-500/25 dark:from-blue-500/15 dark:to-indigo-500/15 dark:text-blue-300"
      >
        <div className="space-y-5">
          {/* SUB-GROUP A: CID / BIRTHDAY / HN / NICKNAME */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
            <div className="min-w-0 lg:col-span-4">
              <Field
                label="เลขบัตรประชาชน"
                required
                error={errors.ac_cid?.message}
              >
                <Controller
                  name="ac_cid"
                  control={control}
                  render={({ field }) => {
                    const cid = normalizeCid(field.value ?? "");
                    const isComplete = cid.length === 13;
                    const isValid = isComplete && /^\d{13}$/.test(cid);

                    return (
                      <div className="space-y-1.5">
                        <TextInput
                          ref={field.ref}
                          name={field.name}
                          type="text"
                          value={formatCid(cid)}
                          inputMode="numeric"
                          maxLength={17}
                          autoComplete="off"
                          placeholder="x-xxxx-xxxxx-xx-x"
                          leadingIcon={<IdCard size={17} />}
                          error={!!errors.ac_cid}
                          onBlur={field.onBlur}
                          onChange={(event) => {
                            field.onChange(normalizeCid(event.target.value));
                          }}
                        />

                        {isComplete && (
                          <div
                            className={`flex items-center gap-1.5 text-xs font-medium ${
                              isValid
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {isValid ? (
                              <>
                                <CheckCircle2 size={14} />
                                <span>กรอกครบ 13 หลักถูกต้อง</span>
                              </>
                            ) : (
                              <>
                                <XCircle size={14} />
                                <span>รูปแบบเลขบัตรประชาชนไม่ถูกต้อง</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
              </Field>
            </div>

            <div className="min-w-0 lg:col-span-3">
              <Field
                label="วันเดือนปีเกิด"
                required
                error={errors.ac_birthday?.message}
              >
                <TextInput
                  {...register("ac_birthday")}
                  type="date"
                  max={new Date().toLocaleDateString("sv-SE")}
                  error={!!errors.ac_birthday}
                />
              </Field>
            </div>

            <div className="min-w-0 lg:col-span-2">
              <Field label="เลข HN" error={errors.ac_hn?.message}>
                <TextInput
                  {...register("ac_hn")}
                  maxLength={20}
                  placeholder="ถ้ามี"
                  leadingIcon={<Hash size={17} />}
                  error={!!errors.ac_hn}
                />
              </Field>
            </div>

            <div className="min-w-0 lg:col-span-3">
              <Field
                label="ชื่อเล่น"
                required
                error={errors.ac_nickname?.message}
              >
                <TextInput
                  {...register("ac_nickname")}
                  required
                  maxLength={150}
                  placeholder="กรอกชื่อเล่น"
                  leadingIcon={<UserRound size={17} />}
                  error={!!errors.ac_nickname}
                />
              </Field>
            </div>
          </div>

          {/* SUB-GROUP B: THAI FULL NAME */}
          <div className="rounded-2xl border border-blue-100/80 bg-linear-to-br from-blue-50/40 via-white to-indigo-50/30 p-4 sm:p-5 dark:border-blue-500/20 dark:from-blue-500/5 dark:via-gray-950 dark:to-indigo-500/5">
            <p className="mb-3.5 text-xs font-bold tracking-wide text-blue-700 uppercase dark:text-blue-300">
              ชื่อ - นามสกุล (ภาษาไทย)
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
              <div className="min-w-0 lg:col-span-3">
                <Field
                  label="คำนำหน้าชื่อ"
                  required
                  error={errors.ac_pname?.message}
                >
                  <Controller
                    name="ac_pname"
                    control={control}
                    render={({ field }) => (
                      <PnameSelect
                        name={field.name}
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        required
                        placeholder="เลือกคำนำหน้า"
                        error={errors.ac_pname?.message}
                      />
                    )}
                  />
                </Field>
              </div>

              <div className="min-w-0 lg:col-span-4">
                <Field
                  label="ชื่อ (ภาษาไทย)"
                  required
                  error={errors.ac_fname?.message}
                >
                  <TextInput
                    {...register("ac_fname")}
                    maxLength={150}
                    placeholder="กรอกชื่อภาษาไทย"
                    error={!!errors.ac_fname}
                  />
                </Field>
              </div>

              <div className="min-w-0 sm:col-span-2 lg:col-span-5">
                <Field
                  label="นามสกุล (ภาษาไทย)"
                  required
                  error={errors.ac_lname?.message}
                >
                  <TextInput
                    {...register("ac_lname")}
                    maxLength={150}
                    placeholder="กรอกนามสกุลภาษาไทย"
                    error={!!errors.ac_lname}
                  />
                </Field>
              </div>
            </div>
          </div>

          {/* SUB-GROUP C: ENGLISH FULL NAME */}
          <div className="rounded-2xl border border-indigo-100/80 bg-linear-to-br from-indigo-50/40 via-white to-violet-50/30 p-4 sm:p-5 dark:border-indigo-500/20 dark:from-indigo-500/5 dark:via-gray-950 dark:to-violet-500/5">
            <p className="mb-3.5 text-xs font-bold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">
              ชื่อ - นามสกุล (ภาษาอังกฤษ)
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
              <div className="min-w-0 lg:col-span-3">
                <Field
                  label="Prefix"
                  required
                  error={errors.ac_pname_eng?.message}
                >
                  <Controller
                    name="ac_pname_eng"
                    control={control}
                    render={({ field }) => (
                      <PnameSelectEng
                        name={field.name}
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        required
                        placeholder="Select prefix"
                      />
                    )}
                  />
                </Field>
              </div>

              <div className="min-w-0 lg:col-span-4">
                <Field
                  label="First Name"
                  required
                  error={errors.ac_fname_eng?.message}
                >
                  <TextInput
                    {...register("ac_fname_eng")}
                    maxLength={150}
                    placeholder="First Name"
                    error={!!errors.ac_fname_eng}
                  />
                </Field>
              </div>

              <div className="min-w-0 sm:col-span-2 lg:col-span-5">
                <Field
                  label="Last Name"
                  required
                  error={errors.ac_lname_eng?.message}
                >
                  <TextInput
                    {...register("ac_lname_eng")}
                    maxLength={150}
                    placeholder="Last Name"
                    error={!!errors.ac_lname_eng}
                  />
                </Field>
              </div>
            </div>
          </div>
        </div>
      </FormSection>

      {/* ======================================================
          2. CONTACT INFORMATION
      ====================================================== */}
      <FormSection
        icon={Phone}
        stepNumber="02"
        title="ข้อมูลการติดต่อ"
        description="หมายเลขโทรศัพท์ อีเมล และที่อยู่ปัจจุบันที่สามารถติดต่อได้"
        accentBarClass="bg-linear-to-r from-sky-500 via-cyan-500 to-teal-500"
        headerBgClass="bg-linear-to-r from-sky-50/80 via-cyan-50/40 to-transparent dark:from-sky-500/10 dark:via-cyan-500/5 dark:to-transparent"
        iconBoxClass="bg-linear-to-br from-sky-500 to-cyan-600 shadow-cyan-500/25"
        badgeClass="border border-cyan-200/80 bg-linear-to-r from-sky-50 to-cyan-50 text-cyan-700 dark:border-cyan-500/25 dark:from-sky-500/15 dark:to-cyan-500/15 dark:text-cyan-300"
      >
        <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
          <Field label="เบอร์โทรศัพท์" error={errors.ac_phone_number?.message}>
            <Controller
              name="ac_phone_number"
              control={control}
              render={({ field }) => (
                <TextInput
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={formatPhoneInput(field.value ?? "")}
                  onChange={(event) => {
                    field.onChange(
                      event.target.value.replace(/\D/g, "").slice(0, 10),
                    );
                  }}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={12}
                  placeholder="08x-xxx-xxxx"
                  leadingIcon={<Phone size={17} />}
                  error={!!errors.ac_phone_number}
                />
              )}
            />
          </Field>

          <Field label="อีเมล" error={errors.ac_email?.message}>
            <TextInput
              {...register("ac_email")}
              type="email"
              maxLength={255}
              placeholder="example@hospital.go.th"
              leadingIcon={<Mail size={17} />}
              error={!!errors.ac_email}
            />
          </Field>

          <Field label="ที่อยู่ปัจจุบัน" className="sm:col-span-2">
            <div className="relative">
              <MapPin
                size={17}
                className="pointer-events-none absolute top-3.5 left-3.5 text-gray-400"
              />
              <textarea
                {...register("ac_address")}
                rows={3}
                placeholder="บ้านเลขที่ หมู่ ถนน ตำบล อำเภอ จังหวัด"
                className={`${textareaClass} resize-y pl-10`}
              />
            </div>
          </Field>
        </div>
      </FormSection>

      {/* ======================================================
          3. WORK INFORMATION
      ====================================================== */}
      <FormSection
        icon={BriefcaseBusiness}
        stepNumber="03"
        title="ข้อมูลการทำงานและสังกัด"
        description="หน่วยงาน ตำแหน่ง ประเภทบุคลากร และเลขใบประกอบวิชาชีพ"
        accentBarClass="bg-linear-to-r from-indigo-600 via-violet-500 to-purple-500"
        headerBgClass="bg-linear-to-r from-indigo-50/80 via-violet-50/40 to-transparent dark:from-indigo-500/10 dark:via-violet-500/5 dark:to-transparent"
        iconBoxClass="bg-linear-to-br from-indigo-600 to-violet-600 shadow-indigo-500/25"
        badgeClass="border border-indigo-200/80 bg-linear-to-r from-indigo-50 to-violet-50 text-indigo-700 dark:border-indigo-500/25 dark:from-indigo-500/15 dark:to-violet-500/15 dark:text-indigo-300"
      >
        <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
          <Field
            label="หน่วยงานที่สังกัด"
            error={errors.dep_id?.message}
            className="sm:col-span-2"
          >
            <Controller
              name="dep_id"
              control={control}
              render={({ field }) => (
                <SearchableDropdown
                  name={field.name}
                  value={field.value == null ? "" : String(field.value)}
                  onChange={field.onChange}
                  options={departmentOptions}
                  placeholder="-- ค้นหาหรือเลือกหน่วยงานที่สังกัด --"
                  searchPlaceholder="พิมพ์ชื่อหน่วยงาน..."
                  emptyMessage="ไม่พบหน่วยงานที่ค้นหา"
                  disabled={isSubmitting}
                  error={Boolean(errors.dep_id)}
                  leadingIcon={
                    <Building2 size={16} className="text-teal-600" />
                  }
                />
              )}
            />
          </Field>

          <Field label="ตำแหน่งงาน" error={errors.ps_id?.message}>
            <Controller
              name="ps_id"
              control={control}
              render={({ field }) => (
                <SearchableDropdown
                  name={field.name}
                  value={field.value == null ? "" : String(field.value)}
                  onChange={field.onChange}
                  options={positionOptions}
                  placeholder="-- ค้นหาหรือเลือกตำแหน่ง --"
                  searchPlaceholder="พิมพ์ชื่อตำแหน่ง..."
                  emptyMessage="ไม่พบตำแหน่งที่ค้นหา"
                  disabled={isSubmitting}
                  error={Boolean(errors.ps_id)}
                  leadingIcon={
                    <BriefcaseBusiness size={16} className="text-indigo-600" />
                  }
                />
              )}
            />
          </Field>

          <Field label="ประเภทตำแหน่ง" error={errors.ps_type_id?.message}>
            <Controller
              name="ps_type_id"
              control={control}
              render={({ field }) => (
                <SearchableDropdown
                  name={field.name}
                  value={field.value == null ? "" : String(field.value)}
                  onChange={field.onChange}
                  options={positionTypeOptions}
                  placeholder="-- ค้นหาหรือเลือกประเภทตำแหน่ง --"
                  searchPlaceholder="พิมพ์ประเภทตำแหน่ง..."
                  emptyMessage="ไม่พบประเภทตำแหน่งที่ค้นหา"
                  disabled={isSubmitting}
                  error={Boolean(errors.ps_type_id)}
                  leadingIcon={<Layers size={16} className="text-violet-600" />}
                />
              )}
            />
          </Field>

          <Field
            label="เลขใบประกอบวิชาชีพ"
            error={errors.ac_certificate_number?.message}
            className="sm:col-span-2"
          >
            <TextInput
              {...register("ac_certificate_number")}
              maxLength={100}
              placeholder="กรอกเลขใบประกอบวิชาชีพ (ถ้ามี) เช่น ว12345"
              leadingIcon={<BadgeCheck size={17} />}
              error={!!errors.ac_certificate_number}
            />
          </Field>

          <div className="sm:col-span-2">
            <div className="flex items-start gap-3 rounded-xl border border-indigo-200/70 bg-linear-to-r from-indigo-50/80 via-violet-50/50 to-blue-50/60 p-3.5 dark:border-indigo-500/20 dark:from-indigo-500/10 dark:via-violet-500/5 dark:to-blue-500/10">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-2xs dark:bg-indigo-500/20 dark:text-indigo-300">
                <Info size={15} />
              </div>
              <p className="text-xs leading-5 text-gray-600 dark:text-gray-300">
                <span className="font-semibold text-indigo-900 dark:text-indigo-200">
                  คำแนะนำ:
                </span>{" "}
                คลิกที่ช่องเลือกหน่วยงาน ตำแหน่ง หรือประเภทตำแหน่ง แล้วพิมพ์คำค้นหาเพื่อเลือกรายการที่ต้องการได้ทันที
              </p>
            </div>
          </div>
        </div>
      </FormSection>

      {/* ======================================================
          4. PROFILE PICTURE & RFID
      ====================================================== */}
      <FormSection
        icon={ImagePlus}
        stepNumber="04"
        title="รูปโปรไฟล์และบัตร RFID"
        description="อัปโหลดรูปถ่ายบุคลากรและเชื่อมต่อรหัสบัตร RFID (ไม่บังคับ)"
        accentBarClass="bg-linear-to-r from-teal-500 via-emerald-500 to-green-500"
        headerBgClass="bg-linear-to-r from-teal-50/80 via-emerald-50/40 to-transparent dark:from-teal-500/10 dark:via-emerald-500/5 dark:to-transparent"
        iconBoxClass="bg-linear-to-br from-teal-500 to-emerald-600 shadow-emerald-500/25"
        badgeClass="border border-emerald-200/80 bg-linear-to-r from-teal-50 to-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:from-teal-500/15 dark:to-emerald-500/15 dark:text-emerald-300"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-2.5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-700 sm:text-sm sm:font-medium dark:text-gray-300">
                รูปโปรไฟล์บุคลากร
              </span>
              <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                JPG, PNG, WebP ≤ 2 MB
              </span>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-teal-200/70 bg-linear-to-br from-teal-50/60 via-white to-emerald-50/60 p-4 sm:p-5 dark:border-teal-500/20 dark:from-teal-500/10 dark:via-gray-950 dark:to-emerald-500/10">
              <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                <div className="w-full shrink-0 sm:w-auto">
                  <ProfileImageCropper
                    ref={cropperRef}
                    src={profilePreview}
                    file={profileFile}
                    disabled={isSubmitting}
                  />
                </div>

                <div className="w-full min-w-0 flex-1 space-y-3 text-center sm:text-left">
                  <div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white">
                      {profileFile
                        ? "พร้อมอัปโหลดรูปโปรไฟล์"
                        : "ยังไม่ได้เลือกรูปโปรไฟล์"}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-gray-500 dark:text-gray-400">
                      สามารถลากปรับตำแหน่งและซูมภาพในกรอบตัวอย่างได้
                      หรือข้ามขั้นตอนนี้เพื่อเพิ่มภายหลัง
                    </p>
                  </div>

                  {profileFile && (
                    <div className="flex items-center gap-2 rounded-xl border border-teal-200/80 bg-white/90 px-3 py-2 dark:border-teal-500/25 dark:bg-gray-900">
                      <ImagePlus
                        size={15}
                        className="shrink-0 text-teal-600 dark:text-teal-400"
                      />
                      <span
                        className="min-w-0 flex-1 truncate text-left text-xs font-medium text-gray-700 dark:text-gray-300"
                        title={profileFile.name}
                      >
                        {profileFile.name}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <label
                      className={`inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-teal-600 to-emerald-600 px-4 text-xs font-semibold text-white shadow-sm shadow-emerald-500/20 transition hover:from-teal-700 hover:to-emerald-700 ${
                        isSubmitting ? "pointer-events-none opacity-50" : ""
                      }`}
                    >
                      <UploadCloud size={16} />
                      <span>
                        {profileFile ? "เปลี่ยนรูปภาพ" : "เลือกรูปภาพ"}
                      </span>

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleProfileFileChange}
                        disabled={isSubmitting}
                        aria-label="เลือกรูปโปรไฟล์บุคลากร"
                        className="sr-only"
                      />
                    </label>

                    {profileFile && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={removeProfileFile}
                        className="border-error-200 text-error-600 hover:bg-error-50 dark:border-error-500/30 dark:text-error-400 dark:hover:bg-error-500/10 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border bg-white px-3.5 text-xs font-semibold transition disabled:opacity-50 dark:bg-gray-900"
                      >
                        <Trash2 size={15} />
                        <span>ลบรูป</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {profileError && (
                <p
                  role="alert"
                  className="border-error-200 bg-error-50 text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400 mt-3 rounded-xl border px-3 py-2 text-xs font-medium"
                >
                  {profileError}
                </p>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col space-y-2.5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-700 sm:text-sm sm:font-medium dark:text-gray-300">
                เชื่อมต่อบัตร RFID
              </span>
              <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                ไม่บังคับ
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between space-y-4 rounded-2xl border border-gray-200/90 bg-linear-to-br from-slate-50/80 via-white to-emerald-50/40 p-4 sm:p-5 dark:border-gray-800 dark:from-gray-950/70 dark:via-gray-900 dark:to-emerald-500/5">
              <Field label="รหัสบัตร RFID" error={errors.rfid?.message}>
                <TextInput
                  {...register("rfid")}
                  maxLength={100}
                  placeholder="สแกนหรือกรอกรหัสบัตร RFID (ถ้ามี)"
                  leadingIcon={<Radio size={17} />}
                  error={!!errors.rfid}
                />
              </Field>

              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/70 bg-linear-to-r from-emerald-50/80 to-teal-50/60 p-3 dark:border-emerald-500/20 dark:from-emerald-500/10 dark:to-teal-500/10">
                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <p className="text-xs leading-5 text-gray-600 dark:text-gray-300">
                  ใช้สำหรับระบบลงเวลาปฏิบัติงานหรือระบบยืนยันตัวตนผ่านเครื่องอ่านบัตร
                  RFID ภายในโรงพยาบาล
                </p>
              </div>
            </div>
          </div>
        </div>
      </FormSection>

      {/* ======================================================
          FOOTER ACTIONS
      ====================================================== */}
      <div className="shadow-theme-md flex flex-col-reverse gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <CalendarDays
            size={15}
            className="shrink-0 text-emerald-600 dark:text-emerald-400"
          />
          <span>
            ระบบจะสร้างบัญชีผู้ใช้งานเริ่มต้นและบันทึกเวลาอัตโนมัติหลังกดบันทึก
          </span>
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => router.push("/personnel")}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            ยกเลิก
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-teal-600 via-emerald-600 to-green-600 px-6 text-sm font-semibold text-white shadow-md shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:from-teal-700 hover:via-emerald-700 hover:to-green-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                <span>กำลังบันทึกข้อมูล...</span>
              </>
            ) : (
              <>
                <Save size={18} />
                <span>บันทึกข้อมูลบุคลากร</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
