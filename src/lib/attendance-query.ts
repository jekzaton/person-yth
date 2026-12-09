import { sql } from "drizzle-orm";

import { db } from "@/db";
import type {
  WorkAttendanceApiResponse,
  WorkAttendanceRow,
} from "@/types/attendanceType";

interface ColumnMeta {
  field: string;
  type: string;
}

interface DetectedAttendanceColumns {
  idCol: string;
  userIdCol: string;
  dateCol: string;
  isDateTimeCol: boolean;
  timeInCol: string | null;
  timeOutCol: string | null;
  scanTypeCol: string | null;
  shiftCol: string | null;
}

let cachedColumns: DetectedAttendanceColumns | null = null;

function findColumnByName(
  cols: readonly ColumnMeta[],
  candidates: readonly string[],
): ColumnMeta | null {
  for (const candidate of candidates) {
    const found = cols.find(
      (c) => c.field.toLowerCase() === candidate.toLowerCase(),
    );
    if (found) return found;
  }
  return null;
}

async function getAttendanceColumns(): Promise<DetectedAttendanceColumns> {
  if (cachedColumns) return cachedColumns;

  const [rawRows] = await db.execute(sql`SHOW COLUMNS FROM \`tbl_attendance\``);
  const rows = Array.isArray(rawRows)
    ? (rawRows as Array<Record<string, unknown>>)
    : [];

  const cols: ColumnMeta[] = rows
    .map((r) => ({
      field: String(r.Field ?? r.field ?? "").trim(),
      type: String(r.Type ?? r.type ?? "")
        .trim()
        .toLowerCase(),
    }))
    .filter((c) => c.field.length > 0);

  const idMatch =
    findColumnByName(cols, [
      "att_id",
      "id",
      "attendance_id",
      "log_id",
      "scan_id",
    ]) ?? cols[0];

  const userIdMatch =
    findColumnByName(cols, [
      "user_id",
      "ac_id",
      "emp_id",
      "person_id",
      "staff_id",
      "account_id",
    ]) ??
    cols.find((c) => c.field.toLowerCase().endsWith("_id") && c !== idMatch);

  const dateMatch =
    findColumnByName(cols, [
      "att_date",
      "work_date",
      "scan_date",
      "check_date",
      "record_date",
      "date",
      "att_datetime",
      "check_in",
      "scan_time",
      "timestamp",
      "datetime",
      "created_at",
      "createdAt",
    ]) ??
    cols.find(
      (c) =>
        (c.type.startsWith("date") || c.type.startsWith("timestamp")) &&
        !c.field.toLowerCase().includes("update"),
    );

  if (!idMatch || !userIdMatch || !dateMatch) {
    throw new Error(
      `โครงสร้างคอลัมน์ tbl_attendance ไม่ครบถ้วน (พบ: ${cols.map((c) => `${c.field}:${c.type}`).join(", ")})`,
    );
  }

  const timeInMatch =
    findColumnByName(cols, [
      "time_in",
      "att_time",
      "check_in",
      "scan_in",
      "time_start",
      "in_time",
      "time",
    ]) ??
    cols.find(
      (c) =>
        c.type.startsWith("time") &&
        !c.type.startsWith("timestamp") &&
        !c.field.toLowerCase().includes("out"),
    ) ??
    null;

  const timeOutMatch =
    findColumnByName(cols, [
      "time_out",
      "check_out",
      "scan_out",
      "time_end",
      "out_time",
    ]) ?? null;

  const scanTypeMatch =
    findColumnByName(cols, [
      "scan_type",
      "check_type",
      "in_out",
      "direction",
      "att_type",
      "type",
    ]) ?? null;

  const shiftMatch =
    findColumnByName(cols, ["shift_name", "shift", "work_shift", "period"]) ??
    null;

  const isDateTimeCol =
    dateMatch.type.startsWith("datetime") ||
    dateMatch.type.startsWith("timestamp");

  cachedColumns = {
    idCol: idMatch.field,
    userIdCol: userIdMatch.field,
    dateCol: dateMatch.field,
    isDateTimeCol,
    timeInCol:
      timeInMatch && timeInMatch.field !== dateMatch.field
        ? timeInMatch.field
        : null,
    timeOutCol:
      timeOutMatch && timeOutMatch.field !== dateMatch.field
        ? timeOutMatch.field
        : null,
    scanTypeCol: scanTypeMatch ? scanTypeMatch.field : null,
    shiftCol: shiftMatch ? shiftMatch.field : null,
  };

  return cachedColumns;
}

