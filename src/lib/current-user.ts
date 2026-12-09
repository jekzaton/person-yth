import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify } from "jose";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import {
  tblAccount,
  departments,
  positions,
  positionType,
  type AccountRole,
} from "@/db/schema";
import type { PersonItem } from "@/types/personType";

const COOKIE_NAME = "person_yth_token";
const JWT_ISSUER = "person-yth";
const JWT_AUDIENCE = "person-yth-users";


export interface CurrentUserAuth {
  user: PersonItem;
  role: AccountRole;
  level: number;
  isAdmin: boolean;
  isMember: boolean;
  isUser: boolean;
  canManage: boolean;
}

function normalizeRole(role: unknown): AccountRole {
  if (role === "admin" || role === "member") {
    return role;
  }
  return "user";
}

function toIsoDateOnly(value: unknown): string {
  if (!value) return "";
  if (value instanceof Date) {
    return value.toISOString().split("T")[0];
  }
  return String(value);
}

function toIsoTimestamp(value: unknown): string {
  if (!value) return "";
  if (value instanceof Date) {
    return value.toISOString();
  }
  return String(value);
}


/**
 * 1. ดึงข้อมูลบุคลากรที่ล็อกอินอยู่ปัจจุบัน (ห่อด้วย React cache() เพื่อลดการ Query ซ้ำใน Request เดียวกัน)
 */
export const getCurrentUserProfile = cache(
  async (): Promise<PersonItem | null> => {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token) return null;

    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error("JWT_SECRET is missing or shorter than 32 characters");
    }

    let accountId: number | null = null;

    try {
      const encodedSecret = new TextEncoder().encode(secret);
      const { payload } = await jwtVerify(token, encodedSecret, {
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });

      const parsedId = Number(payload.ac_id ?? payload.sub);
      if (Number.isSafeInteger(parsedId) && parsedId > 0) {
        accountId = parsedId;
      }
    } catch {
      return null;
    }

    if (!accountId) return null;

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

    const { account, dep_name, ps_name, ps_name_type } = record;

    // หากบัญชีถูกระงับการใช้งาน (ac_active !== 1) ให้ถือว่าไม่มีสิทธิ์เข้าใช้งาน
    if (account.ac_active !== 1) {
      return null;
    }

    return {
      ac_id: account.ac_id,
      ac_username: account.ac_username ?? "",
      ac_cid: account.ac_cid ?? "",
      ac_hn: account.ac_hn ?? null,
      ac_birthday: toIsoDateOnly(account.ac_birthday),
      ac_pname: account.ac_pname ?? null,
      ac_fname: account.ac_fname ?? "",
      ac_lname: account.ac_lname ?? "",
      ac_nickname: account.ac_nickname ?? null,
      ac_pname_eng: account.ac_pname_eng ?? null,
      ac_fname_eng: account.ac_fname_eng ?? null,
      ac_lname_eng: account.ac_lname_eng ?? null,
      ac_email: account.ac_email ?? null,
      ac_phone_number: account.ac_phone_number ?? null,
      ac_address: account.ac_address ?? null,
      dep_id: account.dep_id ?? null,
      dep_name: dep_name ?? null,
      ps_id: account.ps_id ?? null,
      ps_name: ps_name ?? null,
      ps_type_id: account.ps_type_id ?? null,
      ps_name_type: ps_name_type ?? null,
      ac_certificate_number: account.ac_certificate_number ?? null,
      img_profile: account.img_profile ?? null,
      rfid: account.rfid ?? null,
      ac_role: normalizeRole(account.ac_role),
      level: typeof account.level === "number" ? account.level : 1,
      ac_active: account.ac_active,
      createdAt: toIsoTimestamp(account.createdAt),
      updatedAt: toIsoTimestamp(account.updatedAt),
    };
  },
);

/**
 * 2. ดึงข้อมูลผู้ใช้พร้อมแยกสิทธิ์ (ac_role) สำหรับตรวจสอบสิทธิ์ในหน้าเพจหรือ Layout
 */
export const getCurrentUserAuth = cache(
  async (): Promise<CurrentUserAuth | null> => {
    const user = await getCurrentUserProfile();
    if (!user) return null;

    const role = normalizeRole(user.ac_role);
    const isAdmin = role === "admin";
    const isMember = role === "member";
    const isUser = role === "user";

    return {
      user,
      role,
      level: user.level,
      isAdmin,
      isMember,
      isUser,
      canManage: isAdmin || isMember,
    };
  },
);

/**
 * 3. บังคับตรวจสอบการล็อกอินใน Server Component (หากไม่พบจะ Redirect ไปหน้า Login ทันที)
 */
export async function requireCurrentUser(
  locale: string,
): Promise<CurrentUserAuth> {
  const auth = await getCurrentUserAuth();
  if (!auth) {
    redirect(`/${locale}`);
  }
  return auth;
}

/**
 * 4. บังคับตรวจสอบสิทธิ์ตาม Role ที่อนุญาต (หากไม่มีสิทธิ์จะ Redirect ไปหน้า Dashboard)
 */
export async function requireRole(
  locale: string,
  allowedRoles: readonly AccountRole[],
): Promise<CurrentUserAuth> {
  const auth = await requireCurrentUser(locale);
  if (!allowedRoles.includes(auth.role)) {
    redirect(`/${locale}/profile`);
  }
  return auth;
}
