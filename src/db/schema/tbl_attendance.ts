import { date, index, int, mysqlTable, time } from "drizzle-orm/mysql-core";

// ======================================================
// TABLE: tbl_attendance (บันทึกเวลาเข้า-ออกงานบุคลากร)
// ======================================================
export const tblAttendance = mysqlTable(
  "tbl_attendance",
  {
    att_id: int("att_id").primaryKey().autoincrement().notNull(),
    ac_id: int("ac_id").notNull(),
    att_date: date("att_date", { mode: "string" }).notNull(),
    time_in: time("time_in"),
    time_out: time("time_out"),
  },
  (table) => [
    index("idx_attendance_ac_id_date").on(table.ac_id, table.att_date),
    index("idx_attendance_date").on(table.att_date),
  ],
);

export type Attendance = typeof tblAttendance.$inferSelect;
export type NewAttendance = typeof tblAttendance.$inferInsert;
