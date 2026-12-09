import { type NextRequest, NextResponse } from "next/server";
import {
  and,
  asc,
  desc,
  eq,
  isNull,
  like,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";
import { departments, positions, positionType, tblAccount } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);

    const { searchParams } = request.nextUrl;
    const rawPage = Number(searchParams.get("page") || "1");
    const rawLimit = Number(searchParams.get("limit") || "10");

    const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit =
      Number.isSafeInteger(rawLimit) && rawLimit > 0
        ? Math.min(rawLimit, 100)
        : 10;

    const search = (searchParams.get("search") || "").trim();
    const statusParam = searchParams.get("status") || "all";
    const roleParam = searchParams.get("role") || "all";
    const psTypeParam = searchParams.get("ps_type_id") || "all";

    const conditions: SQL[] = [];

    if (statusParam === "active") {
      conditions.push(eq(tblAccount.ac_active, 1));
    } else if (statusParam === "inactive") {
      conditions.push(eq(tblAccount.ac_active, 0));
    }

    if (
      roleParam === "admin" ||
      roleParam === "member" ||
      roleParam === "user"
    ) {
      conditions.push(eq(tblAccount.ac_role, roleParam));
    }

    if (psTypeParam === "unassigned") {
      conditions.push(isNull(tblAccount.ps_type_id));
    } else if (psTypeParam !== "all") {
      const parsedPsTypeId = Number(psTypeParam);
      if (Number.isSafeInteger(parsedPsTypeId) && parsedPsTypeId > 0) {
        conditions.push(eq(tblAccount.ps_type_id, parsedPsTypeId));
      }
    }

    if (search) {
      const pattern = `%${search}%`;
      const searchCond = or(
        like(tblAccount.ac_fname, pattern),
        like(tblAccount.ac_lname, pattern),
        like(tblAccount.ac_username, pattern),
        like(tblAccount.ac_cid, pattern),
        like(tblAccount.ac_hn, pattern),
        like(tblAccount.ac_phone_number, pattern),
        like(departments.dep_name, pattern),
        like(positions.ps_name, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // 1. สรุปยอดสถานะบัญชีทั้งหมด
    const [overallStats] = await db
      .select({
        total: sql<number>`COUNT(*)`,
        active: sql<number>`SUM(CASE WHEN ${tblAccount.ac_active} = 1 THEN 1 ELSE 0 END)`,
        inactive: sql<number>`SUM(CASE WHEN ${tblAccount.ac_active} = 0 THEN 1 ELSE 0 END)`,
      })
      .from(tblAccount);

    // 2. สรุปจำนวนแยกตามประเภทตำแหน่ง (ข้าราชการ, พนักงานราชการ, พกส., ลูกจ้าง ฯลฯ)
    const positionTypeRows = await db
      .select({
        ps_type_id: tblAccount.ps_type_id,
        ps_name_type: sql<string>`COALESCE(NULLIF(TRIM(${positionType.ps_name_type}), ''), 'ยังไม่ระบุประเภท')`,
        count: sql<number>`COUNT(*)`,
      })
      .from(tblAccount)
      .leftJoin(
        positionType,
        eq(tblAccount.ps_type_id, positionType.ps_type_id),
      )
      .groupBy(tblAccount.ps_type_id, positionType.ps_name_type)
      .orderBy(desc(sql<number>`COUNT(*)`), asc(positionType.ps_name_type));

    // 3. นับจำนวนรายการที่ตรงตามตัวกรองปัจจุบัน
    const [filteredCountRow] = await db
      .select({
        count: sql<number>`COUNT(*)`,
      })
      .from(tblAccount)
      .leftJoin(departments, eq(tblAccount.dep_id, departments.dep_id))
      .leftJoin(positions, eq(tblAccount.ps_id, positions.ps_id))
      .where(whereClause);

    const filteredTotal = Number(filteredCountRow?.count ?? 0);
    const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    // 4. ดึงข้อมูลบุคลากรตามหน้า
    const rows = await db
      .select({
        ac_id: tblAccount.ac_id,
        ac_cid: tblAccount.ac_cid,
        ac_username: tblAccount.ac_username,
        ac_hn: tblAccount.ac_hn,
        ac_pname: tblAccount.ac_pname,
        ac_fname: tblAccount.ac_fname,
        ac_lname: tblAccount.ac_lname,
        ac_nickname: tblAccount.ac_nickname,
        ac_pname_eng: tblAccount.ac_pname_eng,
        ac_fname_eng: tblAccount.ac_fname_eng,
        ac_lname_eng: tblAccount.ac_lname_eng,
        ac_email: tblAccount.ac_email,
        ac_phone_number: tblAccount.ac_phone_number,
        ac_birthday: tblAccount.ac_birthday,
        dep_id: tblAccount.dep_id,
        ps_id: tblAccount.ps_id,
        ps_type_id: tblAccount.ps_type_id,
        img_profile: tblAccount.img_profile,
        level: tblAccount.level,
        ac_active: tblAccount.ac_active,
        ac_role: tblAccount.ac_role,
        createdAt: tblAccount.createdAt,
        updatedAt: tblAccount.updatedAt,
        dep_name: departments.dep_name,
        ps_name: positions.ps_name,
        ps_name_type: positionType.ps_name_type,
      })
      .from(tblAccount)
      .leftJoin(departments, eq(tblAccount.dep_id, departments.dep_id))
      .leftJoin(positions, eq(tblAccount.ps_id, positions.ps_id))
      .leftJoin(
        positionType,
        eq(tblAccount.ps_type_id, positionType.ps_type_id),
      )
      .where(whereClause)
      .orderBy(
        desc(tblAccount.ac_active),
        asc(tblAccount.ac_fname),
        asc(tblAccount.ac_id),
      )
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      success: true,
      message: "ดึงข้อมูลบุคลากรสำเร็จ",
      data: rows,
      pagination: {
        page: safePage,
        limit,
        total: filteredTotal,
        totalPages,
      },
      stats: {
        total: Number(overallStats?.total ?? 0),
        active: Number(overallStats?.active ?? 0),
        inactive: Number(overallStats?.inactive ?? 0),
        positionTypeCounts: positionTypeRows.map((item) => ({
          ps_type_id: item.ps_type_id ?? null,
          ps_name_type: item.ps_name_type,
          count: Number(item.count ?? 0),
        })),
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[GET /api/auth/person ERROR]", error);
    return NextResponse.json(
      { success: false, message: "ไม่สามารถดึงข้อมูลบุคลากรได้" },
      { status: 500 },
    );
  }
}
