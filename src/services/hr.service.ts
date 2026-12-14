import type {
  AttendanceRecord,
  AttendanceStatus,
  Employee,
  EmployeeType,
  HrModuleDataset,
  SalaryPaymentStatus,
  SalaryRecord,
  SupportRecord,
  SupportStatus,
  WorkSchedule,
} from '@/types/hr';

// ============================================================================
// 型別與彙總 DTO（僅限 HR 模組使用）
// ============================================================================

export interface StoreSalarySummary {
  store_id: string;
  salary_year: number;
  salary_month: number;
  employee_count: number;
  total_net_salary: number;
  total_overtime_pay: number;
  total_attendance_bonus: number;
  confirmed_or_paid_count: number;
  all_confirmed_or_paid: boolean;
}

export interface SalaryCalculationInput {
  base_salary: number | null;
  hourly_rate: number | null;
  total_work_hours: number;
  overtime_pay: number;
  attendance_bonus: number;
  other_allowance: number;
  total_deduction: number;
}

// ============================================================================
// 1. 純商業邏輯與全聯 HR 規則驗證（前、後端共用單一公式）
// ============================================================================

/** 四捨五入至小數點後兩位，避免 JS 浮點誤差 */
export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

/** 確保時間格式為 HH:mm:ss */
export function normalizeTimeString(time: string): string {
  const trimmed = time.trim();
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00`;
  return trimmed;
}

/** 將 HH:mm 或 HH:mm:ss 轉為分鐘數 */
export function parseTimeToMinutes(time: string): number {
  const [hStr, mStr] = normalizeTimeString(time).split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

/** 計算同日兩個時間區間的時數（小時） */
export function calculateHoursBetweenTimes(startTime: string, endTime: string): number {
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);
  if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin) {
    return 0;
  }
  return roundCurrency((endMin - startMin) / 60);
}

/** 檢查兩個時間區間是否重疊 */
export function hasTimeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = parseTimeToMinutes(startA);
  const a2 = parseTimeToMinutes(endA);
  const b1 = parseTimeToMinutes(startB);
  const b2 = parseTimeToMinutes(endB);
  return a1 < b2 && a2 > b1;
}

/**
 * 檢核同員工同日排班時間是否重疊
 */
export function findScheduleConflict(
  schedules: WorkSchedule[],
  candidate: Pick<WorkSchedule, 'employee_id' | 'work_date' | 'start_time' | 'end_time'>
): WorkSchedule | undefined {
  return schedules.find(
    (s) =>
      s.employee_id === candidate.employee_id &&
      s.work_date === candidate.work_date &&
      hasTimeOverlap(candidate.start_time, candidate.end_time, s.start_time, s.end_time)
  );
}

/**
 * 依打卡時間與出勤狀態計算實際工作時數與加班時數
 * 規則：單日正常工時上限 8 小時，超過部分計入 overtime_hours
 */
export function calculateAttendanceHours(
  clockIn: string | null,
  clockOut: string | null,
  status: AttendanceStatus,
  breakHours = 0
): { actual_work_hours: number; overtime_hours: number } {
  if (status === 'ABSENT' || status === 'LEAVE' || !clockIn || !clockOut) {
    return { actual_work_hours: 0, overtime_hours: 0 };
  }
  const startMs = new Date(clockIn.replace(' ', 'T')).getTime();
  const endMs = new Date(clockOut.replace(' ', 'T')).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return { actual_work_hours: 0, overtime_hours: 0 };
  }
  const rawHours = (endMs - startMs) / (1000 * 60 * 60) - Math.max(0, breakHours);
  const actual = roundCurrency(Math.max(0, rawHours));
  const overtime = roundCurrency(Math.max(0, actual - 8));
  return { actual_work_hours: actual, overtime_hours: overtime };
}

/**
 * 檢核跨店支援紀錄是否符合規則：
 * 1. 原門市與支援門市不同，或原部門與支援部門不同
 * 2. 支援結束時間須晚於開始時間
 * 3. 支援時段不可與同日排班重疊雙計
 */
export function validateSupportRecord(
  candidate: Pick<
    SupportRecord,
    | 'employee_id'
    | 'original_store_id'
    | 'support_store_id'
    | 'original_department'
    | 'support_department'
    | 'support_date'
    | 'start_time'
    | 'end_time'
  >,
  schedules: WorkSchedule[]
): string | null {
  if (
    candidate.original_store_id === candidate.support_store_id &&
    candidate.original_department.trim() === candidate.support_department.trim()
  ) {
    return '跨店／跨部門支援之門市或部門不可完全相同。';
  }

  const startMin = parseTimeToMinutes(candidate.start_time);
  const endMin = parseTimeToMinutes(candidate.end_time);
  if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin) {
    return '支援結束時間必須晚於支援開始時間。';
  }

  const overlap = schedules.find(
    (s) =>
      s.employee_id === candidate.employee_id &&
      s.work_date === candidate.support_date &&
      hasTimeOverlap(candidate.start_time, candidate.end_time, s.start_time, s.end_time)
  );
  if (overlap) {
    return `支援時段與排班 ${overlap.id}（${overlap.start_time}~${overlap.end_time}）重疊，為避免雙重計薪請調整時段。`;
  }

  return null;
}

/**
 * 依勞基法倍率計算加班費（前 2 小時 1.34 倍、第 3 小時起 1.67 倍）
 */
export function calculateOvertimePay(
  employeeType: EmployeeType,
  baseSalary: number | null,
  hourlyRate: number | null,
  overtimeHours: number
): number {
  if (overtimeHours <= 0) return 0;
  const effectiveHourly =
    employeeType === 'FULL_TIME' ? (baseSalary ?? 0) / 240 : hourlyRate ?? 0;
  if (effectiveHourly <= 0) return 0;

  const tier1Hours = Math.min(2, overtimeHours);
  const tier2Hours = Math.max(0, overtimeHours - 2);
  return roundCurrency(effectiveHourly * 1.34 * tier1Hours + effectiveHourly * 1.67 * tier2Hours);
}

/**
 * 計算實際應發薪資 net_salary（嚴格遵循 Schema 不變式）
 * - FULL_TIME: (base_salary ?? 0) + overtime_pay + attendance_bonus + other_allowance - total_deduction
 * - PART_TIME: (hourly_rate ?? 0) * total_work_hours + overtime_pay + attendance_bonus + other_allowance - total_deduction
 */
export function calculateNetSalary(
  employeeType: EmployeeType,
  input: SalaryCalculationInput
): number {
  const basePay =
    employeeType === 'FULL_TIME'
      ? input.base_salary ?? 0
      : (input.hourly_rate ?? 0) * input.total_work_hours;

  return roundCurrency(
    basePay +
      input.overtime_pay +
      input.attendance_bonus +
      input.other_allowance -
      input.total_deduction
  );
}

/**
 * 依 salary_records 即時彙總各門市薪資（供門市薪資彙總與財務核對參考）
 */
export function summarizeStoreSalaries(
  salaries: SalaryRecord[],
  year?: number,
  month?: number
): StoreSalarySummary[] {
  const filtered = salaries.filter(
    (row) =>
      (year === undefined || row.salary_year === year) &&
      (month === undefined || row.salary_month === month)
  );

  const map = new Map<string, StoreSalarySummary>();

  for (const row of filtered) {
    const key = `${row.store_id}__${row.salary_year}__${row.salary_month}`;
    const existing = map.get(key) ?? {
      store_id: row.store_id,
      salary_year: row.salary_year,
      salary_month: row.salary_month,
      employee_count: 0,
      total_net_salary: 0,
      total_overtime_pay: 0,
      total_attendance_bonus: 0,
      confirmed_or_paid_count: 0,
      all_confirmed_or_paid: true,
    };

    existing.employee_count += 1;
    existing.total_net_salary = roundCurrency(existing.total_net_salary + row.net_salary);
    existing.total_overtime_pay = roundCurrency(existing.total_overtime_pay + row.overtime_pay);
    existing.total_attendance_bonus = roundCurrency(
      existing.total_attendance_bonus + row.attendance_bonus
    );
    if (row.payment_status === 'CONFIRMED' || row.payment_status === 'PAID') {
      existing.confirmed_or_paid_count += 1;
    } else {
      existing.all_confirmed_or_paid = false;
    }

    map.set(key, existing);
  }

  return Array.from(map.values()).sort((a, b) => a.store_id.localeCompare(b.store_id));
}

// ============================================================================
// 2. API 呼叫層（前端 Hook 透過此層操作 /api/hr/*）
// ============================================================================

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const payload = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(payload.error || `請求失敗 (${res.status})`);
  }
  return payload;
}

export async function fetchHrDataset(): Promise<HrModuleDataset> {
  return requestJson<HrModuleDataset>('/api/hr', { cache: 'no-store' });
}

export async function createEmployee(input: Employee): Promise<Employee> {
  return requestJson<Employee>('/api/hr/employees', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createWorkSchedule(
  input: Omit<WorkSchedule, 'id'> & { id?: string }
): Promise<WorkSchedule> {
  // TODO [Cross-Module -> Marketing]: 排班建立時可唯讀參考 /api/marketing/sales-orders 的門市時段單量 (store_id, created_at) 以調整尖峰早/晚班人力
  return requestJson<WorkSchedule>('/api/hr/schedules', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createAttendanceRecord(
  input: Omit<AttendanceRecord, 'id'> & { id?: string }
): Promise<AttendanceRecord> {
  return requestJson<AttendanceRecord>('/api/hr/attendance', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createSupportRecord(
  input: Omit<SupportRecord, 'id'> & { id?: string }
): Promise<SupportRecord> {
  return requestJson<SupportRecord>('/api/hr/supports', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateSupportStatus(
  id: string,
  support_status: SupportStatus
): Promise<SupportRecord> {
  return requestJson<SupportRecord>('/api/hr/supports', {
    method: 'PATCH',
    body: JSON.stringify({ id, support_status }),
  });
}

export async function createSalaryRecord(
  input: Omit<SalaryRecord, 'id' | 'net_salary'> & { id?: string }
): Promise<SalaryRecord> {
  return requestJson<SalaryRecord>('/api/hr/salaries', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateSalaryPaymentStatus(
  id: string,
  payment_status: SalaryPaymentStatus
): Promise<SalaryRecord> {
  // TODO [Cross-Module -> Finance]: 當 salary_records.payment_status 轉為 'CONFIRMED' 時，通知財務模組 POST /api/finance/payroll-payments 建立 payroll_payments (salary_record_id, paid_by, payment_date, payment_method, paid_amount) 並立帳 journal_entries (source_type='PAYROLL', source_id=salaryRecord.id, store_id)
  return requestJson<SalaryRecord>('/api/hr/salaries', {
    method: 'PATCH',
    body: JSON.stringify({ id, payment_status }),
  });
}
