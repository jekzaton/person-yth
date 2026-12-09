"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AtSign,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Fingerprint,
  Hash,
  IdCard,
  Layers,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Radio,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

import type { PersonItem } from "@/types/personType";
import {
  dateTextMysqlThai,
  formatCid,
  formatDate,
  formatPhone,
} from "@/utils/formatter";
import { getProfileImageUrl } from "@/utils/getProfile";

interface PersonDetailModalProps {
  person: PersonItem | null;
  canManage: boolean;
  onClose: () => void;
  onEdit: (person: PersonItem) => void;
}

const ROLE_CONFIG: Record<
  PersonItem["ac_role"],
  { label: string; badgeClass: string }
> = {
  admin: {
    label: "ผู้ดูแลระบบ (Admin)",
    badgeClass:
      "border-purple-200/90 bg-linear-to-r from-purple-50 to-indigo-50 text-purple-700 dark:border-purple-500/25 dark:from-purple-500/15 dark:to-indigo-500/15 dark:text-purple-300",
  },
  member: {
    label: "สมาชิก (Member)",
    badgeClass:
      "border-teal-200/90 bg-linear-to-r from-sky-50 to-teal-50 text-teal-700 dark:border-teal-500/25 dark:from-sky-500/15 dark:to-teal-500/15 dark:text-teal-300",
  },
  user: {
    label: "ผู้ใช้งานทั่วไป (User)",
    badgeClass:
      "border-slate-200/90 bg-linear-to-r from-slate-50 to-gray-100 text-slate-700 dark:border-slate-700 dark:from-slate-800 dark:to-gray-800 dark:text-slate-300",
  },
};

export function getPersonFullName(person: PersonItem): string {
  return (
    [person.ac_pname, person.ac_fname, person.ac_lname]
      .filter(Boolean)
      .join(" ") || "-"
  );
}

function getPersonEnglishName(person: PersonItem): string {
  return (
    [person.ac_pname_eng, person.ac_fname_eng, person.ac_lname_eng]
      .filter(Boolean)
      .join(" ") || "-"
  );
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || String(value).trim() === "") {
    return "-";
  }
  return String(value).trim();
}

function readOptionalField(person: PersonItem, key: string): string | null {
  const record = person as unknown as Record<string, unknown>;
  const val = record[key];
  if (typeof val === "string" && val.trim() !== "") {
    return val.trim();
  }
  return null;
}

// ======================================================
// SUB-COMPONENTS
// ======================================================

function ProfileAvatar({
  src,
  alt,
  active,
}: {
  src: string | null;
  alt: string;
  active: number;
}) {
  const [hasError, setHasError] = useState(false);
  const showImage = Boolean(src) && !hasError;
  const enabled = active === 1;

  return (
    <div className="relative shrink-0">
      <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md ring-3 ring-white sm:h-24 sm:w-24 dark:ring-gray-800">
        {showImage ? (
          <Image
            src={src!}
            alt={alt}
            fill
            sizes="96px"
            unoptimized
            className="object-cover transition-transform duration-300 hover:scale-105"
            onError={() => setHasError(true)}
          />
        ) : (
          <UserRound size={40} strokeWidth={1.75} className="opacity-95" />
        )}
      </div>

      <span
        title={enabled ? "เปิดใช้งานบัญชี" : "ปิดใช้งานบัญชี"}
        className={`absolute -right-1 -bottom-1 h-4.5 w-4.5 rounded-full border-2 border-white shadow-2xs dark:border-gray-900 ${
          enabled ? "bg-emerald-500" : "bg-amber-500"
        }`}
      />
    </div>
  );
}

function StatusBadge({ active }: { active: number }) {
  const enabled = active === 1;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        enabled
          ? "border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
          : "border-amber-200/90 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          enabled ? "bg-emerald-500" : "bg-amber-500"
        }`}
      />
      {enabled ? "ปฏิบัติงาน" : "ระงับการใช้งาน"}
    </span>
  );
}

function SectionCard({
  icon,
  accentClass,
  iconBgClass,
  title,
  subtitle,
  children,
}: {
  icon: ReactNode;
  accentClass: string;
  iconBgClass: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-2xs dark:border-gray-800 dark:bg-gray-900">
      <div className={`h-1 w-full ${accentClass}`} />

      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 sm:px-5 dark:border-gray-800">
        <div
          className={`flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl ${iconBgClass}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            {title}
          </h3>
          <p className="text-[11px] text-gray-400 dark:text-gray-500">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function InfoItem({
  icon: Icon,
  iconColorClass = "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
  label,
  value,
  className = "",
}: {
  icon: typeof UserRound;
  iconColorClass?: string;
  label: string;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 items-start gap-3 ${className}`}>
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconColorClass}`}
      >
        <Icon size={15} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
          {label}
        </p>
        <div className="mt-0.5 text-sm font-semibold wrap-break-word text-gray-900 dark:text-gray-100">
          {value}
        </div>
      </div>
    </div>
  );
}

// ======================================================
// MAIN MODAL COMPONENT
// ======================================================

