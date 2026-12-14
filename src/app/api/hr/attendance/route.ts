import { NextResponse } from 'next/server';
import { getHrStore } from '@/lib/hr-store';
import { calculateAttendanceHours, roundCurrency } from '@/services/hr.service';
import { AttendanceStatus, type AttendanceRecord } from '@/types/hr';

const VALID_ATTENDANCE_STATUSES = new Set<string>(Object.values(AttendanceStatus));

export async function GET() {
  return NextResponse.json(getHrStore().attendance_records);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<AttendanceRecord>;
    const store = getHrStore();

    const employee_id = body.employee_id?.trim();
    const schedule_id = body.schedule_id?.trim();

    if (!employee_id || !schedule_id) {
      return NextResponse.json({ error: '請指定員工編號與排班編號。' }, { status: 400 });
    }

    if (!body.attendance_status || !VALID_ATTENDANCE_STATUSES.has(body.attendance_status)) {
      return NextResponse.json({ error: '無效的出勤狀態 (attendance_status)。' }, { status: 400 });
    }

    if (!store.employees.some((e) => e.id === employee_id)) {
      return NextResponse.json({ error: `查無員工 ${employee_id}。` }, { status: 404 });
    }

    const schedule = store.work_schedules.find((s) => s.id === schedule_id);
    if (!schedule) {
      return NextResponse.json({ error: `查無排班紀錄 ${schedule_id}。` }, { status: 404 });
    }
    if (schedule.employee_id !== employee_id) {
      return NextResponse.json(
        { error: `排班 ${schedule_id} 不屬於員工 ${employee_id}。` },
        { status: 400 }
      );
    }

    const clock_in = body.clock_in?.trim() ? body.clock_in.trim().replace('T', ' ') : null;
    const clock_out = body.clock_out?.trim() ? body.clock_out.trim().replace('T', ' ') : null;

    let actual_work_hours = Number(body.actual_work_hours ?? 0);
    let overtime_hours = Number(body.overtime_hours ?? 0);

    if (
      body.actual_work_hours === undefined ||
      body.overtime_hours === undefined ||
      Number.isNaN(actual_work_hours) ||
      Number.isNaN(overtime_hours)
    ) {
      const computed = calculateAttendanceHours(clock_in, clock_out, body.attendance_status);
      actual_work_hours = computed.actual_work_hours;
      overtime_hours = computed.overtime_hours;
    } else {
      actual_work_hours = roundCurrency(Math.max(0, actual_work_hours));
      overtime_hours = roundCurrency(Math.max(0, overtime_hours));
    }

    const id =
      body.id?.trim() ||
      `ATT-${schedule.work_date.replaceAll('-', '').slice(0, 6)}-${String(store.attendance_records.length + 1).padStart(3, '0')}`;

    if (store.attendance_records.some((a) => a.id === id)) {
      return NextResponse.json({ error: `出勤編號 ${id} 已存在。` }, { status: 409 });
    }

    const created: AttendanceRecord = {
      id,
      employee_id,
      schedule_id,
      clock_in,
      clock_out,
      actual_work_hours,
      overtime_hours,
      attendance_status: body.attendance_status,
    };

    store.attendance_records.push(created);
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: '請求格式錯誤。' }, { status: 400 });
  }
}
