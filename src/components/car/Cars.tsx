"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";

import { api, ApiError, BASE_PATH } from "@/lib/api";
import {
  COMMON_CAR_TYPES,
  DEFAULT_CAR_BRANDS,
  DEFAULT_CAR_MODELS,
  INITIAL_CAR_FORM,
  THAI_PROVINCES,
  type CarFormData,
  type CarFormValues,
  type CarLicenseRow,
  type CarModelOption,
  type CarOptionsPayload,
  type CarPrintStatus,
  type LookupOption,
} from "@/types/carType";
import CarDeleteModal from "./CarDeleteModal";
import CarFormModal from "./CarFormModal";
import CarsHeader from "./CarsHeader";
import CarsStats from "./CarsStats";
import CarsTable from "./CarsTable";

const ENDPOINT = "/cars";

function normalizeLicense(value: string): string {
  return value.trim().replace(/\s+/g, " ").toUpperCase();
}

function compactLicenseKey(value: string): string {
  return value.trim().replace(/\s+/g, "").toUpperCase();
}

interface CarsProps {
  initialCars?: CarLicenseRow[];
  initialAccounts?: LookupOption[];
  initialOptions?: Partial<CarOptionsPayload>;
}

export default function Cars({
  initialCars,
  initialAccounts,
  initialOptions,
}: CarsProps) {
  const resolvedInitialAccounts = initialOptions?.accounts ?? initialAccounts;
  const hasInitialCars = initialCars !== undefined;
  const hasInitialAccounts =
    resolvedInitialAccounts !== undefined && resolvedInitialAccounts.length > 0;

  // DATA
  const [cars, setCars] = useState<CarLicenseRow[]>(initialCars ?? []);
  const [apiAccounts, setApiAccounts] = useState<LookupOption[]>(
    resolvedInitialAccounts ?? [],
  );
  const [apiProvinces, setApiProvinces] = useState<string[]>(
    initialOptions?.provinces ?? [...THAI_PROVINCES],
  );
  const [apiBrands, setApiBrands] = useState<string[]>(
    initialOptions?.brands ?? DEFAULT_CAR_BRANDS,
  );
  const [apiModels, setApiModels] = useState<CarModelOption[]>(
    initialOptions?.models ?? DEFAULT_CAR_MODELS,
  );
  const [apiTypes, setApiTypes] = useState<string[]>(
    initialOptions?.types ?? [...COMMON_CAR_TYPES],
  );

  // LOADING & ERRORS
  const [loading, setLoading] = useState(!hasInitialCars);
  const [lookupLoading, setLookupLoading] = useState(!hasInitialAccounts);
  const [error, setError] = useState<string | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // FILTER & PAGINATION
  const [search, setSearch] = useState("");
  const [printFilter, setPrintFilter] = useState<"all" | CarPrintStatus>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // MODAL STATES
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CarLicenseRow | null>(null);
  const [form, setForm] = useState<CarFormValues>({ ...INITIAL_CAR_FORM });
  const [saving, setSaving] = useState(false);

  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CarLicenseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  // ======================================================
  // FETCH CARS & CLEAN MASTER OPTIONS FROM API
  // ======================================================
  useEffect(() => {
    const shouldFetchCars = !hasInitialCars || refreshKey > 0;
    const shouldFetchOptions = !hasInitialAccounts || refreshKey > 0;

    if (!shouldFetchCars && !shouldFetchOptions) return;

    const controller = new AbortController();

    async function loadData() {
      if (shouldFetchCars) setLoading(true);
      if (shouldFetchOptions) setLookupLoading(true);
      setError(null);

      try {
        const [carsRes, optionsRes] = await Promise.all([
          shouldFetchCars
            ? api.get<CarLicenseRow[]>(ENDPOINT, {
                signal: controller.signal,
                cache: "no-store",
              })
            : Promise.resolve(null),
          shouldFetchOptions
            ? api.get<Partial<CarOptionsPayload>>(`${ENDPOINT}/options`, {
                signal: controller.signal,
                cache: "no-store",
              })
            : Promise.resolve(null),
        ]);

        if (controller.signal.aborted) return;

        if (carsRes) {
          setCars(Array.isArray(carsRes.data) ? carsRes.data : []);
        }

        if (optionsRes?.data) {
          if (Array.isArray(optionsRes.data.accounts)) {
            setApiAccounts(optionsRes.data.accounts);
          }
          if (
            Array.isArray(optionsRes.data.provinces) &&
            optionsRes.data.provinces.length > 0
          ) {
            setApiProvinces(optionsRes.data.provinces);
          }
          if (
            Array.isArray(optionsRes.data.brands) &&
            optionsRes.data.brands.length > 0
          ) {
            setApiBrands(optionsRes.data.brands);
          }
          if (
            Array.isArray(optionsRes.data.models) &&
            optionsRes.data.models.length > 0
          ) {
            setApiModels(optionsRes.data.models);
          }
          if (
            Array.isArray(optionsRes.data.types) &&
            optionsRes.data.types.length > 0
          ) {
            setApiTypes(optionsRes.data.types);
          }
        }

        setAccessDenied(false);
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        if (err instanceof ApiError) {
          if (err.status === 401) {
            toast.error("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่");
            window.location.replace(
              new URL(`${BASE_PATH}/`, window.location.origin).toString(),
            );
            return;
          }
          if (err.status === 403) {
            setAccessDenied(true);
            return;
          }
          setError(err.message);
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "ไม่สามารถโหลดข้อมูลทะเบียนรถได้",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setLookupLoading(false);
        }
      }
    }

    void loadData();
    return () => controller.abort();
  }, [hasInitialCars, hasInitialAccounts, refreshKey]);

  // ======================================================
  // CLEAN OPTIONS PAYLOAD (ไม่นำค่าเก่าจาก car_license มาปน)
  // ======================================================
  const cleanOptions = useMemo<CarOptionsPayload>(() => {
    const accountMap = new Map<number, LookupOption>();
    for (const acc of apiAccounts) {
      accountMap.set(acc.id, acc);
    }
    for (const row of cars) {
      if (row.ac_id != null && !accountMap.has(row.ac_id)) {
        accountMap.set(row.ac_id, {
          id: row.ac_id,
          name: row.owner_name?.trim() || `บุคลากร #${row.ac_id}`,
          description: row.dep_name ?? `รหัสบุคลากร #${row.ac_id}`,
        });
      }
    }

    return {
      accounts: Array.from(accountMap.values()),
      provinces: apiProvinces,
      brands: apiBrands,
      models: apiModels,
      types: apiTypes,
    };
  }, [apiAccounts, apiProvinces, apiBrands, apiModels, apiTypes, cars]);

  // ======================================================
  // FILTER & STATS
  // ======================================================
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("th-TH");
    const accountMap = new Map(
      cleanOptions.accounts.map((a) => [a.id, a.name]),
    );

    return cars.filter((car) => {
      const normalizedPrint: CarPrintStatus =
        car.print_status === "Y" ? "Y" : "N";

      if (printFilter !== "all" && normalizedPrint !== printFilter) {
        return false;
      }

      if (!term) return true;

      const ownerName =
        car.owner_name ||
        (car.ac_id != null ? accountMap.get(car.ac_id) : "") ||
        "";

      return [
        car.car_license_id,
        car.car_license,
        car.car_province,
        car.car_brand,
        car.car_model,
        car.car_color,
        car.car_type,
        ownerName,
        car.dep_name,
        car.ac_id,
      ].some((v) =>
        String(v ?? "")
          .toLocaleLowerCase("th-TH")
          .includes(term),
      );
    });
  }, [cars, cleanOptions.accounts, search, printFilter]);

  const statsSummary = useMemo(() => {
    const printedCount = cars.filter((c) => c.print_status === "Y").length;
    return {
      total: cars.length,
      filtered: filtered.length,
      printed: printedCount,
      unprinted: cars.length - printedCount,
    };
  }, [cars, filtered.length]);

  // ======================================================
  // HANDLERS
  // ======================================================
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

    const parsedAcId = form.ac_id.trim() ? Number(form.ac_id) : null;
    if (
      parsedAcId !== null &&
      (!Number.isSafeInteger(parsedAcId) || parsedAcId <= 0)
    ) {
      toast.warning("รหัสบุคลากรผู้ถือครองรถไม่ถูกต้อง");
      return;
    }

    const payload: CarFormData = {
      car_license: cleanedLicense,
      car_province: form.car_province.trim() || null,
      car_brand: form.car_brand.trim() || null,
      car_model: form.car_model.trim() || null,
      car_color: form.car_color.trim() || null,
      car_type: form.car_type.trim() || null,
      print_status: form.print_status === "Y" ? "Y" : "N",
      ac_id: parsedAcId,
    };

    // อัปเดตตัวเลือกยี่ห้อ/รุ่น/ประเภทใหม่เข้า State ทันที (โดยไม่ดึงค่าเก่าที่พิมพ์ผิดจาก DB)
    if (payload.car_brand) {
      const brandName = payload.car_brand;
      setApiBrands((prev) =>
        prev.some((b) => b.toLowerCase() === brandName.toLowerCase())
          ? prev
          : [...prev, brandName].sort((a, b) => a.localeCompare(b, "en")),
      );
    }

    if (payload.car_model) {
      const modelName = payload.car_model;
      const brandOwner = payload.car_brand || "ทั่วไป";
      setApiModels((prev) =>
        prev.some(
          (m) =>
            m.brand.toLowerCase() === brandOwner.toLowerCase() &&
            m.model.toLowerCase() === modelName.toLowerCase(),
        )
          ? prev
          : [...prev, { brand: brandOwner, model: modelName }].sort((a, b) =>
              a.model.localeCompare(b.model, "en"),
            ),
      );
    }

    if (payload.car_type) {
      const typeName = payload.car_type;
      setApiTypes((prev) =>
        prev.some((t) => t.toLowerCase() === typeName.toLowerCase())
          ? prev
          : [...prev, typeName],
      );
    }

    const duplicate = cars.some(
      (car) =>
        compactLicenseKey(car.car_license) ===
          compactLicenseKey(payload.car_license) &&
        car.car_license_id !== editing?.car_license_id,
    );

    if (duplicate) {
      toast.error("เลขทะเบียนรถนี้มีอยู่ในระบบแล้ว");
      return;
    }

    setSaving(true);

    try {
      if (editing) {
        await api.put(`${ENDPOINT}/${editing.car_license_id}`, payload);
      } else {
        await api.post(ENDPOINT, payload);
      }

      toast.success(
        editing ? "แก้ไขข้อมูลทะเบียนรถสำเร็จ" : "เพิ่มทะเบียนรถสำเร็จ",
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

  const handleTogglePrintStatus = async (car: CarLicenseRow) => {
    if (togglingId === car.car_license_id) return;
    const nextStatus: CarPrintStatus = car.print_status === "Y" ? "N" : "Y";

    setTogglingId(car.car_license_id);
    try {
      await api.patch(`${ENDPOINT}/${car.car_license_id}`, {
        print_status: nextStatus,
      });

      setCars((prev) =>
        prev.map((item) =>
          item.car_license_id === car.car_license_id
            ? { ...item, print_status: nextStatus }
            : item,
        ),
      );

      toast.success(
        nextStatus === "Y"
          ? `บันทึกสถานะพิมพ์สติกเกอร์ ${car.car_license} แล้ว`
          : `เปลี่ยนสถานะ ${car.car_license} เป็นยังไม่พิมพ์`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "ไม่สามารถเปลี่ยนสถานะการพิมพ์ได้",
      );
    } finally {
      setTogglingId(null);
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

      const remaining = Math.max(0, filtered.length - 1);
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

  if (accessDenied) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-white p-10 text-center shadow-sm dark:border-rose-900 dark:bg-slate-900">
        <ShieldCheck className="mx-auto mb-4 text-rose-500" size={36} />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          ไม่มีสิทธิ์จัดการทะเบียนรถ
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          เฉพาะผู้ใช้งานที่มีสิทธิ์ผู้ดูแลระบบหรือเจ้าหน้าที่ที่ได้รับอนุญาตเท่านั้น
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 pb-10">
      <CarsHeader
        onAdd={openCreate}
        totalCars={statsSummary.total}
        loading={loading}
        disabled={loading}
      />

      <CarsStats
        totalCars={statsSummary.total}
        filteredCars={statsSummary.filtered}
        printedCars={statsSummary.printed}
        unprintedCars={statsSummary.unprinted}
        loading={loading}
      />

      <CarsTable
        cars={filtered}
        accounts={cleanOptions.accounts}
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
        togglingId={togglingId}
        onRefresh={triggerRefresh}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
        onTogglePrintStatus={handleTogglePrintStatus}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      <CarFormModal
        isOpen={formOpen}
        editing={editing}
        form={form}
        options={cleanOptions}
        lookupLoading={lookupLoading}
        saving={saving}
        onClose={() => setFormOpen(false)}
        onFieldChange={updateField}
        onSubmit={(event) => void handleSave(event)}
      />

      <CarDeleteModal
        target={deleteTarget}
        deleting={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
