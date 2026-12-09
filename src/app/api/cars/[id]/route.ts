import { type NextRequest, NextResponse } from "next/server";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { tblAccount } from "@/db/schema";
import { carLicense } from "@/db/schema/car_license";
import { AuthError, requireAuth } from "@/lib/auth";

const updateCarLicenseSchema = z.object({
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
  print_status: z.enum(["Y", "N"]).optional(),
  ac_id: z.preprocess(
    (val) => {
      if (val === "" || val === undefined || val === null) return null;
      const num = Number(val);
      return Number.isFinite(num) ? num : val;
    },
    z.number().int().positive("รหัสบุคลากรไม่ถูกต้อง").nullable().optional(),
  ),
});

const patchPrintStatusSchema = z.object({
  print_status: z.enum(["Y", "N"]),
});

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function canManageCars(role: string): boolean {
  return role === "admin" || role === "member";
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);
    if (!canManageCars(user.ac_role)) {
      return NextResponse.json(
        { success: false, message: "ไม่มีสิทธิ์แก้ไขข้อมูลทะเบียนรถ" },
        { status: 403 },
      );
    }

    const { id: rawId } = await context.params;
    const carLicenseId = parseId(rawId);
    if (!carLicenseId) {
      return NextResponse.json(
        { success: false, message: "รหัสทะเบียนรถไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, message: "รูปแบบข้อมูลที่ส่งมาไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const parsed = updateCarLicenseSchema.safeParse(body);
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

    const [existingRecord] = await db
      .select({ car_license_id: carLicense.car_license_id })
      .from(carLicense)
      .where(eq(carLicense.car_license_id, carLicenseId))
      .limit(1);

    if (!existingRecord) {
      return NextResponse.json(
        { success: false, message: "ไม่พบข้อมูลทะเบียนรถที่ต้องการแก้ไข" },
        { status: 404 },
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

    await db
      .update(carLicense)
      .set({
        car_license: cleanedPlate,
        car_province: input.car_province?.trim() || null,
        car_brand: input.car_brand?.trim() || null,
        car_model: input.car_model?.trim() || null,
        car_color: input.car_color?.trim() || null,
        car_type: input.car_type?.trim() || null,
        ...(input.print_status ? { print_status: input.print_status } : {}),
        ac_id: input.ac_id ?? null,
      })
      .where(eq(carLicense.car_license_id, carLicenseId));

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
    console.error("[PUT /api/cars/[id] ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถแก้ไขข้อมูลทะเบียนรถได้" },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);
    if (!canManageCars(user.ac_role)) {
      return NextResponse.json(
        { success: false, message: "ไม่มีสิทธิ์เปลี่ยนสถานะการพิมพ์" },
        { status: 403 },
      );
    }

    const { id: rawId } = await context.params;
    const carLicenseId = parseId(rawId);
    if (!carLicenseId) {
      return NextResponse.json(
        { success: false, message: "รหัสทะเบียนรถไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = patchPrintStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "สถานะการพิมพ์ไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const [existingRecord] = await db
      .select({ car_license_id: carLicense.car_license_id })
      .from(carLicense)
      .where(eq(carLicense.car_license_id, carLicenseId))
      .limit(1);

    if (!existingRecord) {
      return NextResponse.json(
        { success: false, message: "ไม่พบข้อมูลทะเบียนรถ" },
        { status: 404 },
      );
    }

    await db
      .update(carLicense)
      .set({ print_status: parsed.data.print_status })
      .where(eq(carLicense.car_license_id, carLicenseId));

    return NextResponse.json({
      success: true,
      message: "อัปเดตสถานะการพิมพ์สำเร็จ",
      data: {
        car_license_id: carLicenseId,
        print_status: parsed.data.print_status,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[PATCH /api/cars/[id] ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถอัปเดตสถานะการพิมพ์ได้" },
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
    if (!canManageCars(user.ac_role)) {
      return NextResponse.json(
        { success: false, message: "ไม่มีสิทธิ์ลบข้อมูลทะเบียนรถ" },
        { status: 403 },
      );
    }

    const { id: rawId } = await context.params;
    const carLicenseId = parseId(rawId);
    if (!carLicenseId) {
      return NextResponse.json(
        { success: false, message: "รหัสทะเบียนรถไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const [existingRecord] = await db
      .select({ car_license_id: carLicense.car_license_id })
      .from(carLicense)
      .where(eq(carLicense.car_license_id, carLicenseId))
      .limit(1);

    if (!existingRecord) {
      return NextResponse.json(
        { success: false, message: "ไม่พบข้อมูลทะเบียนรถที่ต้องการลบ" },
        { status: 404 },
      );
    }

    await db
      .delete(carLicense)
      .where(eq(carLicense.car_license_id, carLicenseId));

    return NextResponse.json({
      success: true,
      message: "ลบทะเบียนรถสำเร็จ",
      data: { car_license_id: carLicenseId },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[DELETE /api/cars/[id] ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถลบทะเบียนรถได้" },
      { status: 500 },
    );
  }
}
