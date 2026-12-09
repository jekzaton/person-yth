"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";

import { BASE_PATH } from "@/lib/api";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  NO_PROVIDER_ID: "บัญชี Health ID ของท่านยังไม่ได้ลงทะเบียน Provider ID",
  ACCOUNT_NOT_FOUND:
    "ไม่พบข้อมูลบัญชีบุคลากรในระบบโรงพยาบาล กรุณาติดต่อเจ้าหน้าที่งานเทคโนโลยีสารสนเทศ ต่อ 100",
  ACCOUNT_DISABLED:
    "บัญชีของท่านถูกระงับการใช้งาน กรุณาติดต่อเจ้าหน้าที่งานเทคโนโลยีสารสนเทศ ต่อ 100",
  INVALID_STATE: "เซสชันการเข้าสู่ระบบหมดอายุ กรุณากดเข้าสู่ระบบใหม่อีกครั้ง",
  MISSING_CODE: "ไม่ได้รับรหัสยืนยันตัวตนจาก Health ID",
  MISSING_HASH_CID: "ไม่พบข้อมูลยืนยันเลขบัตรประชาชนจากระบบ Provider ID",
  PROVIDER_AUTH_FAILED: "ไม่สามารถเข้าสู่ระบบด้วย Provider ID ได้ กรุณาลองใหม่อีกครั้ง",
};

const AUTH_STEPS = [
  {
    step: "01",
    title: "เชื่อมต่อ Provider ID",
    desc: "กดปุ่มยืนยันตัวตนมาตรฐานกระทรวงสาธารณสุข",
  },
  {
    step: "02",
    title: "ยืนยันตัวตน Health ID",
    desc: "กรอกรหัสผ่านหรือสแกนยืนยันผ่านแอปพลิเคชัน",
  },
  {
    step: "03",
    title: "เข้าใช้งานระบบบุคลากรทันที",
    desc: "ระบบตรวจสอบสิทธิ์โรงพยาบาลยางตลาดอัตโนมัติ",
  },
] as const;

