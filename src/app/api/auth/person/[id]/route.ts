import { type NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { departments, positions, positionType, tblAccount } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

// แปลง "" หรือ undefined ให้เป็น null ก่อนตรวจสอบ
const emptyToNull = (val: unknown) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed === "" ? null : trimmed;
  }
  return val;
};

const optionalNullableString = (max: number, label: string) =>
  z.preprocess(
    emptyToNull,
    z
      .string()
      .max(max, `${label}ต้องไม่เกิน ${max} ตัวอักษร`)
      .nullable()
      .optional(),
  );

const optionalNullableId = (label: string) =>
  z.preprocess(
    (val) => {
      if (val === undefined) return undefined;
      if (val === null || val === "") return null;
      const num = Number(val);
      return Number.isFinite(num) ? num : val;
    },
    z.number().int().positive(`${label}ไม่ถูกต้อง`).nullable().optional(),
  );

// รองรับทั้งการแก้ไขทั้งหมด (PersonEdit) และการแก้ไขบางส่วน (Profile Cards)
const partialPersonUpdateSchema = z
  .object({
    ac_cid: z.preprocess(
      emptyToNull,
      z
        .string()
        .regex(/^\d{13}$/, "เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลัก")
        .optional(),
    ),
    ac_username: optionalNullableString(100, "ชื่อผู้ใช้งาน"),
    ac_password: z
      .string()
      .min(6, "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร")
      .max(100, "รหัสผ่านต้องไม่เกิน 100 ตัวอักษร")
      .optional(),
    ac_hn: optionalNullableString(20, "เลข HN"),

    // ชื่อ-สกุล (ไทย)
    ac_pname: optionalNullableString(50, "คำนำหน้าชื่อ"),
    ac_fname: z.preprocess(
      (val) => (typeof val === "string" ? val.trim() : val),
      z
        .string()
        .min(1, "กรุณาระบุชื่อจริง")
        .max(150, "ชื่อจริงต้องไม่เกิน 150 ตัวอักษร")
        .optional(),
    ),
    ac_lname: z.preprocess(
      (val) => (typeof val === "string" ? val.trim() : val),
      z
        .string()
        .min(1, "กรุณาระบุนามสกุล")
        .max(150, "นามสกุลต้องไม่เกิน 150 ตัวอักษร")
        .optional(),
    ),
    ac_nickname: optionalNullableString(150, "ชื่อเล่น"),

    // ชื่อ-สกุล (อังกฤษ)
    ac_pname_eng: optionalNullableString(50, "คำนำหน้าชื่อภาษาอังกฤษ"),
    ac_fname_eng: optionalNullableString(150, "ชื่อภาษาอังกฤษ"),
    ac_lname_eng: optionalNullableString(150, "นามสกุลภาษาอังกฤษ"),

    // ข้อมูลติดต่อ
    ac_email: z.preprocess(
      emptyToNull,
      z
        .string()
        .email("รูปแบบอีเมลไม่ถูกต้อง")
        .max(255, "อีเมลต้องไม่เกิน 255 ตัวอักษร")
        .nullable()
        .optional(),
    ),
    ac_phone_number: z.preprocess((val) => {
      if (val === undefined) return undefined;
      if (val === null || val === "") return null;
      if (typeof val === "string") {
        const digits = val.replace(/\D/g, "");
        return digits === "" ? null : digits;
      }
      return val;
    }, z.string().max(20, "เบอร์โทรศัพท์ต้องไม่เกิน 20 หลัก").nullable().optional()),
    ac_address: optionalNullableString(1000, "ที่อยู่"),
    ac_birthday: z.preprocess(
      emptyToNull,
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "รูปแบบวันเกิดต้องเป็น YYYY-MM-DD")
        .nullable()
        .optional(),
    ),

    // สังกัดและตำแหน่ง
    dep_id: optionalNullableId("รหัสหน่วยงาน"),
    ps_id: optionalNullableId("รหัสตำแหน่ง"),
    ps_type_id: optionalNullableId("รหัสประเภทตำแหน่ง"),

    // ใบประกอบวิชาชีพ / บัตร
    ac_certificate_number: optionalNullableString(100, "เลขที่ใบประกอบวิชาชีพ"),
    img_profile: optionalNullableString(500, "รูปโปรไฟล์"),
    rfid: optionalNullableString(100, "รหัสบัตร RFID"),

    // สิทธิ์และสถานะบัญชี
    ac_role: z.enum(["admin", "member", "user"]).optional(),
    level: z.preprocess((val) => {
      if (val === undefined) return undefined;
      const num = Number(val);
      return Number.isFinite(num) ? num : val;
    }, z.number().int().min(0).max(99).optional()),
    ac_active: z.preprocess((val) => {
      if (val === undefined) return undefined;
      const num = Number(val);
      return Number.isFinite(num) ? num : val;
    }, z.number().int().min(0).max(1).optional()),
  })
  .strict();

