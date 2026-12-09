"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  CircleX,
  Eye,
  Hash,
  LoaderCircle,
  Mail,
  Pencil,
  Phone,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TriangleAlert,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import TablePagination from "@/components/common/TablePagination";
import type {
  PersonItem,
  PersonPagination,
  PersonRoleFilter,
  PersonStatusFilter,
} from "@/types/personType";
import { formatPhone } from "@/utils/formatter";
import { getProfileImageUrl } from "@/utils/getProfile";

interface PersonnelTableProps {
  personnel: PersonItem[];
  isLoading: boolean;

  search: string;
  status: PersonStatusFilter;
  role: PersonRoleFilter;

  page: number;
  pageSize: number;
  pagination: PersonPagination;

  onSearchChange: (value: string) => void;
  onStatusChange: (value: PersonStatusFilter) => void;
  onRoleChange: (value: PersonRoleFilter) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;

  onView: (person: PersonItem) => void;
  onEdit?: (person: PersonItem) => void;
  onDelete?: (person: PersonItem) => void | Promise<void>;

  canManage?: boolean;
}

// ======================================================
// ROLE STYLES
// ======================================================

const roleLabel: Record<PersonItem["ac_role"], string> = {
  admin: "ผู้ดูแลระบบ",
  member: "สมาชิก",
  user: "ผู้ใช้งาน",
};

const roleColor: Record<PersonItem["ac_role"], string> = {
  admin:
    "border-purple-200 bg-linear-to-r from-purple-50 to-fuchsia-50 text-purple-700 dark:border-purple-500/20 dark:from-purple-500/10 dark:to-fuchsia-500/10 dark:text-purple-300",
  member:
    "border-blue-200 bg-linear-to-r from-blue-50 to-cyan-50 text-blue-700 dark:border-blue-500/20 dark:from-blue-500/10 dark:to-cyan-500/10 dark:text-blue-300",
  user: "border-slate-200 bg-linear-to-r from-slate-50 to-gray-100 text-slate-600 dark:border-slate-700 dark:from-slate-800 dark:to-gray-800 dark:text-slate-300",
};

function fullName(person: PersonItem): string {
  return (
    [person.ac_pname, person.ac_fname, person.ac_lname]
      .filter(Boolean)
      .join(" ") || "-"
  );
}

function englishName(person: PersonItem): string {
  return (
    [person.ac_pname_eng, person.ac_fname_eng, person.ac_lname_eng]
      .filter(Boolean)
      .join(" ") || "-"
  );
}

function display(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "-";
  }
  return String(value);
}

function getPositionName(person: PersonItem): string {
  return person.ps_name?.trim() || "ยังไม่ระบุตำแหน่ง";
}

function getDepartmentName(person: PersonItem): string {
  return person.dep_name?.trim() || "ยังไม่ระบุหน่วยงาน";
}

function RoleBadge({ role }: { role: PersonItem["ac_role"] }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-2xs ${roleColor[role]}`}
    >
      <ShieldCheck size={13} strokeWidth={2} />
      {roleLabel[role]}
    </span>
  );
}

function StatusBadge({ active }: { active: number }) {
  const enabled = active === 1;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-2xs ${
        enabled
          ? "border-emerald-200 bg-linear-to-r from-emerald-50 to-teal-50 text-emerald-700 dark:border-emerald-500/20 dark:from-emerald-500/10 dark:to-teal-500/10 dark:text-emerald-300"
          : "border-amber-200 bg-linear-to-r from-amber-50 to-orange-50 text-amber-700 dark:border-amber-500/20 dark:from-amber-500/10 dark:to-orange-500/10 dark:text-amber-300"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          enabled ? "bg-emerald-500" : "bg-amber-500"
        }`}
      />
      {enabled ? "เปิดใช้งาน" : "ปิดใช้งาน"}
    </span>
  );
}

