"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CircleAlert,
  FilePenLine,
  Hash,
  Layers,
  LoaderCircle,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import { api, type ApiResponse } from "@/lib/api";
import type { PositionTypeItem } from "@/types/positionType";
import PositionTypeHeader from "./PositionTypeHeader";
import PositionTypeTable from "./PositionTypeTable";

const ENDPOINT = "/auth/person/position-type";
const MAX_NAME_LENGTH = 255;

type DialogState =
  | { mode: "create" }
  | { mode: "edit"; item: PositionTypeItem }
  | null;

type PositionTypeListResponse = ApiResponse<PositionTypeItem[]> & {
  total?: number;
  canManage?: boolean;
};

export default function PositionTypeList() {
  const [items, setItems] = useState<PositionTypeItem[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [dialog, setDialog] = useState<DialogState>(null);
  const [name, setName] = useState("");
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PositionTypeItem | null>(
    null,
  );

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  // ======================================================
  // FETCH DATA
  // ======================================================
  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      try {
        const result = (await api.get<PositionTypeItem[]>(ENDPOINT, {
          cache: "no-store",
          signal: controller.signal,
        })) as PositionTypeListResponse;

        if (controller.signal.aborted) return;

        setItems(Array.isArray(result.data) ? result.data : []);
        setCanManage(result.canManage === true);
      } catch (error) {
        if (controller.signal.aborted) return;

        setItems([]);
        setCanManage(false);
        toast.error(
          error instanceof Error ? error.message : "โหลดข้อมูลไม่สำเร็จ",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [refreshKey]);

  // ======================================================
  // SEARCH & PAGINATION (Derived State - Zero Extra Renders)
  // ======================================================
  const filteredItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("th-TH");
    if (!term) return items;

    return items.filter(
      (item) =>
        item.ps_name_type.toLocaleLowerCase("th-TH").includes(term) ||
        String(item.ps_type_id).includes(term),
    );
  }, [items, search]);

  const total = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const visibleItems = useMemo(
    () => filteredItems.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredItems, safePage, pageSize],
  );

  // ======================================================
  // ESCAPE KEY HANDLER FOR MODALS
  // ======================================================
  useEffect(() => {
    if (!dialog && !deleteTarget) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving && !isDeleting) {
        setDialog(null);
        setDeleteTarget(null);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [dialog, deleteTarget, isSaving, isDeleting]);

  // ======================================================
  // MODAL HANDLERS
  // ======================================================
  const openCreate = useCallback(() => {
    if (!canManage) return;
    setName("");
    setFormError("");
    setDialog({ mode: "create" });
  }, [canManage]);

  const openEdit = useCallback(
    (item: PositionTypeItem) => {
      if (!canManage) return;
      setName(item.ps_name_type);
      setFormError("");
      setDialog({ mode: "edit", item });
    },
    [canManage],
  );

  const openDelete = useCallback(
    (item: PositionTypeItem) => {
      if (!canManage) return;
      setDeleteTarget(item);
    },
    [canManage],
  );

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || !canManage || isSaving) return;

    const cleaned = name.trim().replace(/\s+/g, " ");
    if (!cleaned) {
      setFormError("กรุณาระบุชื่อประเภทตำแหน่ง");
      return;
    }
    if (cleaned.length > MAX_NAME_LENGTH) {
      setFormError(`ชื่อประเภทตำแหน่งต้องไม่เกิน ${MAX_NAME_LENGTH} ตัวอักษร`);
      return;
    }

    setIsSaving(true);
    setFormError("");

    try {
      const isEdit = dialog.mode === "edit";
      const result = isEdit
        ? await api.put<PositionTypeItem>(
            `${ENDPOINT}/${dialog.item.ps_type_id}`,
            { ps_name_type: cleaned },
          )
        : await api.post<PositionTypeItem>(ENDPOINT, {
            ps_name_type: cleaned,
          });

      toast.success(
        result.message || (isEdit ? "แก้ไขข้อมูลสำเร็จ" : "เพิ่มข้อมูลสำเร็จ"),
        { icon: <CheckCircle2 size={20} /> },
      );

      setDialog(null);
      if (!isEdit) setPage(1);
      refresh();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "บันทึกข้อมูลไม่สำเร็จ",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || !canManage || isDeleting) return;

    setIsDeleting(true);
    try {
      const result = await api.delete(`${ENDPOINT}/${deleteTarget.ps_type_id}`);
      toast.success(result.message || "ลบประเภทตำแหน่งสำเร็จ", {
        icon: <CheckCircle2 size={20} />,
      });
      setDeleteTarget(null);
      refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ลบข้อมูลไม่สำเร็จ");
    } finally {
      setIsDeleting(false);
    }
  }

  const isEditMode = dialog?.mode === "edit";

  return (
    <div className="space-y-6">
      <PositionTypeHeader onAdd={openCreate} canManage={canManage} />

      <PositionTypeTable
        items={visibleItems}
        total={total}
        isLoading={isLoading}
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onRefresh={refresh}
        page={safePage}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        onEdit={openEdit}
        onDelete={openDelete}
        canManage={canManage}
      />

      {/* ======================================================
          CREATE / EDIT MODAL (Ocean -> Indigo Gradient)
      ====================================================== */}
      {dialog && canManage && (
        <div
          className="fixed inset-0 z-[1400] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm transition-opacity"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              setDialog(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="position-type-form-title"
            className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
          >
            {/* Top Gradient Accent Bar */}
            <div
              className={`h-1.5 w-full ${
                isEditMode
                  ? "bg-linear-to-r from-indigo-600 via-violet-500 to-purple-500"
                  : "bg-linear-to-r from-blue-600 via-indigo-500 to-cyan-500"
              }`}
            />

            {/* Modal Header */}
            <div
              className={`relative overflow-hidden border-b border-gray-100 px-6 py-5 dark:border-gray-800 ${
                isEditMode
                  ? "bg-linear-to-r from-indigo-50/80 via-violet-50/40 to-transparent dark:from-indigo-500/10 dark:via-violet-500/5 dark:to-transparent"
                  : "bg-linear-to-r from-blue-50/80 via-cyan-50/40 to-transparent dark:from-blue-500/10 dark:via-cyan-500/5 dark:to-transparent"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md ${
                      isEditMode
                        ? "bg-linear-to-br from-indigo-600 to-violet-600 shadow-indigo-500/25"
                        : "bg-linear-to-br from-blue-600 to-cyan-600 shadow-blue-500/25"
                    }`}
                  >
                    {isEditMode ? (
                      <FilePenLine size={21} />
                    ) : (
                      <Plus size={22} />
                    )}
                  </div>

                  <div>
                    <h3
                      id="position-type-form-title"
                      className="text-lg font-bold tracking-tight text-gray-900 dark:text-white"
                    >
                      {isEditMode
                        ? "แก้ไขประเภทตำแหน่ง"
                        : "เพิ่มประเภทตำแหน่งใหม่"}
                    </h3>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      จัดการโครงสร้างประเภทตำแหน่งบุคลากรโรงพยาบาลยางตลาด
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setDialog(null)}
                  aria-label="ปิดหน้าต่าง"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200/80 bg-white/80 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Form */}
            <form onSubmit={(event) => void submitForm(event)} noValidate>
              <div className="space-y-4 p-6">
                {dialog.mode === "edit" && (
                  <div className="flex items-center justify-between rounded-xl border border-indigo-200/70 bg-linear-to-r from-indigo-50/80 via-violet-50/40 to-blue-50/60 px-4 py-2.5 dark:border-indigo-500/20 dark:from-indigo-500/10 dark:via-violet-500/5 dark:to-blue-500/10">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                      <Layers size={14} />
                      รหัสอ้างอิงประเภทตำแหน่ง
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-700 shadow-2xs dark:bg-gray-900 dark:text-indigo-300">
                      <Hash size={12} />
                      {dialog.item.ps_type_id}
                    </span>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="position-type-name"
                      className="text-sm font-semibold text-gray-700 dark:text-gray-200"
                    >
                      ชื่อประเภทตำแหน่ง{" "}
                      <span className="text-error-500">*</span>
                    </label>
                    <span className="font-mono text-[11px] text-gray-400">
                      {name.length}/{MAX_NAME_LENGTH}
                    </span>
                  </div>

                  <input
                    id="position-type-name"
                    autoFocus
                    required
                    disabled={isSaving}
                    maxLength={MAX_NAME_LENGTH}
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      if (formError) setFormError("");
                    }}
                    placeholder="เช่น ข้าราชการ, พนักงานราชการ, พนักงานกระทรวงสาธารณสุข..."
                    aria-invalid={Boolean(formError)}
                    aria-describedby={
                      formError ? "position-type-form-error" : undefined
                    }
                    className={`h-12 w-full rounded-xl border bg-white px-4 text-sm text-gray-900 transition outline-none placeholder:text-gray-400 focus:ring-4 disabled:opacity-60 dark:bg-gray-950 dark:text-white ${
                      formError
                        ? "border-error-400 focus:border-error-500 focus:ring-error-500/15"
                        : "focus:border-brand-500 focus:ring-brand-500/15 border-gray-200 dark:border-gray-700"
                    }`}
                  />
                </div>

                {formError && (
                  <p
                    id="position-type-form-error"
                    role="alert"
                    className="border-error-200 bg-error-50 text-error-700 dark:border-error-500/25 dark:bg-error-500/10 dark:text-error-300 flex items-start gap-2 rounded-xl border p-3 text-xs font-medium"
                  >
                    <CircleAlert size={16} className="mt-0.5 shrink-0" />
                    <span>{formError}</span>
                  </p>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 bg-gray-50/80 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-950/50">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setDialog(null)}
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  ยกเลิก
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${
                    isEditMode
                      ? "bg-linear-to-r from-indigo-600 via-violet-600 to-purple-600 shadow-indigo-500/25 hover:from-indigo-700 hover:via-violet-700 hover:to-purple-700"
                      : "bg-linear-to-r from-blue-600 via-indigo-600 to-cyan-600 shadow-blue-500/25 hover:from-blue-700 hover:via-indigo-700 hover:to-cyan-700"
                  }`}
                >
                  {isSaving ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      <span>กำลังบันทึก...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      <span>
                        {isEditMode ? "บันทึกการแก้ไข" : "บันทึกข้อมูล"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================
          DELETE CONFIRMATION MODAL (Rose -> Crimson Gradient)
      ====================================================== */}
      {deleteTarget && canManage && (
        <div
          className="fixed inset-0 z-[1400] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm transition-opacity"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDeleting) {
              setDeleteTarget(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="position-type-delete-title"
            className="my-auto w-full max-w-md overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
          >
            {/* Top Danger Gradient Accent Bar */}
            <div className="h-1.5 w-full bg-linear-to-r from-rose-500 via-red-500 to-orange-500" />

            {/* Modal Header */}
            <div className="border-b border-gray-100 bg-linear-to-r from-rose-50/80 via-red-50/40 to-transparent px-6 py-5 dark:border-gray-800 dark:from-rose-500/10 dark:via-red-500/5 dark:to-transparent">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-rose-600 to-red-600 text-white shadow-md shadow-rose-500/25">
                    <AlertTriangle size={22} />
                  </div>

                  <div>
                    <h3
                      id="position-type-delete-title"
                      className="text-lg font-bold tracking-tight text-gray-900 dark:text-white"
                    >
                      ยืนยันการลบประเภทตำแหน่ง
                    </h3>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      กรุณาตรวจสอบรายการก่อนดำเนินการลบ
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  aria-label="ปิดหน้าต่าง"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200/80 bg-white/80 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="space-y-4 p-6">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                คุณต้องการลบประเภทตำแหน่งรายการนี้ออกจากระบบใช่หรือไม่?
              </p>

              {/* Target Item Card */}
              <div className="rounded-2xl border border-rose-200/70 bg-linear-to-r from-rose-50/60 via-white to-orange-50/40 p-4 dark:border-rose-500/20 dark:from-rose-500/10 dark:via-gray-950 dark:to-orange-500/5">
                <p className="text-base font-bold wrap-break-word text-gray-900 dark:text-white">
                  {deleteTarget.ps_name_type}
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold text-gray-500 shadow-2xs dark:bg-gray-900 dark:text-gray-400">
                  <Hash size={12} />
                  <span>รหัส {deleteTarget.ps_type_id}</span>
                </div>
              </div>

              {/* Warning Note */}
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 dark:border-amber-500/20 dark:bg-amber-500/10">
                <ShieldAlert
                  size={16}
                  className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                />
                <p className="text-xs leading-5 text-amber-800 dark:text-amber-200">
                  หากประเภทตำแหน่งนี้ถูกผูกไว้กับข้อมูลบุคลากรในระบบแล้ว
                  ระบบจะปฏิเสธการลบเพื่อป้องกันข้อมูลอ้างอิงเสียหาย
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 bg-gray-50/80 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-950/50">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                ยกเลิก
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void confirmDelete()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-rose-600 via-red-600 to-orange-600 px-5 text-sm font-semibold text-white shadow-md shadow-rose-500/25 transition hover:-translate-y-0.5 hover:from-rose-700 hover:via-red-700 hover:to-orange-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {isDeleting ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    <span>กำลังลบข้อมูล...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={17} />
                    <span>ยืนยันการลบ</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
