export interface FinSalaryRecord {
  salaryId: number;
  salaryDateUpload?: string | null;
  salaryDatePay?: string | null;
  gMonth?: string | null;
  userId?: number | null;

  // รายรับเงินเดือน
  gSalary?: number | null;
  gSalaryOverdue?: number | null;
  gPksOverdue?: number | null;
  gSalaySum?: number | null;

  // รายหักเงินเดือน
  dCks?: number | null;
  dPks?: number | null;
  dMoneyRefund?: number | null;
  dMoneyCooperative?: number | null;
  dMoneyGsb?: number | null;
  dMoneyFund?: number | null;
  dMoneyOther?: number | null;

  // รับสุทธิและธนาคาร
  netIncomeKtb?: number | null;
  netIncomeScb?: number | null;
  userBank?: string | null;
  userType?: string | null;

  // ข้อมูลเสริม
  bankName?: string | null;
  bankAccountNumber?: string | null;
  fullName?: string | null;
  positionName?: string | null;
  departmentName?: string | null;
}

export interface FinOtRecord {
  otId: number;
  userId?: number | null;
  otDateUpload?: string | null;
  otDatePay?: string | null;
  gMonth?: string | null;

  // รายรับค่าตอบแทน / OT
  gMoneyOt?: number | null;
  gMoneyC11?: number | null;
  c11SMpay?: string | null;
  c11EMpay?: string | null;
  gMoneyNotPracmed?: number | null;
  notPracmedsMpay?: string | null;
  notPracmedeMpay?: string | null;
  gMoneyPtsA?: number | null;
  gMoneyPtsB?: number | null;
  ptssMpay?: string | null;
  ptseMpay?: string | null;
  gMoneyCoffers?: number | null;
  gMoneyEduChild?: number | null;
  gMoneyPostmortemExam?: number | null;
  gMoneySum?: number | null;

  // รายหักค่าตอบแทน / OT
  dMoneyTax?: number | null;
  dMoneyInsurance?: number | null;
  dMoneyCooperative?: number | null;
  dMoneyElectricWater?: number | null;
  dMoneyFlatCable?: number | null;
  dMoneyMinimart?: number | null;

  // รับสุทธิและธนาคาร
  netIncomeKtb?: number | null;
  netIncomeScb?: number | null;
  userBank?: string | null;

  // ข้อมูลเสริม
  bankName?: string | null;
  bankAccountNumber?: string | null;
  fullName?: string | null;
  positionName?: string | null;
  departmentName?: string | null;
}

export type FinOtSlipRecord = FinOtRecord;

export interface FinPersonProfile {
  ac_id?: number;
  ac_pname?: string | null;
  ac_fname?: string | null;
  ac_lname?: string | null;
  dep_name?: string | null;
  ps_name?: string | null;
  bank_name?: string | null;
  bank_account?: string | null;
}

export interface CertificateLedgerRow {
  no: number;
  label: string;
  amount: number;
}

export interface CertificateDocumentData {
  id: string;
  badgeLabel: string;
  title: string;
  hospitalName: string;
  payDateLabel: string;
  monthLabel: string;
  bankLabel: string;
  accountNumber: string;
  fullName: string;
  positionName?: string;
  departmentName: string;
  incomeRows: CertificateLedgerRow[];
  deductionRows: CertificateLedgerRow[];
  totalIncome: number;
  totalDeduction: number;
  netIncome: number;
}

const THAI_MONTHS_FULL = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
] as const;

const THAI_MONTHS_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
] as const;

