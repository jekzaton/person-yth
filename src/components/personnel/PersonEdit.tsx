"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  Camera,
  CheckCircle2,
  ContactRound,
  Eye,
  EyeOff,
  Fingerprint,
  ImagePlus,
  KeyRound,
  Layers,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Phone,
  Radio,
  Save,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserRound,
  UserRoundCog,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";

import RoleAccessSelector from "@/components/common/RoleAccessSelector";
import SearchableDropdown, {
  type DropdownOption,
} from "@/components/common/SearchableDropdown";
import ProfileImageCropper, {
  type ProfileImageCropperRef,
} from "@/components/form/ProfileImageCropper";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError, BASE_PATH } from "@/lib/api";
import type { PersonDetail, PersonRole } from "@/types/personType";
import { formatCid, formatPhoneInput } from "@/utils/formatter";
import { editSchema } from "@/validations/personSchema";
import DatePickerField from "../form/DatePickerField";
import PnameSelect from "../form/PnameSelect";
import PnameSelectEng from "../form/PnameSelectEng";

type PersonEditRecord = PersonDetail & {
  img_profile?: string | null;
  rfid?: string | null;
  ac_cid?: string | null;
};

const MAX_PROFILE_SIZE = 2 * 1024 * 1024;
const VALID_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Option = {
  id?: number | string;
  name?: string;
  value?: number | string;
  label?: string;
  description?: string;
  disabled?: boolean;
};

const EMPTY_OPTIONS: Option[] = [];

let pendingPositionTypes: Promise<Option[]> | null = null;

function fetchPositionTypes(): Promise<Option[]> {
  if (!pendingPositionTypes) {
    pendingPositionTypes = api
      .get<Array<{ ps_type_id: number; ps_name_type: string }>>(
        "/auth/person/position-type",
      )
      .then((response) =>
        (response.data ?? []).map((item) => ({
          id: item.ps_type_id,
          name: item.ps_name_type,
        })),
      )
      .finally(() => {
        pendingPositionTypes = null;
      });
  }
  return pendingPositionTypes;
}

function resolveAvatarUrl(rawUrl: string | null | undefined): string | null {
  const cleaned = rawUrl?.trim();
  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned) || cleaned.startsWith("blob:")) {
    return cleaned;
  }
  if (cleaned.startsWith(`${BASE_PATH}/`)) {
    return cleaned;
  }
  return `${BASE_PATH}/${cleaned.replace(/^\/+/, "")}`;
}

function toDropdownOptions(items: readonly Option[]): DropdownOption[] {
  const seen = new Set<string>();
  const result: DropdownOption[] = [];

  for (const item of items) {
    const rawValue =
      item.value !== undefined && item.value !== null
        ? item.value
        : item.id !== undefined && item.id !== null
          ? item.id
          : "";

    const rawLabel =
      typeof item.label === "string"
        ? item.label
        : typeof item.name === "string"
          ? item.name
          : "";

    const value = String(rawValue).trim();
    const label = rawLabel.trim();

    if (!value || !label || seen.has(value)) continue;
    seen.add(value);

    result.push({
      value,
      label,
      description: item.description,
      disabled: item.disabled,
    });
  }

  return result;
}

type PersonEditProps = {
  personId: number | string;
  backHref?: string;
  departments?: Option[];
  positions?: Option[];
  positionTypes?: Option[];
};

type FormData = {
  ac_pname: string;
  ac_fname: string;
  ac_lname: string;
  ac_nickname: string;
  ac_pname_eng: string;
  ac_fname_eng: string;
  ac_lname_eng: string;
  ac_birthday: string;
  ac_username: string;
  ac_email: string;
  ac_phone_number: string;
  ac_hn: string;
  rfid: string;
  ac_certificate_number: string;
  dep_id: string;
  ps_id: string;
  ps_type_id: string;
  ac_role: PersonRole;
  level: string;
  ac_active: "0" | "1";
};

const INITIAL_FORM: FormData = {
  ac_nickname: "",
  ac_pname: "",
  ac_fname: "",
  ac_lname: "",
  ac_pname_eng: "",
  ac_fname_eng: "",
  ac_lname_eng: "",
  ac_birthday: "",
  ac_username: "",
  ac_email: "",
  ac_phone_number: "",
  ac_hn: "",
  rfid: "",
  dep_id: "",
  ps_id: "",
  ps_type_id: "",
  ac_certificate_number: "",
  ac_role: "user",
  level: "1",
  ac_active: "1",
};

type FieldErrors = Partial<Record<keyof FormData, string>>;

const nullable = (value: string | null | undefined): string | null => {
  return value?.trim() || null;
};

