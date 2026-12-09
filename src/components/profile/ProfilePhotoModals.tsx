"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileImage,
  Info,
  LoaderCircle,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import { api, BASE_PATH } from "@/lib/api";
import ProfileImageCropper, {
  type ProfileImageCropperRef,
} from "@/components/form/ProfileImageCropper";

const MAX_PROFILE_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ======================================================
// MODAL 1: UPLOAD & CROP PROFILE PHOTO
// ======================================================

interface ProfilePhotoUploadModalProps {
  isOpen: boolean;
  accountId: number;
  hasExistingAvatar: boolean;
  onClose: () => void;
  onSuccess: (newImageUrl: string) => void;
}

export function ProfilePhotoUploadModal({
  isOpen,
  accountId,
  hasExistingAvatar,
  onClose,
  onSuccess,
}: ProfilePhotoUploadModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const cropperRef = useRef<ProfileImageCropperRef>(null);

  const photoPreviewUrl = useMemo(() => {
    if (!selectedFile) return "";
    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isUploading) {
        setSelectedFile(null);
        setPhotoError("");
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isUploading, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleClose = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setPhotoError("");
    onClose();
  };

  const handleResetSelection = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setPhotoError("");
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setPhotoError("รองรับเฉพาะไฟล์รูปภาพ JPG, PNG และ WebP เท่านั้น");
      return;
    }

    if (file.size > MAX_PROFILE_SIZE) {
      setPhotoError("ขนาดไฟล์รูปภาพต้องไม่เกิน 2 MB");
      return;
    }

    setPhotoError("");
    setSelectedFile(file);
  };

  const handleUploadAndSave = async () => {
    if (!selectedFile || isUploading) return;

    setIsUploading(true);
    setPhotoError("");

    try {
      const croppedFile = await cropperRef.current?.getCroppedFile();
      if (!croppedFile) {
        throw new Error("ไม่สามารถเตรียมรูปภาพได้ กรุณาลองใหม่อีกครั้ง");
      }

      const formData = new FormData();
      formData.append("file", croppedFile);

      const uploadResponse = await fetch(
        `${BASE_PATH}/api/auth/person/upload-profile`,
        {
          method: "POST",
          body: formData,
          credentials: "same-origin",
        },
      );

      const uploadResult = (await uploadResponse.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        data?: { url?: string };
      } | null;

      if (
        !uploadResponse.ok ||
        !uploadResult?.success ||
        !uploadResult.data?.url
      ) {
        throw new Error(
          uploadResult?.message ?? "ไม่สามารถอัปโหลดรูปโปรไฟล์ได้",
        );
      }

      const newImageUrl = uploadResult.data.url;

      await api.put(`/auth/person/${accountId}`, {
        img_profile: newImageUrl,
      });

      toast.success("อัปเดตรูปโปรไฟล์สำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });

      setSelectedFile(null);
      onSuccess(newImageUrl);
      onClose();
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : "เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ",
      );
    } finally {
      setIsUploading(false);
    }
  };

  return createPortal(
    <div
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-upload-modal-title"
        className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
      >
        {/* Top Multi-stop Gradient Accent Bar */}
        <div className="h-1.5 w-full bg-linear-to-r from-teal-500 via-emerald-500 to-green-500" />

        {/* Modal Header */}
        <div className="relative overflow-hidden border-b border-gray-100 bg-linear-to-r from-teal-50/85 via-emerald-50/45 to-transparent px-6 py-4.5 dark:border-gray-800 dark:from-teal-500/10 dark:via-emerald-500/5 dark:to-transparent">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/20">
                <Camera size={20} />
              </div>
              <div>
                <h3
                  id="photo-upload-modal-title"
                  className="text-base font-bold tracking-tight text-gray-900 sm:text-lg dark:text-white"
                >
                  {hasExistingAvatar
                    ? "เปลี่ยนรูปโปรไฟล์"
                    : "เพิ่มรูปโปรไฟล์ใหม่"}
                </h3>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  รองรับไฟล์ JPG, PNG และ WebP ขนาดไม่เกิน 2 MB
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={isUploading}
              aria-label="ปิดหน้าต่าง"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200/80 bg-white/90 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="space-y-4 p-6">
          {/* Cropper Stage Container */}
          <div className="relative overflow-hidden rounded-2xl border border-teal-200/75 bg-linear-to-br from-teal-50/55 via-white to-emerald-50/55 p-5 dark:border-teal-500/20 dark:from-teal-500/10 dark:via-gray-950 dark:to-emerald-500/10">
            <div className="flex flex-col items-center gap-4">
              <ProfileImageCropper
                ref={cropperRef}
                src={photoPreviewUrl}
                file={selectedFile}
                disabled={isUploading}
              />

              {/* Selected File Info Pill */}
              {selectedFile ? (
                <div className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-emerald-200/80 bg-white/90 px-3.5 py-2.5 shadow-2xs dark:border-emerald-500/25 dark:bg-gray-900/90">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                      <FileImage size={16} />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="truncate text-xs font-bold text-gray-800 dark:text-gray-200"
                        title={selectedFile.name}
                      >
                        {selectedFile.name}
                      </p>
                      <p className="text-[11px] font-medium text-gray-400">
                        ขนาดไฟล์ {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetSelection}
                    disabled={isUploading}
                    title="ล้างรูปที่เลือก"
                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 text-[11px] font-semibold text-gray-600 transition hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  >
                    <RotateCcw size={12} />
                    <span>ล้าง</span>
                  </button>
                </div>
              ) : (
                <p className="text-center text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                  เลือกไฟล์รูปภาพจากอุปกรณ์ของคุณ แล้วลากหรือซูมเพื่อจัดตำแหน่งใบหน้าให้อยู่กึ่งกลางกรอบ
                </p>
              )}

              {/* File Picker Button */}
              <label
                className={`inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-teal-300/90 bg-white px-4.5 text-xs font-bold text-teal-700 shadow-2xs transition hover:border-teal-400 hover:bg-teal-50 dark:border-teal-500/30 dark:bg-gray-900 dark:text-teal-300 dark:hover:bg-teal-500/15 ${
                  isUploading ? "pointer-events-none opacity-50" : ""
                }`}
              >
                <UploadCloud size={16} />
                <span>
                  {selectedFile ? "เปลี่ยนไฟล์รูปภาพอื่น" : "เลือกไฟล์รูปภาพ"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  disabled={isUploading}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {/* Info Tip */}
          <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/60 px-3.5 py-2.5 text-xs text-gray-600 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-gray-300">
            <Info
              size={15}
              className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
            />
            <span className="leading-relaxed">
              ระบบจะปรับขนาดและบันทึกรูปภาพโปรไฟล์ให้พอดีกับทุกหน้าจอโดยอัตโนมัติ
            </span>
          </div>

          {/* Validation / Upload Error */}
          {photoError && (
            <p
              role="alert"
              className="border-error-200 bg-error-50 text-error-700 dark:border-error-500/25 dark:bg-error-500/10 dark:text-error-300 rounded-xl border p-3 text-xs font-semibold"
            >
              {photoError}
            </p>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 bg-gray-50/80 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-950/50">
          <button
            type="button"
            onClick={handleClose}
            disabled={isUploading}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            ยกเลิก
          </button>

          <button
            type="button"
            onClick={() => void handleUploadAndSave()}
            disabled={!selectedFile || isUploading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-teal-600 via-emerald-600 to-green-600 px-5 text-xs font-semibold text-white shadow-md shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:from-teal-700 hover:via-emerald-700 hover:to-green-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
          >
            {isUploading ? (
              <>
                <LoaderCircle size={15} className="animate-spin" />
                <span>กำลังอัปโหลด...</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>บันทึกรูปโปรไฟล์</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ======================================================
// MODAL 2: DELETE PROFILE PHOTO CONFIRMATION
// ======================================================

interface ProfilePhotoDeleteModalProps {
  isOpen: boolean;
  accountId: number;
  onClose: () => void;
  onDeleted: () => void;
}

export function ProfilePhotoDeleteModal({
  isOpen,
  accountId,
  onClose,
  onDeleted,
}: ProfilePhotoDeleteModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isDeleting, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleConfirmDelete = async () => {
    if (isDeleting) return;

    setIsDeleting(true);
    try {
      await api.put(`/auth/person/${accountId}`, {
        img_profile: null,
      });

      toast.success("ลบรูปโปรไฟล์เรียบร้อยแล้ว", {
        icon: <CheckCircle2 size={20} />,
      });

      onDeleted();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "ไม่สามารถลบรูปโปรไฟล์ได้",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return createPortal(
    <div
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-photo-title"
        className="my-auto w-full max-w-md overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
      >
        {/* Top Danger Gradient Accent Bar */}
        <div className="h-1.5 w-full bg-linear-to-r from-rose-500 via-red-500 to-orange-500" />

        {/* Modal Header */}
        <div className="border-b border-gray-100 bg-linear-to-r from-rose-50/85 via-red-50/45 to-transparent px-6 py-4.5 dark:border-gray-800 dark:from-rose-500/10 dark:via-red-500/5 dark:to-transparent">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-rose-600 to-red-600 text-white shadow-md shadow-rose-500/25">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3
                  id="delete-photo-title"
                  className="text-base font-bold tracking-tight text-gray-900 sm:text-lg dark:text-white"
                >
                  ยืนยันการลบรูปโปรไฟล์
                </h3>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  ดำเนินการลบรูปภาพออกจากข้อมูลบัญชี
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              aria-label="ปิดหน้าต่าง"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200/80 bg-white/90 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="space-y-4 p-6">
          <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            คุณต้องการลบรูปโปรไฟล์ปัจจุบันออกใช่หรือไม่?
          </p>

          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/75 p-3.5 dark:border-amber-500/25 dark:bg-amber-500/10">
            <ShieldAlert
              size={17}
              className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
            />
            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-200">
              เมื่อยืนยันการลบ ระบบจะแสดงไอคอนโปรไฟล์มาตรฐานแทนรูปเดิมทันที
              คุณสามารถอัปโหลดรูปโปรไฟล์ใหม่ได้ตลอดเวลา
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 bg-gray-50/80 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-950/50">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            ยกเลิก
          </button>

          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void handleConfirmDelete()}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-linear-to-r from-rose-600 via-red-600 to-orange-600 px-5 text-xs font-semibold text-white shadow-md shadow-rose-500/25 transition hover:-translate-y-0.5 hover:from-rose-700 hover:via-red-700 hover:to-orange-700 active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {isDeleting ? (
              <>
                <LoaderCircle size={15} className="animate-spin" />
                <span>กำลังลบรูป...</span>
              </>
            ) : (
              <>
                <Trash2 size={15} />
                <span>ยืนยันลบรูปโปรไฟล์</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