export function toNum(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatMoney(value: number | string | null | undefined): string {
  return toNum(value).toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function parseDateParts(dateStr: string | null | undefined): {
  year: number;
  month: number;
  day: number;
} | null {
  if (!dateStr) return null;
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function formatThaiMonthYear(dateStr: string | null | undefined): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr?.trim() || "-";
  const buddhistYear = parts.year > 2400 ? parts.year : parts.year + 543;
  return `${THAI_MONTHS_FULL[parts.month - 1]} ${buddhistYear}`;
}

export function formatShortThaiMonthYY(
  dateStr: string | null | undefined,
  fallbackDateStr?: string | null,
): string {
  const parts = parseDateParts(dateStr) ?? parseDateParts(fallbackDateStr);
  if (!parts) return "";
  const buddhistYear = parts.year > 2400 ? parts.year : parts.year + 543;
  const shortYY = String(buddhistYear).slice(-2);
  return `${THAI_MONTHS_SHORT[parts.month - 1]} ${shortYY}`;
}

export function formatThaiFullDate(dateStr: string | null | undefined): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr?.trim() || "-";
  const buddhistYear = parts.year > 2400 ? parts.year : parts.year + 543;
  return `${parts.day} ${THAI_MONTHS_FULL[parts.month - 1]} ${buddhistYear}`;
}

export function extractBuddhistYear(dateStr: string | null | undefined): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return "";
  const buddhistYear = parts.year > 2400 ? parts.year : parts.year + 543;
  return String(buddhistYear);
}

