"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { FileText, Printer, X } from "lucide-react";

import { BASE_PATH } from "@/lib/api";
import type { GroupAttendanceSummary } from "@/lib/attendance-query";
import {
  formatThaiFullDate,
  formatThaiShortDate,
  formatWorkTime,
  type WorkAttendanceRow,
} from "@/types/attendanceType";

interface WorkGroupPrintModalProps {
  isOpen: boolean;
  departmentName: string;
  records: WorkAttendanceRow[];
  summary: GroupAttendanceSummary;
  startDate: string;
  endDate: string;
  preparedBy?: string;
  logoUrl?: string;
  onClose: () => void;
}

function HospitalPrintLogo({ src }: { src: string }) {
  const [imgError, setImgError] = useState(false);

  if (!imgError) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt="ตราโรงพยาบาลยางตลาด"
        onError={() => setImgError(true)}
        className="h-16 w-16 shrink-0 object-contain"
      />
    );
  }

  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-slate-700 text-xs font-extrabold text-slate-800">
      YTH
    </div>
  );
}

export default function WorkGroupPrintModal({
  isOpen,
  departmentName,
  records,
  summary,
  startDate,
  endDate,
  preparedBy,
  logoUrl = `${BASE_PATH}/images/lghos.png`,
  onClose,
}: WorkGroupPrintModalProps) {
  const [printedAt, setPrintedAt] = useState<string>(() =>
    new Date().toLocaleString("th-TH", {
      dateStyle: "long",
      timeStyle: "short",
    }),
  );

  if (!isOpen || typeof document === "undefined") return null;

  const handlePrint = () => {
    setPrintedAt(
      new Date().toLocaleString("th-TH", {
        dateStyle: "long",
        timeStyle: "short",
      }),
    );
    window.requestAnimationFrame(() => {
      window.print();
    });
  };

  return createPortal(
    <>
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm 14mm;
          }
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body > *:not(#work-group-print-root) {
            display: none !important;
          }
          #work-group-print-root {
            position: static !important;
            inset: auto !important;
            background: #ffffff !important;
            padding: 0 !important;
            display: block !important;
          }
          #work-group-modal-box {
            max-width: 100% !important;
            max-height: none !important;
            width: 100% !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
          }
          #work-group-scroll {
            overflow: visible !important;
            max-height: none !important;
            background: #ffffff !important;
            padding: 0 !important;
          }
          #work-group-paper {
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div
        id="work-group-print-root"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[100000] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-5"
      >
        <div
          id="work-group-modal-box"
          role="dialog"
          aria-modal="true"
          aria-label="ตัวอย่างพิมพ์รายงานการลงเวลาปฏิบัติงานตามแผนก"
          className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Top Bar (ซ่อนตอนพิมพ์) */}
          <div className="no-print flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-linear-to-r from-blue-50 via-indigo-50/70 to-teal-50/70 px-5 py-3.5 sm:px-6 dark:border-slate-800 dark:from-slate-800 dark:to-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 via-indigo-600 to-teal-500 text-white shadow-sm">
                <FileText size={20} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                  ตัวอย่างพิมพ์รายงานการลงเวลาเจ้าหน้าที่ • {departmentName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ช่วงวันที่ {formatThaiFullDate(startDate)} ถึง{" "}
                  {formatThaiFullDate(endDate)} ({records.length} รายการ)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 px-4 text-xs font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110"
              >
                <Printer size={16} />
                <span>สั่งพิมพ์เอกสาร (A4)</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่าง"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Paper Preview Area */}
          <div
            id="work-group-scroll"
            className="min-h-0 flex-1 overflow-y-auto bg-slate-100/90 p-4 sm:p-8 dark:bg-slate-950"
          >
            <div
              id="work-group-paper"
              className="mx-auto w-full max-w-[210mm] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-lg sm:p-10"
            >
              {/* หัวรายงานพร้อมโลโก้ lghos.png */}
              <div className="flex items-center gap-4 border-b-2 border-slate-800 pb-4">
                <HospitalPrintLogo src={logoUrl} />

                <div className="min-w-0 flex-1">
                  <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                    รายงานการลงเวลาปฏิบัติงานเจ้าหน้าที่ประจำหน่วยงาน
                  </h1>
                  <p className="mt-0.5 text-sm font-bold text-slate-700">
                    โรงพยาบาลยางตลาด จังหวัดกาฬสินธุ์
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    ช่วงวันที่ {formatThaiFullDate(startDate)} ถึง{" "}
                    {formatThaiFullDate(endDate)}
                  </p>
                </div>
              </div>

              {/* ข้อมูลหน่วยงาน & สรุปยอด */}
              <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-slate-300 bg-slate-50/70 p-3.5 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-bold text-slate-600">
                    หน่วยงาน / แผนก :{" "}
                  </span>
                  <span className="font-extrabold text-slate-900">
                    {departmentName || "-"}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-600">
                    จำนวนเจ้าหน้าที่ที่ลงเวลา :{" "}
                  </span>
                  <span className="font-extrabold text-slate-900">
                    {summary.uniqueStaffCount.toLocaleString("th-TH")} คน (รวม{" "}
                    {summary.totalRecords.toLocaleString("th-TH")} รายการ)
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="font-bold text-slate-600">
                    สรุปแยกตามเวรปฏิบัติงาน :{" "}
                  </span>
                  <span className="font-semibold text-slate-900">
                    เวรเช้า {summary.morningCount} ครั้ง • เวรบ่าย{" "}
                    {summary.afternoonCount} ครั้ง • เวรดึก {summary.nightCount}{" "}
                    ครั้ง
                  </span>
                </div>
              </div>

              {/* ตารางสำหรับสั่งพิมพ์ */}
              <table className="mt-4 w-full border-collapse border border-slate-500 text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-900">
                    <th
                      rowSpan={2}
                      className="w-11 border border-slate-500 px-1.5 py-2 text-center font-bold"
                    >
                      ลำดับ
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-slate-500 px-2.5 py-2 text-left font-bold"
                    >
                      ชื่อ-สกุล
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-slate-500 px-2.5 py-2 text-left font-bold"
                    >
                      ตำแหน่ง / แผนก
                    </th>
                    <th
                      rowSpan={2}
                      className="w-26 border border-slate-500 px-2 py-2 text-center font-bold"
                    >
                      วันที่
                    </th>
                    <th
                      colSpan={3}
                      className="border border-slate-500 px-2 py-1 text-center font-bold"
                    >
                      เวลาเข้างาน
                    </th>
                    <th
                      rowSpan={2}
                      className="w-20 border border-slate-500 px-1.5 py-2 text-center font-bold"
                    >
                      เวลาออก
                    </th>
                  </tr>
                  <tr className="bg-slate-50 text-[11px] text-slate-800">
                    <th className="w-18 border border-slate-500 px-1.5 py-1 text-center font-bold">
                      เช้า
                    </th>
                    <th className="w-18 border border-slate-500 px-1.5 py-1 text-center font-bold">
                      บ่าย
                    </th>
                    <th className="w-18 border border-slate-500 px-1.5 py-1 text-center font-bold">
                      ดึก
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {records.map((row, idx) => {
                    const mIn = formatWorkTime(row.morning_in);
                    const aIn = formatWorkTime(row.afternoon_in);
                    const nIn = formatWorkTime(row.night_in);
                    const tOut = formatWorkTime(row.time_out);

                    return (
                      <tr
                        key={`${row.att_date}-${row.ac_id}-${idx}`}
                        className="even:bg-slate-50/40"
                      >
                        <td className="font-mono border border-slate-500 px-1.5 py-1.5 text-center">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-500 px-2.5 py-1.5 font-semibold">
                          {row.full_name}
                        </td>
                        <td className="border border-slate-500 px-2.5 py-1.5">
                          <div className="font-semibold text-slate-900">
                            {row.ps_name || "-"}
                          </div>
                          {row.dep_name && (
                            <div className="text-[11px] text-slate-600">
                              {row.dep_name}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-500 px-2 py-1.5 text-center whitespace-nowrap">
                          {formatThaiShortDate(row.att_date)}
                        </td>
                        <td className="font-mono border border-slate-500 px-1.5 py-1.5 text-center font-bold whitespace-nowrap">
                          {mIn !== "-" ? mIn : "-"}
                        </td>
                        <td className="font-mono border border-slate-500 px-1.5 py-1.5 text-center font-bold whitespace-nowrap">
                          {aIn !== "-" ? aIn : "-"}
                        </td>
                        <td className="font-mono border border-slate-500 px-1.5 py-1.5 text-center font-bold whitespace-nowrap">
                          {nIn !== "-" ? nIn : "-"}
                        </td>
                        <td className="font-mono border border-slate-500 px-1.5 py-1.5 text-center font-bold whitespace-nowrap">
                          {tOut !== "-" ? tOut : "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* ท้ายกระดาษและช่องลงนามหัวหน้าแผนก / ผู้จัดทำ */}
              <div className="mt-8 grid grid-cols-1 gap-8 text-xs text-slate-700 sm:grid-cols-2">
                <div className="text-center">
                  <p>
                    ลงชื่อ
                    ......................................................
                    ผู้จัดทำรายงาน
                  </p>
                  <p className="mt-1">
                    (
                    {preparedBy ||
                      "...................................................."}
                    )
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    เจ้าหน้าที่ผู้ตรวจสอบข้อมูล
                  </p>
                </div>

                <div className="text-center">
                  <p>
                    ลงชื่อ
                    ......................................................
                    หัวหน้าแผนก / ฝ่าย
                  </p>
                  <p className="mt-1">
                    (....................................................)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    หัวหน้า{departmentName || "หน่วยงาน"}
                  </p>
                </div>
              </div>

              <p className="mt-6 text-[11px] text-slate-400">
                พิมพ์จากระบบสารสนเทศบุคลากร โรงพยาบาลยางตลาด เมื่อ {printedAt}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
