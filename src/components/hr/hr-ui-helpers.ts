import type {
  AttendanceStatus,
  EmployeeType,
  EmploymentStatus,
  SalaryPaymentStatus,
  ShiftType,
  SupportStatus,
} from '@/types/hr';

export type BadgeTone = 'green' | 'red' | 'orange' | 'blue' | 'gray';

const TONE_CLASS: Record<BadgeTone, string> = {
  green: 'bg-[#e6f5ed] text-[#18865b]',
  red: 'bg-[#fff0f1] text-[#d92332]',
  orange: 'bg-[#fff4e4] text-[#d58a24]',
  blue: 'bg-[#eaf1fb] text-[#315f9d]',
  gray: 'bg-[#eef0f3] text-[#697586]',
};

export function badgeClassName(tone: BadgeTone): string {
  return `inline-block rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ${TONE_CLASS[tone]}`;
}

export function formatMoney(amount: number): string {
  return `NT$${Number(amount).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export const EMPLOYEE_TYPE_META: Record<EmployeeType, { label: string; tone: BadgeTone }> = {
  FULL_TIME: { label: '正職 (FULL_TIME)', tone: 'blue' },
  PART_TIME: { label: '計時 PT (PART_TIME)', tone: 'orange' },
};

export const EMPLOYMENT_STATUS_META: Record<EmploymentStatus, { label: string; tone: BadgeTone }> =
  {
    ACTIVE: { label: '在職', tone: 'green' },
    ON_LEAVE: { label: '留停／請假', tone: 'orange' },
    RESIGNED: { label: '離職', tone: 'gray' },
  };

export const SHIFT_TYPE_META: Record<ShiftType, { label: string; tone: BadgeTone }> = {
  MORNING: { label: '早班 (MORNING)', tone: 'blue' },
  EVENING: { label: '晚班 (EVENING)', tone: 'orange' },
};

export const ATTENDANCE_STATUS_META: Record<AttendanceStatus, { label: string; tone: BadgeTone }> =
  {
    NORMAL: { label: '正常', tone: 'green' },
    LATE: { label: '遲到', tone: 'orange' },
    EARLY_LEAVE: { label: '早退', tone: 'orange' },
    ABSENT: { label: '曠職', tone: 'red' },
    LEAVE: { label: '請假', tone: 'gray' },
  };

export const SUPPORT_STATUS_META: Record<SupportStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: '待核准', tone: 'orange' },
  APPROVED: { label: '已核准', tone: 'blue' },
  COMPLETED: { label: '已完成', tone: 'green' },
  CANCELLED: { label: '已取消', tone: 'gray' },
};

export const SALARY_STATUS_META: Record<SalaryPaymentStatus, { label: string; tone: BadgeTone }> = {
  DRAFT: { label: '草稿 (DRAFT)', tone: 'orange' },
  CONFIRMED: { label: '已確認 (CONFIRMED)', tone: 'blue' },
  PAID: { label: '已撥款 (PAID)', tone: 'green' },
};

export const PX_DEPARTMENTS = [
  '生鮮部',
  '收銀服務部',
  '乾貨理貨部',
  '烘焙麵包部',
  '小時達揀貨組',
];
