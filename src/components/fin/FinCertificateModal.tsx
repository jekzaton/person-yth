"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";

import { BASE_PATH } from "@/lib/api";
import {
  formatIssuedThaiDateTime,
  formatMoney,
  type CertificateDocumentData,
} from "./finUtils";

interface FinCertificateModalProps {
  data: CertificateDocumentData | null;
  logoUrl?: string;
  watermarkUrl?: string;
  signatureUrl?: string;
  signerName?: string;
  signerTitle?: string;
  onClose: () => void;
}

export default function FinCertificateModal({
  data,
  logoUrl = `${BASE_PATH}/images/lghos.png`,
  watermarkUrl = `${BASE_PATH}/images/logo-hos-watermark-png.png`,
  signatureUrl = `${BASE_PATH}/images/lc.png`,
  signerName = "(นางสาวภิญญาพัชญ์ ศรีแก้วทุม)",
  signerTitle = "นักวิชาการเงินและบัญชีปฏิบัติการ",
  onClose,
}: FinCertificateModalProps) {
  const [issuedAt, setIssuedAt] = useState("");
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const markImageFailed = (src: string) => {
    setFailedUrls((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  useEffect(() => {
    if (!data) return;

    const rafId = window.requestAnimationFrame(() => {
      setIssuedAt(formatIssuedThaiDateTime(new Date()));
    });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [data, onClose]);

  if (!data || typeof document === "undefined") return null;

  const showLogo = Boolean(logoUrl) && !failedUrls[logoUrl];
  const showWatermark = Boolean(watermarkUrl) && !failedUrls[watermarkUrl];
  const showSignature = Boolean(signatureUrl) && !failedUrls[signatureUrl];

  const handlePrint = () => {
    setIssuedAt(formatIssuedThaiDateTime(new Date()));
    window.requestAnimationFrame(() => {
      window.print();
    });
  };

  return createPortal(
    <>
      <style>{`
        @media print {
          /* ซ่อนหัวกระดาษและท้ายกระดาษเริ่มต้นของเบราว์เซอร์ (วันที่, URL, เลขหน้า) */
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body > *:not(#fin-cert-print-root) {
            display: none !important;
          }
          #fin-cert-print-root {
            position: static !important;
            inset: auto !important;
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
            display: block !important;
          }
          #fin-cert-modal-box {
            max-width: 100% !important;
            max-height: none !important;
            width: 100% !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
          }
          #fin-cert-scroll-area {
            overflow: visible !important;
            max-height: none !important;
            background: #ffffff !important;
            padding: 0 !important;
          }
          #fin-cert-paper {
            box-shadow: none !important;
            border: none !important;
            padding: 14mm 15mm !important;
            width: 100% !important;
            max-width: 100% !important;
          }
          #fin-cert-meta-grid,
          #fin-cert-ledger-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div
        id="fin-cert-print-root"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/75 p-2.5 backdrop-blur-sm sm:p-5"
      >
        <div
          id="fin-cert-modal-box"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fin-cert-dialog-title"
          className="flex max-h-[95dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Top Multi-stop Gradient Accent Line */}
          <div className="no-print h-1.5 w-full shrink-0 bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

          {/* Top Action Bar (Screen Only) */}
          <div className="no-print flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-linear-to-r from-blue-50 via-indigo-50/70 to-teal-50/70 px-5 py-3.5 sm:px-6 dark:border-slate-800 dark:from-slate-900 dark:via-blue-950/30 dark:to-teal-950/20">
            <div className="min-w-0">
              <h2
                id="fin-cert-dialog-title"
                className="truncate text-sm font-extrabold text-slate-900 sm:text-base dark:text-white"
              >
                {data.title} • ประจำเดือน {data.monthLabel}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                ตรวจสอบความถูกต้องของรายการรับ-หัก ก่อนกดสั่งพิมพ์เอกสาร A4
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex h-9.5 items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 via-indigo-600 to-teal-600 px-4 text-xs font-bold text-white shadow-sm shadow-blue-500/20 transition hover:brightness-110"
              >
                <Printer size={15} />
                <span>สั่งพิมพ์เอกสาร</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่าง"
                className="flex h-9.5 w-9.5 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Scrollable Paper Preview Area */}
          <div
            id="fin-cert-scroll-area"
            className="scrollbar-thin min-h-0 flex-1 overflow-y-auto bg-slate-200/75 p-3 sm:p-6 dark:bg-slate-950"
          >
            {/* ====================================================
                A4 OFFICIAL CERTIFICATE PAPER
            ==================================================== */}
            <article
              id="fin-cert-paper"
              className="relative mx-auto w-full max-w-[794px] rounded-xl bg-white px-6 py-7 text-slate-900 shadow-lg sm:px-10 sm:py-9 print:rounded-none"
            >
              {/* 1. HEADER: โลโก้โรงพยาบาล (lghos.png) + ชื่อเอกสาร */}
              <header className="flex items-center gap-4 border-b border-slate-400 pb-4">
                {showLogo && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={logoUrl}
                    alt="โลโก้โรงพยาบาลยางตลาด"
                    onError={() => markImageFailed(logoUrl)}
                    className="h-16 w-16 shrink-0 object-contain"
                  />
                )}
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    {data.title}
                  </h1>
                  <p className="mt-0.5 text-base font-semibold text-slate-800 sm:text-lg">
                    {data.hospitalName}
                  </p>
                </div>
              </header>

              {/* 2. METADATA BLOCK */}
              <section
                id="fin-cert-meta-grid"
                className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 text-[14px] sm:grid-cols-2"
              >
                {/* คอลัมน์ซ้าย */}
                <div className="space-y-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      โอนเงินเข้าวันที่ :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {data.payDateLabel}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      ชื่อ-สกุล :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {data.fullName}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      ตำแหน่ง :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {data.positionName}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      หน่วยงาน :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {data.departmentName}
                    </span>
                  </div>
                </div>

                {/* คอลัมน์ขวา */}
                <div className="space-y-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      ประจำเดือน :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {data.monthLabel}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      ชื่อธนาคาร :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {data.bankLabel}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      เลขที่บัญชี :
                    </span>
                    <span className="min-w-36 border-b border-dotted border-slate-400 px-1 font-mono text-slate-800">
                      {data.accountNumber || "-"}
                    </span>
                  </div>
                </div>
              </section>

              {/* 3. LEDGER TABLES + WATERMARK BACKGROUND (logo-hos-watermark-png.png) */}
              <section className="relative mt-5">
                {showWatermark && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-4 z-0 flex justify-center select-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={watermarkUrl}
                      alt=""
                      onError={() => markImageFailed(watermarkUrl)}
                      className="h-[340px] w-[340px] object-contain opacity-20"
                    />
                  </div>
                )}

                <div
                  id="fin-cert-ledger-grid"
                  className="relative z-10 grid grid-cols-1 items-start gap-2.5 sm:grid-cols-2"
                >
                  {/* ตารางซ้าย: รายการรับ */}
                  <table className="w-full border-collapse border border-slate-800 bg-transparent text-[13.5px]">
                    <thead>
                      <tr>
                        <th
                          rowSpan={2}
                          className="w-12 border border-slate-800 px-1.5 py-1.5 text-center font-bold text-slate-900"
                        >
                          ลำดับ
                        </th>
                        <th
                          colSpan={2}
                          className="border border-slate-800 px-2 py-1 text-center font-bold text-slate-900"
                        >
                          รายการรับ
                        </th>
                      </tr>
                      <tr>
                        <th className="border border-slate-800 px-2 py-1 text-center font-bold text-slate-900">
                          รายการ
                        </th>
                        <th className="w-28 border border-slate-800 px-2 py-1 text-center font-bold text-slate-900">
                          จำนวนเงิน
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {data.incomeRows.map((row) => (
                        <tr key={row.no}>
                          <td className="border border-slate-800 px-1.5 py-1.5 text-center text-slate-900">
                            {row.no}
                          </td>
                          <td className="border border-slate-800 px-2.5 py-1.5 text-slate-900">
                            {row.label}
                          </td>
                          <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono text-slate-900 tabular-nums">
                            {formatMoney(row.amount)}
                          </td>
                        </tr>
                      ))}

                      <tr>
                        <td
                          colSpan={2}
                          className="border border-slate-800 px-3 py-1.5 text-right font-bold text-slate-900"
                        >
                          รวมรับ
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatMoney(data.totalIncome)}
                        </td>
                      </tr>

                      <tr>
                        <td
                          colSpan={2}
                          className="border border-slate-800 px-3 py-1.5 text-right font-bold text-slate-900"
                        >
                          รับสุทธิ
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {formatMoney(data.netIncome)}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* ตารางขวา: รายการหัก */}
                  <table className="w-full border-collapse border border-slate-800 bg-transparent text-[13.5px]">
                    <thead>
                      <tr>
                        <th
                          rowSpan={2}
                          className="w-12 border border-slate-800 px-1.5 py-1.5 text-center font-bold text-slate-900"
                        >
                          ลำดับ
                        </th>
                        <th
                          colSpan={2}
                          className="border border-slate-800 px-2 py-1 text-center font-bold text-slate-900"
                        >
                          รายการหัก
                        </th>
                      </tr>
                      <tr>
                        <th className="border border-slate-800 px-2 py-1 text-center font-bold text-slate-900">
                          รายการ
                        </th>
                        <th className="w-28 border border-slate-800 px-2 py-1 text-center font-bold text-slate-900">
                          จำนวนเงิน
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {data.deductionRows.map((row) => (
                        <tr key={row.no}>
                          <td className="border border-slate-800 px-1.5 py-1.5 text-center text-slate-900">
                            {row.no}
                          </td>
                          <td className="border border-slate-800 px-2.5 py-1.5 text-slate-900">
                            {row.label}
                          </td>
                          <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono text-slate-900 tabular-nums">
                            {formatMoney(row.amount)}
                          </td>
                        </tr>
                      ))}

                      <tr>
                        <td
                          colSpan={2}
                          className="border border-slate-800 px-3 py-1.5 text-right font-bold text-slate-900"
                        >
                          รวมหัก
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatMoney(data.totalDeduction)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 4. SIGNATURE BLOCK (lc.png) */}
              <footer className="relative z-10 mt-10 flex flex-col items-end pr-2 text-[13.5px] text-slate-900 sm:pr-6">
                <div className="w-full max-w-[340px] text-center">
                  <div className="flex items-end justify-center gap-3">
                    <span>ลงชื่อ</span>
                    <div className="flex h-14 min-w-36 items-end justify-center">
                      {showSignature ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={signatureUrl}
                          alt="ลายเซ็นเจ้าหน้าที่การเงิน"
                          onError={() => markImageFailed(signatureUrl)}
                          className="max-h-14 object-contain"
                        />
                      ) : (
                        <span className="inline-block w-36 border-b border-dotted border-slate-500" />
                      )}
                    </div>
                  </div>

                  <p className="mt-1 font-medium text-slate-900">
                    {signerName}
                  </p>
                  <p className="mt-0.5 text-slate-800">{signerTitle}</p>
                  {issuedAt && (
                    <p className="mt-2 text-xs text-slate-800">
                      วันที่ออกหนังสือรับรอง {issuedAt}
                    </p>
                  )}
                </div>
              </footer>
            </article>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
