import { NextResponse } from 'next/server';
import { getHrStore } from '@/lib/hr-store';
import {
  findScheduleConflict,
  normalizeTimeString,
  parseTimeToMinutes,
} from '@/services/hr.service';
import { ShiftType, type WorkSchedule } from '@/types/hr';

const VALID_SHIFTS = new Set<string>(Object.values(ShiftType));

export async function GET() {
  return NextResponse.json(getHrStore().work_schedules);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<WorkSchedule>;
    const store = getHrStore();

    const employee_id = body.employee_id?.trim();
    const store_id = body.store_id?.trim();
    const work_date = body.work_date?.trim();
    const department = body.department?.trim();
    const start_time = body.start_time ? normalizeTimeString(body.start_time) : '';
    const end_time = body.end_time ? normalizeTimeString(body.end_time) : '';

    if (!employee_id || !store_id || !work_date || !department || !start_time || !end_time) {
      return NextResponse.json({ error: '請完整填寫排班必填欄位。' }, { status: 400 });
    }

    if (!body.shift_type || !VALID_SHIFTS.has(body.shift_type)) {
      return NextResponse.json({ error: '無效的班別 (MORNING / EVENING)。' }, { status: 400 });
    }

    const employee = store.employees.find((e) => e.id === employee_id);
    if (!employee) {
      return NextResponse.json({ error: `查無員工 ${employee_id}。` }, { status: 404 });
    }

    const startMin = parseTimeToMinutes(start_time);
    const endMin = parseTimeToMinutes(end_time);
    if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin) {
      return NextResponse.json({ error: '預計下班時間必須晚於上班時間。' }, { status: 400 });
    }

    const conflict = findScheduleConflict(store.work_schedules, {
      employee_id,
      work_date,
      start_time,
      end_time,
    });
    if (conflict) {
      return NextResponse.json(
        { error: `員工 ${employee.name} 於 ${work_date} 已有重疊班表 (${conflict.id})。` },
        { status: 409 }
      );
    }

    const id =
      body.id?.trim() ||
      `SCH-${work_date.replaceAll('-', '').slice(0, 6)}-${String(store.work_schedules.length + 1).padStart(3, '0')}`;

    if (store.work_schedules.some((s) => s.id === id)) {
      return NextResponse.json({ error: `排班編號 ${id} 已存在。` }, { status: 409 });
    }

    const created: WorkSchedule = {
      id,
      employee_id,
      store_id,
      work_date,
      shift_type: body.shift_type,
      start_time,
      end_time,
      department,
    };

    store.work_schedules.push(created);
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: '請求格式錯誤。' }, { status: 400 });
  }
}