function asStringOrNull(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) return val.toISOString();
  const str = String(val).trim();
  return str === "" ? null : str;
}

function parseTimeSeconds(timeStr: string | null): number | null {
  if (!timeStr) return null;
  const clean =
    timeStr.includes(" ") || timeStr.includes("T")
      ? (timeStr.split(/[T ]/)[1] ?? timeStr)
      : timeStr;
  const [hStr, mStr, sStr] = clean.split(":");
  const h = Number(hStr);
  const m = Number(mStr ?? 0);
  const s = Number(sStr ?? 0);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 3600 + m * 60 + (Number.isFinite(s) ? s : 0);
}

type ShiftSlot = "morning" | "afternoon" | "night";

function classifyShift(
  timeStr: string | null,
  shiftHint?: string | null,
): ShiftSlot {
  const hint = (shiftHint ?? "").trim().toLowerCase();
  if (hint.includes("เช้า") || hint === "m" || hint === "morning") {
    return "morning";
  }
  if (hint.includes("บ่าย") || hint === "a" || hint === "afternoon") {
    return "afternoon";
  }
  if (hint.includes("ดึก") || hint === "n" || hint === "night") {
    return "night";
  }

  const secs = parseTimeSeconds(timeStr);
  if (secs === null) return "morning";
  const hour = Math.floor(secs / 3600);

  // เช้า: 05:00 - 11:59 | บ่าย: 12:00 - 19:59 | ดึก: 20:00 - 04:59
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 20) return "afternoon";
  return "night";
}

function isOutScan(scanType: string | null): boolean {
  if (!scanType) return false;
  const normalized = scanType.trim().toLowerCase();
  return (
    normalized === "o" ||
    normalized === "out" ||
    normalized === "1" ||
    normalized === "checkout" ||
    normalized === "check_out" ||
    normalized.includes("ออก")
  );
}

interface RawScanItem {
  att_id: number;
  att_date: string;
  time_in: string | null;
  time_out: string | null;
  scan_type: string | null;
  shift_name: string | null;
}

