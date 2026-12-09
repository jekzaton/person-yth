"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

import { api, ApiError } from "@/lib/api";
import type { PositionItem } from "@/types/positionType";

import PositionHeader from "./PositionHeader";
import PositionTable from "./PositionTable";
import PositionEditDialog from "./PositionEditDialog";
import PositionDeleteDialog from "./PositionDeleteDialog";
import PositionCreateDialog from "./PositionCreateDialog";

const POSITION_ENDPOINT = "/auth/person/position";

export default function PositionList() {
  const [positions, setPositions] = useState<PositionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [filteredCount, setFilteredCount] = useState(0);
  const [editingPosition, setEditingPosition] = useState<PositionItem | null>(
    null,
  );
  const [deletingPosition, setDeletingPosition] = useState<PositionItem | null>(
    null,
  );
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // ====================================================
  // TRIGGER REFRESH
  // ====================================================

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  // ====================================================
  // FETCH POSITIONS (Safe AbortController Lifecycle)
  // ====================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadPositions() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await api.get<PositionItem[]>(POSITION_ENDPOINT, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (controller.signal.aborted) return;

        if (!Array.isArray(result.data)) {
          throw new Error("รูปแบบข้อมูลตำแหน่งไม่ถูกต้อง");
        }

        setPositions(result.data);
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        if (err instanceof ApiError) {
          switch (err.status) {
            case 401:
              setError("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง");
              break;
            case 403:
              setError("คุณไม่มีสิทธิ์เข้าถึงข้อมูลตำแหน่งบุคลากร");
              break;
            default:
              setError(err.message);
          }
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "เกิดข้อผิดพลาดในการโหลดข้อมูลตำแหน่ง",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadPositions();

    return () => {
      controller.abort();
    };
  }, [refreshKey]);

  // ====================================================
  // CALLBACKS
  // ====================================================

  const handleFilteredCountChange = useCallback((count: number) => {
    setFilteredCount(count);
  }, []);

  const handleEdit = useCallback((position: PositionItem) => {
    setEditingPosition(position);
  }, []);

  const handleDelete = useCallback((position: PositionItem) => {
    setDeletingPosition(position);
  }, []);

  const handleOpenCreate = useCallback(() => {
    setIsCreateOpen(true);
  }, []);

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div className="relative space-y-6 pb-8">
      {/* Ambient Top Gradient Decoration */}
      <div className="pointer-events-none absolute inset-x-0 -top-4 -z-10 h-44 rounded-3xl bg-linear-to-r from-indigo-500/8 via-blue-500/6 to-cyan-500/8 blur-2xl dark:from-indigo-500/12 dark:via-blue-500/8 dark:to-cyan-500/12" />

      {/* HEADER + STATS */}
      <PositionHeader
        totalPositions={positions.length}
        filteredPositions={filteredCount}
        isLoading={isLoading}
        hasError={Boolean(error)}
        onRefresh={triggerRefresh}
        onAdd={handleOpenCreate}
      />

      {/* INLINE ERROR BANNER */}
      {error && !isLoading && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200/80 bg-linear-to-r from-rose-50 via-red-50/70 to-orange-50/50 p-4 shadow-xs sm:flex-row sm:items-center dark:border-rose-500/25 dark:from-rose-500/15 dark:via-red-500/10 dark:to-orange-500/10"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
              <AlertCircle size={19} />
            </div>
            <div>
              <p className="text-sm font-bold text-rose-800 dark:text-rose-200">
                ไม่สามารถโหลดข้อมูลตำแหน่งบุคลากรได้
              </p>
              <p className="mt-0.5 text-xs text-rose-600 dark:text-rose-300">
                {error}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={triggerRefresh}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 text-xs font-semibold text-rose-700 shadow-2xs transition hover:bg-rose-50 dark:border-rose-500/30 dark:bg-gray-900 dark:text-rose-300 dark:hover:bg-rose-500/15"
          >
            <RefreshCw size={14} />
            <span>ลองใหม่อีกครั้ง</span>
          </button>
        </div>
      )}

      {/* POSITION TABLE */}
      <PositionTable
        positions={positions}
        isLoading={isLoading}
        error={error}
        onRefresh={triggerRefresh}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onFilteredCountChange={handleFilteredCountChange}
      />

      {/* CREATE MODAL */}
      {isCreateOpen && (
        <PositionCreateDialog
          onClose={() => setIsCreateOpen(false)}
          onSuccess={triggerRefresh}
        />
      )}

      {/* EDIT MODAL */}
      {editingPosition && (
        <PositionEditDialog
          position={editingPosition}
          onClose={() => setEditingPosition(null)}
          onSuccess={triggerRefresh}
        />
      )}

      {/* DELETE MODAL */}
      {deletingPosition && (
        <PositionDeleteDialog
          position={deletingPosition}
          onClose={() => setDeletingPosition(null)}
          onSuccess={triggerRefresh}
        />
      )}
    </div>
  );
}