export default function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isProviderLoading, setIsProviderLoading] = useState(false);

  const [authErrorBanner, setAuthErrorBanner] = useState<string | null>(() => {
    const authError = searchParams.get("auth_error");
    if (!authError) return null;
    return (
      AUTH_ERROR_MESSAGES[authError] ||
      "เกิดข้อผิดพลาดในการเข้าสู่ระบบด้วย Provider ID"
    );
  });

  useEffect(() => {
    const authError = searchParams.get("auth_error");
    if (authError) {
      const errorMessage =
        AUTH_ERROR_MESSAGES[authError] ||
        "เกิดข้อผิดพลาดในการเข้าสู่ระบบด้วย Provider ID";

      toast.error(errorMessage, { icon: <XCircle size={22} /> });
      router.replace("/");
    }
  }, [searchParams, router]);

  const handleProviderLogin = () => {
    if (isProviderLoading) return;

    try {
      setAuthErrorBanner(null);
      setIsProviderLoading(true);

      const targetUrl = new URL(
        `${BASE_PATH}/api/auth/provider`,
        window.location.origin,
      );
      window.location.assign(targetUrl.toString());
    } catch (error) {
      console.error("Provider ID login error:", error);
      toast.error("ไม่สามารถเชื่อมต่อระบบ Provider ID ได้", {
        icon: <XCircle size={22} />,
      });
      setIsProviderLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh w-full overflow-x-hidden bg-slate-50 selection:bg-emerald-500/20 selection:text-emerald-900 dark:bg-gray-950">
      {/* ======================================================
          LEFT SIDE - EXECUTIVE HEALTHCARE BRAND SHOWCASE
      ====================================================== */}
      <aside className="relative hidden overflow-hidden bg-[#060D1F] lg:flex lg:w-[48%] xl:w-[52%]">
        {/* Architectural Grid Texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage: `url("${BASE_PATH}/images/shape/grid-01.svg")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />

        {/* Multi-Layered Radial Ambient Glows */}
        <div className="pointer-events-none absolute -top-32 -left-24 h-[34rem] w-[34rem] rounded-full bg-blue-600/25 blur-[110px]" />
        <div className="pointer-events-none absolute top-1/3 right-0 h-[26rem] w-[26rem] rounded-full bg-teal-500/20 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-32 left-1/4 h-[28rem] w-[28rem] rounded-full bg-emerald-500/15 blur-[110px]" />

        {/* Subtle Vertical Hairline Divider */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-linear-to-b from-transparent via-white/15 to-transparent" />

        <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-16">
          {/* Top Organization Identity */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative flex h-13 w-13 items-center justify-center rounded-2xl border border-white/15 bg-linear-to-br from-white/15 to-white/5 shadow-xl shadow-black/20 backdrop-blur-md">
                <Stethoscope className="h-6 w-6 text-teal-300" />
                <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-[#060D1F]">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <p className="text-lg font-bold tracking-tight text-white">
                    โรงพยาบาลยางตลาด
                  </p>
                  <span className="rounded-md border border-teal-400/30 bg-teal-400/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-teal-300 uppercase">
                    YTH
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-slate-400">
                  จังหวัดกาฬสินธุ์ • สำนักงานปลัดกระทรวงสาธารณสุข
                </p>
              </div>
            </div>
          </div>

          {/* Center Focal Hero */}
          <div className="my-auto max-w-xl py-8">
            <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.06] px-4 py-1.5 text-xs font-medium text-slate-200 shadow-inner backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span>Hospital Personnel Information System</span>
            </div>

            <h1 className="text-4xl leading-[1.18] font-extrabold tracking-tight text-white xl:text-[3.25rem]">
              ระบบสารสนเทศ
              <br />
              <span className="bg-linear-to-r from-sky-300 via-teal-300 to-emerald-300 bg-clip-text text-transparent">
                บุคลากรโรงพยาบาล
              </span>
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-7 text-slate-300/90">
              ศูนย์กลางข้อมูลทะเบียนประวัติ การปฏิบัติงาน และสวัสดิการบุคลากร
              เชื่อมต่อระบบยืนยันตัวตนมาตรฐาน{" "}
              <span className="font-semibold text-white">MOPH Provider ID</span>{" "}
              อย่างปลอดภัย
            </p>

            {/* Glassmorphic Feature Grid */}
            <div className="mt-10 grid grid-cols-2 gap-4">
              <div className="group rounded-2xl border border-white/10 bg-linear-to-b from-white/[0.08] to-white/[0.03] p-5 backdrop-blur-md transition-all duration-300 hover:border-teal-400/30 hover:bg-white/[0.1]">
                <div className="mb-3.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-blue-500/25 to-teal-500/25 ring-1 ring-white/15">
                  <ShieldCheck className="h-5 w-5 text-teal-300" />
                </div>
                <p className="text-sm font-bold text-white">
                  Single Sign-On ภาครัฐ
                </p>
                <p className="mt-1.5 text-xs leading-5 text-slate-400">
                  ยืนยันตัวตนผ่าน Health ID และ ThaID ไม่ต้องจำรหัสผ่านหลายระบบ
                </p>
              </div>

              <div className="group rounded-2xl border border-white/10 bg-linear-to-b from-white/[0.08] to-white/[0.03] p-5 backdrop-blur-md transition-all duration-300 hover:border-emerald-400/30 hover:bg-white/[0.1]">
                <div className="mb-3.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-teal-500/25 to-emerald-500/25 ring-1 ring-white/15">
                  <Building2 className="h-5 w-5 text-emerald-300" />
                </div>
                <p className="text-sm font-bold text-white">
                  ฐานข้อมูลกลางบุคลากร
                </p>
                <p className="mt-1.5 text-xs leading-5 text-slate-400">
                  เชื่อมโยงข้อมูลตำแหน่ง หน่วยงาน และประวัติการลงเวลาแบบเรียลไทม์
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Footer Metadata */}
          <div className="flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-emerald-400" />
              <span>Protected by MOPH Digital ID Standard</span>
            </div>
            <span>© {new Date().getFullYear()} Yangtalad Hospital</span>
          </div>
        </div>
      </aside>

      {/* ======================================================
          RIGHT SIDE - PREMIUM AUTHENTICATION WORKSPACE
      ====================================================== */}
      <main className="relative flex w-full flex-col items-center justify-center px-4 py-10 sm:px-8 lg:w-[52%] xl:w-[48%]">
        {/* Subtle Ambient Background Mesh */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-teal-500/[0.07] via-transparent to-blue-500/[0.06]" />

        <div className="relative z-10 w-full max-w-[460px]">
          {/* Mobile Brand Header */}
          <div className="mb-7 flex flex-col items-center text-center lg:hidden">
            <div className="mb-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-linear-to-br from-brand-600 to-teal-600 text-white shadow-lg shadow-brand-600/25">
              <Stethoscope className="h-6 w-6" />
            </div>
            <p className="text-base font-bold text-gray-900 dark:text-white">
              โรงพยาบาลยางตลาด
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              ระบบสารสนเทศบุคลากร • จังหวัดกาฬสินธุ์
            </p>
          </div>

          {/* Main Elevated Card */}
          <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white/95 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] backdrop-blur-xl dark:border-gray-800 dark:bg-gray-900/95 dark:shadow-black/40">
            {/* Multi-stop Top Accent Line */}
            <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-teal-500 to-emerald-500" />

            <div className="p-7 sm:p-10">
              {/* Top Pill & Icon Row */}
              <div className="mb-6 flex items-center justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-50 to-teal-50 text-emerald-600 ring-1 ring-emerald-500/20 dark:from-emerald-500/15 dark:to-teal-500/10 dark:text-emerald-400">
                  <Fingerprint className="h-6 w-6" strokeWidth={1.8} />
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-3.5 py-1 text-xs font-semibold text-emerald-700 shadow-2xs dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>YTH</span>
                </span>
              </div>

              {/* Card Title & Subtitle */}
              <div className="mb-8">
                <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-[26px] dark:text-white">
                  เข้าสู่ระบบบุคลากร
                </h2>
                <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                  ยืนยันตัวตนด้วยบัญชี{" "}
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    Provider ID
                  </span>{" "}
                  ของกระทรวงสาธารณสุขเพื่อเข้าใช้งานระบบ
                </p>
              </div>

              {/* Inline Error Alert Banner */}
              {authErrorBanner && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
                  <div className="min-w-0 flex-1 text-xs leading-5">
                    <p className="font-bold">ไม่สามารถเข้าสู่ระบบได้</p>
                    <p className="mt-0.5">{authErrorBanner}</p>
                  </div>
                </div>
              )}

              {/* ======================================================
                  TRANSPARENT & AIRY PROVIDER ID BUTTON
              ====================================================== */}
              <button
                type="button"
                onClick={handleProviderLogin}
                disabled={isProviderLoading}
                className="group relative flex h-14 w-full items-center justify-center gap-3.5 overflow-hidden rounded-2xl border border-emerald-400/70 bg-linear-to-r from-emerald-50/90 via-teal-50/75 to-emerald-50/90 px-6 text-gray-800 shadow-[0_6px_20px_-6px_rgba(16,185,129,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-500 hover:from-emerald-100/80 hover:via-teal-50 hover:to-emerald-100/80 hover:shadow-[0_12px_28px_-6px_rgba(16,185,129,0.32)] focus-visible:ring-4 focus-visible:ring-emerald-500/25 focus-visible:outline-none active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 dark:border-emerald-500/35 dark:from-emerald-500/15 dark:via-teal-500/10 dark:to-emerald-500/15 dark:text-white dark:hover:border-emerald-400"
              >
                {/* Hover Light Sweep Sheen */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/60 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full dark:via-white/10" />

                {isProviderLoading ? (
                  <div className="relative z-10 flex items-center justify-center gap-2.5">
                    <Loader2 className="h-5 w-5 animate-spin text-emerald-600 dark:text-emerald-400" />
                    <span className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                      กำลังเชื่อมต่อ Provider ID...
                    </span>
                  </div>
                ) : (
                  <div className="relative z-10 flex items-center justify-center gap-3.5">
                    <span className="inline-flex shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-105 dark:rounded-xl dark:bg-white/95 dark:px-2.5 dark:py-1">
                      <Image
                        src={`${BASE_PATH}/images/logo/providerid.webp`}
                        alt="MOPH Provider ID"
                        width={140}
                        height={42}
                        className="h-8.5 w-auto object-contain"
                        priority
                      />
                    </span>

                    <span className="text-[15px] font-bold tracking-tight text-gray-800 sm:text-base dark:text-white">
                      เข้าสู่ระบบด้วย Provider ID
                    </span>
                  </div>
                )}
              </button>

              {/* ======================================================
                  3-STEP AUTHENTICATION FLOW GUIDE
              ====================================================== */}
              <div className="mt-8 rounded-2xl border border-gray-100 bg-slate-50/80 p-4.5 dark:border-gray-800/80 dark:bg-gray-800/40">
                <div className="mb-3.5 flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-200">
                  <KeyRound className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  <span>ขั้นตอนการเข้าสู่ระบบ</span>
                </div>

                <ol className="space-y-3">
                  {AUTH_STEPS.map((item) => (
                    <li key={item.step} className="flex items-start gap-3">
                      <span className="font-mono mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600/10 text-[10px] font-extrabold text-teal-700 ring-1 ring-teal-600/20 dark:bg-teal-500/15 dark:text-teal-300">
                        {item.step}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                          {item.title}
                        </p>
                        <p className="text-[11px] leading-4 text-gray-500 dark:text-gray-400">
                          {item.desc}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Support Footer inside Card */}
              <div className="mt-7 flex items-center justify-between gap-3 border-t border-gray-100 pt-5 text-xs text-gray-400 dark:border-gray-800">
                <span>สำหรับบุคลากรโรงพยาบาลยางตลาด</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-gray-600 dark:text-gray-300">
                  <PhoneCall className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  งาน IT โทร. 100
                </span>
              </div>
            </div>
          </div>

          {/* Mobile Copyright */}
          <p className="mt-6 text-center text-xs text-gray-400 lg:hidden">
            © {new Date().getFullYear()} โรงพยาบาลยางตลาด • Developed by Ton
            Thanatnin
          </p>
        </div>
      </main>
    </div>
  );
}