function aggregateDailyRecords(
  rawScans: RawScanItem[],
  acId: number,
  profileInfo: {
    full_name: string;
    ps_name: string | null;
    dep_name: string | null;
  },
): WorkAttendanceRow[] {
  const dayMap = new Map<string, RawScanItem[]>();

  for (const item of rawScans) {
    const list = dayMap.get(item.att_date);
    if (list) {
      list.push(item);
    } else {
      dayMap.set(item.att_date, [item]);
    }
  }

  const dailyRows: WorkAttendanceRow[] = [];

  for (const [attDate, scans] of dayMap.entries()) {
    // เรียงเวลาสแกนในวันเดียวกันจากเช้าไปดึก
    const sorted = [...scans].sort((a, b) => {
      const sa = parseTimeSeconds(a.time_in ?? a.time_out) ?? 0;
      const sb = parseTimeSeconds(b.time_in ?? b.time_out) ?? 0;
      return sa - sb;
    });

    let morningIn: string | null = null;
    let afternoonIn: string | null = null;
    let nightIn: string | null = null;
    let timeOut: string | null = null;

    const assignCheckIn = (
      timeVal: string | null,
      shiftHint?: string | null,
    ) => {
      if (!timeVal) return;
      const slot = classifyShift(timeVal, shiftHint);
      if (slot === "morning" && !morningIn) morningIn = timeVal;
      else if (slot === "afternoon" && !afternoonIn) afternoonIn = timeVal;
      else if (slot === "night" && !nightIn) nightIn = timeVal;
      else if (!timeOut) timeOut = timeVal;
    };

    const hasExplicitOutCol = sorted.some((s) => Boolean(s.time_out));
    const hasScanTypeFlag = sorted.some((s) => isOutScan(s.scan_type));

    if (hasExplicitOutCol) {
      for (const s of sorted) {
        if (s.time_in) assignCheckIn(s.time_in, s.shift_name);
        if (s.time_out) timeOut = s.time_out;
      }
    } else if (hasScanTypeFlag) {
      for (const s of sorted) {
        if (isOutScan(s.scan_type)) {
          if (s.time_in) timeOut = s.time_in;
        } else if (s.time_in) {
          assignCheckIn(s.time_in, s.shift_name);
        }
      }
    } else if (sorted.length === 1) {
      assignCheckIn(sorted[0].time_in, sorted[0].shift_name);
    } else if (sorted.length >= 2) {
      // กรณีตารางเก็บเป็น Log สแกนหลายครั้งต่อวันโดยไม่มีคอลัมน์ระบุเข้า/ออก:
      // สแกนแรกเป็นเวลาเข้างานตามเวร, สแกนสุดท้าย (หากห่างจากครั้งแรก >= 1 ชม.) เป็นเวลาออกงาน
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const firstSec = parseTimeSeconds(first.time_in) ?? 0;
      const lastSec = parseTimeSeconds(last.time_in) ?? 0;

      assignCheckIn(first.time_in, first.shift_name);

      // หากมีสแกนกลางวันเพิ่ม (เช่น ขึ้นเวรบ่ายต่อ) ให้แยกเข้าช่องเวรบ่าย/ดึก
      for (let i = 1; i < sorted.length - 1; i++) {
        assignCheckIn(sorted[i].time_in, sorted[i].shift_name);
      }

      if (lastSec - firstSec >= 3600) {
        timeOut = last.time_in;
      } else {
        assignCheckIn(last.time_in, last.shift_name);
      }
    }

    dailyRows.push({
      att_id: sorted[0]?.att_id ?? dailyRows.length + 1,
      ac_id: acId,
      full_name: profileInfo.full_name,
      ps_name: profileInfo.ps_name,
      dep_name: profileInfo.dep_name,
      att_date: attDate,
      morning_in: morningIn,
      afternoon_in: afternoonIn,
      night_in: nightIn,
      time_out: timeOut,
    });
  }

  return dailyRows;
}

