import { NextResponse } from 'next/server';
import { getHrStore } from '@/lib/hr-store';
import { calculateNetSalary, roundCurrency } from '@/services/hr.service';
import { SalaryPaymentStatus, type SalaryRecord } from '@/types/hr';

const VALID_PAYMENT_STATUSES = new Set<string>(Object.values(SalaryPaymentStatus));

export async function GET() {
  return NextResponse.json(getHrStore().salary_records);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<SalaryRecord>;
    const store = getHrStore();

    const employee_id = body.employee_id?.trim();
    const store_id = body.store_id?.trim();
    const salary_year = Number(body.salary_year);
    const salary_month = Number(body.salary_month);

    if (!employee_id || !store_id || Number.isNaN(salary_year) || Number.isNaN(salary_month)) {
      return NextResponse.json({ error: '請完整填寫員工、門市與薪資年月。' }, { status: 400 });
    }

    const employee = store.employees.find((e) => e.id === employee_id);
    if (!employee) {
      return NextResponse.json({ error: `查無員工 ${employee_id}。` }, { status: 404 });
    }

    const payment_status = body.payment_status ?? SalaryPaymentStatus.DRAFT;
    if (!VALID_PAYMENT_STATUSES.has(payment_status)) {
      return NextResponse.json({ error: '無效的薪資狀態 (payment_status)。' }, { status: 400 });
    }

    const base_salary =
      employee.employee_type === 'FULL_TIME'
        ? roundCurrency(Number(body.base_salary ?? 0))
        : null;
    const hourly_rate =
      employee.employee_type === 'PART_TIME'
        ? roundCurrency(Number(body.hourly_rate ?? 0))
        : null;

    const total_work_hours = roundCurrency(Math.max(0, Number(body.total_work_hours ?? 0)));
    const overtime_hours = roundCurrency(Math.max(0, Number(body.overtime_hours ?? 0)));
    const overtime_pay = roundCurrency(Math.max(0, Number(body.overtime_pay ?? 0)));
    const attendance_bonus = roundCurrency(Math.max(0, Number(body.attendance_bonus ?? 0)));
    const other_allowance = roundCurrency(Math.max(0, Number(body.other_allowance ?? 0)));
    const total_deduction = roundCurrency(Math.max(0, Number(body.total_deduction ?? 0)));

    const net_salary = calculateNetSalary(employee.employee_type, {
      base_salary,
      hourly_rate,
      total_work_hours,
      overtime_pay,
      attendance_bonus,
      other_allowance,
      total_deduction,
    });

    const id =
      body.id?.trim() ||
      `SAL-${salary_year}${String(salary_month).padStart(2, '0')}-${String(store.salary_records.length + 1).padStart(3, '0')}`;

    if (store.salary_records.some((s) => s.id === id)) {
      return NextResponse.json({ error: `薪資編號 ${id} 已存在。` }, { status: 409 });
    }

    const created: SalaryRecord = {
      id,
      employee_id,
      store_id,
      salary_year,
      salary_month,
      base_salary,
      hourly_rate,
      total_work_hours,
      overtime_hours,
      overtime_pay,
      attendance_bonus,
      other_allowance,
      total_deduction,
      net_salary,
      payment_status,
    };

    store.salary_records.push(created);

    // TODO [Cross-Module -> Finance]: 若新建即為 CONFIRMED，需通知財務模組 POST /api/finance/payroll-payments 建立 payroll_payments (salary_record_id) 並立帳 journal_entries (source_type='PAYROLL', source_id=created.id, store_id)
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: '請求格式錯誤。' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; payment_status?: SalaryPaymentStatus };
    const store = getHrStore();

    if (!body.id || !body.payment_status || !VALID_PAYMENT_STATUSES.has(body.payment_status)) {
      return NextResponse.json({ error: '請提供有效的薪資編號與狀態。' }, { status: 400 });
    }

    const target = store.salary_records.find((s) => s.id === body.id);
    if (!target) {
      return NextResponse.json({ error: `查無薪資紀錄 ${body.id}。` }, { status: 404 });
    }

    target.payment_status = body.payment_status;

    // TODO [Cross-Module -> Finance]: 當 payment_status === 'CONFIRMED' 時，觸發財務模組建立 payroll_payments (salary_record_id=target.id, paid_amount=target.net_salary) 與 journal_entries (source_type='PAYROLL', source_id=target.id, store_id=target.store_id)
    return NextResponse.json(target);
  } catch {
    return NextResponse.json({ error: '請求格式錯誤。' }, { status: 400 });
  }
}
