export interface WorkAttendanceRow {
  att_id: number;
  ac_id: number;
  full_name: string;
  ps_name: string | null;
  dep_name: string | null;
  att_date: string;
  morning_in: string | null;
  afternoon_in: string | null;
  night_in: string | null;
  time_out: string | null;
}

export interface WorkAttendanceSummary {
  totalDays: number;
  morningCount: number;
  afternoonCount: number;
  nightCount: number;
}

export interface WorkAttendancePagination {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface WorkAttendanceApiResponse {
  records: WorkAttendanceRow[];
  summary: WorkAttendanceSummary;
  pagination: WorkAttendancePagination;
}

export const ATTENDANCE_PAGE_SIZES = [10, 20, 50, 100] as const;

const THAI_MONTHS_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
] as const;

const THAI_MONTHS_FULL = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
] as const;

/** แปลงวันที่ YYYY-MM-DD เป็นรูปแบบไทย เช่น "8 ธ.ค. 2569" */
export function formatThaiShortDate(
  dateStr: string | null | undefined,
): string {
  if (!dateStr) return "-";
  const clean = dateStr.trim().slice(0, 10);
  const [yStr, mStr, dStr] = clean.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!y || !m || !d || m < 1 || m > 12) return clean;
  return `${d} ${THAI_MONTHS_SHORT[m - 1]} ${y + 543}`;
}

/** แปลงวันที่ YYYY-MM-DD เป็นรูปแบบเต็ม เช่น "8 ธันวาคม 2569" */
export function formatThaiFullDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const clean = dateStr.trim().slice(0, 10);
  const [yStr, mStr, dStr] = clean.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!y || !m || !d || m < 1 || m > 12) return clean;
  return `${d} ${THAI_MONTHS_FULL[m - 1]} ${y + 543}`;
}

/** จัดรูปแบบเวลา HH:mm:ss หรือ HH:mm */
export function formatWorkTime(timeValue: string | null | undefined): string {
  if (!timeValue) return "-";
  const raw = timeValue.trim();
  if (!raw) return "-";
  const timePart =
    raw.includes(" ") || raw.includes("T")
      ? (raw.split(/[T ]/)[1] ?? raw)
      : raw;
  return timePart.length >= 5 ? timePart.slice(0, 5) : timePart;
}
