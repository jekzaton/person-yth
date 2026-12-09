import { type NextRequest, NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { departments, tblAccount } from "@/db/schema";
import { carLicense } from "@/db/schema/car_license";
import { AuthError, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const createCarLicenseSchema = z.object({
  car_license: z
    .string()
    .trim()
    .min(1, "กรุณาระบุเลขทะเบียนรถ")
    .max(50, "เลขทะเบียนรถต้องไม่เกิน 50 ตัวอักษร"),
  car_province: z.string().trim().max(100).nullable().optional(),
  car_brand: z.string().trim().max(100).nullable().optional(),
  car_model: z.string().trim().max(100).nullable().optional(),
  car_color: z.string().trim().max(50).nullable().optional(),
  car_type: z.string().trim().max(20).nullable().optional(),
  print_status: z.enum(["Y", "N"]).optional().default("N"),
  ac_id: z.preprocess(
    (val) => {
      if (val === "" || val === undefined || val === null) return null;
      const num = Number(val);
      return Number.isFinite(num) ? num : val;
    },
    z.number().int().positive("รหัสบุคลากรไม่ถูกต้อง").nullable().optional(),
  ),
});

function normalizePlateKey(plate: string): string {
  return plate.trim().replace(/\s+/g, "").toUpperCase();
}

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);

    const rows = await db
      .select({
        car_license_id: carLicense.car_license_id,
        car_license: carLicense.car_license,
        car_province: carLicense.car_province,
        car_brand: carLicense.car_brand,
        car_model: carLicense.car_model,
        car_color: carLicense.car_color,
        car_type: carLicense.car_type,
        print_status: carLicense.print_status,
        ac_id: carLicense.ac_id,
        owner_name: sql<string | null>`NULLIF(TRIM(CONCAT_WS(' ', ${tblAccount.ac_pname}, ${tblAccount.ac_fname}, ${tblAccount.ac_lname})), '')`,
        dep_name: departments.dep_name,
      })
      .from(carLicense)
      .leftJoin(tblAccount, eq(carLicense.ac_id, tblAccount.ac_id))
      .leftJoin(departments, eq(tblAccount.dep_id, departments.dep_id))
      .orderBy(desc(carLicense.car_license_id));

    return NextResponse.json({
      success: true,
      message: "ดึงข้อมูลทะเบียนรถสำเร็จ",
      data: rows,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[GET /api/cars ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถดึงข้อมูลทะเบียนรถได้" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    if (user.ac_role !== "admin" && user.ac_role !== "member") {
      return NextResponse.json(
        { success: false, message: "ไม่มีสิทธิ์เพิ่มข้อมูลทะเบียนรถ" },
        { status: 403 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, message: "รูปแบบข้อมูลที่ส่งมาไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const parsed = createCarLicenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ?? "ข้อมูลทะเบียนรถไม่ถูกต้อง",
        },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const cleanedPlate = input.car_license
      .trim()
      .replace(/\s+/g, " ")
      .toUpperCase();
    const plateKey = normalizePlateKey(cleanedPlate);

    // ตรวจสอบเลขทะเบียนซ้ำ (ไม่สนช่องว่างและตัวพิมพ์เล็ก/ใหญ่)
    const [existing] = await db
      .select({ car_license_id: carLicense.car_license_id })
      .from(carLicense)
      .where(
        sql`UPPER(REPLACE(${carLicense.car_license}, ' ', '')) = ${plateKey}`,
      )
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { success: false, message: "เลขทะเบียนรถนี้มีอยู่ในระบบแล้ว" },
        { status: 409 },
      );
    }

    // ตรวจสอบว่าบุคลากร (ac_id) มีอยู่จริงในระบบ
    if (input.ac_id) {
      const [owner] = await db
        .select({ ac_id: tblAccount.ac_id })
        .from(tblAccount)
        .where(eq(tblAccount.ac_id, input.ac_id))
        .limit(1);

      if (!owner) {
        return NextResponse.json(
          { success: false, message: "ไม่พบข้อมูลบุคลากรที่เลือก" },
          { status: 400 },
        );
      }
    }

    const [insertResult] = await db.insert(carLicense).values({
      car_license: cleanedPlate,
      car_province: input.car_province?.trim() || null,
      car_brand: input.car_brand?.trim() || null,
      car_model: input.car_model?.trim() || null,
      car_color: input.car_color?.trim() || null,
      car_type: input.car_type?.trim() || null,
      print_status: input.print_status ?? "N",
      ac_id: input.ac_id ?? null,
    });

    const insertedId = Number(insertResult.insertId);

    return NextResponse.json(
      {
        success: true,
        message: "เพิ่มทะเบียนรถสำเร็จ",
        data: { car_license_id: insertedId },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[POST /api/cars ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถบันทึกทะเบียนรถได้" },
      { status: 500 },
    );
  }
}