export default function PersonDetailModal({
  person,
  canManage,
  onClose,
  onEdit,
}: PersonDetailModalProps) {
  useEffect(() => {
    if (!person) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [person, onClose]);

  if (!person || typeof document === "undefined") return null;

  const roleInfo = ROLE_CONFIG[person.ac_role] ?? ROLE_CONFIG.user;
  const address = readOptionalField(person, "ac_address");
  const certificateNumber = readOptionalField(person, "ac_certificate_number");
  const rfid = readOptionalField(person, "rfid");

  return createPortal(
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="person-detail-modal-title"
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
      >
        {/* Top Multi-stop Gradient Accent Line */}
        <div className="h-1.5 w-full shrink-0 bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

        {/* ================= MODAL HEADER ================= */}
        <div className="relative shrink-0 overflow-hidden border-b border-blue-100/80 bg-linear-to-r from-blue-50/90 via-indigo-50/55 to-teal-50/65 px-5 py-4 sm:px-7 dark:border-gray-800 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-teal-950/20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 h-44 w-44 rounded-full bg-teal-400/15 blur-3xl"
          />

          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/20">
                <UserRound size={21} strokeWidth={2} />
              </div>

              <div className="min-w-0">
                <h2
                  id="person-detail-modal-title"
                  className="text-base font-extrabold tracking-tight text-gray-900 sm:text-lg dark:text-white"
                >
                  รายละเอียดข้อมูลบุคลากร
                </h2>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  ทะเบียนประวัติบุคลากรโรงพยาบาลยางตลาด • รหัสอ้างอิง #
                  {person.ac_id}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200/80 bg-white/90 text-gray-500 shadow-2xs transition hover:bg-gray-100 hover:text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ================= MODAL BODY ================= */}
        <div className="scrollbar-thin min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50/80 p-4 sm:p-6 dark:bg-gray-950/70">
          {/* 1. COMPACT IDENTITY CARD */}
          <div className="overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <ProfileAvatar
                key={person.img_profile ?? person.ac_id}
                src={getProfileImageUrl(person.img_profile)}
                alt={`รูปโปรไฟล์ ${getPersonFullName(person)}`}
                active={person.ac_active}
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg leading-snug font-extrabold wrap-break-word text-gray-900 sm:text-xl dark:text-white">
                    {getPersonFullName(person)}
                  </h3>

                  <StatusBadge active={person.ac_active} />

                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${roleInfo.badgeClass}`}
                  >
                    <ShieldCheck size={12} />
                    {roleInfo.label}
                  </span>
                </div>

                <p className="mt-0.5 text-xs font-medium wrap-break-word text-gray-500 dark:text-gray-400">
                  {getPersonEnglishName(person)}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-blue-200/80 bg-blue-50/80 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                    <AtSign size={12} />
                    {person.ac_username || "-"}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-lg border border-gray-200/80 bg-gray-50 px-2.5 py-1 font-mono text-xs font-semibold text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    <Hash size={12} />
                    ID #{person.ac_id}
                  </span>

                  {person.ac_nickname?.trim() && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-violet-200/80 bg-violet-50/80 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-300">
                      ชื่อเล่น: {person.ac_nickname.trim()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 2. EMPLOYMENT & AFFILIATION */}
          <SectionCard
            icon={<BriefcaseBusiness size={17} />}
            accentClass="bg-linear-to-r from-indigo-600 via-violet-500 to-teal-500"
            iconBgClass="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
            title="ข้อมูลการทำงานและสังกัดหน่วยงาน"
            subtitle="Employment & Organizational Affiliation"
          >
            <div className="space-y-4">
              {/* หน่วยงาน (Full Width รองรับชื่อยาว) */}
              <div className="rounded-xl border border-teal-100/90 bg-linear-to-r from-sky-50/60 via-white to-teal-50/60 p-3.5 dark:border-teal-500/20 dark:from-sky-500/10 dark:via-gray-900 dark:to-teal-500/10">
                <InfoItem
                  icon={Building2}
                  iconColorClass="bg-teal-100/80 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300"
                  label="หน่วยงานที่สังกัด"
                  value={
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        {person.dep_name?.trim() || "ยังไม่ระบุหน่วยงาน"}
                      </span>
                      {person.dep_id && (
                        <span className="rounded-md border border-teal-200/80 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-teal-700 dark:border-teal-500/25 dark:bg-gray-800 dark:text-teal-300">
                          รหัส {person.dep_id}
                        </span>
                      )}
                    </div>
                  }
                />
              </div>

              {/* ตำแหน่ง / ประเภทตำแหน่ง / ใบประกอบวิชาชีพ / RFID */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InfoItem
                  icon={BriefcaseBusiness}
                  iconColorClass="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
                  label="ตำแหน่ง"
                  value={
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        {person.ps_name?.trim() || "ยังไม่ระบุตำแหน่ง"}
                      </span>
                      {person.ps_id && (
                        <span className="rounded-md border border-indigo-200/80 bg-indigo-50/70 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300">
                          #{person.ps_id}
                        </span>
                      )}
                    </div>
                  }
                />

                <InfoItem
                  icon={Layers}
                  iconColorClass="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300"
                  label="ประเภทตำแหน่ง"
                  value={displayValue(person.ps_name_type)}
                />

                <InfoItem
                  icon={BadgeCheck}
                  iconColorClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
                  label="เลขใบประกอบวิชาชีพ"
                  value={displayValue(certificateNumber)}
                />

                <InfoItem
                  icon={Radio}
                  iconColorClass="bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300"
                  label="รหัสบัตร RFID"
                  value={
                    <span className="font-mono">{displayValue(rfid)}</span>
                  }
                />
              </div>
            </div>
          </SectionCard>

          {/* 3. TWO-COLUMN BENTO: PERSONAL REGISTRATION & CONTACT */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6">
              <SectionCard
                icon={<IdCard size={17} />}
                accentClass="bg-linear-to-r from-blue-600 to-indigo-500"
                iconBgClass="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"
                title="ข้อมูลทะเบียนประวัติ"
                subtitle="Personal Registration"
              >
                <div className="space-y-4">
                  <InfoItem
                    icon={IdCard}
                    iconColorClass="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"
                    label="เลขบัตรประชาชน 13 หลัก"
                    value={
                      <span className="font-mono">
                        {formatCid(person.ac_cid)}
                      </span>
                    }
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InfoItem
                      icon={CalendarDays}
                      iconColorClass="bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-300"
                      label="วันเดือนปีเกิด"
                      value={formatDate(person.ac_birthday)}
                    />

                    <InfoItem
                      icon={Hash}
                      iconColorClass="bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300"
                      label="เลขประจำตัวผู้ป่วย (HN)"
                      value={
                        <span className="font-mono">
                          {displayValue(person.ac_hn)}
                        </span>
                      }
                    />
                  </div>
                </div>
              </SectionCard>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <SectionCard
                icon={<Phone size={17} />}
                accentClass="bg-linear-to-r from-sky-500 to-teal-500"
                iconBgClass="bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300"
                title="ข้อมูลการติดต่อ"
                subtitle="Contact Information"
              >
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InfoItem
                      icon={Phone}
                      iconColorClass="bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300"
                      label="หมายเลขโทรศัพท์"
                      value={formatPhone(person.ac_phone_number)}
                    />

                    <InfoItem
                      icon={Mail}
                      iconColorClass="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
                      label="อีเมล"
                      value={
                        <span className="break-all">
                          {displayValue(person.ac_email)}
                        </span>
                      }
                    />
                  </div>

                  <InfoItem
                    icon={MapPin}
                    iconColorClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
                    label="ที่อยู่ปัจจุบัน"
                    value={displayValue(address)}
                  />
                </div>
              </SectionCard>
            </div>
          </div>

          {/* 4. SYSTEM PERMISSIONS & AUDIT */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SectionCard
              icon={<ShieldCheck size={17} />}
              accentClass="bg-linear-to-r from-violet-600 to-purple-500"
              iconBgClass="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300"
              title="สิทธิ์และสถานะบัญชี"
              subtitle="Account & Permissions"
            >
              <div className="grid grid-cols-2 gap-4">
                <InfoItem
                  icon={ShieldCheck}
                  iconColorClass="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300"
                  label="บทบาท / ระดับสิทธิ์"
                  value={`Level ${person.level}`}
                />

                <InfoItem
                  icon={UserRound}
                  iconColorClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
                  label="สถานะการใช้งาน"
                  value={person.ac_active === 1 ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                />
              </div>
            </SectionCard>

            <SectionCard
              icon={<CalendarDays size={17} />}
              accentClass="bg-linear-to-r from-slate-500 to-gray-600"
              iconBgClass="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              title="ประวัติข้อมูลระบบ"
              subtitle="System Audit Trail"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InfoItem
                  icon={CalendarDays}
                  iconColorClass="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  label="วันที่สร้างบัญชี"
                  value={
                    person.createdAt
                      ? `${dateTextMysqlThai(person.createdAt)} น.`
                      : "-"
                  }
                />

                <InfoItem
                  icon={CalendarDays}
                  iconColorClass="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  label="อัปเดตล่าสุด"
                  value={
                    person.updatedAt
                      ? `${dateTextMysqlThai(person.updatedAt)} น.`
                      : "-"
                  }
                />
              </div>
            </SectionCard>
          </div>
        </div>

        {/* ================= MODAL FOOTER ================= */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-gray-200/90 bg-white px-5 py-3.5 sm:px-7 dark:border-gray-800 dark:bg-gray-900">
          <div className="hidden items-center gap-2 font-mono text-xs text-gray-400 sm:flex">
            <Fingerprint size={15} className="text-indigo-500" />
            <span>Personnel ID #{person.ac_id}</span>
          </div>

          <div className="flex w-full items-center justify-end gap-2.5 sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              ปิดหน้าต่าง
            </button>

            {canManage && (
              <button
                type="button"
                onClick={() => {
                  const target = person;
                  onClose();
                  onEdit(target);
                }}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 px-5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition hover:-translate-y-0.5 hover:from-blue-700 hover:via-indigo-700 hover:to-teal-700 active:translate-y-0"
              >
                <Pencil size={14} />
                <span>แก้ไขข้อมูลบุคลากร</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
