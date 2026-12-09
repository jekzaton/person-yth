"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "react-toastify";

import { api, ApiError, BASE_PATH } from "@/lib/api";
import {
  INITIAL_CAR_FORM,
  type CarFormValues,
  type CarLicenseRow,
  type CarModelOption,
  type CarPrintStatus,
} from "@/types/carType";
import CarProfileDeleteModal from "./CarProfileDeleteModal";
import CarProfileFormModal from "./CarProfileFormModal";
import CarProfileHeader from "./CarProfileHeader";
import CarProfileStats from "./CarProfileStats";
import CarProfileTable from "./CarProfileTable";

const ENDPOINT = "/cars/my";

function normalizeLicense(value: string): string {
  return value.trim().replace(/\s+/g, " ").toUpperCase();
}

function compactLicenseKey(value: string): string {
  return value.trim().replace(/\s+/g, "").toUpperCase();
}

interface CarProfileProps {
  initialCars?: CarLicenseRow[];
  ownerName?: string;
}

export default function CarProfile({
  initialCars,
  ownerName,
}: CarProfileProps) {
  const hasInitialCars = initialCars !== undefined;

  const [cars, setCars] = useState<CarLicenseRow[]>(initialCars ?? []);
  const [loading, setLoading] = useState(!hasInitialCars);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Filter & Pagination
  const [search, setSearch] = useState("");
  const [printFilter, setPrintFilter] = useState<"all" | CarPrintStatus>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ตัวเลือกเพิ่มเติมที่ผู้ใช้เพิ่งเพิ่มเองใน Session นี้
  const [customBrands, setCustomBrands] = useState<string[]>([]);
  const [customModels, setCustomModels] = useState<CarModelOption[]>([]);
  const [customTypes, setCustomTypes] = useState<string[]>([]);

  // Modal States
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CarLicenseRow | null>(null);
  const [form, setForm] = useState<CarFormValues>({ ...INITIAL_CAR_FORM });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CarLicenseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (hasInitialCars && refreshKey === 0) return;

    const controller = new AbortController();

    async function loadMyCars() {
      setLoading(true);
      setError(null);

      try {
        const res = await api.get<CarLicenseRow[]>(ENDPOINT, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (controller.signal.aborted) return;
        setCars(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        if (err instanceof ApiError && err.status === 401) {
          toast.error("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่");
          window.location.replace(
            new URL(`${BASE_PATH}/`, window.location.origin).toString(),
          );
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "ไม่สามารถโหลดข้อมูลยานพาหนะของคุณได้",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadMyCars();
    return () => controller.abort();
  }, [hasInitialCars, refreshKey]);

  const filteredCars = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("th-TH");

    return cars.filter((car) => {
      const normalizedPrint: CarPrintStatus =
        car.print_status === "Y" ? "Y" : "N";

      if (printFilter !== "all" && normalizedPrint !== printFilter) {
        return false;
      }

      if (!term) return true;

      return [
        car.car_license_id,
        car.car_license,
        car.car_province,
        car.car_brand,
        car.car_model,
        car.car_color,
        car.car_type,
      ].some((v) =>
        String(v ?? "")
          .toLocaleLowerCase("th-TH")
          .includes(term),
      );
    });
  }, [cars, search, printFilter]);

  const statsSummary = useMemo(() => {
    const printedCount = cars.filter((c) => c.print_status === "Y").length;
    return {
      total: cars.length,
      printed: printedCount,
      unprinted: cars.length - printedCount,
    };
  }, [cars]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...INITIAL_CAR_FORM });
    setFormOpen(true);
  };

  const openEdit = (car: CarLicenseRow) => {
    setEditing(car);
    setForm({
      car_license: car.car_license ?? "",
      car_province: car.car_province ?? "",
      car_brand: car.car_brand ?? "",
      car_model: car.car_model ?? "",
      car_color: car.car_color ?? "",
      car_type: car.car_type ?? "",
      print_status: car.print_status === "Y" ? "Y" : "N",
      ac_id: car.ac_id == null ? "" : String(car.ac_id),
    });
    setFormOpen(true);
  };

  const updateField = <K extends keyof CarFormValues>(
    key: K,
    value: CarFormValues[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const cleanedLicense = normalizeLicense(form.car_license);
    if (!cleanedLicense) {
      toast.warning("กรุณาระบุเลขทะเบียนรถ");
      return;
    }

    const payload = {
      car_license: cleanedLicense,
      car_province: form.car_province.trim() || null,
      car_brand: form.car_brand.trim() || null,
      car_model: form.car_model.trim() || null,
      car_color: form.car_color.trim() || null,
      car_type: form.car_type.trim() || null,
    };

    const duplicate = cars.some(
      (car) =>
        compactLicenseKey(car.car_license) ===
          compactLicenseKey(payload.car_license) &&
        car.car_license_id !== editing?.car_license_id,
    );

    if (duplicate) {
      toast.error("คุณได้ลงทะเบียนเลขทะเบียนรถนี้ไว้แล้ว");
      return;
    }

    setSaving(true);

    try {
      if (editing) {
        await api.put(`${ENDPOINT}/${editing.car_license_id}`, payload);
      } else {
        await api.post(ENDPOINT, payload);
      }

      if (payload.car_brand) {
        const bName = payload.car_brand;
        setCustomBrands((prev) =>
          prev.some((b) => b.toLowerCase() === bName.toLowerCase())
            ? prev
            : [...prev, bName],
        );
      }
      if (payload.car_model) {
        const mName = payload.car_model;
        const bOwner = payload.car_brand || "ทั่วไป";
        setCustomModels((prev) =>
          prev.some(
            (m) =>
              m.brand.toLowerCase() === bOwner.toLowerCase() &&
              m.model.toLowerCase() === mName.toLowerCase(),
          )
            ? prev
            : [...prev, { brand: bOwner, model: mName }],
        );
      }
      if (payload.car_type) {
        const tName = payload.car_type;
        setCustomTypes((prev) =>
          prev.some((t) => t.toLowerCase() === tName.toLowerCase())
            ? prev
            : [...prev, tName],
        );
      }

      toast.success(
        editing ? "แก้ไขข้อมูลยานพาหนะสำเร็จ" : "ลงทะเบียนยานพาหนะสำเร็จ",
        { icon: <CheckCircle2 size={20} /> },
      );

      setFormOpen(false);
      setEditing(null);
      if (!editing) setPage(1);
      triggerRefresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "ไม่สามารถบันทึกข้อมูลได้",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      await api.delete(`${ENDPOINT}/${deleteTarget.car_license_id}`);

      toast.success("ลบข้อมูลทะเบียนรถสำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });

      const remaining = Math.max(0, filteredCars.length - 1);
      const nextTotalPages = Math.max(1, Math.ceil(remaining / pageSize));
      if (page > nextTotalPages) {
        setPage(nextTotalPages);
      }

      setDeleteTarget(null);
      triggerRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ไม่สามารถลบข้อมูลได้");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 pb-10">
      <CarProfileHeader
        totalCars={statsSummary.total}
        ownerName={ownerName}
        loading={loading}
        onAdd={openCreate}
        onRefresh={triggerRefresh}
      />

      <CarProfileStats
        totalCars={statsSummary.total}
        printedCars={statsSummary.printed}
        unprintedCars={statsSummary.unprinted}
        loading={loading}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs font-semibold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <CarProfileTable
        cars={filteredCars}
        totalOwnedCars={cars.length}
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        printFilter={printFilter}
        onPrintFilterChange={(value) => {
          setPrintFilter(value);
          setPage(1);
        }}
        loading={loading}
        error={error}
        onRefresh={triggerRefresh}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      <CarProfileFormModal
        isOpen={formOpen}
        editing={editing}
        form={form}
        customBrands={customBrands}
        customModels={customModels}
        customTypes={customTypes}
        saving={saving}
        onClose={() => setFormOpen(false)}
        onFieldChange={updateField}
        onSubmit={(event) => void handleSave(event)}
      />

      <CarProfileDeleteModal
        target={deleteTarget}
        deleting={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