export async function queryMyAttendance(params: {
  acId: number;
  startDate: string;
  endDate: string;
  page?: number;
  pageSize?: number;
  printAll?: boolean;
}): Promise<WorkAttendanceApiResponse> {
  const { acId, startDate, endDate, printAll = false } = params;
  const page =
    params.page && Number.isSafeInteger(params.page) && params.page > 0
      ? params.page
      : 1;
  const pageSize =
    params.pageSize &&
    Number.isSafeInteger(params.pageSize) &&
    params.pageSize > 0
      ? Math.min(params.pageSize, 100)
      : 10;

  const [fromDate, toDate] =
    startDate <= endDate ? [startDate, endDate] : [endDate, startDate];

  const cols = await getAttendanceColumns();

  const idIdent = sql.raw(`\`a\`.\`${cols.idCol}\``);
  const userIdIdent = sql.raw(`\`a\`.\`${cols.userIdCol}\``);
  const dateIdent = sql.raw(`\`a\`.\`${cols.dateCol}\``);

  const dateRangeCondition = cols.isDateTimeCol
    ? sql`${dateIdent} >= ${`${fromDate} 00:00:00`} AND ${dateIdent} <= ${`${toDate} 23:59:59`}`
    : sql`${dateIdent} BETWEEN ${fromDate} AND ${toDate}`;

  const timeInSelect = cols.timeInCol
    ? sql.raw(`\`a\`.\`${cols.timeInCol}\` AS \`time_in\``)
    : cols.isDateTimeCol
      ? sql.raw(
          `DATE_FORMAT(\`a\`.\`${cols.dateCol}\`, '%H:%i:%s') AS \`time_in\``,
        )
      : sql.raw(`NULL AS \`time_in\``);

  const timeOutSelect = cols.timeOutCol
    ? sql.raw(`\`a\`.\`${cols.timeOutCol}\` AS \`time_out\``)
    : sql.raw(`NULL AS \`time_out\``);

  const scanTypeSelect = cols.scanTypeCol
    ? sql.raw(`\`a\`.\`${cols.scanTypeCol}\` AS \`scan_type\``)
    : sql.raw(`NULL AS \`scan_type\``);

  const shiftSelect = cols.shiftCol
    ? sql.raw(`\`a\`.\`${cols.shiftCol}\` AS \`shift_name\``)
    : sql.raw(`NULL AS \`shift_name\``);

  // ดึงข้อมูลบุคลากร (ชื่อ-สกุล, ตำแหน่ง, แผนก) และบันทึกสแกนในช่วงวันที่
  const [profileRaw, scansRaw] = await Promise.all([
    db.execute(sql`
      SELECT
        COALESCE(
          NULLIF(TRIM(CONCAT_WS(' ', \`u\`.\`ac_pname\`, \`u\`.\`ac_fname\`, \`u\`.\`ac_lname\`)), ''),
          \`u\`.\`ac_username\`,
          CONCAT('บุคลากร #', ${acId})
        ) AS \`full_name\`,
        \`p\`.\`ps_name\` AS \`ps_name\`,
        \`d\`.\`dep_name\` AS \`dep_name\`
      FROM \`tbl_account\` AS \`u\`
      LEFT JOIN \`tbl_position\` AS \`p\` ON \`u\`.\`ps_id\` = \`p\`.\`ps_id\`
      LEFT JOIN \`tbl_department\` AS \`d\` ON \`u\`.\`dep_id\` = \`d\`.\`dep_id\`
      WHERE \`u\`.\`ac_id\` = ${acId}
      LIMIT 1
    `),
    db.execute(sql`
      SELECT
        ${idIdent} AS \`att_id\`,
        DATE_FORMAT(${dateIdent}, '%Y-%m-%d') AS \`att_date\`,
        ${timeInSelect},
        ${timeOutSelect},
        ${scanTypeSelect},
        ${shiftSelect}
      FROM \`tbl_attendance\` AS \`a\`
      WHERE ${userIdIdent} = ${acId}
        AND ${dateRangeCondition}
      ORDER BY ${dateIdent} DESC, ${idIdent} ASC
      LIMIT 5000
    `),
  ]);

  const profileRow = Array.isArray(profileRaw[0])
    ? (profileRaw[0][0] as Record<string, unknown> | undefined)
    : undefined;

  const profileInfo = {
    full_name: asStringOrNull(profileRow?.full_name) ?? `บุคลากร #${acId}`,
    ps_name: asStringOrNull(profileRow?.ps_name),
    dep_name: asStringOrNull(profileRow?.dep_name),
  };

  const scanListRaw = Array.isArray(scansRaw[0])
    ? (scansRaw[0] as Array<Record<string, unknown>>)
    : [];

  const parsedScans: RawScanItem[] = scanListRaw.map((r, idx) => ({
    att_id: Number(r.att_id ?? idx + 1),
    att_date: asStringOrNull(r.att_date) ?? fromDate,
    time_in: asStringOrNull(r.time_in),
    time_out: asStringOrNull(r.time_out),
    scan_type: asStringOrNull(r.scan_type),
    shift_name: asStringOrNull(r.shift_name),
  }));

  // รวมรายการในวันที่เดียวกัน (1 วัน = 1 แถว)
  const allDailyRecords = aggregateDailyRecords(parsedScans, acId, profileInfo);

  const totalItems = allDailyRecords.length;
  const morningCount = allDailyRecords.filter((r) =>
    Boolean(r.morning_in),
  ).length;
  const afternoonCount = allDailyRecords.filter((r) =>
    Boolean(r.afternoon_in),
  ).length;
  const nightCount = allDailyRecords.filter((r) => Boolean(r.night_in)).length;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;

  const paginatedRecords = printAll
    ? allDailyRecords.slice(0, 1000)
    : allDailyRecords.slice(startIdx, startIdx + pageSize);

  return {
    records: paginatedRecords,
    summary: {
      totalDays: totalItems,
      morningCount,
      afternoonCount,
      nightCount,
    },
    pagination: {
      page: safePage,
      pageSize,
      totalItems,
      totalPages,
    },
  };
}

