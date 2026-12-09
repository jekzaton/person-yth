import { type NextRequest, NextResponse } from "next/server";

import { queryDepartmentAttendance } from "@/lib/attendance-query";
import { AuthError, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string | null): value is string {
  return Boolean(value && ISO_DATE_REGEX.test(value.trim()));
}

function getDefaultMonthRange(): { startDate: string; endDate: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    // จำกัดสิทธิ์เฉพาะ admin และ member เท่านั้น
    if (user.ac_role !== "admin" && user.ac_role !== "member") {
      return NextResponse.json(
        {
          success: false,
          message: "ไม่มีสิทธิ์เข้าถึงรายงานการลงเวลาระดับแผนก",
        },
        { status: 403 },
      );
    }

    const { searchParams } = request.nextUrl;
    const defaults = getDefaultMonthRange();

    const rawDepId = Number(searchParams.get("depId") || "0");
    const depId =
      Number.isSafeInteger(rawDepId) && rawDepId > 0 ? rawDepId : null;

    const rawStart = searchParams.get("startDate");
    const rawEnd = searchParams.get("endDate");
    const startDate = isValidIsoDate(rawStart)
      ? rawStart.trim()
      : defaults.startDate;
    const endDate = isValidIsoDate(rawEnd) ? rawEnd.trim() : defaults.endDate;

    const search = searchParams.get("search") ?? "";
    const printAll = searchParams.get("printAll") === "true";
    const page = Number(searchParams.get("page") || "1");
    const pageSize = Number(searchParams.get("pageSize") || "10");

    const data = await queryDepartmentAttendance({
      depId,
      startDate,
      endDate,
      search,
      page,
      pageSize,
      printAll,
    });

    return NextResponse.json({
      success: true,
      message: "ดึงรายงานการลงเวลาปฏิบัติงานตามแผนกสำเร็จ",
      data,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[GET /api/attendance/group ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถดึงรายงานการลงเวลาตามแผนกได้" },
      { status: 500 },
    );
  }
}
