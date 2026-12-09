import {
  index,
  int,
  mysqlTable,
  varchar,
} from "drizzle-orm/mysql-core";

// ======================================================
// TABLE: car_license (ทะเบียนยานพาหนะบุคลากร)
// ======================================================
export const carLicense = mysqlTable(
  "car_license",
  {
    // รหัสอ้างอิงหลัก
    car_license_id: int("car_license_id").primaryKey().autoincrement().notNull(),

    // เลขทะเบียนรถ เช่น "1กจ 9800", "ขค 5258"
    car_license: varchar("car_license", { length: 150 }).notNull(),

    // จังหวัดป้ายทะเบียน เช่น "กาฬสินธุ์", "ขอนแก่น"
    car_province: varchar("car_province", { length: 255 }),

    // ยี่ห้อรถ เช่น "Honda", "Toyota", "ISUZU"
    car_brand: varchar("car_brand", { length: 255 }),

    // รุ่นรถ เช่น "CBR150R", "yaris 1.2 egocar (G)", "D-MAX"
    car_model: varchar("car_model", { length: 255 }),

    // สีรถ เช่น "ขาว", "สีดำ", "บรอนซ์ทอง"
    car_color: varchar("car_color", { length: 255 }),

    // ประเภทรถ เช่น "จักรยานยนต์", "รถเก๋ง", "รถกระบะ", "SUV"
    car_type: varchar("car_type", { length: 255 }),

    // สถานะการพิมพ์สติกเกอร์/บัตรจอดรถ ("Y" = พิมพ์แล้ว, "N" = ยังไม่พิมพ์)
    print_status: varchar("print_status", { length: 5 }).default("N"),

    // รหัสบุคลากรเจ้าของรถ (เชื่อมกับ tbl_account.ac_id)
    ac_id: int("ac_id"),
  },
  (table) => [
    index("idx_car_license_ac_id").on(table.ac_id),
    index("idx_car_license_plate").on(table.car_license),
    index("idx_car_license_print_status").on(table.print_status),
  ],
);

// ======================================================
// TYPES
// ======================================================
export type CarLicense = typeof carLicense.$inferSelect;
export type NewCarLicense = typeof carLicense.$inferInsert;
export type CarPrintStatus = "Y" | "N";
