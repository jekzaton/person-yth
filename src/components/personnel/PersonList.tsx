"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { toast } from "react-toastify";

import { api, ApiError, BASE_PATH } from "@/lib/api";
import type {
  PersonItem,
  PersonListResponse,
  PersonPagination,
  PersonRoleFilter,
  PersonStats,
  PersonStatusFilter,
} from "@/types/personType";
import {
  DEFAULT_PERSON_PAGINATION,
  DEFAULT_PERSON_STATS,
} from "@/types/personType";

import PersonDetailModal, { getPersonFullName } from "./PersonDetailModal";
import PersonnelHeader from "./PersonnelHeader";
import PersonnelStatsPanel from "./PersonnelStatsPanel";
import PersonnelTable from "./PersonnelTable";

interface PersonListProps {
  canManage?: boolean;
}

export default function PersonList({ canManage = false }: PersonListProps) {
  const router = useRouter();
  const locale = useLocale();

  // ----------------------------------------------------
  // DATA & LOADING STATE
  // ----------------------------------------------------
  const [personnel, setPersonnel] = useState<PersonItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selected, setSelected] = useState<PersonItem | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // ----------------------------------------------------
  // SEARCH, FILTER & PAGINATION STATE
  // ----------------------------------------------------
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<PersonStatusFilter>("all");
  const [role, setRole] = useState<PersonRoleFilter>("all");
  const [psTypeId, setPsTypeId] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [pagination, setPagination] = useState<PersonPagination>(
    DEFAULT_PERSON_PAGINATION,
  );
  const [stats, setStats] = useState<PersonStats>(DEFAULT_PERSON_STATS);

  // ----------------------------------------------------
  // HANDLERS
  // ----------------------------------------------------
  const refreshPersonnel = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const onSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const onStatusChange = useCallback((value: PersonStatusFilter) => {
    setStatus(value);
    setPage(1);
  }, []);

  const onRoleChange = useCallback((value: PersonRoleFilter) => {
    setRole(value);
    setPage(1);
  }, []);

  const onSelectPsTypeId = useCallback((value: string) => {
    setPsTypeId(value);
    setPage(1);
  }, []);

  const onPageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const onPageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const handleView = useCallback((person: PersonItem) => {
    setSelected(person);
  }, []);

  const handleAddUser = useCallback(() => {
    router.push(`/${locale}/personnel/create`);
  }, [router, locale]);

  const handleEdit = useCallback(
    (person: PersonItem) => {
      if (!canManage) return;
      setSelected(null);
      router.push(`/${locale}/personnel/edit/${person.ac_id}`);
    },
    [router, canManage, locale],
  );

  const handleDelete = useCallback(
    async (person: PersonItem) => {
      if (!canManage) {
        throw new Error("คุณไม่มีสิทธิ์ลบข้อมูลบุคลากร");
      }

      try {
        await api.delete(`/auth/person/${person.ac_id}`);

        toast.success(`ลบบุคลากร ${getPersonFullName(person)} สำเร็จ`);
        setSelected(null);
        refreshPersonnel();
      } catch (error) {
        if (error instanceof ApiError) {
          if (error.status === 401) {
            throw new Error("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่");
          }
          if (error.status === 403) {
            throw new Error("คุณไม่มีสิทธิ์ลบข้อมูลบุคลากร");
          }
          throw new Error(error.message);
        }

        throw new Error(
          error instanceof Error
            ? error.message
            : "ไม่สามารถลบข้อมูลบุคลากรได้",
        );
      }
    },
    [canManage, refreshPersonnel],
  );

  // ----------------------------------------------------
  // DEBOUNCE SEARCH
  // ----------------------------------------------------
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => window.clearTimeout(timer);
  }, [search]);

  // ----------------------------------------------------
  // FETCH PERSONNEL
  // ----------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    async function fetchPersonnel() {
      setIsLoading(true);

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(pageSize),
          search: debouncedSearch,
          status,
          role,
          ps_type_id: psTypeId,
        });

        const response = await api.get<PersonItem[]>(
          `/auth/person?${params.toString()}`,
        );
        const result = response as typeof response &
          Pick<PersonListResponse, "pagination" | "stats">;

        if (cancelled) return;

        setPersonnel(result.data ?? []);
        setPagination(result.pagination ?? DEFAULT_PERSON_PAGINATION);
        setStats(result.stats ?? DEFAULT_PERSON_STATS);
      } catch (error) {
        if (cancelled) return;

        console.error("FETCH PERSONNEL ERROR:", error);
        setPersonnel([]);
        setPagination(DEFAULT_PERSON_PAGINATION);
        setStats(DEFAULT_PERSON_STATS);

        if (error instanceof ApiError) {
          if (error.status === 401) {
            toast.error("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่");
            window.location.replace(
              new URL(`${BASE_PATH}/`, window.location.origin).toString(),
            );
            return;
          }

          toast.error(error.message);
        } else {
          toast.error("ไม่สามารถโหลดข้อมูลบุคลากรได้");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchPersonnel();

    return () => {
      cancelled = true;
    };
  }, [page, pageSize, debouncedSearch, status, role, psTypeId, refreshKey]);

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 pb-10">
      <PersonnelHeader
        isLoading={isLoading}
        stats={stats}
        onRefresh={refreshPersonnel}
        onAddUser={handleAddUser}
      />

      <PersonnelStatsPanel
        stats={stats}
        isLoading={isLoading}
        selectedPsTypeId={psTypeId}
        onSelectPsTypeId={onSelectPsTypeId}
      />

      <PersonnelTable
        personnel={personnel}
        isLoading={isLoading}
        search={search}
        status={status}
        role={role}
        page={page}
        pageSize={pageSize}
        pagination={pagination}
        onSearchChange={onSearchChange}
        onStatusChange={onStatusChange}
        onRoleChange={onRoleChange}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
        canManage={canManage}
      />

      <PersonDetailModal
        person={selected}
        canManage={canManage}
        onClose={() => setSelected(null)}
        onEdit={handleEdit}
      />
    </div>
  );
}
