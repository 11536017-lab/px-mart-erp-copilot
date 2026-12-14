/**
 * 全聯（PX Mart）ERP — 人力資源模組（HR Module）TypeScript 型別與 Enum 定義
 * 單一資料來源：.agents/skills/px-mart-erp-copilot/references/schema-catalog.json
 * 篩選條件：--module hr（僅包含 5 張 HR 模組資料表）
 *
 * 治理提醒：
 * - 嚴禁私自增刪或改名任何資料表與欄位。
 * - store_id / original_store_id / support_store_id 為外部代碼參照（stores.id），尚未建置 stores 主檔表。
 */

// ============================================================================
// Enum 定義（HR Module）
// ============================================================================

/** 員工類型（正職 / 計時 PT） */
export const EmployeeType = {
  FULL_TIME: 'FULL_TIME',
  PART_TIME: 'PART_TIME',
} as const;
export type EmployeeType = (typeof EmployeeType)[keyof typeof EmployeeType];

/** 在職狀態 */
export const EmploymentStatus = {
  ACTIVE: 'ACTIVE',
  ON_LEAVE: 'ON_LEAVE',
  RESIGNED: 'RESIGNED',
} as const;
export type EmploymentStatus = (typeof EmploymentStatus)[keyof typeof EmploymentStatus];

/** 班別（早班／晚班） */
export const ShiftType = {
  MORNING: 'MORNING',
  EVENING: 'EVENING',
} as const;
export type ShiftType = (typeof ShiftType)[keyof typeof ShiftType];

/** 出勤狀態 */
export const AttendanceStatus = {
  NORMAL: 'NORMAL',
  LATE: 'LATE',
  EARLY_LEAVE: 'EARLY_LEAVE',
  ABSENT: 'ABSENT',
  LEAVE: 'LEAVE',
} as const;
export type AttendanceStatus = (typeof AttendanceStatus)[keyof typeof AttendanceStatus];

/** 跨店支援狀態 */
export const SupportStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type SupportStatus = (typeof SupportStatus)[keyof typeof SupportStatus];

/** 薪資狀態 */
export const SalaryPaymentStatus = {
  DRAFT: 'DRAFT',
  CONFIRMED: 'CONFIRMED',
  PAID: 'PAID',
} as const;
export type SalaryPaymentStatus = (typeof SalaryPaymentStatus)[keyof typeof SalaryPaymentStatus];

// ============================================================================
// Table Interfaces（HR Module — 5 Tables）
// ============================================================================

/** 員工資訊表 (employees) */
export interface Employee {
  /** 員工編號 (PK) */
  id: string;
  /** 所屬門市 (External -> stores.id) */
  store_id: string;
  /** 員工姓名 */
  name: string;
  /** 員工類型（正職/PT） */
  employee_type: EmployeeType;
  /** 所屬部門 */
  department: string;
  /** 聯絡電話 */
  phone: string;
  /** 到職日期 (YYYY-MM-DD) */
  hire_date: string;
  /** 在職狀態 */
  employment_status: EmploymentStatus;
  /** 能力資格 */
  skills: string | null;
}

/** 員工排班表 (work_schedules) */
export interface WorkSchedule {
  /** 排班編號 (PK) */
  id: string;
  /** 員工編號 (FK -> employees.id) */
  employee_id: string;
  /** 當日排班門市 (External -> stores.id) */
  store_id: string;
  /** 排班日期 (YYYY-MM-DD) */
  work_date: string;
  /** 班別（早班／晚班） */
  shift_type: ShiftType;
  /** 預計上班時間 (HH:mm:ss) */
  start_time: string;
  /** 預計下班時間 (HH:mm:ss) */
  end_time: string;
  /** 排班部門 */
  department: string;
}

/** 出勤紀錄表 (attendance_records) */
export interface AttendanceRecord {
  /** 出勤編號 (PK) */
  id: string;
  /** 員工編號 (FK -> employees.id) */
  employee_id: string;
  /** 排班編號 (FK -> work_schedules.id) */
  schedule_id: string;
  /** 實際上班時間 (Timestamp) */
  clock_in: string | null;
  /** 實際下班時間 (Timestamp) */
  clock_out: string | null;
  /** 實際工作時數 */
  actual_work_hours: number;
  /** 加班時數 */
  overtime_hours: number;
  /** 出勤狀態 */
  attendance_status: AttendanceStatus;
}

/** 支援紀錄表 (support_records) */
export interface SupportRecord {
  /** 支援編號 (PK) */
  id: string;
  /** 支援員工編號 (FK -> employees.id) */
  employee_id: string;
  /** 原門市 (External -> stores.id) */
  original_store_id: string;
  /** 支援門市 (External -> stores.id) */
  support_store_id: string;
  /** 原部門 */
  original_department: string;
  /** 支援部門 */
  support_department: string;
  /** 支援日期 (YYYY-MM-DD) */
  support_date: string;
  /** 支援開始時間 (HH:mm:ss) */
  start_time: string;
  /** 支援結束時間 (HH:mm:ss) */
  end_time: string;
  /** 支援時數 */
  support_hours: number;
  /** 支援狀態 */
  support_status: SupportStatus;
}

/** 薪資紀錄表 (salary_records) */
export interface SalaryRecord {
  /** 薪資編號 (PK) */
  id: string;
  /** 員工編號 (FK -> employees.id) */
  employee_id: string;
  /** 薪資歸屬門市 (External -> stores.id) */
  store_id: string;
  /** 薪資年度 */
  salary_year: number;
  /** 薪資月份 */
  salary_month: number;
  /** 正職底薪 */
  base_salary: number | null;
  /** PT 時薪 */
  hourly_rate: number | null;
  /** 實際計薪工時 */
  total_work_hours: number;
  /** 加班時數 */
  overtime_hours: number;
  /** 加班費 */
  overtime_pay: number;
  /** 全勤獎金 */
  attendance_bonus: number;
  /** 其他津貼 */
  other_allowance: number;
  /** 扣款 */
  total_deduction: number;
  /** 實際應發薪資 */
  net_salary: number;
  /** 薪資狀態 */
  payment_status: SalaryPaymentStatus;
}

/** HR 模組資料集合型別（用於 Seed Data / API 回應） */
export interface HrModuleDataset {
  employees: Employee[];
  work_schedules: WorkSchedule[];
  attendance_records: AttendanceRecord[];
  support_records: SupportRecord[];
  salary_records: SalaryRecord[];
}
