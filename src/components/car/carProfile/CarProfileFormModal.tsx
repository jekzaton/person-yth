"use client";

import { useMemo, type FormEvent } from "react";
import {
  Building2,
  CarFront,
  Check,
  Hash,
  Layers,
  LoaderCircle,
  MapPin,
  Palette,
  Tag,
  X,
} from "lucide-react";

import SearchableDropdown, {
  type DropdownOption,
} from "@/components/common/SearchableDropdown";
import { Modal } from "@/components/ui/modal";
import {
  COMMON_CAR_TYPES,
  DEFAULT_CAR_BRANDS,
  DEFAULT_CAR_MODELS,
  THAI_PROVINCES,
  type CarFormValues,
  type CarLicenseRow,
  type CarModelOption,
} from "@/types/carType";

interface CarProfileFormModalProps {
  isOpen: boolean;
  editing: CarLicenseRow | null;
  form: CarFormValues;
  customBrands: string[];
  customModels: CarModelOption[];
  customTypes: string[];
  saving: boolean;
  onClose: () => void;
  onFieldChange: <K extends keyof CarFormValues>(
    key: K,
    value: CarFormValues[K],
  ) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

export default function CarProfileFormModal({
  isOpen,
  editing,
  form,
  customBrands,
  customModels,
  customTypes,
  saving,
  onClose,
  onFieldChange,
  onSubmit,
}: CarProfileFormModalProps) {
  const provinceOptions = useMemo<DropdownOption[]>(() => {
    const set = new Set<string>(THAI_PROVINCES);
    if (form.car_province.trim()) set.add(form.car_province.trim());
    return Array.from(set).map((prov) => ({ value: prov, label: prov }));
  }, [form.car_province]);

  const brandOptions = useMemo<DropdownOption[]>(() => {
    const map = new Map<string, string>();
    for (const b of [...DEFAULT_CAR_BRANDS, ...customBrands]) {
      const trimmed = b.trim();
      if (trimmed && !map.has(trimmed.toLowerCase())) {
        map.set(trimmed.toLowerCase(), trimmed);
      }
    }
    if (
      form.car_brand.trim() &&
      !map.has(form.car_brand.trim().toLowerCase())
    ) {
      map.set(form.car_brand.trim().toLowerCase(), form.car_brand.trim());
    }
    return Array.from(map.values())
      .sort((a, b) => a.localeCompare(b, "en"))
      .map((brand) => ({ value: brand, label: brand }));
  }, [customBrands, form.car_brand]);

  const modelOptions = useMemo<DropdownOption[]>(() => {
    const allModels = [...DEFAULT_CAR_MODELS, ...customModels];
    const selectedBrand = form.car_brand.trim().toLowerCase();
    const filteredModels = selectedBrand
      ? allModels.filter((m) => m.brand.toLowerCase() === selectedBrand)
      : allModels;

    const map = new Map<string, DropdownOption>();
    for (const item of filteredModels) {
      map.set(item.model, {
        value: item.model,
        label: item.model,
        description: selectedBrand ? undefined : `ยี่ห้อ ${item.brand}`,
      });
    }

    if (form.car_model.trim() && !map.has(form.car_model.trim())) {
      map.set(form.car_model.trim(), {
        value: form.car_model.trim(),
        label: form.car_model.trim(),
      });
    }

    return Array.from(map.values());
  }, [customModels, form.car_brand, form.car_model]);

  const typeOptions = useMemo<DropdownOption[]>(() => {
    const set = new Set<string>([...COMMON_CAR_TYPES, ...customTypes]);
    if (form.car_type.trim()) set.add(form.car_type.trim());
    return Array.from(set).map((type) => ({ value: type, label: type }));
  }, [customTypes, form.car_type]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!saving) onClose();
      }}
      className="mx-3 w-full max-w-[680px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      showCloseButton={false}
    >
      <div className="flex max-h-[92dvh] flex-col overflow-hidden">
        <div className="h-1.5 w-full shrink-0 bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-blue-100/80 bg-linear-to-r from-blue-50/90 via-indigo-50/55 to-teal-50/65 px-5 py-4 sm:px-6 dark:border-slate-800 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-teal-950/20">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-blue-500/20">
              <CarFront size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                {editing
                  ? "แก้ไขข้อมูลยานพาหนะของฉัน"
                  : "ลงทะเบียนยานพาหนะของฉัน"}
              </h3>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                พิมพ์ค้นหาหรือเพิ่มยี่ห้อ รุ่น และประเภทรถใหม่ได้ทันที
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={onSubmit}
          className="min-h-0 flex-1 scrollbar-thin space-y-5 overflow-y-auto p-5 sm:p-6"
        >
          {editing && (
            <div className="flex items-center justify-between rounded-xl border border-indigo-200/70 bg-indigo-50/60 px-4 py-2 text-xs dark:border-indigo-500/20 dark:bg-indigo-500/10">
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                รหัสอ้างอิงทะเบียนรถ
              </span>
              <span className="font-mono inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-bold text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300">
                <Hash size={12} />
                {editing.car_license_id}
              </span>
            </div>
          )}

          {/* 1. ข้อมูลป้ายทะเบียน */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <p className="mb-3 text-xs font-extrabold tracking-wide text-blue-700 uppercase dark:text-blue-300">
              1. ข้อมูลป้ายทะเบียน
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  เลขทะเบียนรถ <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  maxLength={50}
                  disabled={saving}
                  value={form.car_license}
                  onChange={(event) =>
                    onFieldChange("car_license", event.target.value)
                  }
                  placeholder="เช่น 1กจ 9800, ขค 5258"
                  className={inputClass}
                />
              </div>

              <div className="min-w-0 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  จังหวัดป้ายทะเบียน
                </label>
                <SearchableDropdown
                  name="car_province"
                  value={form.car_province}
                  onChange={(value) => onFieldChange("car_province", value)}
                  options={provinceOptions}
                  placeholder="-- เลือกจังหวัด --"
                  searchPlaceholder="พิมพ์ค้นหาชื่อจังหวัด..."
                  emptyMessage="ไม่พบจังหวัดที่ค้นหา"
                  allowCustomValue
                  customOptionPrefix="เพิ่มจังหวัดใหม่"
                  disabled={saving}
                  leadingIcon={<MapPin size={16} className="text-blue-600" />}
                />
              </div>
            </div>
          </div>

          {/* 2. รายละเอียดตัวรถ */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <p className="mb-3 text-xs font-extrabold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">
              2. รายละเอียดยานพาหนะ
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  ยี่ห้อรถยนต์
                </label>
                <SearchableDropdown
                  name="car_brand"
                  value={form.car_brand}
                  onChange={(value) => {
                    onFieldChange("car_brand", value);
                    if (value !== form.car_brand) {
                      onFieldChange("car_model", "");
                    }
                  }}
                  options={brandOptions}
                  placeholder="-- เลือกหรือพิมพ์ยี่ห้อรถ --"
                  searchPlaceholder="พิมพ์ค้นหา หรือพิมพ์ยี่ห้อใหม่..."
                  emptyMessage="ไม่พบยี่ห้อรถที่ค้นหา"
                  allowCustomValue
                  customOptionPrefix="เพิ่มยี่ห้อรถใหม่"
                  disabled={saving}
                  leadingIcon={
                    <Building2 size={16} className="text-indigo-600" />
                  }
                />
              </div>

              <div className="min-w-0 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  รุ่นรถยนต์
                </label>
                <SearchableDropdown
                  name="car_model"
                  value={form.car_model}
                  onChange={(value) => onFieldChange("car_model", value)}
                  options={modelOptions}
                  placeholder={
                    form.car_brand
                      ? `-- เลือกหรือพิมพ์รุ่นรถ ${form.car_brand} --`
                      : "-- เลือกหรือพิมพ์รุ่นรถยนต์ --"
                  }
                  searchPlaceholder="พิมพ์ค้นหา หรือพิมพ์ชื่อรุ่นใหม่..."
                  emptyMessage="ไม่พบรุ่นรถที่ค้นหา"
                  allowCustomValue
                  customOptionPrefix="เพิ่มรุ่นรถใหม่"
                  disabled={saving}
                  leadingIcon={<Layers size={16} className="text-teal-600" />}
                />
              </div>

              <div className="min-w-0 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  สีรถยนต์
                </label>
                <div className="relative">
                  <Palette
                    size={16}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    maxLength={50}
                    disabled={saving}
                    value={form.car_color}
                    onChange={(event) =>
                      onFieldChange("car_color", event.target.value)
                    }
                    placeholder="เช่น ขาว, สีดำ, บรอนซ์ทอง"
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              <div className="min-w-0 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  ประเภทรถยนต์
                </label>
                <SearchableDropdown
                  name="car_type"
                  value={form.car_type}
                  onChange={(value) => onFieldChange("car_type", value)}
                  options={typeOptions}
                  placeholder="-- เลือกหรือพิมพ์ประเภทรถ --"
                  searchPlaceholder="พิมพ์ค้นหา หรือพิมพ์ประเภทใหม่..."
                  emptyMessage="ไม่พบประเภทรถที่ค้นหา"
                  allowCustomValue
                  customOptionPrefix="เพิ่มประเภทรถใหม่"
                  disabled={saving}
                  leadingIcon={<Tag size={16} className="text-sky-600" />}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end dark:border-slate-800">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="h-10.5 rounded-xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              ยกเลิก
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10.5 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 px-5 text-xs font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Check size={16} />
              )}
              <span>{editing ? "บันทึกการแก้ไข" : "ลงทะเบียนรถ"}</span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