function PersonAvatar({ person }: { person: PersonItem }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const initial = person.ac_fname?.trim().charAt(0) || "";
  const imageUrl = getProfileImageUrl(person.img_profile) ?? "";

  const showImage = Boolean(imageUrl && failedUrl !== imageUrl);
  const isActive = person.ac_active === 1;

  return (
    <div className="group/avatar relative h-12 w-12 shrink-0">
      <div className="relative h-full w-full overflow-hidden rounded-2xl bg-linear-to-br from-blue-600 via-indigo-500 to-teal-400 p-0.5 shadow-sm shadow-blue-500/20 transition-all duration-300 group-hover/avatar:scale-105">
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[14px] bg-linear-to-br from-blue-50 via-white to-indigo-50 dark:from-blue-950 dark:via-gray-900 dark:to-indigo-950">
          {showImage ? (
            <Image
              key={imageUrl}
              src={imageUrl}
              alt={`รูปโปรไฟล์ ${fullName(person)}`}
              fill
              sizes="48px"
              unoptimized
              className="object-cover transition-transform duration-300 group-hover/avatar:scale-110"
              onError={() => setFailedUrl(imageUrl)}
            />
          ) : (
            <span className="text-base font-extrabold text-blue-700 select-none dark:text-blue-300">
              {initial || <UserRound size={22} />}
            </span>
          )}
        </div>
      </div>

      <span
        title={isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}
        aria-label={isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}
        className={`absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full border-2 border-white shadow-2xs dark:border-gray-900 ${
          isActive ? "bg-emerald-500" : "bg-amber-400"
        }`}
      />
    </div>
  );
}

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, index) => (
        <tr key={index}>
          {Array.from({ length: 6 }).map((_, col) => (
            <td key={col} className="px-4 py-4">
              <div className="h-9 animate-pulse rounded-xl bg-blue-100/50 dark:bg-gray-800" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function MobileSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-44 animate-pulse rounded-2xl border border-gray-200 bg-linear-to-br from-blue-50 to-white dark:border-gray-800 dark:from-gray-800 dark:to-gray-900"
        />
      ))}
    </div>
  );
}

function PersonMobileCard({
  person,
  onView,
  onEdit,
  onRequestDelete,
  canManage,
}: {
  person: PersonItem;
  onView: (person: PersonItem) => void;
  onEdit?: (person: PersonItem) => void;
  onRequestDelete: (person: PersonItem) => void;
  canManage: boolean;
}) {
  return (
    <article className="relative overflow-hidden rounded-2xl border border-blue-100/90 bg-linear-to-br from-white via-blue-50/35 to-indigo-50/45 p-4 shadow-2xs transition hover:shadow-md dark:border-gray-800 dark:from-gray-900 dark:via-gray-900 dark:to-indigo-950/20">
      <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

      <div className="flex items-start gap-3">
        <PersonAvatar person={person} />

        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug font-bold wrap-break-word text-gray-900 dark:text-white">
            {fullName(person)}
          </p>

          <p className="mt-0.5 text-xs wrap-break-word text-gray-500 dark:text-gray-400">
            {person.ac_username || englishName(person)}
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-2">
        <RoleBadge role={person.ac_role} />
        <StatusBadge active={person.ac_active} />
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-2.5 rounded-xl border border-blue-100/70 bg-white/80 p-3 text-xs dark:border-gray-800 dark:bg-gray-800/50">
        <div className="flex items-center gap-2">
          <Hash size={14} className="shrink-0 text-blue-500" />
          <span className="text-gray-500 dark:text-gray-400">HN:</span>
          <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
            {display(person.ac_hn)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Phone size={14} className="shrink-0 text-blue-500" />
          <span className="break-all text-gray-700 dark:text-gray-300">
            {formatPhone(person.ac_phone_number)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Mail size={14} className="shrink-0 text-blue-500" />
          <span className="min-w-0 break-all text-gray-700 dark:text-gray-300">
            {display(person.ac_email)}
          </span>
        </div>
      </div>

      <div className="mt-3 grid gap-2.5 rounded-2xl border border-indigo-100/90 bg-linear-to-br from-indigo-50/70 to-teal-50/60 p-3 dark:border-indigo-500/20 dark:from-indigo-950/25 dark:to-teal-950/20">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs dark:bg-gray-800 dark:text-indigo-300">
            <BriefcaseBusiness size={16} />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              ตำแหน่ง
            </p>
            <p className="text-xs font-bold wrap-break-word text-gray-900 dark:text-gray-100">
              {getPositionName(person)}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-teal-600 shadow-2xs dark:bg-gray-800 dark:text-teal-300">
            <Building2 size={16} />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              หน่วยงาน
            </p>
            <p className="text-xs font-semibold wrap-break-word text-gray-900 dark:text-gray-100">
              {getDepartmentName(person)}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onView(person)}
          className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:brightness-110"
        >
          <Eye size={15} /> ดูข้อมูล
        </button>

        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(person)}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-linear-to-r from-amber-50 to-orange-50 px-3 py-2 text-xs font-bold text-amber-700 transition hover:from-amber-100 hover:to-orange-100 dark:border-amber-500/20 dark:from-amber-500/10 dark:to-orange-500/10 dark:text-amber-300"
          >
            <Pencil size={15} /> แก้ไข
          </button>
        )}

        {canManage && (
          <button
            type="button"
            onClick={() => onRequestDelete(person)}
            aria-label={`ลบ ${fullName(person)}`}
            className="inline-flex min-h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-linear-to-r from-rose-50 to-red-50 text-rose-700 transition hover:from-rose-100 hover:to-red-100 dark:border-rose-500/20 dark:from-rose-500/10 dark:to-red-500/10 dark:text-rose-300"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
    </article>
  );
}

