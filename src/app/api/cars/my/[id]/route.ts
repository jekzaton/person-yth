import { type NextRequest, NextResponse } from "next/server";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { carLicense } from "@/db/schema/car_license";
import { AuthError, requireAuth } from "@/lib/auth";

const updateMyCarSchema = z.object({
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

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);

    const { id: rawId } = await context.params;
    const carLicenseId = parseId(rawId);
    if (!carLicenseId) {
      return NextResponse.json(
        { success: false, message: "รหัสทะเบียนรถไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    // ตรวจสอบว่าเป็นรถของผู้ใช้งานคนนี้จริง
    const [ownedCar] = await db
      .select({ car_license_id: carLicense.car_license_id })
      .from(carLicense)
      .where(
        and(
          eq(carLicense.car_license_id, carLicenseId),
          eq(carLicense.ac_id, user.ac_id),
        ),
      )
      .limit(1);

    if (!ownedCar) {
      return NextResponse.json(
        {
          success: false,
          message: "ไม่พบข้อมูลทะเบียนรถ หรือคุณไม่มีสิทธิ์แก้ไขรายการนี้",
        },
        { status: 404 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, message: "รูปแบบข้อมูลที่ส่งมาไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const parsed = updateMyCarSchema.safeParse(body);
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
    const plateKey = cleanedPlate.replace(/\s+/g, "");

    const [duplicate] = await db
      .select({ car_license_id: carLicense.car_license_id })
      .from(carLicense)
      .where(
        and(
          sql`UPPER(REPLACE(${carLicense.car_license}, ' ', '')) = ${plateKey}`,
          ne(carLicense.car_license_id, carLicenseId),
        ),
      )
      .limit(1);

    if (duplicate) {
      return NextResponse.json(
        { success: false, message: "เลขทะเบียนรถนี้ซ้ำกับรายการอื่นในระบบ" },
        { status: 409 },
      );
    }

    await db
      .update(carLicense)
      .set({
        car_license: cleanedPlate,
        car_province: input.car_province?.trim() || null,
        car_brand: input.car_brand?.trim() || null,
        car_model: input.car_model?.trim() || null,
        car_color: input.car_color?.trim() || null,
        car_type: input.car_type?.trim() || null,
      })
      .where(
        and(
          eq(carLicense.car_license_id, carLicenseId),
          eq(carLicense.ac_id, user.ac_id),
        ),
      );

    return NextResponse.json({
      success: true,
      message: "แก้ไขข้อมูลทะเบียนรถสำเร็จ",
      data: { car_license_id: carLicenseId },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[PUT /api/cars/my/[id] ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถแก้ไขข้อมูลทะเบียนรถได้" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);

    const { id: rawId } = await context.params;
    const carLicenseId = parseId(rawId);
    if (!carLicenseId) {
      return NextResponse.json(
        { success: false, message: "รหัสทะเบียนรถไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const [ownedCar] = await db
      .select({ car_license_id: carLicense.car_license_id })
      .from(carLicense)
      .where(
        and(
          eq(carLicense.car_license_id, carLicenseId),
          eq(carLicense.ac_id, user.ac_id),
        ),
      )
      .limit(1);

    if (!ownedCar) {
      return NextResponse.json(
        {
          success: false,
          message: "ไม่พบข้อมูลทะเบียนรถ หรือคุณไม่มีสิทธิ์ลบรายการนี้",
        },
        { status: 404 },
      );
    }

    await db
      .delete(carLicense)
      .where(
        and(
          eq(carLicense.car_license_id, carLicenseId),
          eq(carLicense.ac_id, user.ac_id),
        ),
      );

    return NextResponse.json({
      success: true,
      message: "ลบข้อมูลทะเบียนรถสำเร็จ",
      data: { car_license_id: carLicenseId },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[DELETE /api/cars/my/[id] ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถลบข้อมูลทะเบียนรถได้" },
      { status: 500 },
    );
  }
}
