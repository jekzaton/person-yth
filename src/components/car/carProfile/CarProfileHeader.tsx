"use client";

import { CarFront, Plus, RefreshCw, ShieldCheck } from "lucide-react";

interface CarProfileHeaderProps {
  totalCars: number;
  ownerName?: string;
  loading: boolean;
  onAdd: () => void;
  onRefresh: () => void;
}

export default function CarProfileHeader({
  totalCars,
  ownerName,
  loading,
  onAdd,
  onRefresh,
}: CarProfileHeaderProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-blue-200/80 bg-linear-to-r from-blue-700 via-indigo-600 to-teal-500 p-6 text-white shadow-theme-sm sm:p-7">
      {/* Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-white/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-emerald-300/20 blur-3xl"
      />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-lg backdrop-blur-md">
            <CarFront size={26} strokeWidth={1.9} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                ยานพาหนะของฉัน
              </h1>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-0.5 text-xs font-bold backdrop-blur-md">
                <ShieldCheck size={13} className="text-cyan-200" />
                <span>{totalCars.toLocaleString("th-TH")} คัน</span>
              </span>
            </div>

            <p className="mt-1 text-xs leading-relaxed text-blue-100 sm:text-sm">
              {ownerName
                ? `รายการทะเบียนรถยนต์และรถจักรยานยนต์ในความดูแลของ ${ownerName}`
                : "จัดการข้อมูลทะเบียนรถยนต์และรถจักรยานยนต์ส่วนตัว สำหรับขอรับสติกเกอร์เข้า-ออกโรงพยาบาลยางตลาด"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            title="รีเฟรชข้อมูล"
            aria-label="รีเฟรชข้อมูลยานพาหนะ"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onAdd}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-xs font-extrabold text-blue-700 shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-blue-50 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            <Plus size={18} strokeWidth={2.4} />
            <span>ลงทะเบียนรถของฉัน</span>
          </button>
        </div>
      </div>
    </section>
  );
}