export default function PersonnelTable({
  personnel,
  isLoading,
  search,
  status,
  role,
  page,
  pageSize,
  pagination,
  onSearchChange,
  onStatusChange,
  onRoleChange,
  onPageChange,
  onPageSizeChange,
  onView,
  onEdit,
  onDelete,
  canManage = false,
}: PersonnelTableProps) {
  const [showFilters, setShowFilters] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PersonItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const canEdit = canManage && typeof onEdit === "function";
  const canDelete = canManage && typeof onDelete === "function";

  useEffect(() => {
    if (!deleteTarget) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) {
        setDeleteTarget(null);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [deleteTarget, isDeleting]);

  async function confirmDelete() {
    if (!deleteTarget || !canDelete || !onDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDelete(deleteTarget);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "ลบบุคลากรไม่สำเร็จ",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const hasFilters = search.trim() !== "" || status !== "all" || role !== "all";

  const clearFilters = () => {
    onSearchChange("");
    onStatusChange("all");
    onRoleChange("all");
    onPageChange(1);
  };

  const selectClass =
    "h-11 w-full appearance-none rounded-xl border border-blue-100 bg-white pr-10 pl-4 text-sm font-medium text-gray-700 shadow-2xs outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300";

  return (
    <section className="overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-theme-xs dark:border-gray-800 dark:bg-gray-900">
      {/* Top Multi-stop Gradient Accent Line */}
      <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

      {/* ================================================
          TITLE HEADER
      ================================================= */}
      <div className="relative isolate overflow-hidden border-b border-blue-100/80 bg-linear-to-r from-blue-50/85 via-indigo-50/50 to-teal-50/60 px-5 py-4.5 sm:px-6 dark:border-blue-500/15 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-teal-950/20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-teal-300/20 blur-3xl"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/20">
              <Users size={21} strokeWidth={1.9} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-gray-900 sm:text-lg dark:text-white">
                  ตารางรายชื่อบุคลากร
                </h2>

                <span className="inline-flex rounded-full border border-blue-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 shadow-2xs dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300">
                  {pagination.total.toLocaleString("th-TH")} รายการ
                </span>
              </div>

              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                ค้นหา ตรวจสอบ และจัดการข้อมูลบุคลากรโรงพยาบาลยางตลาด
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-expanded={showFilters}
            aria-controls="personnel-filters"
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold shadow-2xs transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
              showFilters
                ? "border-blue-200 bg-linear-to-r from-blue-600 to-indigo-600 text-white shadow-blue-500/15 dark:border-blue-500/30"
                : "border-gray-200 bg-white text-gray-700 hover:bg-blue-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            }`}
          >
            <SlidersHorizontal size={15} />
            <span>ตัวกรอง</span>
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 ${
                showFilters ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* ================================================
          FILTERS
      ================================================= */}
      {showFilters && (
        <div
          id="personnel-filters"
          className="border-b border-blue-100/80 bg-linear-to-r from-slate-50/90 via-blue-50/35 to-indigo-50/35 px-5 py-4.5 sm:px-6 dark:border-gray-800 dark:from-gray-900 dark:via-blue-950/10 dark:to-indigo-950/10"
        >
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-end">
            {/* SEARCH */}
            <div className="w-full min-w-0 lg:flex-1">
              <label
                htmlFor="personnel-search"
                className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300"
              >
                ค้นหาบุคลากร
              </label>

              <div className="relative">
                <Search
                  size={17}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-blue-500"
                />

                <input
                  id="personnel-search"
                  type="search"
                  value={search}
                  onChange={(event) => onSearchChange(event.target.value)}
                  placeholder="ชื่อบุคลากร, ชื่อผู้ใช้, HN, เบอร์โทรศัพท์..."
                  className="h-11 w-full rounded-xl border border-blue-100 bg-white pr-10 pl-10 text-sm text-gray-800 shadow-2xs transition outline-none placeholder:text-gray-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => onSearchChange("")}
                    aria-label="ล้างคำค้นหา"
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-400 transition hover:text-blue-600"
                  >
                    <CircleX size={17} />
                  </button>
                )}
              </div>
            </div>

            {/* FILTER CONTROLS */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:w-auto lg:min-w-80">
              <div className="min-w-0">
                <label
                  htmlFor="personnel-status"
                  className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300"
                >
                  สถานะบัญชี
                </label>

                <div className="relative">
                  <select
                    id="personnel-status"
                    value={status}
                    onChange={(event) =>
                      onStatusChange(event.target.value as PersonStatusFilter)
                    }
                    className={selectClass}
                  >
                    <option value="all">ทุกสถานะ</option>
                    <option value="active">เปิดใช้งาน</option>
                    <option value="inactive">ปิดใช้งาน</option>
                  </select>

                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-gray-400"
                  />
                </div>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="personnel-role"
                  className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300"
                >
                  บทบาทสิทธิ์
                </label>

                <div className="relative">
                  <select
                    id="personnel-role"
                    value={role}
                    onChange={(event) =>
                      onRoleChange(event.target.value as PersonRoleFilter)
                    }
                    className={selectClass}
                  >
                    <option value="all">ทุกบทบาท</option>
                    <option value="admin">ผู้ดูแลระบบ</option>
                    <option value="member">สมาชิก</option>
                    <option value="user">ผู้ใช้งาน</option>
                  </select>

                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-gray-400"
                  />
                </div>
              </div>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <CircleX size={15} />
                <span>ล้างตัวกรอง</span>
              </button>
            )}
          </div>

          {hasFilters && (
            <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-300">
              <Sparkles size={13} />
              <span>กำลังแสดงข้อมูลตามเงื่อนไขที่เลือก</span>
            </div>
          )}
        </div>
      )}

      {/* ====================================================
          DESKTOP PERSONNEL TABLE
      ==================================================== */}
      <div className="hidden overflow-x-auto md:block" aria-busy={isLoading}>
        <table className="w-full min-w-5xl table-auto text-left">
          <thead>
            <tr className="border-b border-blue-200/70 bg-linear-to-r from-blue-50 via-indigo-50/80 to-teal-50/70 text-xs font-bold text-blue-950 dark:border-blue-500/20 dark:from-blue-950/60 dark:via-indigo-950/50 dark:to-teal-950/30 dark:text-blue-200">
              <th scope="col" className="min-w-64 px-5 py-3.5">
                บุคลากร
              </th>

              <th scope="col" className="w-28 px-4 py-3.5">
                เลข HN
              </th>

              <th scope="col" className="min-w-48 px-4 py-3.5">
                ข้อมูลติดต่อ
              </th>

              <th scope="col" className="min-w-60 px-4 py-3.5">
                <div className="flex items-center gap-1.5">
                  <BriefcaseBusiness size={15} className="text-indigo-600" />
                  <span>ตำแหน่ง / หน่วยงาน</span>
                </div>
              </th>

              <th scope="col" className="w-40 px-4 py-3.5">
                สิทธิ์ / สถานะ
              </th>

              <th scope="col" className="w-36 px-4 py-3.5 text-center">
                จัดการ
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
            {isLoading ? (
              <TableSkeleton />
            ) : personnel.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center">
                  <EmptyState hasFilters={hasFilters} onClear={clearFilters} />
                </td>
              </tr>
            ) : (
              personnel.map((person, index) => (
                <tr
                  key={person.ac_id}
                  className={`group transition-colors duration-150 hover:bg-blue-50/60 dark:hover:bg-blue-950/20 ${
                    index % 2 === 0
                      ? "bg-white dark:bg-gray-900"
                      : "bg-slate-50/50 dark:bg-gray-900/80"
                  }`}
                >
                  {/* PERSONNEL IDENTITY */}
                  <td className="px-5 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <PersonAvatar person={person} />

                      <div className="min-w-0 flex-1">
                        <p className="text-sm leading-snug font-bold wrap-break-word text-gray-900 dark:text-white">
                          {fullName(person)}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md border border-blue-100 bg-blue-50/80 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                            {person.ac_username || "-"}
                          </span>

                          <span className="font-mono text-[11px] font-medium text-gray-400">
                            #{person.ac_id}
                          </span>
                        </div>

                        {person.ps_name_type?.trim() && (
                          <div className="mt-1.5">
                            <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-violet-200/80 bg-violet-50/70 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-300">
                              <span className="truncate">
                                {person.ps_name_type.trim()}
                              </span>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* HN */}
                  <td className="px-4 py-4">
                    <span className="font-mono inline-flex rounded-lg border border-blue-100 bg-blue-50/70 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                      {display(person.ac_hn)}
                    </span>
                  </td>

                  {/* CONTACT */}
                  <td className="px-4 py-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
                          <Phone size={13} />
                        </span>

                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                          {formatPhone(person.ac_phone_number)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-500 dark:bg-indigo-500/10 dark:text-indigo-300">
                          <Mail size={13} />
                        </span>

                        <span className="min-w-0 truncate text-xs text-gray-500 dark:text-gray-400">
                          {display(person.ac_email)}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* POSITION / DEPARTMENT */}
                  <td className="px-4 py-4">
                    <div className="max-w-64 space-y-2">
                      <div className="flex items-start gap-2">
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                          <BriefcaseBusiness size={14} />
                        </div>

                        <div className="min-w-0">
                          <p className="text-[10px] font-medium text-gray-400">
                            ตำแหน่ง
                          </p>
                          <p className="text-xs leading-snug font-bold wrap-break-word text-gray-800 dark:text-gray-200">
                            {getPositionName(person)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300">
                          <Building2 size={14} />
                        </div>

                        <div className="min-w-0">
                          <p className="text-[10px] font-medium text-gray-400">
                            หน่วยงาน
                          </p>
                          <p className="text-xs leading-snug font-semibold wrap-break-word text-gray-700 dark:text-gray-300">
                            {getDepartmentName(person)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* ROLE / STATUS */}
                  <td className="px-4 py-4">
                    <div className="flex flex-col items-start gap-1.5">
                      <RoleBadge role={person.ac_role} />
                      <StatusBadge active={person.ac_active} />
                    </div>
                  </td>

                  {/* ACTIONS */}
                  <td className="px-4 py-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onView(person)}
                        aria-label={`ดูรายละเอียด ${fullName(person)}`}
                        title="ดูรายละเอียด"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200/80 bg-linear-to-br from-blue-50 to-indigo-50 text-blue-700 shadow-2xs transition-all hover:-translate-y-0.5 hover:from-blue-600 hover:to-indigo-600 hover:text-white dark:border-blue-500/20 dark:from-blue-500/10 dark:to-indigo-500/10 dark:text-blue-300"
                      >
                        <Eye size={16} />
                      </button>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit?.(person)}
                          aria-label={`แก้ไข ${fullName(person)}`}
                          title="แก้ไขข้อมูลบุคลากร"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200/80 bg-linear-to-br from-amber-50 to-orange-50 text-amber-700 shadow-2xs transition-all hover:-translate-y-0.5 hover:from-amber-500 hover:to-orange-500 hover:text-white dark:border-amber-500/20 dark:from-amber-500/10 dark:to-orange-500/10 dark:text-amber-300"
                        >
                          <Pencil size={16} />
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!isDeleting) {
                              setDeleteTarget(person);
                            }
                          }}
                          aria-label={`ลบ ${fullName(person)}`}
                          title="ลบบุคลากร"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200/80 bg-linear-to-br from-rose-50 to-red-50 text-rose-700 shadow-2xs transition-all hover:-translate-y-0.5 hover:from-rose-600 hover:to-red-600 hover:text-white dark:border-rose-500/20 dark:from-rose-500/10 dark:to-red-500/10 dark:text-rose-300"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ====================================================
          MOBILE CARDS
      ==================================================== */}
      <div className="md:hidden" aria-busy={isLoading}>
        {isLoading ? (
          <MobileSkeleton />
        ) : personnel.length === 0 ? (
          <div className="px-5 py-14">
            <EmptyState hasFilters={hasFilters} onClear={clearFilters} />
          </div>
        ) : (
          <div className="space-y-3 p-4">
            {personnel.map((person) => (
              <PersonMobileCard
                key={person.ac_id}
                person={person}
                onView={onView}
                onEdit={canEdit ? onEdit : undefined}
                onRequestDelete={(item) => {
                  if (!isDeleting) setDeleteTarget(item);
                }}
                canManage={canDelete}
              />
            ))}
          </div>
        )}
      </div>

      {/* ================================================
          REUSABLE PAGINATION COMPONENT
      ================================================= */}
      <TablePagination
        page={page}
        pageSize={pageSize}
        totalItems={pagination.total}
        totalPages={pagination.totalPages}
        isLoading={isLoading}
        itemLabel="รายการ"
        ariaLabel="แบ่งหน้ารายชื่อบุคลากร"
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />

      {/* ================================================
          DELETE CONFIRMATION MODAL
      ================================================= */}
      {deleteTarget && canDelete && (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isDeleting) {
              setDeleteTarget(null);
            }
          }}
          className="fixed inset-0 z-[1400] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="personnel-delete-title"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-rose-100 bg-white shadow-2xl dark:border-rose-500/20 dark:bg-gray-900"
          >
            <div className="h-1.5 w-full bg-linear-to-r from-rose-500 via-red-500 to-orange-500" />

            <div className="border-b border-gray-100 bg-linear-to-r from-rose-50/85 via-red-50/45 to-transparent p-5 dark:border-gray-800 dark:from-rose-500/10">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-rose-600 to-red-600 text-white shadow-md shadow-rose-500/25">
                    <TriangleAlert size={22} />
                  </div>
                  <div>
                    <h3
                      id="personnel-delete-title"
                      className="text-base font-extrabold text-gray-900 dark:text-white"
                    >
                      ยืนยันการลบบุคลากร
                    </h3>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      โปรดตรวจสอบข้อมูลก่อนดำเนินการลบ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  aria-label="ปิดหน้าต่าง"
                  className="rounded-xl p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 dark:hover:bg-gray-800"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="space-y-4 p-6">
              <div className="rounded-2xl border border-rose-200/70 bg-linear-to-br from-rose-50/50 via-white to-orange-50/40 p-4 dark:border-rose-500/20 dark:from-rose-500/10 dark:to-gray-900">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  บุคลากรที่เลือก
                </p>
                <p className="mt-1 text-base font-bold wrap-break-word text-gray-900 dark:text-white">
                  {fullName(deleteTarget)}
                </p>
                <p className="font-mono mt-1 text-xs text-gray-500 dark:text-gray-400">
                  HN: {display(deleteTarget.ac_hn)} · ID #{deleteTarget.ac_id}
                </p>
              </div>

              <p className="text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                การลบอาจกระทบข้อมูลที่เชื่อมโยงกับบัญชีบุคลากรในระบบ
                โปรดตรวจสอบสิทธิ์และความสัมพันธ์ของข้อมูลก่อนยืนยัน
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/80 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-950/40">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="h-10 rounded-xl border border-gray-200 bg-white px-5 text-xs font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void confirmDelete()}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-rose-600 via-red-600 to-orange-600 px-5 text-xs font-bold text-white shadow-md shadow-rose-500/20 hover:brightness-110 disabled:opacity-50"
              >
                {isDeleting ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <Trash2 size={15} />
                )}
                <span>{isDeleting ? "กำลังลบ..." : "ยืนยันลบบุคลากร"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function EmptyState({
  hasFilters,
  onClear,
}: {
  hasFilters: boolean;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-blue-100 via-indigo-100 to-teal-100 text-blue-600 shadow-2xs dark:from-blue-500/15 dark:via-indigo-500/15 dark:to-teal-500/15 dark:text-blue-300">
        <Users size={28} />
      </div>

      <h3 className="mt-4 text-sm font-bold text-gray-800 dark:text-gray-200">
        ไม่พบข้อมูลบุคลากร
      </h3>

      <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
        {hasFilters
          ? "ลองเปลี่ยนคำค้นหาหรือเงื่อนไขตัวกรอง"
          : "ยังไม่มีข้อมูลบุคลากรในระบบ"}
      </p>

      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300"
        >
          <CircleX size={15} />
          <span>ล้างตัวกรองทั้งหมด</span>
        </button>
      )}

      <div className="mt-5 flex items-center gap-1.5 text-xs text-gray-400">
        <BadgeCheck size={14} />
        <span>Personnel Management System</span>
      </div>
    </div>
  );
}
