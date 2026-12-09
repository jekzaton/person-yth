import type { PersonRole } from "@/types/personType";

// ======================================================
// 1. MENU KEYS & ROUTE DEFINITIONS
// ======================================================

export type SidebarMenuKey =
  // Main Menu
  | "dashboard"
  | "userProfile"
  | "forms"
  | "formElements"
  | "tables"
  | "basicTables"
  | "pages"
  | "blankPage"
  | "error404"
  | "finProfile"
  | "fin"
  | "fin-ot"
  | "carProfile"
  | "workProfile"
  // Admin / Management Menu
  | "person"
  | "personnel"
  | "position"
  | "department"
  | "positionType"
  | "carmanage"
  | "cars"
  | "carType"
  | "workgroup"
  | "carbrand"
  | "charts"
  | "lineChart"
  | "barChart"
  | "uiElements"
  | "alerts"
  | "avatar"
  | "badge"
  | "buttons"
  | "images"
  | "videos"
  | "authentication"
  | "signIn"
  | "signUp";

export interface RolePermissionConfig {
  role: PersonRole;
  labelTh: string;
  labelEn: string;
  description: string;
  /** รายการ Key ของเมนูใน Sidebar ที่สถานะนี้มองเห็นได้ */
  allowedMenus: readonly SidebarMenuKey[];
  /** เส้นทาง URL ที่อนุญาตให้เข้าถึง (ป้องกันการพิมพ์ URL เข้าตรง) */
  allowedPathPrefixes: readonly string[];
}

// ======================================================
// 2. CONFIGURE MENUS PER ROLE (แก้ไขสิทธิ์แต่ละสถานะได้ที่นี่)
// ======================================================

export const ROLE_PERMISSIONS: Record<PersonRole, RolePermissionConfig> = {
  /**
   * 1. ADMIN: ผู้ดูแลระบบ (เห็นและจัดการได้ทุกเมนู)
   */
  admin: {
    role: "admin",
    labelTh: "ผู้ดูแลระบบ",
    labelEn: "Admin",
    description:
      "เข้าถึงได้ทุกเมนู จัดการข้อมูลบุคลากร โครงสร้างหน่วยงาน ยานพาหนะ และตั้งค่าระบบทั้งหมด",
    allowedMenus: [
      "dashboard",
      "userProfile",
      "workProfile",
      "carProfile",
      "finProfile",
      "fin",
      "fin-ot",
      "forms",
      "formElements",
      "tables",
      "basicTables",
      "pages",
      "blankPage",
      "error404",
      "person",
      "personnel",
      "position",
      "department",
      "positionType",
      "carmanage",
      "cars",
      "carType",
      "carbrand",
      "charts",
      "lineChart",
      "barChart",
      "uiElements",
      "alerts",
      "avatar",
      "badge",
      "buttons",
      "images",
      "videos",
      "authentication",
      "signIn",
      "signUp",
      "workgroup",
    ],
    allowedPathPrefixes: ["/"],
  },

  /**
   * 2. MEMBER: สมาชิก / เจ้าหน้าที่ผู้ปฏิบัติงาน (เห็นแดชบอร์ด โปรไฟล์ จัดการบุคลากร และจัดการรถ)
   */
  member: {
    role: "member",
    labelTh: "สมาชิก / เจ้าหน้าที่",
    labelEn: "Member",
    description:
      "เข้าถึงแดชบอร์ด ข้อมูลส่วนตัว การจัดการบุคลากร/หน่วยงาน และระบบจัดการยานพาหนะ",
    allowedMenus: [
      "dashboard",
      "userProfile",
      "workProfile",
      "carProfile",
      "finProfile",
      "fin",
      "fin-ot",
      "person",
      "personnel",
      "position",
      "department",
      "positionType",
      "carmanage",
      "cars",
      "carType",
      "carbrand",
      "workgroup",
    ],
    allowedPathPrefixes: [
      "/profile",
      "/car-profile",
      "/work-profile",
      "/fin",
      "/fin-ot",
      "/dashboard",
      "/personnel",
      "/position",
      "/department",
      "/positionType",
      "/cars",
      "/workgroup",
    ],
  },

  /**
   * 3. USER: ผู้ใช้งานทั่วไป (เห็นเฉพาะข้อมูลส่วนตัว และรายการรถพื้นฐาน)
   */
  user: {
    role: "user",
    labelTh: "ผู้ใช้งานทั่วไป",
    labelEn: "User",
    description:
      "เข้าถึงข้อมูลโปรไฟล์ส่วนตัว การแก้ไขข้อมูลติดต่อ และเปลี่ยนรหัสผ่านของตนเอง",
    allowedMenus: [
      "userProfile",
      "workProfile",
      "carProfile",
      "finProfile",
      "fin",
      "fin-ot",
      "carmanage",
      "cars",
    ],
    allowedPathPrefixes: [
      "/profile",
      "/work-profile",
      "/cars",
      "/fin",
      "/fin-ot",
      "/car-profile",
    ],
  },
};

export const ALL_ROLES: readonly PersonRole[] = ["admin", "member", "user"];

// ======================================================
// 3. HELPER FUNCTIONS
// ======================================================

/**
 * ตรวจสอบว่า Role นี้สามารถมองเห็นเมนู (menuKey) ใน Sidebar ได้หรือไม่
 */
export function canSeeMenu(
  role: PersonRole | undefined | null,
  menuKey: string,
): boolean {
  const safeRole: PersonRole =
    role === "admin" || role === "member" || role === "user" ? role : "user";

  return ROLE_PERMISSIONS[safeRole].allowedMenus.includes(
    menuKey as SidebarMenuKey,
  );
}

/**
 * ตรวจสอบว่า Role นี้สามารถเข้าหน้า Path นี้ได้หรือไม่
 */
export function canAccessRoute(
  role: PersonRole | undefined | null,
  pathname: string,
): boolean {
  const safeRole: PersonRole =
    role === "admin" || role === "member" || role === "user" ? role : "user";

  if (safeRole === "admin") return true;

  const prefixes = ROLE_PERMISSIONS[safeRole].allowedPathPrefixes;
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
