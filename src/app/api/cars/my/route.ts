import { type NextRequest, NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { carLicense } from "@/db/schema/car_license";
import { AuthError, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const createMyCarSchema = z.object({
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
});

function normalizePlateKey(plate: string): string {
  return plate.trim().replace(/\s+/g, "").toUpperCase();
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);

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
      })
      .from(carLicense)
      .where(eq(carLicense.ac_id, user.ac_id))
      .orderBy(desc(carLicense.car_license_id));

    return NextResponse.json({
      success: true,
      message: "ดึงข้อมูลยานพาหนะของคุณสำเร็จ",
      data: rows,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[GET /api/cars/my ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถดึงข้อมูลยานพาหนะได้" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, message: "รูปแบบข้อมูลที่ส่งมาไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const parsed = createMyCarSchema.safeParse(body);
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

    // ตรวจสอบทะเบียนซ้ำทั้งระบบ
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

    const [insertResult] = await db.insert(carLicense).values({
      car_license: cleanedPlate,
      car_province: input.car_province?.trim() || null,
      car_brand: input.car_brand?.trim() || null,
      car_model: input.car_model?.trim() || null,
      car_color: input.car_color?.trim() || null,
      car_type: input.car_type?.trim() || null,
      print_status: "N",
      ac_id: user.ac_id,
    });

    return NextResponse.json(
      {
        success: true,
        message: "ลงทะเบียนยานพาหนะสำเร็จ",
        data: { car_license_id: Number(insertResult.insertId) },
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
    console.error("[POST /api/cars/my ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถบันทึกทะเบียนรถได้" },
      { status: 500 },
    );
  }
}
