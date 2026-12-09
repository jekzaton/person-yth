import {
  date,
  datetime,
  double,
  int,
  mysqlTable,
  varchar,
} from "drizzle-orm/mysql-core";

// ======================================================
// 1. ตารางค่าตอบแทน / OT (fin_ot)
// ======================================================
export const finOt = mysqlTable("fin_ot", {
  otId: int("ot_id").primaryKey().autoincrement().notNull(),
  userId: int("user_id"),
  otDateUpload: date("ot_date_upload", { mode: "string" }),
  otDatePay: date("ot_date_pay", { mode: "string" }),
  gMonth: date("g_month", { mode: "string" }),

  // รายรับ (G = Gain / Income)
  gMoneyOt: double("g_money_ot", { precision: 10, scale: 2, unsigned: true }),
  gMoneyC11: double("g_money_c11", { precision: 10, scale: 2, unsigned: true }),
  c11SMpay: date("c11s_mpay", { mode: "string" }),
  c11EMpay: date("c11e_mpay", { mode: "string" }),
  gMoneyNotPracmed: double("g_money_not_pracmed", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  notPracmedsMpay: date("not_pracmeds_mpay", { mode: "string" }),
  notPracmedeMpay: date("not_pracmede_mpay", { mode: "string" }),
  gMoneyPtsA: double("g_money_pts_a", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  gMoneyPtsB: double("g_money_pts_b", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  ptssMpay: date("ptss_mpay", { mode: "string" }),
  ptseMpay: date("ptse_mpay", { mode: "string" }),
  gMoneyCoffers: double("g_money_coffers", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  gMoneyEduChild: double("g_money_edu_child", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  gMoneyPostmortemExam: double("g_money_postmortem_exam", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  gMoneySum: double("g_money_sum", { precision: 10, scale: 2, unsigned: true }),

  // รายหัก (D = Deduction)
  dMoneyTax: double("d_money_tax", { precision: 10, scale: 2, unsigned: true }),
  dMoneyInsurance: double("d_money_insurance", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  dMoneyCooperative: double("d_money_cooperative", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  dMoneyElectricWater: double("d_money_electric_water", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  dMoneyFlatCable: double("d_money_flat_cable", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  dMoneyMinimart: double("d_money_minimart", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),

  // รับสุทธิ
  netIncomeKtb: double("net_income_ktb", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  netIncomeScb: double("net_income_scb", {
    precision: 10,
    scale: 2,
    unsigned: true,
  }),
  userBank: varchar("user_bank", { length: 5 }),
});

// ======================================================
// 2. ตารางเงินเดือน (fin_salary)
// ======================================================
export const finSalary = mysqlTable("fin_salary", {
  salaryId: int("salary_id").primaryKey().autoincrement().notNull(),
  salaryDateUpload: date("salary_date_upload", { mode: "string" }),
  salaryDatePay: date("salary_date_pay", { mode: "string" }),
  gMonth: date("g_month", { mode: "string" }),
  userId: int("user_id"),

  // รายรับเงินเดือน
  gSalary: double("g_salary", { precision: 10, scale: 2 }),
  gSalaryOverdue: double("g_salary_overdue", { precision: 10, scale: 2 }),
  gPksOverdue: double("g_pks_overdue", { precision: 10, scale: 2 }),
  gSalaySum: double("g_salay_sum", { precision: 10, scale: 2 }),

  // รายหักเงินเดือน
  dCks: double("d_cks", { precision: 10, scale: 2 }),
  dPks: double("d_pks", { precision: 10, scale: 2 }),
  dMoneyRefund: double("d_money_refund", { precision: 10, scale: 2 }),
  dMoneyCooperative: double("d_money_cooperative", { precision: 10, scale: 2 }),
  dMoneyGsb: double("d_money_gsb", { precision: 10, scale: 2 }),
  dMoneyFund: double("d_money_fund", { precision: 10, scale: 2 }),

  // รับสุทธิ
  netIncomeKtb: double("net_income_ktb", { precision: 10, scale: 2 }),
  netIncomeScb: double("net_income_scb", { precision: 10, scale: 2 }),
  userBank: varchar("user_bank", { length: 5 }),
  userType: varchar("user_type", { length: 2 }),
});

// ======================================================
// 3. ตารางสิทธิ์การเงิน (permission)
// ======================================================
export const permission = mysqlTable("permission", {
  idPermission: int("id_permission").primaryKey().autoincrement().notNull(),
  idUserPermission: varchar("id_user_permission", { length: 15 }),
  permission: varchar("permission", { length: 5 }),
});

// ======================================================
// 4. ตาราง Token (token)
// ======================================================
export const token = mysqlTable("token", {
  id: int("id").primaryKey().autoincrement().notNull(),
  token: varchar("token", { length: 200 }),
  timeToken: datetime("time_token", { mode: "string" }),
  userId: int("user_id"),
});

// ======================================================
// 5. ตารางประเภทบุคลากรฝั่งการเงิน (user_type)
// ======================================================
export const userType = mysqlTable("user_type", {
  userTypeId: int("user_type_id").primaryKey().autoincrement().notNull(),
  userTypeName: varchar("user_type_name", { length: 30 }),
});

// ======================================================
// INFERRED TYPES
// ======================================================
export type FinOtItem = typeof finOt.$inferSelect;
export type FinSalaryItem = typeof finSalary.$inferSelect;
export type FinPermissionItem = typeof permission.$inferSelect;
export type FinTokenItem = typeof token.$inferSelect;
export type FinUserTypeItem = typeof userType.$inferSelect;
