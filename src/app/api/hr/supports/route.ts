import { NextResponse } from 'next/server';
import { getHrStore } from '@/lib/hr-store';
import {
  calculateHoursBetweenTimes,
  normalizeTimeString,
  roundCurrency,
  validateSupportRecord,
} from '@/services/hr.service';
import { SupportStatus, type SupportRecord } from '@/types/hr';

const VALID_SUPPORT_STATUSES = new Set<string>(Object.values(SupportStatus));

export async function GET() {
  return NextResponse.json(getHrStore().support_records);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<SupportRecord>;
    const store = getHrStore();

    const employee_id = body.employee_id?.trim();
    const original_store_id = body.original_store_id?.trim();
    const support_store_id = body.support_store_id?.trim();
    const original_department = body.original_department?.trim();
    const support_department = body.support_department?.trim();
    const support_date = body.support_date?.trim();
    const start_time = body.start_time ? normalizeTimeString(body.start_time) : '';
    const end_time = body.end_time ? normalizeTimeString(body.end_time) : '';

    if (
      !employee_id ||
      !original_store_id ||
      !support_store_id ||
      !original_department ||
      !support_department ||
      !support_date ||
      !start_time ||
      !end_time
    ) {
      return NextResponse.json({ error: '請完整填寫跨店支援所有必填欄位。' }, { status: 400 });
    }

    if (!body.support_status || !VALID_SUPPORT_STATUSES.has(body.support_status)) {
      return NextResponse.json({ error: '無效的支援狀態 (support_status)。' }, { status: 400 });
    }

    if (!store.employees.some((e) => e.id === employee_id)) {
      return NextResponse.json({ error: `查無員工 ${employee_id}。` }, { status: 404 });
    }

    const validationError = validateSupportRecord(
      {
        employee_id,
        original_store_id,
        support_store_id,
        original_department,
        support_department,
        support_date,
        start_time,
        end_time,
      },
      store.work_schedules
    );
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const support_hours =
      body.support_hours && Number(body.support_hours) > 0
        ? roundCurrency(Number(body.support_hours))
        : calculateHoursBetweenTimes(start_time, end_time);

    const id =
      body.id?.trim() ||
      `SUP-${support_date.replaceAll('-', '').slice(0, 6)}-${String(store.support_records.length + 1).padStart(3, '0')}`;

    if (store.support_records.some((s) => s.id === id)) {
      return NextResponse.json({ error: `支援編號 ${id} 已存在。` }, { status: 409 });
    }

    const created: SupportRecord = {
      id,
      employee_id,
      original_store_id,
      support_store_id,
      original_department,
      support_department,
      support_date,
      start_time,
      end_time,
      support_hours,
      support_status: body.support_status,
    };

    store.support_records.push(created);
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: '請求格式錯誤。' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; support_status?: SupportStatus };
    const store = getHrStore();

    if (!body.id || !body.support_status || !VALID_SUPPORT_STATUSES.has(body.support_status)) {
      return NextResponse.json({ error: '請提供有效的支援編號與支援狀態。' }, { status: 400 });
    }

    const target = store.support_records.find((s) => s.id === body.id);
    if (!target) {
      return NextResponse.json({ error: `查無支援紀錄 ${body.id}。` }, { status: 404 });
    }

    target.support_status = body.support_status;
    return NextResponse.json(target);
  } catch {
    return NextResponse.json({ error: '請求格式錯誤。' }, { status: 400 });
  }
}