function parseAccountId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function fetchPersonDetail(accountId: number) {
  const rows = await db
    .select({
      account: tblAccount,
      dep_name: departments.dep_name,
      ps_name: positions.ps_name,
      ps_name_type: positionType.ps_name_type,
    })
    .from(tblAccount)
    .leftJoin(departments, eq(tblAccount.dep_id, departments.dep_id))
    .leftJoin(positions, eq(tblAccount.ps_id, positions.ps_id))
    .leftJoin(positionType, eq(tblAccount.ps_type_id, positionType.ps_type_id))
    .where(eq(tblAccount.ac_id, accountId))
    .limit(1);

  const record = rows[0];
  if (!record) return null;

  const { ac_password: _ignoredPassword, ...safeAccount } = record.account;
  void _ignoredPassword;

  return {
    ...safeAccount,
    dep_name: record.dep_name ?? null,
    ps_name: record.ps_name ?? null,
    ps_name_type: record.ps_name_type ?? null,
  };
}

// ======================================================
// GET /api/auth/person/[id]
// ======================================================
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAuth(request);

    const { id: rawId } = await context.params;
    const targetId = parseAccountId(rawId);
    if (!targetId) {
      return NextResponse.json(
        { success: false, message: "รหัสบุคลากรไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const person = await fetchPersonDetail(targetId);
    if (!person) {
      return NextResponse.json(
        { success: false, message: "ไม่พบข้อมูลบุคลากร" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "ดึงข้อมูลบุคลากรสำเร็จ",
      data: person,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[GET /api/auth/person/[id] ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถดึงข้อมูลบุคลากรได้" },
      { status: 500 },
    );
  }
}

// ======================================================
// PUT & PATCH /api/auth/person/[id] (รองรับทั้ง Full และ Partial Update)
// ======================================================
async function handleUpdatePerson(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const currentUser = await requireAuth(request);

    const { id: rawId } = await context.params;
    const targetId = parseAccountId(rawId);
    if (!targetId) {
      return NextResponse.json(
        { success: false, message: "รหัสบุคลากรไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const isSelf = currentUser.ac_id === targetId;
    const isAdmin = currentUser.ac_role === "admin";
    const isMember = currentUser.ac_role === "member";

    if (!isSelf && !isAdmin && !isMember) {
      return NextResponse.json(
        { success: false, message: "ไม่มีสิทธิ์แก้ไขข้อมูลบุคลากรรายนี้" },
        { status: 403 },
      );
    }

    const rawBody: unknown = await request.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      return NextResponse.json(
        { success: false, message: "รูปแบบข้อมูลที่ส่งมาไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    // ตัดฟิลด์อ่านอย่างเดียว (Joined / System fields) ที่อาจติดมาจาก State ฝั่ง Client
    const bodyCopy = { ...(rawBody as Record<string, unknown>) };
    delete bodyCopy.ac_id;
    delete bodyCopy.dep_name;
    delete bodyCopy.ps_name;
    delete bodyCopy.ps_name_type;
    delete bodyCopy.createdAt;
    delete bodyCopy.updatedAt;

    const parsed = partialPersonUpdateSchema.safeParse(bodyCopy);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          success: false,
          message: firstIssue?.message ?? "ข้อมูลที่ส่งมาไม่ถูกต้อง",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;

    // ตรวจสอบว่ามีบัญชีนี้อยู่จริง
    const [existingAccount] = await db
      .select({
        ac_id: tblAccount.ac_id,
        ac_role: tblAccount.ac_role,
      })
      .from(tblAccount)
      .where(eq(tblAccount.ac_id, targetId))
      .limit(1);

    if (!existingAccount) {
      return NextResponse.json(
        { success: false, message: "ไม่พบข้อมูลบุคลากรที่ต้องการแก้ไข" },
        { status: 404 },
      );
    }

    // ป้องกัน member แก้ไขข้อมูลของ admin
    if (!isAdmin && existingAccount.ac_role === "admin" && !isSelf) {
      return NextResponse.json(
        { success: false, message: "ไม่สามารถแก้ไขข้อมูลผู้ดูแลระบบได้" },
        { status: 403 },
      );
    }

    // ตรวจสอบเลขบัตรประชาชนซ้ำ (เฉพาะเมื่อมีการส่ง ac_cid มาแก้ไข)
    if (data.ac_cid !== undefined) {
      const [dupCid] = await db
        .select({ ac_id: tblAccount.ac_id })
        .from(tblAccount)
        .where(
          and(
            eq(tblAccount.ac_cid, data.ac_cid),
            ne(tblAccount.ac_id, targetId),
          ),
        )
        .limit(1);

      if (dupCid) {
        return NextResponse.json(
          { success: false, message: "เลขบัตรประชาชนนี้มีอยู่ในระบบแล้ว" },
          { status: 409 },
        );
      }
    }

    // ตรวจสอบ Username ซ้ำ (เฉพาะเมื่อมีการส่ง ac_username มาแก้ไข)
    if (data.ac_username !== undefined && data.ac_username !== null) {
      const [dupUser] = await db
        .select({ ac_id: tblAccount.ac_id })
        .from(tblAccount)
        .where(
          and(
            eq(tblAccount.ac_username, data.ac_username),
            ne(tblAccount.ac_id, targetId),
          ),
        )
        .limit(1);

      if (dupUser) {
        return NextResponse.json(
          { success: false, message: "ชื่อผู้ใช้งาน (Username) นี้ซ้ำในระบบ" },
          { status: 409 },
        );
      }
    }

    // ประกอบเฉพาะฟิลด์ที่ส่งมาแก้ไขจริง (Partial Update)
    const updateValues: Partial<typeof tblAccount.$inferInsert> = {};

    if (data.ac_cid !== undefined) updateValues.ac_cid = data.ac_cid;
    if (data.ac_username !== undefined)
      updateValues.ac_username = data.ac_username;
    if (data.ac_hn !== undefined) updateValues.ac_hn = data.ac_hn;
    if (data.ac_pname !== undefined) updateValues.ac_pname = data.ac_pname;
    if (data.ac_fname !== undefined) updateValues.ac_fname = data.ac_fname;
    if (data.ac_lname !== undefined) updateValues.ac_lname = data.ac_lname;
    if (data.ac_nickname !== undefined)
      updateValues.ac_nickname = data.ac_nickname;
    if (data.ac_pname_eng !== undefined)
      updateValues.ac_pname_eng = data.ac_pname_eng;
    if (data.ac_fname_eng !== undefined)
      updateValues.ac_fname_eng = data.ac_fname_eng;
    if (data.ac_lname_eng !== undefined)
      updateValues.ac_lname_eng = data.ac_lname_eng;
    if (data.ac_email !== undefined) updateValues.ac_email = data.ac_email;
    if (data.ac_phone_number !== undefined)
      updateValues.ac_phone_number = data.ac_phone_number;
    if (data.ac_address !== undefined)
      updateValues.ac_address = data.ac_address;
    if (data.ac_birthday !== undefined)
      updateValues.ac_birthday = data.ac_birthday;
    if (data.dep_id !== undefined) updateValues.dep_id = data.dep_id;
    if (data.ps_id !== undefined) updateValues.ps_id = data.ps_id;
    if (data.ps_type_id !== undefined)
      updateValues.ps_type_id = data.ps_type_id;
    if (data.ac_certificate_number !== undefined)
      updateValues.ac_certificate_number = data.ac_certificate_number;
    if (data.img_profile !== undefined)
      updateValues.img_profile = data.img_profile;
    if (data.rfid !== undefined) updateValues.rfid = data.rfid;

    // เข้ารหัสรหัสผ่านใหม่ถ้ามีการส่ง ac_password มา
    if (data.ac_password !== undefined) {
      updateValues.ac_password = await bcrypt.hash(data.ac_password, 10);
    }

    // ฟิลด์สิทธิ์และสถานะบัญชี (เฉพาะ admin หรือ member ตามขอบเขตสิทธิ์)
    if (isAdmin) {
      if (data.ac_role !== undefined) updateValues.ac_role = data.ac_role;
      if (data.level !== undefined) updateValues.level = data.level;
      if (data.ac_active !== undefined) updateValues.ac_active = data.ac_active;
    } else if (isMember && !isSelf) {
      if (
        data.ac_role !== undefined &&
        (data.ac_role === "member" || data.ac_role === "user")
      ) {
        updateValues.ac_role = data.ac_role;
      }
      if (data.ac_active !== undefined) updateValues.ac_active = data.ac_active;
    }

    if (Object.keys(updateValues).length === 0) {
      return NextResponse.json(
        { success: false, message: "ไม่พบข้อมูลที่ต้องการอัปเดต" },
        { status: 400 },
      );
    }

    await db
      .update(tblAccount)
      .set(updateValues)
      .where(eq(tblAccount.ac_id, targetId));

    const updatedPerson = await fetchPersonDetail(targetId);

    return NextResponse.json({
      success: true,
      message: "บันทึกการแก้ไขข้อมูลสำเร็จ",
      data: updatedPerson,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[PUT /api/auth/person/[id] ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถบันทึกข้อมูลได้" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return handleUpdatePerson(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return handleUpdatePerson(request, context);
}

// ======================================================
// DELETE /api/auth/person/[id]
// ======================================================
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const currentUser = await requireAuth(request);
    if (currentUser.ac_role !== "admin") {
      return NextResponse.json(
        {
          success: false,
          message: "เฉพาะผู้ดูแลระบบเท่านั้นที่ลบข้อมูลบุคลากรได้",
        },
        { status: 403 },
      );
    }

    const { id: rawId } = await context.params;
    const targetId = parseAccountId(rawId);
    if (!targetId) {
      return NextResponse.json(
        { success: false, message: "รหัสบุคลากรไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    if (currentUser.ac_id === targetId) {
      return NextResponse.json(
        { success: false, message: "ไม่สามารถลบบัญชีของตนเองได้" },
        { status: 400 },
      );
    }

    await db.delete(tblAccount).where(eq(tblAccount.ac_id, targetId));

    return NextResponse.json({
      success: true,
      message: "ลบข้อมูลบุคลากรสำเร็จ",
      data: { ac_id: targetId },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[DELETE /api/auth/person/[id] ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถลบข้อมูลบุคลากรได้" },
      { status: 500 },
    );
  }
}
