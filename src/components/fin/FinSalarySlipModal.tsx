"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";

import { BASE_PATH } from "@/lib/api";
import {
  buildOtCertificateData,
  buildSalaryCertificateData,
  formatIssuedThaiDateTime,
  formatMoney,
  type CertificateDocumentData,
  type FinOtRecord,
  type FinOtSlipRecord,
  type FinSalaryRecord,
} from "./finUtils";

export type { FinOtRecord, FinOtSlipRecord, FinSalaryRecord };

interface FinSalarySlipModalProps {
  slip?: FinSalaryRecord | null;
  ot?: FinOtSlipRecord | null;
  fullName: string;
  positionName?: string;
  departmentName: string;
  accountNumber: string;
  fallbackBankName?: string | null;
  logoUrl?: string;
  watermarkUrl?: string;
  signatureUrl?: string;
  signerName?: string;
  signerTitle?: string;
  onClose: () => void;
}

export default function FinSalarySlipModal({
  slip = null,
  ot = null,
  fullName,
  positionName = "-",
  departmentName,
  accountNumber,
  fallbackBankName,
  logoUrl = `${BASE_PATH}/images/lghos.png`,
  watermarkUrl = `${BASE_PATH}/images/logo-hos-watermark-png.png`,
  signatureUrl = `${BASE_PATH}/images/lc.png`,
  signerName = "(นางสาวภิญญาพัชญ์ ศรีแก้วทุม)",
  signerTitle = "นักวิชาการเงินและบัญชีปฏิบัติการ",
  onClose,
}: FinSalarySlipModalProps) {
  const [issuedAt, setIssuedAt] = useState("");
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const markImageFailed = (src: string) => {
    setFailedUrls((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const isOpen = Boolean(slip || ot);

  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen, onClose]);

  const cert = useMemo<CertificateDocumentData | null>(() => {
    if (slip) {
      return buildSalaryCertificateData(slip, {
        fullName,
        positionName,
        departmentName,
        accountNumber,
        fallbackBankName,
      });
    }
    if (ot) {
      return buildOtCertificateData(ot, {
        fullName,
        departmentName,
        accountNumber,
        fallbackBankName,
      });
    }
    return null;
  }, [
    slip,
    ot,
    fullName,
    positionName,
    departmentName,
    accountNumber,
    fallbackBankName,
  ]);

  if (!cert || typeof document === "undefined") return null;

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
            border-radius: 0 !important;
            padding: 12mm 15mm !important;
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
          <div className="no-print h-1.5 w-full shrink-0 bg-linear-to-r from-indigo-600 via-blue-500 to-teal-500" />

          {/* Top Bar (Screen Only) */}
          <div className="no-print flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-linear-to-r from-indigo-50 via-blue-50/70 to-teal-50/70 px-5 py-3.5 sm:px-6 dark:border-slate-800 dark:from-slate-900 dark:via-indigo-950/30 dark:to-teal-950/20">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="fin-cert-dialog-title"
                  className="truncate text-sm font-extrabold text-slate-900 sm:text-base dark:text-white"
                >
                  {cert.title} • ประจำเดือน {cert.monthLabel}
                </h2>
                <span className="rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-blue-300">
                  {cert.badgeLabel}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                ตรวจสอบความถูกต้องของรายการรับ-หัก ก่อนกดสั่งพิมพ์เอกสาร A4
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex h-9.5 items-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 via-blue-600 to-teal-600 px-4 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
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
              className="relative mx-auto w-full max-w-[794px] rounded-xl bg-white px-6 py-6 text-slate-900 shadow-lg sm:px-10 sm:py-8 print:rounded-none"
            >
              {/* 1. HEADER: โลโก้โรงพยาบาล (lghos.png) + ชื่อเอกสาร + ชื่อโรงพยาบาล */}
              <header className="flex items-center gap-4 border-b border-slate-400 pb-3.5">
                {showLogo && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={logoUrl}
                    alt="ตราโรงพยาบาลยางตลาด"
                    onError={() => markImageFailed(logoUrl)}
                    className="h-16 w-16 shrink-0 object-contain"
                  />
                )}
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-[22px]">
                    {cert.title}
                  </h1>
                  <p className="mt-0.5 text-base font-semibold text-slate-800">
                    {cert.hospitalName}
                  </p>
                </div>
              </header>

              {/* 2. METADATA BLOCK */}
              <section
                id="fin-cert-meta-grid"
                className="mt-3.5 grid grid-cols-1 gap-x-8 gap-y-2 text-[14px] sm:grid-cols-2"
              >
                {/* ซ้าย */}
                <div className="space-y-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      โอนเงินเข้าวันที่ :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {cert.payDateLabel}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      ชื่อ-สกุล :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {cert.fullName}
                    </span>
                  </div>

                  {cert.positionName && (
                    <div className="flex items-baseline gap-1.5">
                      <span className="shrink-0 font-bold text-slate-900">
                        ตำแหน่ง :
                      </span>
                      <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                        {cert.positionName}
                      </span>
                    </div>
                  )}

                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      หน่วยงาน :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {cert.departmentName}
                    </span>
                  </div>
                </div>

                {/* ขวา */}
                <div className="space-y-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      ประจำเดือน :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {cert.monthLabel}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      ชื่อธนาคาร :
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1 text-slate-800">
                      {cert.bankLabel}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="shrink-0 font-bold text-slate-900">
                      เลขที่บัญชี :
                    </span>
                    <span className="min-w-36 border-b border-dotted border-slate-400 px-1 font-mono text-slate-800">
                      {cert.accountNumber}
                    </span>
                  </div>
                </div>
              </section>

              {/* 3. LEDGER TABLES + WATERMARK BACKGROUND (logo-hos-watermark-png.png) */}
              <div className="relative mt-4">
                {showWatermark && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-6 z-0 flex justify-center select-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={watermarkUrl}
                      alt=""
                      onError={() => markImageFailed(watermarkUrl)}
                      className="h-[370px] w-[370px] object-contain opacity-20"
                    />
                  </div>
                )}

                <section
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
                      {cert.incomeRows.map((row, idx) => (
                        <tr key={`${row.no}-${row.label}-${idx}`}>
                          <td className="border border-slate-800 px-1.5 py-1.5 text-center text-slate-900">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-800 px-2.5 py-1.5 text-slate-900">
                            {row.label}
                          </td>
                          <td className="border border-slate-800 px-2.5 py-1.5 text-left font-mono text-slate-900 tabular-nums">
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
                        <td className="border border-slate-800 px-2.5 py-1.5 text-left font-mono font-semibold text-slate-900 tabular-nums">
                          {formatMoney(cert.totalIncome)}
                        </td>
                      </tr>

                      <tr>
                        <td
                          colSpan={2}
                          className="border border-slate-800 px-3 py-1.5 text-right font-bold text-slate-900"
                        >
                          รับสุทธิ
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1.5 text-left font-mono font-bold text-slate-900 tabular-nums">
                          {formatMoney(cert.netIncome)}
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
                      {cert.deductionRows.map((row, idx) => (
                        <tr key={`${row.no}-${row.label}-${idx}`}>
                          <td className="border border-slate-800 px-1.5 py-1.5 text-center text-slate-900">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-800 px-2.5 py-1.5 text-slate-900">
                            {row.label}
                          </td>
                          <td className="border border-slate-800 px-2.5 py-1.5 text-left font-mono text-slate-900 tabular-nums">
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
                        <td className="border border-slate-800 px-2.5 py-1.5 text-left font-mono font-semibold text-slate-900 tabular-nums">
                          {formatMoney(cert.totalDeduction)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </section>

                {/* 4. SIGNATURE BLOCK (lc.png) */}
                <footer className="relative z-10 mt-9 flex flex-col items-end pr-2 text-[13.5px] text-slate-900 sm:pr-6">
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
                      <p className="mt-1.5 text-xs text-slate-800">
                        วันที่ออกหนังสือรับรอง {issuedAt}
                      </p>
                    )}
                  </div>
                </footer>
              </div>
            </article>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