export function formatIssuedThaiDateTime(date: Date = new Date()): string {
  const day = date.getDate();
  const monthShort = THAI_MONTHS_SHORT[date.getMonth()];
  const buddhistYear = date.getFullYear() + 543;
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${day} ${monthShort} ${buddhistYear} เวลา ${hh}:${mm}:${ss} น.`;
}

export function resolveBankName(
  item: {
    bankName?: string | null;
    userBank?: string | null;
    netIncomeKtb?: number | null;
    netIncomeScb?: number | null;
  },
  fallbackBank?: string | null,
): string {
  if (item.bankName?.trim()) return item.bankName.trim();
  if (fallbackBank?.trim()) return fallbackBank.trim();

  const code = item.userBank?.trim().toUpperCase();
  if (code === "006" || code === "KTB" || code === "1") return "ธนาคารกรุงไทย";
  if (code === "014" || code === "SCB" || code === "2") return "ธนาคารไทยพาณิชย์";
  if (code === "030" || code === "GSB") return "ธนาคารออมสิน";
  if (code === "004" || code === "KBANK") return "ธนาคารกสิกรไทย";

  const ktb = toNum(item.netIncomeKtb);
  const scb = toNum(item.netIncomeScb);
  if (ktb > 0 && scb > 0) return "ธนาคารกรุงไทย / ไทยพาณิชย์";
  if (ktb > 0) return "ธนาคารกรุงไทย";
  if (scb > 0) return "ธนาคารไทยพาณิชย์";

  return code ? `รหัสธนาคาร ${code}` : "-";
}

// ======================================================
// SALARY CALCULATIONS & ADAPTER
// ======================================================

export function calculateSalarySummary(item: FinSalaryRecord) {
  const salary = toNum(item.gSalary);
  const salaryOverdue = toNum(item.gSalaryOverdue);
  const pksOverdue = toNum(item.gPksOverdue);
  const rawIncomeSum = toNum(item.gSalaySum);

  const baseSum = salary + salaryOverdue + pksOverdue;
  const extraIncome =
    rawIncomeSum > baseSum + 0.009 ? rawIncomeSum - baseSum : 0;
  const otherIncome = pksOverdue + extraIncome;
  const totalIncome = rawIncomeSum > 0 ? rawIncomeSum : baseSum;

  const dCks = toNum(item.dCks);
  const dSocialSecurity = toNum(item.dPks);
  const dStudentLoan = toNum(item.dMoneyRefund);
  const dCooperative = toNum(item.dMoneyCooperative);
  const dGsbInsurance = toNum(item.dMoneyGsb);
  const dOther = toNum(item.dMoneyFund) + toNum(item.dMoneyOther);

  const totalDeduction =
    dCks +
    dSocialSecurity +
    dStudentLoan +
    dCooperative +
    dGsbInsurance +
    dOther;

  const bankNet = toNum(item.netIncomeKtb) + toNum(item.netIncomeScb);
  const netIncome =
    bankNet > 0 ? bankNet : Math.max(0, totalIncome - totalDeduction);

  return {
    salary,
    salaryOverdue,
    otherIncome,
    totalIncome,
    dCks,
    dSocialSecurity,
    dStudentLoan,
    dCooperative,
    dGsbInsurance,
    dOther,
    totalDeduction,
    netIncome,
  };
}

export function buildSalaryCertificateData(
  item: FinSalaryRecord,
  defaults: {
    fullName: string;
    positionName: string;
    departmentName: string;
    accountNumber: string;
    fallbackBankName?: string | null;
  },
): CertificateDocumentData {
  const s = calculateSalarySummary(item);

  return {
    id: `salary-${item.salaryId}`,
    badgeLabel: "เงินเดือน",
    title: "ใบรับรองการจ่ายเงินเดือน",
    hospitalName: "โรงพยาบาลยางตลาด",
    payDateLabel: formatThaiFullDate(item.salaryDatePay),
    monthLabel: formatThaiMonthYear(item.gMonth),
    bankLabel: resolveBankName(item, defaults.fallbackBankName),
    accountNumber:
      item.bankAccountNumber?.trim() || defaults.accountNumber.trim() || "",
    fullName: item.fullName?.trim() || defaults.fullName || "-",
    positionName: item.positionName?.trim() || defaults.positionName || "-",
    departmentName:
      item.departmentName?.trim() || defaults.departmentName || "-",
    incomeRows: [
      { no: 1, label: "เงินเดือน", amount: s.salary },
      { no: 2, label: "เงินเดือนตกเบิก", amount: s.salaryOverdue },
      { no: 3, label: "เงินอื่นๆ", amount: s.otherIncome },
    ],
    deductionRows: [
      { no: 1, label: "ฌกส", amount: s.dCks },
      { no: 2, label: "ประกันฯ", amount: s.dSocialSecurity },
      { no: 3, label: "กยศ.", amount: s.dStudentLoan },
      { no: 4, label: "สหกรณ์ สามัญ", amount: s.dCooperative },
      { no: 5, label: "ธนาคารออมสิน ประกันฯ", amount: s.dGsbInsurance },
      { no: 6, label: "อื่นๆ", amount: s.dOther },
    ],
    totalIncome: s.totalIncome,
    totalDeduction: s.totalDeduction,
    netIncome: s.netIncome,
  };
}

// ======================================================
// OT CALCULATIONS & ADAPTER (ตรงตามแบบฟอร์มใบรับรองการจ่ายเงินตอบแทนนอกเวลาราชการ)
// ======================================================

export function calculateOtSummary(item: FinOtRecord) {
  const otOutsideHours = toNum(item.gMoneyOt); // 1. ค่าตอบแทนนอกเวลาราชการ
  const c11Amount = toNum(item.gMoneyC11); // 2. ค่าตอบแทน ฉ.11
  const ptsAmount = toNum(item.gMoneyPtsA) + toNum(item.gMoneyPtsB); // 3. เงิน พ.ต.ส.
  const nonClinicalAmount = toNum(item.gMoneyNotPracmed); // 4. เงินไม่ปฏิบัติเวช
  const salaryOverdueAmount = 0; // 5. เงินเดือนตกเบิก
  const postmortemAmount = toNum(item.gMoneyPostmortemExam); // 6. ค่าชันสูตรพลิกศพ
  const coopCovidAmount = toNum(item.gMoneyCoffers); // 7. สหกรณ์ฯ/COVID19
  const childEduAmount = toNum(item.gMoneyEduChild); // 7. ไข้นอก/การศึกษาบุตร

  const baseSum =
    otOutsideHours +
    c11Amount +
    ptsAmount +
    nonClinicalAmount +
    salaryOverdueAmount +
    postmortemAmount +
    coopCovidAmount +
    childEduAmount;

  const rawSum = toNum(item.gMoneySum);
  const totalIncome = rawSum > 0 ? rawSum : baseSum;

  const dTax = toNum(item.dMoneyTax); // 1. ภาษี
  const dInsurance = toNum(item.dMoneyInsurance); // 2. ประกันฯ
  const dFund = 0; // 3. กองทุน
  const dWaterElectric = toNum(item.dMoneyElectricWater); // 4. ค่าน้ำประปา/ไฟฟ้า
  const dCableCleaning = toNum(item.dMoneyFlatCable); // 5. เคเบิล/ทำความสะอาด/อื่นๆ
  const dCoopStore =
    toNum(item.dMoneyCooperative) + toNum(item.dMoneyMinimart); // 5. สหกรณ์ ร้านค้า
  const dOther = 0; // 6. อื่นๆ

  const totalDeduction =
    dTax +
    dInsurance +
    dFund +
    dWaterElectric +
    dCableCleaning +
    dCoopStore +
    dOther;

  const bankNet = toNum(item.netIncomeKtb) + toNum(item.netIncomeScb);
  const netIncome =
    bankNet > 0 ? bankNet : Math.max(0, totalIncome - totalDeduction);

  return {
    otOutsideHours,
    c11Amount,
    ptsAmount,
    nonClinicalAmount,
    salaryOverdueAmount,
    postmortemAmount,
    coopCovidAmount,
    childEduAmount,
    totalIncome,
    dTax,
    dInsurance,
    dFund,
    dWaterElectric,
    dCableCleaning,
    dCoopStore,
    dOther,
    totalDeduction,
    netIncome,
  };
}

export function buildOtCertificateData(
  item: FinOtRecord,
  defaults: {
    fullName: string;
    departmentName: string;
    accountNumber: string;
    fallbackBankName?: string | null;
  },
): CertificateDocumentData {
  const s = calculateOtSummary(item);
  const c11Period = formatShortThaiMonthYY(item.c11SMpay, item.gMonth);
  const c11Label = c11Period
    ? `ค่าตอบแทน ฉ.11 (${c11Period})`
    : "ค่าตอบแทน ฉ.11";

  return {
    id: `ot-${item.otId}`,
    badgeLabel: "ค่าตอบแทน / OT",
    title: "ใบรับรองการจ่ายเงินตอบแทนนอกเวลาราชการ",
    hospitalName: "โรงพยาบาลยางตลาด",
    payDateLabel: formatThaiFullDate(item.otDatePay),
    monthLabel: formatThaiMonthYear(item.gMonth),
    bankLabel: resolveBankName(item, defaults.fallbackBankName),
    accountNumber:
      item.bankAccountNumber?.trim() || defaults.accountNumber.trim() || "",
    fullName: item.fullName?.trim() || defaults.fullName || "-",
    departmentName:
      item.departmentName?.trim() || defaults.departmentName || "-",
    incomeRows: [
      { no: 1, label: "ค่าตอบแทนนอกเวลาราชการ", amount: s.otOutsideHours },
      { no: 2, label: c11Label, amount: s.c11Amount },
      { no: 3, label: "เงิน พ.ต.ส.", amount: s.ptsAmount },
      { no: 4, label: "เงินไม่ปฏิบัติเวช", amount: s.nonClinicalAmount },
      { no: 5, label: "เงินเดือนตกเบิก", amount: s.salaryOverdueAmount },
      { no: 6, label: "ค่าชันสูตรพลิกศพ", amount: s.postmortemAmount },
      { no: 7, label: "สหกรณ์ฯ/COVID19", amount: s.coopCovidAmount },
      { no: 7, label: "ไข้นอก/การศึกษาบุตร", amount: s.childEduAmount },
    ],
    deductionRows: [
      { no: 1, label: "ภาษี", amount: s.dTax },
      { no: 2, label: "ประกันฯ", amount: s.dInsurance },
      { no: 3, label: "กองทุน", amount: s.dFund },
      { no: 4, label: "ค่าน้ำประปา/ไฟฟ้า", amount: s.dWaterElectric },
      { no: 5, label: "เคเบิล/ทำความสะอาด/อื่นๆ", amount: s.dCableCleaning },
      { no: 5, label: "สหกรณ์ ร้านค้า", amount: s.dCoopStore },
      { no: 6, label: "อื่นๆ", amount: s.dOther },
    ],
    totalIncome: s.totalIncome,
    totalDeduction: s.totalDeduction,
    netIncome: s.netIncome,
  };
}