// ======================================================
// เพิ่มต่อท้ายไฟล์ src/lib/attendance-query.ts
// ======================================================

export interface DepartmentOption {
  dep_id: number;
  dep_name: string;
}

export interface GroupAttendanceSummary {
  totalRecords: number;
  uniqueStaffCount: number;
  morningCount: number;
  afternoonCount: number;
  nightCount: number;
}

export interface GroupAttendanceApiResponse {
  department: DepartmentOption | null;
  departments: DepartmentOption[];
  records: WorkAttendanceRow[];
  summary: GroupAttendanceSummary;
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

interface RawGroupScanItem extends RawScanItem {
  ac_id: number;
  full_name: string;
  ps_name: string | null;
  dep_name: string | null;
}

function aggregateGroupDailyRecords(
  rawScans: RawGroupScanItem[],
): WorkAttendanceRow[] {
  // จัดกลุ่มตาม (วันที่ + รหัสบุคลากร) เพื่อให้ 1 คนต่อ 1 วัน แสดง 1 แถว
  const groupMap = new Map<string, RawGroupScanItem[]>();

  for (const item of rawScans) {
    const key = `${item.att_date}::${item.ac_id}`;
    const list = groupMap.get(key);
    if (list) {
      list.push(item);
    } else {
      groupMap.set(key, [item]);
    }
  }

  const dailyRows: WorkAttendanceRow[] = [];

  for (const [, scans] of groupMap.entries()) {
    const sorted = [...scans].sort((a, b) => {
      const sa = parseTimeSeconds(a.time_in ?? a.time_out) ?? 0;
      const sb = parseTimeSeconds(b.time_in ?? b.time_out) ?? 0;
      return sa - sb;
    });

    const firstItem = sorted[0];
    if (!firstItem) continue;

    let morningIn: string | null = null;
    let afternoonIn: string | null = null;
    let nightIn: string | null = null;
    let timeOut: string | null = null;

    const assignCheckIn = (
      timeVal: string | null,
      shiftHint?: string | null,
    ) => {
      if (!timeVal) return;
      const slot = classifyShift(timeVal, shiftHint);
      if (slot === "morning" && !morningIn) morningIn = timeVal;
      else if (slot === "afternoon" && !afternoonIn) afternoonIn = timeVal;
      else if (slot === "night" && !nightIn) nightIn = timeVal;
      else if (!timeOut) timeOut = timeVal;
    };

    const hasExplicitOutCol = sorted.some((s) => Boolean(s.time_out));
    const hasScanTypeFlag = sorted.some((s) => isOutScan(s.scan_type));

    if (hasExplicitOutCol) {
      for (const s of sorted) {
        if (s.time_in) assignCheckIn(s.time_in, s.shift_name);
        if (s.time_out) timeOut = s.time_out;
      }
    } else if (hasScanTypeFlag) {
      for (const s of sorted) {
        if (isOutScan(s.scan_type)) {
          if (s.time_in) timeOut = s.time_in;
        } else if (s.time_in) {
          assignCheckIn(s.time_in, s.shift_name);
        }
      }
    } else if (sorted.length === 1) {
      assignCheckIn(sorted[0].time_in, sorted[0].shift_name);
    } else if (sorted.length >= 2) {
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const firstSec = parseTimeSeconds(first.time_in) ?? 0;
      const lastSec = parseTimeSeconds(last.time_in) ?? 0;

      assignCheckIn(first.time_in, first.shift_name);

      for (let i = 1; i < sorted.length - 1; i++) {
        assignCheckIn(sorted[i].time_in, sorted[i].shift_name);
      }

      if (lastSec - firstSec >= 3600) {
        timeOut = last.time_in;
      } else {
        assignCheckIn(last.time_in, last.shift_name);
      }
    }

    dailyRows.push({
      att_id: firstItem.att_id,
      ac_id: firstItem.ac_id,
      full_name: firstItem.full_name,
      ps_name: firstItem.ps_name,
      dep_name: firstItem.dep_name,
      att_date: firstItem.att_date,
      morning_in: morningIn,
      afternoon_in: afternoonIn,
      night_in: nightIn,
      time_out: timeOut,
    });
  }

  return dailyRows;
}

export async function queryDepartmentAttendance(params: {
  depId?: number | null;
  startDate: string;
  endDate: string;
  search?: string;
  page?: number;
  pageSize?: number;
  printAll?: boolean;
}): Promise<GroupAttendanceApiResponse> {
  const { startDate, endDate, printAll = false } = params;
  const searchTerm = (params.search ?? "").trim().toLocaleLowerCase("th-TH");

  const page =
    params.page && Number.isSafeInteger(params.page) && params.page > 0
      ? params.page
      : 1;
  const pageSize =
    params.pageSize &&
    Number.isSafeInteger(params.pageSize) &&
    params.pageSize > 0
      ? Math.min(params.pageSize, 100)
      : 10;

  const [fromDate, toDate] =
    startDate <= endDate ? [startDate, endDate] : [endDate, startDate];

  // 1. ดึงรายการแผนกทั้งหมด
  const [deptRaw] = await db.execute(sql`
    SELECT \`dep_id\`, \`dep_name\`
    FROM \`tbl_department\`
    ORDER BY \`dep_name\` ASC
  `);

  const departmentsList: DepartmentOption[] = Array.isArray(deptRaw)
    ? (deptRaw as Array<Record<string, unknown>>)
        .map((d) => ({
          dep_id: Number(d.dep_id),
          dep_name: String(d.dep_name ?? "").trim(),
        }))
        .filter(
          (d) => Number.isSafeInteger(d.dep_id) && d.dep_id > 0 && d.dep_name,
        )
    : [];

  const targetDepId =
    params.depId && Number.isSafeInteger(params.depId) && params.depId > 0
      ? params.depId
      : (departmentsList[0]?.dep_id ?? null);

  const selectedDepartment =
    departmentsList.find((d) => d.dep_id === targetDepId) ?? null;

  if (!targetDepId) {
    return {
      department: null,
      departments: departmentsList,
      records: [],
      summary: {
        totalRecords: 0,
        uniqueStaffCount: 0,
        morningCount: 0,
        afternoonCount: 0,
        nightCount: 0,
      },
      pagination: {
        page: 1,
        pageSize,
        totalItems: 0,
        totalPages: 1,
      },
    };
  }

  const cols = await getAttendanceColumns();

  const idIdent = sql.raw(`\`a\`.\`${cols.idCol}\``);
  const userIdIdent = sql.raw(`\`a\`.\`${cols.userIdCol}\``);
  const dateIdent = sql.raw(`\`a\`.\`${cols.dateCol}\``);

  const dateRangeCondition = cols.isDateTimeCol
    ? sql`${dateIdent} >= ${`${fromDate} 00:00:00`} AND ${dateIdent} <= ${`${toDate} 23:59:59`}`
    : sql`${dateIdent} BETWEEN ${fromDate} AND ${toDate}`;

  const timeInSelect = cols.timeInCol
    ? sql.raw(`\`a\`.\`${cols.timeInCol}\` AS \`time_in\``)
    : cols.isDateTimeCol
      ? sql.raw(
          `DATE_FORMAT(\`a\`.\`${cols.dateCol}\`, '%H:%i:%s') AS \`time_in\``,
        )
      : sql.raw(`NULL AS \`time_in\``);

  const timeOutSelect = cols.timeOutCol
    ? sql.raw(`\`a\`.\`${cols.timeOutCol}\` AS \`time_out\``)
    : sql.raw(`NULL AS \`time_out\``);

  const scanTypeSelect = cols.scanTypeCol
    ? sql.raw(`\`a\`.\`${cols.scanTypeCol}\` AS \`scan_type\``)
    : sql.raw(`NULL AS \`scan_type\``);

  const shiftSelect = cols.shiftCol
    ? sql.raw(`\`a\`.\`${cols.shiftCol}\` AS \`shift_name\``)
    : sql.raw(`NULL AS \`shift_name\``);

  const [scansRaw] = await db.execute(sql`
    SELECT
      ${idIdent} AS \`att_id\`,
      ${userIdIdent} AS \`ac_id\`,
      COALESCE(
        NULLIF(TRIM(CONCAT_WS(' ', \`u\`.\`ac_pname\`, \`u\`.\`ac_fname\`, \`u\`.\`ac_lname\`)), ''),
        \`u\`.\`ac_username\`,
        CONCAT('บุคลากร #', ${userIdIdent})
      ) AS \`full_name\`,
      \`p\`.\`ps_name\` AS \`ps_name\`,
      \`d\`.\`dep_name\` AS \`dep_name\`,
      DATE_FORMAT(${dateIdent}, '%Y-%m-%d') AS \`att_date\`,
      ${timeInSelect},
      ${timeOutSelect},
      ${scanTypeSelect},
      ${shiftSelect}
    FROM \`tbl_attendance\` AS \`a\`
    INNER JOIN \`tbl_account\` AS \`u\` ON ${userIdIdent} = \`u\`.\`ac_id\`
    LEFT JOIN \`tbl_position\` AS \`p\` ON \`u\`.\`ps_id\` = \`p\`.\`ps_id\`
    LEFT JOIN \`tbl_department\` AS \`d\` ON \`u\`.\`dep_id\` = \`d\`.\`dep_id\`
    WHERE \`u\`.\`dep_id\` = ${targetDepId}
      AND ${dateRangeCondition}
    ORDER BY ${dateIdent} DESC, \`u\`.\`ac_fname\` ASC, ${idIdent} ASC
    LIMIT 10000
  `);

  const scanListRaw = Array.isArray(scansRaw)
    ? (scansRaw as Array<Record<string, unknown>>)
    : [];

  const parsedScans: RawGroupScanItem[] = scanListRaw.map((r, idx) => ({
    att_id: Number(r.att_id ?? idx + 1),
    ac_id: Number(r.ac_id ?? 0),
    full_name: asStringOrNull(r.full_name) ?? "ไม่ระบุชื่อ",
    ps_name: asStringOrNull(r.ps_name),
    dep_name:
      asStringOrNull(r.dep_name) ?? selectedDepartment?.dep_name ?? null,
    att_date: asStringOrNull(r.att_date) ?? fromDate,
    time_in: asStringOrNull(r.time_in),
    time_out: asStringOrNull(r.time_out),
    scan_type: asStringOrNull(r.scan_type),
    shift_name: asStringOrNull(r.shift_name),
  }));

  let dailyRecords = aggregateGroupDailyRecords(parsedScans);

  if (searchTerm) {
    dailyRecords = dailyRecords.filter((row) =>
      [row.full_name, row.ps_name, row.dep_name].some((val) =>
        String(val ?? "")
          .toLocaleLowerCase("th-TH")
          .includes(searchTerm),
      ),
    );
  }

  const totalItems = dailyRecords.length;
  const uniqueStaffCount = new Set(dailyRecords.map((r) => r.ac_id)).size;
  const morningCount = dailyRecords.filter((r) => Boolean(r.morning_in)).length;
  const afternoonCount = dailyRecords.filter((r) =>
    Boolean(r.afternoon_in),
  ).length;
  const nightCount = dailyRecords.filter((r) => Boolean(r.night_in)).length;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;

  const paginatedRecords = printAll
    ? dailyRecords.slice(0, 2000)
    : dailyRecords.slice(startIdx, startIdx + pageSize);

  return {
    department: selectedDepartment,
    departments: departmentsList,
    records: paginatedRecords,
    summary: {
      totalRecords: totalItems,
      uniqueStaffCount,
      morningCount,
      afternoonCount,
      nightCount,
    },
    pagination: {
      page: safePage,
      pageSize,
      totalItems,
      totalPages,
    },
  };
}
