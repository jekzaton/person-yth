"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  AtSign,
  Camera,
  Hash,
  ImagePlus,
  LoaderCircle,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";

import { api, ApiError, BASE_PATH } from "@/lib/api";
import type { PersonItem } from "@/types/personType";
import { getProfileImageUrl } from "@/utils/getProfile";

import ProfileContactCard from "./ProfileContactCard";
import ProfilePasswordCard from "./ProfilePasswordCard";
import ProfilePersonalCard from "./ProfilePersonalCard";
import {
  ProfilePhotoDeleteModal,
  ProfilePhotoUploadModal,
} from "./ProfilePhotoModals";

const ROLE_LABELS: Record<PersonItem["ac_role"], string> = {
  admin: "ผู้ดูแลระบบ (Admin)",
  member: "สมาชิก (Member)",
  user: "ผู้ใช้งานทั่วไป (User)",
};

function getFullName(person: PersonItem): string {
  return (
    [person.ac_pname, person.ac_fname, person.ac_lname]
      .filter(Boolean)
      .join(" ") || "-"
  );
}

function getEnglishName(person: PersonItem): string {
  return (
    [person.ac_pname_eng, person.ac_fname_eng, person.ac_lname_eng]
      .filter(Boolean)
      .join(" ") || "-"
  );
}

function CurrentProfileAvatar({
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
      <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md ring-3 ring-white sm:h-22 sm:w-22 dark:ring-gray-800">
        {showImage ? (
          <Image
            src={src!}
            alt={alt}
            fill
            sizes="88px"
            unoptimized
            className="object-cover"
            onError={() => setHasError(true)}
          />
        ) : (
          <UserRound size={38} strokeWidth={1.75} className="opacity-95" />
        )}
      </div>

      {/* Status Dot */}
      <span
        title={enabled ? "เปิดใช้งานบัญชี" : "ปิดใช้งานบัญชี"}
        className={`absolute -right-1 -bottom-1 h-4 w-4 rounded-full border-2 border-white shadow-2xs dark:border-gray-900 ${
          enabled ? "bg-emerald-500" : "bg-amber-500"
        }`}
      />
    </div>
  );
}

interface ProfileProps {
  initialProfile?: PersonItem | null;
}

