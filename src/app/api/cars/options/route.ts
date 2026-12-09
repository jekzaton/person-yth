import { type NextRequest, NextResponse } from "next/server";
import { asc, eq, isNull, ne, or } from "drizzle-orm";

import { db } from "@/db";
import { departments, tblAccount } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import {
  COMMON_CAR_TYPES,
  DEFAULT_CAR_BRANDS,
  DEFAULT_CAR_MODELS,
  THAI_PROVINCES,
} from "@/types/carType";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);

    // ดึงเฉพาะรายชื่อบุคลากรจาก tbl_account สำหรับเลือกเจ้าของรถ
    const accountRows = await db
      .select({
        ac_id: tblAccount.ac_id,
        ac_pname: tblAccount.ac_pname,
        ac_fname: tblAccount.ac_fname,
        ac_lname: tblAccount.ac_lname,
        ac_username: tblAccount.ac_username,
        dep_name: departments.dep_name,
      })
      .from(tblAccount)
      .leftJoin(departments, eq(tblAccount.dep_id, departments.dep_id))
      .where(or(ne(tblAccount.ac_active, 0), isNull(tblAccount.ac_active)))
      .orderBy(asc(tblAccount.ac_fname), asc(tblAccount.ac_lname));

    const accounts = accountRows.map((row) => {
      const fullName = [row.ac_pname, row.ac_fname, row.ac_lname]
        .filter(Boolean)
        .join(" ")
        .trim();

      return {
        id: row.ac_id,
        name: fullName || row.ac_username || `บุคลากร #${row.ac_id}`,
        description: row.dep_name
          ? `${row.dep_name} (รหัส #${row.ac_id})`
          : `รหัสบุคลากร #${row.ac_id}`,
      };
    });

    // ส่งข้อมูลมาตรฐานที่ถูกต้องสำหรับ จังหวัด, ยี่ห้อรถ, รุ่นรถ และประเภทรถ
    return NextResponse.json({
      success: true,
      message: "ดึงตัวเลือกข้อมูลทะเบียนรถสำเร็จ",
      data: {
        accounts,
        provinces: [...THAI_PROVINCES],
        brands: DEFAULT_CAR_BRANDS,
        models: DEFAULT_CAR_MODELS,
        types: [...COMMON_CAR_TYPES],
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[GET /api/cars/options ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถโหลดตัวเลือกข้อมูลได้" },
      { status: 500 },
    );
  }
}
