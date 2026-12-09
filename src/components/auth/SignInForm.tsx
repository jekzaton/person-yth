"use client";

import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { EyeCloseIcon, EyeIcon } from "@/icons";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  LockKeyhole,
  LogIn,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import { api, ApiError, BASE_PATH } from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  NO_PROVIDER_ID: "บัญชี Health ID ของท่านยังไม่ได้ลงทะเบียน Provider ID",
  ACCOUNT_NOT_FOUND:
    "ไม่พบข้อมูลบัญชีบุคลากรในระบบโรงพยาบาล กรุณาติดต่อเจ้าหน้าที่งานเทคโนโลยีสารสนเทศ ต่อ 100",
  INVALID_STATE: "เซสชันการเข้าสู่ระบบหมดอายุ กรุณากดเข้าสู่ระบบใหม่อีกครั้ง",
  MISSING_CODE: "ไม่ได้รับรหัสยืนยันตัวตนจาก Health ID",
  PROVIDER_AUTH_FAILED:
    "ไม่สามารถเข้าสู่ระบบด้วย Provider ID ได้ กรุณาลองใหม่อีกครั้ง",
};

export default function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [showPassword, setShowPassword] = useState(false);
  const [cid, setCid] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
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
    if (isLoading || isProviderLoading) return;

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

  const handleCidChange = (value: string) => {
    const numbers = value.replace(/\D/g, "").slice(0, 13);

    let formatted = numbers;
    if (numbers.length > 1) {
      formatted = `${numbers.slice(0, 1)}-${numbers.slice(1)}`;
    }
    if (numbers.length > 5) {
      formatted = `${numbers.slice(0, 1)}-${numbers.slice(1, 5)}-${numbers.slice(5)}`;
    }
    if (numbers.length > 10) {
      formatted = `${numbers.slice(0, 1)}-${numbers.slice(1, 5)}-${numbers.slice(5, 10)}-${numbers.slice(10)}`;
    }
    if (numbers.length > 12) {
      formatted = `${numbers.slice(0, 1)}-${numbers.slice(1, 5)}-${numbers.slice(5, 10)}-${numbers.slice(10, 12)}-${numbers.slice(12, 13)}`;
    }

    setCid(formatted);
  };

  const cleanCid = cid.replace(/\D/g, "");
  const cidLength = cleanCid.length;
  const isBusy = isLoading || isProviderLoading;
  const isSubmitDisabled = isBusy || cidLength !== 13 || !password.trim();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isBusy) return;

    if (!/^\d{13}$/.test(cleanCid)) {
      toast.warning("กรุณากรอกเลขบัตรประชาชน 13 หลัก", {
        icon: <AlertTriangle size={22} />,
      });
      return;
    }

    if (!password.trim()) {
      toast.warning("กรุณากรอกรหัสผ่าน", {
        icon: <LockKeyhole size={22} />,
      });
      return;
    }

    setAuthErrorBanner(null);
    setIsLoading(true);

    const toastId = toast.loading("กำลังตรวจสอบข้อมูลเข้าสู่ระบบ...");
    let redirecting = false;

    try {
      const result = await api.post("/auth/signin", {
        ac_cid: cleanCid,
        ac_password: password,
      });

      if (result.success) {
        redirecting = true;

        toast.update(toastId, {
          render: "เข้าสู่ระบบสำเร็จ กำลังไปยังหน้าข้อมูลส่วนตัว...",
          type: "success",
          isLoading: false,
          autoClose: 1000,
          icon: <CheckCircle2 size={22} />,
        });

        window.location.replace(
          new URL(`${BASE_PATH}/profile`, window.location.origin).toString(),
        );
        return;
      }
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้";

      console.error("[LOGIN ERROR]", {
        message,
        status: error instanceof ApiError ? error.status : undefined,
      });

      toast.update(toastId, {
        render: message,
        type: "error",
        isLoading: false,
        autoClose: 4000,
        closeButton: true,
        icon: <XCircle size={22} />,
      });
    } finally {
      if (!redirecting) {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="relative flex min-h-screen w-full bg-gray-50 dark:bg-gray-950">
      {/* ======================================================
          LEFT SIDE - BRANDING PANEL (TailAdmin Split Layout)
      ====================================================== */}
      <div className="relative hidden overflow-hidden bg-brand-950 lg:flex lg:w-[48%] xl:w-[50%]">
        {/* Grid Pattern Overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: `url("${BASE_PATH}/images/shape/grid-01.svg")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />

        {/* Ambient Lighting Blobs */}
        <div className="pointer-events-none absolute -top-28 -left-28 h-[28rem] w-[28rem] rounded-full bg-brand-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-28 -bottom-28 h-[28rem] w-[28rem] rounded-full bg-teal-500/20 blur-3xl" />

        <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-16">
          {/* Top Organization Identity */}
          <div className="flex items-center gap-4">
            <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-lg backdrop-blur-md">
              <Stethoscope className="h-7 w-7 text-white" />
            </div>

            <div>
              <p className="text-lg font-semibold tracking-tight text-white">
                โรงพยาบาลยางตลาด
              </p>
              <p className="text-sm text-gray-300">
                จังหวัดกาฬสินธุ์ • กระทรวงสาธารณสุข
              </p>
            </div>
          </div>

          {/* Center Hero Content */}
          <div className="max-w-lg">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-success-400" />
              Hospital Personnel Information System
            </div>

            <h1 className="text-4xl leading-[1.2] font-bold tracking-tight text-white xl:text-5xl">
              ระบบสารสนเทศ
              <br />
              <span className="bg-linear-to-r from-brand-300 to-teal-300 bg-clip-text text-transparent">
                บุคลากรโรงพยาบาล
              </span>
            </h1>

            <p className="mt-5 text-base leading-7 text-gray-300">
              แพลตฟอร์มบริหารจัดการข้อมูลบุคลากรและบริการสารสนเทศภายในองค์กร
              รองรับการยืนยันตัวตนมาตรฐาน{" "}
              <span className="font-semibold text-white">MOPH Provider ID</span>
            </p>

            {/* Value Proposition Cards */}
            <div className="mt-10 grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md transition-colors hover:bg-white/[0.09]">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/20">
                  <ShieldCheck className="h-5 w-5 text-brand-300" />
                </div>
                <p className="text-sm font-semibold text-white">
                  มาตรฐานความปลอดภัย
                </p>
                <p className="mt-1 text-xs leading-5 text-gray-400">
                  ยืนยันตัวตนผ่านระบบ Provider ID และกำหนดสิทธิ์ระดับบุคคล
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md transition-colors hover:bg-white/[0.09]">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20">
                  <Building2 className="h-5 w-5 text-teal-300" />
                </div>
                <p className="text-sm font-semibold text-white">
                  ระบบภายในองค์กร
                </p>
                <p className="mt-1 text-xs leading-5 text-gray-400">
                  เชื่อมโยงฐานข้อมูลบุคลากรและงานบริหารภายในโรงพยาบาล
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Copyright */}
          <div className="flex items-center justify-between border-t border-white/10 pt-6 text-xs text-gray-400">
            <span>© {new Date().getFullYear()} โรงพยาบาลยางตลาด</span>
            <span>Developed by Ton Thanatnin</span>
          </div>
        </div>
      </div>

      {/* ======================================================
          RIGHT SIDE - LOGIN FORM CARD
      ====================================================== */}
      <div className="flex w-full flex-col items-center justify-center px-4 py-10 sm:px-8 lg:w-[52%] xl:w-[50%]">
        <div className="w-full max-w-[440px]">
          {/* Mobile Hospital Header */}
          <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 shadow-theme-sm">
              <Stethoscope className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-base font-semibold text-gray-800 dark:text-white/90">
                โรงพยาบาลยางตลาด
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                จังหวัดกาฬสินธุ์
              </p>
            </div>
          </div>

          {/* TailAdmin Elevated Card */}
          <div className="rounded-2xl border border-gray-200/90 bg-white p-6 shadow-theme-lg sm:p-9 dark:border-gray-800 dark:bg-gray-900">
            {/* Form Header */}
            <div className="mb-7">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
                <LockKeyhole className="h-5 w-5" />
              </div>

              <h2 className="text-title-sm font-semibold text-gray-800 sm:text-title-md dark:text-white/90">
                เข้าสู่ระบบ
              </h2>
              <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
                เลือกยืนยันตัวตนผ่าน Provider ID หรือบัญชีบุคลากรโรงพยาบาล
              </p>
            </div>

            {/* Inline Error Alert Banner */}
            {authErrorBanner && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-3 rounded-xl border border-error-200 bg-error-50 p-3.5 text-error-700 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-300"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-error-500" />
                <div className="flex-1 text-xs leading-5">
                  <p className="font-semibold">ไม่สามารถเข้าสู่ระบบได้</p>
                  <p className="mt-0.5">{authErrorBanner}</p>
                </div>
              </div>
            )}

            {/* ================= STANDARD LOGIN FORM ================= */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* CID */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <Label className="mb-0">
                    เลขบัตรประชาชน <span className="text-error-500">*</span>
                  </Label>

                  {cidLength > 0 && (
                    <span
                      className={`text-xs font-medium tabular-nums ${
                        cidLength === 13
                          ? "text-success-600 dark:text-success-400"
                          : "text-gray-400"
                      }`}
                    >
                      {cidLength}/13 หลัก
                    </span>
                  )}
                </div>

                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                    <CreditCard className="h-5 w-5" />
                  </span>

                  <Input
                    type="text"
                    inputMode="numeric"
                    value={cid}
                    onChange={(e) => handleCidChange(e.target.value)}
                    placeholder="x-xxxx-xxxxx-xx-x"
                    disabled={isBusy}
                    className="pl-11"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <Label>
                  รหัสผ่าน <span className="text-error-500">*</span>
                </Label>

                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                    <LockKeyhole className="h-5 w-5" />
                  </span>

                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="กรอกรหัสผ่าน"
                    disabled={isBusy}
                    className="pr-11 pl-11"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isBusy}
                    className="absolute top-1/2 right-3.5 z-20 flex -translate-y-1/2 items-center justify-center text-gray-400 transition-colors hover:text-brand-500 disabled:opacity-50 dark:text-gray-500 dark:hover:text-brand-400"
                    aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                  >
                    {showPassword ? <EyeIcon /> : <EyeCloseIcon />}
                  </button>
                </div>
              </div>

              {/* SUBMIT BUTTON (Native submit button with TailAdmin styling) */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isSubmitDisabled}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white shadow-theme-xs transition-all duration-200 hover:bg-brand-600 focus:ring-4 focus:ring-brand-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>กำลังเข้าสู่ระบบ...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-5 w-5" />
                      <span>เข้าสู่ระบบ</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* DIVIDER */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200 dark:border-gray-800" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 font-medium text-gray-400 dark:bg-gray-900">
                  หรือเข้าสู่ระบบด้วยเลขบัตรประชาชน
                </span>
              </div>
            </div>

            {/* PROVIDER ID BUTTON (MOPH Official) */}
            <button
              type="button"
              onClick={handleProviderLogin}
              disabled={isBusy}
              className="group relative flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-emerald-500/35 bg-linear-to-r from-emerald-50/90 via-teal-50/70 to-emerald-50/90 px-4 text-sm font-semibold text-gray-800 shadow-theme-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-md hover:shadow-emerald-500/10 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 dark:border-emerald-500/30 dark:from-emerald-500/15 dark:via-teal-500/10 dark:to-emerald-500/15 dark:text-white/90 dark:hover:border-emerald-400"
            >
              {isProviderLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-600 dark:text-emerald-400" />
                  <span>กำลังเชื่อมต่อ Provider ID...</span>
                </>
              ) : (
                <>
                  <Image
                    src={`${BASE_PATH}/images/logo/providerid.webp`}
                    alt="Provider ID"
                    width={100}
                    height={32}
                    className="h-7 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                  />
                  <span>เข้าสู่ระบบด้วย Provider ID</span>
                </>
              )}
            </button>

            {/* Help Footer inside Card */}
            <div className="mt-6 border-t border-gray-100 pt-5 text-center dark:border-gray-800">
              <p className="text-xs leading-5 text-gray-400">
                สำหรับบุคลากรโรงพยาบาลยางตลาดที่ได้รับอนุญาตเท่านั้น
                <br />
                หากพบปัญหาการใช้งาน ติดต่องานเทคโนโลยีสารสนเทศ โทร. 100
              </p>
            </div>
          </div>

          {/* Mobile Copyright */}
          <p className="mt-6 text-center text-xs text-gray-400 lg:hidden">
            © {new Date().getFullYear()} โรงพยาบาลยางตลาด
          </p>
        </div>
      </div>
    </div>
  );
}