const idOrNull = (value: string | null | undefined): number | null => {
  if (!value?.trim()) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

function toForm(item: PersonEditRecord): FormData {
  return {
    ac_pname: item.ac_pname ?? "",
    ac_fname: item.ac_fname ?? "",
    ac_lname: item.ac_lname ?? "",
    ac_nickname: item.ac_nickname ?? "",
    ac_pname_eng: item.ac_pname_eng ?? "",
    ac_fname_eng: item.ac_fname_eng ?? "",
    ac_lname_eng: item.ac_lname_eng ?? "",
    ac_birthday: item.ac_birthday ? String(item.ac_birthday).slice(0, 10) : "",
    ac_username: item.ac_username ?? "",
    ac_email: item.ac_email ?? "",
    ac_phone_number: (item.ac_phone_number ?? "")
      .replace(/\D/g, "")
      .slice(0, 10),
    ac_hn: item.ac_hn ?? "",
    rfid: item.rfid ?? "",
    dep_id: item.dep_id == null ? "" : String(item.dep_id),
    ps_id: item.ps_id == null ? "" : String(item.ps_id),
    ps_type_id: item.ps_type_id == null ? "" : String(item.ps_type_id),
    ac_certificate_number: item.ac_certificate_number ?? "",
    ac_role: item.ac_role,
    level: String(item.level ?? 1),
    ac_active: item.ac_active === 1 ? "1" : "0",
  };
}

function extractServerErrors(details: unknown): {
  fieldErrors: FieldErrors;
  firstMessage?: string;
} {
  const fieldErrors: FieldErrors = {};
  let firstMessage: string | undefined;

  if (!details || typeof details !== "object") {
    return { fieldErrors };
  }

  const record = details as Record<string, unknown>;
  const nested =
    record.fieldErrors && typeof record.fieldErrors === "object"
      ? (record.fieldErrors as Record<string, unknown>)
      : record;

  for (const [field, messages] of Object.entries(nested)) {
    const msg =
      Array.isArray(messages) && typeof messages[0] === "string"
        ? messages[0]
        : typeof messages === "string"
          ? messages
          : undefined;

    if (msg) {
      if (!firstMessage) firstMessage = msg;
      if (field in INITIAL_FORM) {
        fieldErrors[field as keyof FormData] = msg;
      }
    }
  }

  return { fieldErrors, firstMessage };
}

// ======================================================
// UI SUB-COMPONENTS
// ======================================================

interface FormSectionProps {
  icon: ReactNode;
  stepNumber: string;
  title: string;
  subtitle: string;
  accentBarClass: string;
  headerBgClass: string;
  iconBoxClass: string;
  badgeClass: string;
  children: ReactNode;
}

function FormSection({
  icon,
  stepNumber,
  title,
  subtitle,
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
            {icon}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              {subtitle}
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
  error,
  required,
  children,
  wide,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={`min-w-0 space-y-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </label>
      {children}
      {error && (
        <p
          role="alert"
          className="text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}

const controlClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:focus:border-blue-400";

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function PersonEdit({
  personId,
  backHref = "/personnel",
  departments = EMPTY_OPTIONS,
  positions = EMPTY_OPTIONS,
  positionTypes = EMPTY_OPTIONS,
}: PersonEditProps) {
  const router = useRouter();
  const [person, setPerson] = useState<PersonEditRecord | null>(null);
  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [initialForm, setInitialForm] = useState<FormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [fetchedPositionTypes, setFetchedPositionTypes] =
    useState<Option[]>(EMPTY_OPTIONS);

  const effectivePositionTypes =
    positionTypes.length > 0 ? positionTypes : fetchedPositionTypes;

  const departmentOptions = useMemo(
    () => toDropdownOptions(departments),
    [departments],
  );
  const positionOptions = useMemo(
    () => toDropdownOptions(positions),
    [positions],
  );
  const positionTypeOptions = useMemo(
    () => toDropdownOptions(effectivePositionTypes),
    [effectivePositionTypes],
  );

  // PROFILE IMAGE
  const cropperRef = useRef<ProfileImageCropperRef>(null);
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [profileError, setProfileError] = useState("");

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

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const originalImageUrl = person?.img_profile?.trim() || null;
  const resolvedExistingAvatar = resolveAvatarUrl(originalImageUrl);

  const imageChanged =
    profileFile !== null || (removeExistingImage && !!originalImageUrl);
  const dirty =
    JSON.stringify(form) !== JSON.stringify(initialForm) ||
    newPassword.length > 0 ||
    confirmPassword.length > 0 ||
    imageChanged;

  const handleProfileFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (!selected) return;

    if (!VALID_IMAGE_TYPES.includes(selected.type)) {
      setProfileError("รองรับเฉพาะภาพ JPG, PNG และ WebP");
      return;
    }
    if (selected.size > MAX_PROFILE_SIZE) {
      setProfileError("รูปภาพต้นฉบับต้องมีขนาดไม่เกิน 2 MB");
      return;
    }
    setProfileError("");
    setRemoveExistingImage(false);
    setProfileFile(selected);
  };

  const undoImageChange = () => {
    setProfileFile(null);
    setRemoveExistingImage(false);
    setProfileError("");
  };

  const removeImage = () => {
    setProfileFile(null);
    setRemoveExistingImage(Boolean(originalImageUrl));
    setProfileError("");
  };

  const set = useCallback(
    <K extends keyof FormData>(key: K, value: FormData[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setLoadError("");
      try {
        const response = await api.get<PersonEditRecord>(
          `/auth/person/${personId}`,
          {
            signal: controller.signal,
            cache: "no-store",
          },
        );

        if (controller.signal.aborted) return;

        const record = response.data;
        if (!record || !record.ac_id) throw new Error("ไม่พบข้อมูลบุคลากร");

        const loaded = toForm(record);
        setPerson(record);
        setForm(loaded);
        setInitialForm(loaded);
        setProfileFile(null);
        setRemoveExistingImage(false);
        setProfileError("");
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof Error && error.name === "AbortError")
        ) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          window.location.replace(
            new URL(`${BASE_PATH}/`, window.location.origin).toString(),
          );
          return;
        }
        setLoadError(
          error instanceof Error ? error.message : "โหลดข้อมูลไม่สำเร็จ",
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [personId]);

  useEffect(() => {
    if (positionTypes.length > 0) return;

    let cancelled = false;

    void fetchPositionTypes()
      .then((options) => {
        if (!cancelled) setFetchedPositionTypes(options);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          console.error("[PERSON_EDIT_POSITION_TYPES]", error);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [positionTypes.length]);

  const goBack = () => {
    if (isSaving) return;
    if (
      dirty &&
      !window.confirm("มีข้อมูลที่ยังไม่ได้บันทึก ต้องการออกจากหน้านี้หรือไม่?")
    ) {
      return;
    }
    router.push(backHref);
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;

    if (form.rfid.trim().length > 100) {
      setErrors((prev) => ({
        ...prev,
        rfid: "รหัส RFID ต้องไม่เกิน 100 ตัวอักษร",
      }));
      toast.error("กรุณาตรวจสอบรหัส RFID");
      return;
    }

    if (newPassword || confirmPassword) {
      if (newPassword.length < 12) {
        setPasswordError("รหัสผ่านต้องมีอย่างน้อย 12 ตัวอักษร");
        return;
      }

      if (new TextEncoder().encode(newPassword).length > 72) {
        setPasswordError("รหัสผ่านต้องมีขนาดไม่เกิน 72 ไบต์");
        return;
      }

      if (newPassword !== confirmPassword) {
        setPasswordError("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
        return;
      }
    }

    setPasswordError("");
    const validation = editSchema.safeParse(form);
    if (!validation.success) {
      const next: FieldErrors = {};
      for (const issue of validation.error.issues) {
        const key = issue.path[0] as keyof FormData;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      const firstIssue = validation.error.issues[0]?.message;
      toast.error(firstIssue || "กรุณาตรวจสอบข้อมูลที่กรอก");
      return;
    }

    const value = validation.data;

    // สร้างข้อมูลที่แปลงแล้วทั้งหมด (ตรงตามคีย์ที่ PATCH /api/auth/person/[id] รองรับ)
    const normalizedFields: Record<string, unknown> = {
      ac_pname: nullable(value.ac_pname),
      ac_fname: value.ac_fname.trim(),
      ac_lname: value.ac_lname.trim(),
      ac_nickname: nullable(value.ac_nickname),
      ac_pname_eng: nullable(value.ac_pname_eng),
      ac_fname_eng: nullable(value.ac_fname_eng),
      ac_lname_eng: nullable(value.ac_lname_eng),
      ac_username: nullable(value.ac_username),
      ac_birthday: nullable(value.ac_birthday),
      ac_email: nullable(value.ac_email),
      ac_phone_number: nullable(value.ac_phone_number?.replace(/\D/g, "")),
      ac_hn: nullable(value.ac_hn),
      rfid: nullable(form.rfid),
      dep_id: idOrNull(value.dep_id),
      ps_id: idOrNull(value.ps_id),
      ps_type_id: idOrNull(value.ps_type_id),
      ac_certificate_number: nullable(value.ac_certificate_number),
      ac_role: value.ac_role,
      level: Number(value.level),
      ac_active: Number(value.ac_active) as 0 | 1,
    };

    // ส่งเฉพาะฟิลด์ที่ถูกแก้ไขจริงสำหรับ PATCH (Partial Update)
    const payload: Record<string, unknown> = {};
    for (const key of Object.keys(normalizedFields) as Array<keyof FormData>) {
      if (form[key] !== initialForm[key]) {
        payload[key] = normalizedFields[key];
      }
    }

    if (newPassword) {
      payload.ac_password = newPassword;
    }

    try {
      setIsSaving(true);

      if (removeExistingImage && !profileFile) {
        payload.img_profile = null;
      }

      if (profileFile) {
        const croppedFile = await cropperRef.current?.getCroppedFile();
        if (!croppedFile) {
          throw new Error("ไม่สามารถครอปรูปโปรไฟล์ได้ กรุณาเลือกรูปอีกครั้ง");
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
          throw new Error("เซิร์ฟเวอร์ส่งผลการอัปโหลดรูปภาพไม่ถูกต้อง");
        }
        if (
          !uploadResponse.ok ||
          !uploadResult.success ||
          !uploadResult.data?.url
        ) {
          throw new Error(uploadResult.message || "อัปโหลดรูปโปรไฟล์ไม่สำเร็จ");
        }
        payload.img_profile = uploadResult.data.url;
      }

      const response = await api.patch(`/auth/person/${personId}`, payload);
      if (!response.success) {
        throw new Error(response.message || "ไม่สามารถบันทึกข้อมูลได้");
      }

      setNewPassword("");
      setConfirmPassword("");
      toast.success("บันทึกการแก้ไขข้อมูลบุคลากรสำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });
      setInitialForm({ ...form });
      setProfileFile(null);
      setRemoveExistingImage(false);
      router.push(backHref);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          window.location.replace(
            new URL(`${BASE_PATH}/`, window.location.origin).toString(),
          );
          return;
        }
        const { fieldErrors, firstMessage } = extractServerErrors(
          error.details,
        );
        if (Object.keys(fieldErrors).length > 0) {
          setErrors((prev) => ({ ...prev, ...fieldErrors }));
        }
        toast.error(firstMessage || error.message);
      } else {
        toast.error(
          error instanceof Error ? error.message : "ไม่สามารถบันทึกข้อมูลได้",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const renderTextInput = (
    key: keyof FormData,
    placeholder = "",
    maxLength?: number,
  ) => (
    <input
      className={`${controlClass} ${
        errors[key]
          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10"
          : ""
      }`}
      value={form[key]}
      maxLength={maxLength}
      disabled={isSaving}
      placeholder={placeholder}
      aria-invalid={Boolean(errors[key])}
      onChange={(event) => set(key, event.target.value as never)}
    />
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-gray-900">
        <LoaderCircle className="animate-spin text-indigo-600" size={32} />
        <p className="text-sm font-semibold text-slate-500">
          กำลังโหลดข้อมูลบุคลากร...
        </p>
      </div>
    );
  }

  if (loadError || !person) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900 dark:bg-gray-900">
        <XCircle className="mx-auto text-rose-500" size={36} />
        <p className="mt-3 font-bold text-slate-900 dark:text-white">
          ไม่สามารถเปิดหน้าแก้ไขได้
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {loadError || "ไม่พบข้อมูลบุคลากร"}
        </p>
        <button
          type="button"
          onClick={() => router.push(backHref)}
          className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          กลับหน้ารายชื่อ
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void save(event)}
      noValidate
      className="mx-auto max-w-6xl space-y-6 pb-24"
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
              onClick={goBack}
              disabled={isSaving}
              className="group mb-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 transition hover:text-blue-600 disabled:opacity-50 dark:text-gray-400 dark:hover:text-blue-400"
            >
              <ArrowLeft
                size={15}
                className="transition-transform group-hover:-translate-x-0.5"
              />
              <span>กลับไปหน้ารายชื่อบุคลากร</span>
            </button>

            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/25">
                <UserRoundCog size={24} />
              </div>

              <div>
                <h1 className="bg-linear-to-r from-gray-900 via-blue-950 to-indigo-950 bg-clip-text text-xl font-extrabold tracking-tight text-transparent sm:text-2xl dark:from-white dark:via-blue-100 dark:to-indigo-200">
                  แก้ไขข้อมูลบุคลากร
                </h1>
                <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-gray-400">
                  {[person.ac_pname, person.ac_fname, person.ac_lname]
                    .filter(Boolean)
                    .join(" ")}{" "}
                  • รหัสอ้างอิง #{person.ac_id}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {person.ac_cid && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 font-mono text-xs font-bold text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-300">
                <Fingerprint size={13} />
                {formatCid(person.ac_cid)}
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3 py-1 text-xs font-bold text-indigo-700 uppercase dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-300">
              <ShieldCheck size={13} />
              {form.ac_role}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                form.ac_active === "1"
                  ? "border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300"
              }`}
            >
              <BadgeCheck size={13} />
              {form.ac_active === "1" ? "เปิดใช้งาน" : "ปิดใช้งาน"}
            </span>
          </div>
        </div>
      </div>

      {/* ======================================================
          01. PERSONAL INFORMATION
      ====================================================== */}
      <FormSection
        icon={<UserRound size={20} />}
        stepNumber="01"
        title="ข้อมูลส่วนบุคคล"
        subtitle="ข้อมูลชื่อ-นามสกุล วันเกิด ชื่อเล่น และรายละเอียดบัญชีบุคลากร"
        accentBarClass="bg-linear-to-r from-blue-600 via-blue-500 to-indigo-500"
        headerBgClass="bg-linear-to-r from-blue-50/80 via-indigo-50/40 to-transparent dark:from-blue-500/10 dark:via-indigo-500/5 dark:to-transparent"
        iconBoxClass="bg-linear-to-br from-blue-600 to-indigo-600 shadow-blue-500/25"
        badgeClass="border border-blue-200/80 bg-linear-to-r from-blue-50 to-indigo-50 text-blue-700 dark:border-blue-500/25 dark:from-blue-500/15 dark:to-indigo-500/15 dark:text-blue-300"
      >
        <div className="space-y-5">
          {/* THAI NAME */}
          <div className="rounded-2xl border border-blue-100/80 bg-linear-to-br from-blue-50/40 via-white to-indigo-50/30 p-4 sm:p-5 dark:border-blue-500/20 dark:from-blue-500/5 dark:via-gray-950 dark:to-indigo-500/5">
            <p className="mb-3.5 text-xs font-bold tracking-wide text-blue-700 uppercase dark:text-blue-300">
              ชื่อ - นามสกุล (ภาษาไทย)
            </p>

            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-3">
                <Field label="คำนำหน้าชื่อ" error={errors.ac_pname}>
                  <PnameSelect
                    value={form.ac_pname}
                    onChange={(value) => set("ac_pname", value)}
                    error={errors.ac_pname}
                  />
                </Field>
              </div>

              <div className="min-w-0 lg:col-span-4">
                <Field label="ชื่อ (ภาษาไทย)" required error={errors.ac_fname}>
                  {renderTextInput("ac_fname", "ชื่อจริง", 150)}
                </Field>
              </div>

              <div className="min-w-0 sm:col-span-2 lg:col-span-5">
                <Field
                  label="นามสกุล (ภาษาไทย)"
                  required
                  error={errors.ac_lname}
                >
                  {renderTextInput("ac_lname", "นามสกุล", 150)}
                </Field>
              </div>
            </div>
          </div>

          {/* ENGLISH NAME */}
          <div className="rounded-2xl border border-indigo-100/80 bg-linear-to-br from-indigo-50/40 via-white to-violet-50/30 p-4 sm:p-5 dark:border-indigo-500/20 dark:from-indigo-500/5 dark:via-gray-950 dark:to-violet-500/5">
            <p className="mb-3.5 text-xs font-bold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">
              ชื่อ - นามสกุล (ภาษาอังกฤษ)
            </p>

            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-3">
                <Field label="Prefix" error={errors.ac_pname_eng}>
                  <PnameSelectEng
                    value={form.ac_pname_eng}
                    onChange={(value) => set("ac_pname_eng", value)}
                  />
                </Field>
              </div>

              <div className="min-w-0 lg:col-span-4">
                <Field label="First Name" error={errors.ac_fname_eng}>
                  {renderTextInput("ac_fname_eng", "First name", 150)}
                </Field>
              </div>

              <div className="min-w-0 sm:col-span-2 lg:col-span-5">
                <Field label="Last Name" error={errors.ac_lname_eng}>
                  {renderTextInput("ac_lname_eng", "Last name", 150)}
                </Field>
              </div>
            </div>
          </div>

          {/* ACCOUNT & PERSONAL DETAILS */}
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Username" error={errors.ac_username}>
              {renderTextInput("ac_username", "ชื่อผู้ใช้เข้าสู่ระบบ", 100)}
            </Field>

            <Field label="เลข HN" error={errors.ac_hn}>
              {renderTextInput("ac_hn", "เลข HN", 20)}
            </Field>

            <Field label="วันเดือนปีเกิด" error={errors.ac_birthday}>
              <DatePickerField
                name="ac_birthday"
                value={form.ac_birthday}
                onChange={(value) => set("ac_birthday", value)}
                max={new Date().toLocaleDateString("en-CA")}
                clearable
                placeholder="เลือกวันเดือนปีเกิด"
              />
            </Field>

            <Field label="ชื่อเล่น" error={errors.ac_nickname}>
              {renderTextInput("ac_nickname", "กรอกชื่อเล่น", 150)}
            </Field>
          </div>
        </div>
      </FormSection>

      {/* ======================================================
          02. CONTACT INFORMATION
      ====================================================== */}
      <FormSection
        icon={<ContactRound size={20} />}
        stepNumber="02"
        title="ข้อมูลการติดต่อ"
        subtitle="หมายเลขโทรศัพท์ และอีเมลที่สามารถติดต่อได้"
        accentBarClass="bg-linear-to-r from-sky-500 via-cyan-500 to-teal-500"
        headerBgClass="bg-linear-to-r from-sky-50/80 via-cyan-50/40 to-transparent dark:from-sky-500/10 dark:via-cyan-500/5 dark:to-transparent"
        iconBoxClass="bg-linear-to-br from-sky-500 to-cyan-600 shadow-cyan-500/25"
        badgeClass="border border-cyan-200/80 bg-linear-to-r from-sky-50 to-cyan-50 text-cyan-700 dark:border-cyan-500/25 dark:from-sky-500/15 dark:to-cyan-500/15 dark:text-cyan-300"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="หมายเลขโทรศัพท์" error={errors.ac_phone_number}>
            <div className="relative">
              <Phone
                size={17}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              />

              <input
                type="tel"
                name="ac_phone_number"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={12}
                value={formatPhoneInput(form.ac_phone_number)}
                placeholder="081-234-5678"
                disabled={isSaving}
                onChange={(event) => {
                  const phone = event.currentTarget.value
                    .replace(/\D/g, "")
                    .slice(0, 10);
                  set("ac_phone_number", phone);
                }}
                className={`${controlClass} pl-11 ${
                  errors.ac_phone_number
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10"
                    : ""
                }`}
                aria-invalid={!!errors.ac_phone_number}
              />
            </div>
          </Field>

          <Field label="อีเมล" error={errors.ac_email}>
            <div className="relative">
              <Mail
                size={16}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              />
              <input
                type="email"
                className={`${controlClass} pl-10`}
                value={form.ac_email}
                disabled={isSaving}
                placeholder="example@hospital.go.th"
                onChange={(event) => set("ac_email", event.target.value)}
              />
            </div>
          </Field>
        </div>
      </FormSection>

      {/* ======================================================
          03. WORK INFORMATION (SearchableDropdown)
      ====================================================== */}
      <FormSection
        icon={<BriefcaseBusiness size={20} />}
        stepNumber="03"
        title="ข้อมูลการทำงานและสังกัด"
        subtitle="หน่วยงาน ตำแหน่ง ประเภทตำแหน่ง และเลขใบประกอบวิชาชีพ"
        accentBarClass="bg-linear-to-r from-indigo-600 via-violet-500 to-purple-500"
        headerBgClass="bg-linear-to-r from-indigo-50/80 via-violet-50/40 to-transparent dark:from-indigo-500/10 dark:via-violet-500/5 dark:to-transparent"
        iconBoxClass="bg-linear-to-br from-indigo-600 to-violet-600 shadow-indigo-500/25"
        badgeClass="border border-indigo-200/80 bg-linear-to-r from-indigo-50 to-violet-50 text-indigo-700 dark:border-indigo-500/25 dark:from-indigo-500/15 dark:to-violet-500/15 dark:text-indigo-300"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* หน่วยงาน (Full Width รองรับชื่อหน่วยงานยาวๆ) */}
          <Field label="หน่วยงานที่สังกัด" wide error={errors.dep_id}>
            <SearchableDropdown
              name="dep_id"
              value={form.dep_id}
              onChange={(value) => set("dep_id", value)}
              options={departmentOptions}
              placeholder="-- พิมพ์ชื่อหรือคลิกเลือกหน่วยงาน --"
              searchPlaceholder="พิมพ์ชื่อหน่วยงาน..."
              emptyMessage="ไม่พบหน่วยงานที่ค้นหา"
              disabled={isSaving}
              error={Boolean(errors.dep_id)}
              leadingIcon={<Building2 size={16} className="text-teal-600" />}
            />
          </Field>

          {/* ตำแหน่งงาน */}
          <Field label="ตำแหน่งงาน" error={errors.ps_id}>
            <SearchableDropdown
              name="ps_id"
              value={form.ps_id}
              onChange={(value) => set("ps_id", value)}
              options={positionOptions}
              placeholder="-- พิมพ์ชื่อหรือคลิกเลือกตำแหน่ง --"
              searchPlaceholder="พิมพ์ชื่อตำแหน่ง..."
              emptyMessage="ไม่พบตำแหน่งที่ค้นหา"
              disabled={isSaving}
              error={Boolean(errors.ps_id)}
              leadingIcon={
                <BriefcaseBusiness size={16} className="text-indigo-600" />
              }
            />
          </Field>

          {/* ประเภทตำแหน่ง */}
          <Field label="ประเภทตำแหน่ง" error={errors.ps_type_id}>
            <SearchableDropdown
              name="ps_type_id"
              value={form.ps_type_id}
              onChange={(value) => set("ps_type_id", value)}
              options={positionTypeOptions}
              placeholder="-- พิมพ์ชื่อหรือคลิกเลือกประเภทตำแหน่ง --"
              searchPlaceholder="พิมพ์ประเภทตำแหน่ง..."
              emptyMessage="ไม่พบประเภทตำแหน่งที่ค้นหา"
              disabled={isSaving}
              error={Boolean(errors.ps_type_id)}
              leadingIcon={<Layers size={16} className="text-violet-600" />}
            />
          </Field>

          {/* เลขใบประกอบวิชาชีพ */}
          <Field
            label="เลขใบประกอบวิชาชีพ"
            wide
            error={errors.ac_certificate_number}
          >
            <div className="relative">
              <BadgeCheck
                size={17}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                name="ac_certificate_number"
                value={form.ac_certificate_number}
                onChange={(event) =>
                  set("ac_certificate_number", event.target.value)
                }
                disabled={isSaving}
                maxLength={100}
                placeholder="เช่น ว12345 (ถ้ามี)"
                autoComplete="off"
                className={`${controlClass} pl-11`}
                aria-invalid={!!errors.ac_certificate_number}
              />
            </div>
          </Field>
        </div>
      </FormSection>

      {/* ======================================================
          04. PROFILE IMAGE & 05. RFID (Asymmetric 7 : 5 Grid)
      ====================================================== */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 04. PROFILE IMAGE */}
        <div className="min-w-0 lg:col-span-7">
          <FormSection
            icon={<ImagePlus size={20} />}
            stepNumber="04"
            title="รูปโปรไฟล์บุคลากร"
            subtitle="ดูรูปเดิม เปลี่ยนรูปใหม่พร้อมครอป หรือลบรูปโปรไฟล์"
            accentBarClass="bg-linear-to-r from-teal-500 via-emerald-500 to-green-500"
            headerBgClass="bg-linear-to-r from-teal-50/80 via-emerald-50/40 to-transparent dark:from-teal-500/10 dark:via-emerald-500/5 dark:to-transparent"
            iconBoxClass="bg-linear-to-br from-teal-500 to-emerald-600 shadow-emerald-500/25"
            badgeClass="border border-emerald-200/80 bg-linear-to-r from-teal-50 to-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:from-teal-500/15 dark:to-emerald-500/15 dark:text-emerald-300"
          >
            <div className="flex flex-col gap-5 rounded-2xl border border-teal-200/70 bg-linear-to-br from-teal-50/60 via-white to-emerald-50/50 p-4 sm:flex-row sm:items-center dark:border-teal-500/20 dark:from-teal-500/10 dark:via-slate-950 dark:to-emerald-500/10">
              <div className="flex w-full shrink-0 justify-center sm:w-auto">
                {profileFile && profilePreview ? (
                  <ProfileImageCropper
                    ref={cropperRef}
                    src={profilePreview}
                    file={profileFile}
                    disabled={isSaving}
                  />
                ) : resolvedExistingAvatar && !removeExistingImage ? (
                  <div className="relative h-52 w-44 overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-md dark:border-slate-700 dark:bg-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolvedExistingAvatar}
                      alt={`รูปโปรไฟล์ ${person.ac_fname} ${person.ac_lname}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-52 w-44 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-teal-200 bg-white/80 text-slate-400 dark:border-teal-500/25 dark:bg-slate-900/70">
                    <UserRound size={52} strokeWidth={1.3} />
                    <span className="text-xs">ยังไม่มีรูปโปรไฟล์</span>
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-800 dark:text-white">
                    <Camera size={17} className="text-teal-600" />
                    {profileFile
                      ? "เลือกรูปใหม่แล้ว — ปรับตำแหน่งได้"
                      : removeExistingImage
                        ? "จะลบรูปเดิมเมื่อกดบันทึก"
                        : resolvedExistingAvatar
                          ? "กำลังแสดงรูปที่บันทึกไว้"
                          : "สามารถเพิ่มรูปโปรไฟล์ได้"}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    รองรับ JPG, PNG, WebP ขนาดไม่เกิน 2 MB หากไม่เลือกรูปใหม่
                    ระบบจะคงรูปเดิมไว้
                  </p>
                </div>

                {profileFile && (
                  <p className="truncate rounded-xl border border-teal-200/80 bg-white px-3 py-2 text-xs font-medium text-teal-800 dark:border-teal-500/25 dark:bg-slate-900 dark:text-teal-300">
                    {profileFile.name}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-linear-to-r from-teal-600 to-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:from-teal-700 hover:to-emerald-700 ${
                      isSaving ? "pointer-events-none opacity-50" : ""
                    }`}
                  >
                    <UploadCloud size={15} />
                    <span>
                      {resolvedExistingAvatar ? "เปลี่ยนรูปภาพ" : "เลือกรูปภาพ"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={isSaving}
                      aria-label="เลือกรูปโปรไฟล์บุคลากร"
                      onChange={handleProfileFileChange}
                    />
                  </label>

                  {(profileFile || removeExistingImage) && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={undoImageChange}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      <ArrowLeft size={14} /> ยกเลิก
                    </button>
                  )}

                  {(resolvedExistingAvatar || profileFile) &&
                    !removeExistingImage && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={removeImage}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-400"
                      >
                        <Trash2 size={14} /> ลบรูป
                      </button>
                    )}
                </div>

                {profileError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10"
                  >
                    {profileError}
                  </p>
                )}
              </div>
            </div>
          </FormSection>
        </div>

        {/* 05. RFID */}
        <div className="min-w-0 lg:col-span-5">
          <FormSection
            icon={<Radio size={20} />}
            stepNumber="05"
            title="เชื่อมต่อบัตร RFID"
            subtitle="แก้ไขรหัสบัตร RFID เดิม หรือเว้นว่างได้"
            accentBarClass="bg-linear-to-r from-cyan-500 via-blue-500 to-indigo-500"
            headerBgClass="bg-linear-to-r from-cyan-50/80 via-blue-50/40 to-transparent dark:from-cyan-500/10 dark:via-blue-500/5 dark:to-transparent"
            iconBoxClass="bg-linear-to-br from-cyan-500 to-blue-600 shadow-blue-500/25"
            badgeClass="border border-blue-200/80 bg-linear-to-r from-cyan-50 to-blue-50 text-blue-700 dark:border-blue-500/25 dark:from-cyan-500/15 dark:to-blue-500/15 dark:text-blue-300"
          >
            <div className="space-y-4">
              <Field label="รหัสบัตร RFID" error={errors.rfid}>
                <div className="relative">
                  <Radio
                    size={17}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-blue-500"
                  />
                  <input
                    type="text"
                    name="rfid"
                    autoComplete="off"
                    maxLength={100}
                    disabled={isSaving}
                    className={`${controlClass} pl-10`}
                    value={form.rfid}
                    onChange={(event) => set("rfid", event.target.value)}
                    placeholder="สแกนหรือกรอกรหัสบัตร RFID"
                  />
                </div>
              </Field>

              <div className="rounded-xl border border-blue-100/80 bg-blue-50/60 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-slate-300">
                ใช้สำหรับระบบลงเวลาปฏิบัติงานหรือระบบยืนยันตัวตนผ่านเครื่องอ่านบัตร
                RFID ภายในโรงพยาบาล หากไม่ต้องการเปลี่ยนให้คงค่าเดิมไว้
              </div>
            </div>
          </FormSection>
        </div>
      </div>

      {/* ======================================================
          06. ACCOUNT ROLES, STATUS & PASSWORD
      ====================================================== */}
      <FormSection
        icon={<LockKeyhole size={20} />}
        stepNumber="06"
        title="สิทธิ์การใช้งาน สถานะบัญชี และรหัสผ่าน"
        subtitle="กำหนดสิทธิ์บทบาท (Admin / Member / User) สถานะเปิดใช้งาน และตั้งรหัสผ่านใหม่"
        accentBarClass="bg-linear-to-r from-violet-600 via-purple-500 to-indigo-600"
        headerBgClass="bg-linear-to-r from-violet-50/80 via-purple-50/40 to-transparent dark:from-violet-500/10 dark:via-purple-500/5 dark:to-transparent"
        iconBoxClass="bg-linear-to-br from-violet-600 to-indigo-600 shadow-violet-500/25"
        badgeClass="border border-violet-200/80 bg-linear-to-r from-violet-50 to-purple-50 text-violet-700 dark:border-violet-500/25 dark:from-violet-500/15 dark:to-purple-500/15 dark:text-violet-300"
      >
        <div className="space-y-6">
          {/* ROLE SELECTOR WITH MENU PREVIEW */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              บทบาทสิทธิ์ผู้ใช้งาน (Role)
            </label>
            <RoleAccessSelector
              value={form.ac_role}
              onChange={(role) => set("ac_role", role)}
              disabled={isSaving}
              showMenuPreview
            />
            {errors.ac_role && (
              <p className="text-xs font-medium text-rose-600">
                {errors.ac_role}
              </p>
            )}
          </div>

          {/* LEVEL & STATUS */}
          <div className="grid grid-cols-1 gap-5 border-t border-gray-100 pt-5 lg:grid-cols-12 dark:border-gray-800">
            <div className="min-w-0 lg:col-span-4">
              <Field label="ระดับสิทธิ์ (0–100)" error={errors.level}>
                <div className="relative">
                  <input
                    className={`${controlClass} pr-14`}
                    type="number"
                    min={0}
                    max={100}
                    disabled={isSaving}
                    value={form.level}
                    onChange={(event) => set("level", event.target.value)}
                  />
                  <span className="pointer-events-none absolute top-3.5 right-3.5 text-xs font-bold text-indigo-500">
                    / 100
                  </span>
                </div>
              </Field>
            </div>

            <div className="min-w-0 lg:col-span-8">
              <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                สถานะบัญชีผู้ใช้งาน
              </span>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={isSaving}
                  aria-pressed={form.ac_active === "1"}
                  onClick={() => set("ac_active", "1")}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                    form.ac_active === "1"
                      ? "border-emerald-400 bg-linear-to-r from-emerald-50 to-teal-50 ring-2 ring-emerald-500/15 dark:border-emerald-500/40 dark:from-emerald-500/15 dark:to-teal-500/10"
                      : "border-slate-200 bg-white hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-900"
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <CheckCircle2 size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-slate-800 dark:text-white">
                      เปิดใช้งาน
                    </p>
                    <p className="text-[11px] text-slate-500">
                      อนุญาตให้เข้าสู่ระบบ
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  aria-pressed={form.ac_active === "0"}
                  onClick={() => set("ac_active", "0")}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                    form.ac_active === "0"
                      ? "border-amber-400 bg-linear-to-r from-amber-50 to-orange-50 ring-2 ring-amber-500/15 dark:border-amber-500/40 dark:from-amber-500/15 dark:to-orange-500/10"
                      : "border-slate-200 bg-white hover:border-amber-300 dark:border-slate-700 dark:bg-slate-900"
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                    <XCircle size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-slate-800 dark:text-white">
                      ปิดใช้งาน
                    </p>
                    <p className="text-[11px] text-slate-500">
                      ระงับการเข้าสู่ระบบ
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* ADMIN PASSWORD CHANGE */}
          <div className="space-y-3 border-t border-gray-100 pt-5 dark:border-gray-800">
            <div className="flex items-center gap-2">
              <KeyRound size={16} className="text-indigo-600" />
              <h4 className="text-xs font-extrabold text-slate-800 uppercase dark:text-white">
                กำหนดรหัสผ่านใหม่ (ไม่บังคับ)
              </h4>
            </div>

            <div className="rounded-2xl border border-indigo-100/80 bg-linear-to-br from-blue-50/60 via-white to-violet-50/60 p-4 sm:p-5 dark:border-indigo-500/20 dark:from-blue-500/10 dark:via-slate-900 dark:to-violet-500/10">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="new-password"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    รหัสผ่านใหม่ (อย่างน้อย 12 ตัวอักษร)
                  </label>

                  <div className="relative">
                    <KeyRound
                      size={16}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(event) => {
                        setNewPassword(event.target.value);
                        setPasswordError("");
                      }}
                      placeholder="กำหนดรหัสผ่านใหม่"
                      autoComplete="new-password"
                      minLength={12}
                      disabled={isSaving}
                      className={`${controlClass} pr-11 pl-10`}
                    />

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-3 text-slate-400 hover:text-indigo-600"
                      aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="confirm-password"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    ยืนยันรหัสผ่านใหม่
                  </label>

                  <div className="relative">
                    <ShieldCheck
                      size={16}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        setPasswordError("");
                      }}
                      placeholder="กรอกรหัสผ่านอีกครั้ง"
                      autoComplete="new-password"
                      minLength={12}
                      disabled={isSaving}
                      className={`${controlClass} pr-11 pl-10`}
                    />

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-3 text-slate-400 hover:text-indigo-600"
                      aria-label={
                        showConfirmPassword
                          ? "ซ่อนรหัสผ่านยืนยัน"
                          : "แสดงรหัสผ่านยืนยัน"
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {passwordError && (
                <p
                  role="alert"
                  className="mt-3 text-xs font-semibold text-rose-600"
                >
                  {passwordError}
                </p>
              )}

              {newPassword &&
                confirmPassword &&
                newPassword === confirmPassword && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 size={15} />
                    <span>รหัสผ่านทั้งสองช่องตรงกัน • พร้อมบันทึก</span>
                  </p>
                )}

              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                หากเว้นว่างทั้งสองช่อง ระบบจะคงรหัสผ่านเดิมของผู้ใช้งานไว้
              </p>
            </div>
          </div>
        </div>
      </FormSection>

      {/* ======================================================
          STICKY ACTION BAR
      ====================================================== */}
      <div className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-900/95">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span
            className={`h-2 w-2 rounded-full ${
              dirty ? "animate-pulse bg-amber-500" : "bg-emerald-500"
            }`}
          />
          <span>
            {dirty
              ? "มีการแก้ไขข้อมูลที่ยังไม่ได้บันทึก"
              : "ข้อมูลเป็นปัจจุบันแล้ว"}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={goBack}
            disabled={isSaving}
            className="h-10.5 rounded-xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            ยกเลิก
          </button>

          <button
            type="submit"
            disabled={isSaving || !dirty}
            className="inline-flex h-10.5 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 px-5 text-xs font-extrabold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            <span>
              {isSaving ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