export default function Profile({ initialProfile = null }: ProfileProps) {
  const [profile, setProfile] = useState<PersonItem | null>(initialProfile);
  const [isLoading, setIsLoading] = useState(!initialProfile);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isDeletePhotoOpen, setIsDeletePhotoOpen] = useState(false);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (initialProfile && refreshKey === 0) return;

    const controller = new AbortController();

    async function fetchProfile() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const result = await api.get<PersonItem>("/auth/profile", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (controller.signal.aborted) return;

        if (result.data) {
          setProfile(result.data);
        }
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        if (err instanceof ApiError && err.status === 401) {
          window.location.replace(
            new URL(`${BASE_PATH}/`, window.location.origin).toString(),
          );
          return;
        }

        setLoadError(
          err instanceof Error
            ? err.message
            : "ไม่สามารถโหลดข้อมูลโปรไฟล์ได้",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchProfile();

    return () => controller.abort();
  }, [initialProfile, refreshKey]);

  const handleProfileUpdated = useCallback(
    (updatedFields: Partial<PersonItem>) => {
      setProfile((prev) => (prev ? { ...prev, ...updatedFields } : prev));
    },
    [],
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
        <LoaderCircle className="text-brand-500 h-9 w-9 animate-spin" />
        <p className="mt-3 text-sm font-medium text-gray-500 dark:text-gray-400">
          กำลังโหลดข้อมูลโปรไฟล์บุคลากร...
        </p>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-8 text-center dark:border-rose-500/25 dark:bg-rose-500/10">
        <AlertCircle className="mx-auto h-9 w-9 text-rose-500" />
        <h3 className="mt-3 text-base font-bold text-rose-900 dark:text-rose-200">
          ไม่สามารถแสดงข้อมูลโปรไฟล์ได้
        </h3>
        <p className="mt-1 text-xs text-rose-600 dark:text-rose-300">
          {loadError || "ไม่พบข้อมูลผู้ใช้งานในระบบ"}
        </p>
        <button
          type="button"
          onClick={triggerRefresh}
          className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-rose-600 px-5 text-xs font-semibold text-white transition hover:bg-rose-700"
        >
          โหลดข้อมูลใหม่อีกครั้ง
        </button>
      </div>
    );
  }

  const currentAvatarUrl = getProfileImageUrl(profile.img_profile);

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-10">
      {/* ======================================================
          1. COMPACT PROFILE HEADER CARD (สมส่วน ไม่ซ้ำซ้อน)
      ====================================================== */}
      <section className="shadow-theme-xs relative overflow-hidden rounded-2xl border border-gray-200/90 bg-white dark:border-gray-800 dark:bg-gray-900">
        {/* Top Gradient Accent Bar */}
        <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

        {/* Subtle Ambient Gradient Background */}
        <div className="relative bg-linear-to-r from-blue-50/65 via-indigo-50/35 to-teal-50/55 px-5 py-4.5 sm:px-6 sm:py-5 dark:from-blue-500/10 dark:via-indigo-500/5 dark:to-teal-500/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-teal-400/15 blur-3xl"
          />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Left: Avatar + Name + Badges */}
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative shrink-0">
                <CurrentProfileAvatar
                  key={profile.img_profile ?? profile.ac_id}
                  src={currentAvatarUrl}
                  alt={`รูปโปรไฟล์ ${getFullName(profile)}`}
                  active={profile.ac_active}
                />

                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(true)}
                  title="เปลี่ยนรูปโปรไฟล์"
                  aria-label="เปลี่ยนรูปโปรไฟล์"
                  className="bg-brand-500 hover:bg-brand-600 absolute -top-1.5 -right-1.5 flex h-7.5 w-7.5 items-center justify-center rounded-lg border-2 border-white text-white shadow-sm transition hover:scale-105 dark:border-gray-900"
                >
                  <Camera size={13} />
                </button>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-lg font-extrabold tracking-tight text-gray-900 sm:text-xl dark:text-white">
                    {getFullName(profile)}
                  </h1>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      profile.ac_active === 1
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
                        : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        profile.ac_active === 1
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                      }`}
                    />
                    {profile.ac_active === 1 ? "ปฏิบัติงาน" : "ระงับการใช้งาน"}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 shadow-2xs dark:border-indigo-500/30 dark:bg-gray-900 dark:text-indigo-300">
                    <ShieldCheck size={12} />
                    {ROLE_LABELS[profile.ac_role]}
                  </span>
                </div>

                <p className="mt-0.5 truncate text-xs font-medium text-gray-500 dark:text-gray-400">
                  {getEnglishName(profile)}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-blue-200/80 bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-500/20 dark:bg-gray-900 dark:text-blue-300">
                    <AtSign size={11} />
                    {profile.ac_username || "-"}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-lg border border-gray-200/80 bg-white/85 px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                    <Hash size={11} />
                    ID #{profile.ac_id}
                  </span>

                  {profile.ac_nickname?.trim() && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-violet-200/80 bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:border-violet-500/20 dark:bg-gray-900 dark:text-violet-300">
                      ชื่อเล่น: {profile.ac_nickname.trim()}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Photo Action Buttons */}
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPhotoModalOpen(true)}
                className="inline-flex h-9.5 items-center justify-center gap-1.5 rounded-xl bg-linear-to-r from-teal-600 to-emerald-600 px-3.5 text-xs font-semibold text-white shadow-xs shadow-emerald-500/20 transition hover:from-teal-700 hover:to-emerald-700"
              >
                <ImagePlus size={14} />
                <span>
                  {currentAvatarUrl ? "เปลี่ยนรูปโปรไฟล์" : "เพิ่มรูปโปรไฟล์"}
                </span>
              </button>

              {currentAvatarUrl && (
                <button
                  type="button"
                  onClick={() => setIsDeletePhotoOpen(true)}
                  className="border-error-200 text-error-600 hover:bg-error-50 dark:border-error-500/30 dark:text-error-400 dark:hover:bg-error-500/10 inline-flex h-9.5 items-center justify-center gap-1.5 rounded-xl border bg-white px-3 text-xs font-semibold transition dark:bg-gray-800"
                >
                  <Trash2 size={14} />
                  <span>ลบรูป</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          2. ASYMMETRIC BENTO GRID (7 Cols Personal + 5 Cols Contact & Security)
      ====================================================== */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <ProfilePersonalCard
            profile={profile}
            onUpdated={handleProfileUpdated}
          />
        </div>

        <div className="min-w-0 space-y-5 lg:col-span-5">
          <ProfileContactCard
            profile={profile}
            onUpdated={handleProfileUpdated}
          />

          <ProfilePasswordCard accountId={profile.ac_id} />
        </div>
      </div>

      {/* ======================================================
          MODALS (UPLOAD / EDIT / DELETE PROFILE PHOTO)
      ====================================================== */}
      <ProfilePhotoUploadModal
        isOpen={isPhotoModalOpen}
        accountId={profile.ac_id}
        hasExistingAvatar={Boolean(currentAvatarUrl)}
        onClose={() => setIsPhotoModalOpen(false)}
        onSuccess={(newImageUrl) =>
          handleProfileUpdated({ img_profile: newImageUrl })
        }
      />

      <ProfilePhotoDeleteModal
        isOpen={isDeletePhotoOpen}
        accountId={profile.ac_id}
        onClose={() => setIsDeletePhotoOpen(false)}
        onDeleted={() => handleProfileUpdated({ img_profile: null })}
      />
    </div>
  );
}
