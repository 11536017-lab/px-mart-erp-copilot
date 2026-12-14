import { NextResponse } from 'next/server';
import { getHrStore } from '@/lib/hr-store';
import { EmployeeType, EmploymentStatus, type Employee } from '@/types/hr';

const VALID_EMPLOYEE_TYPES = new Set<string>(Object.values(EmployeeType));
const VALID_EMPLOYMENT_STATUSES = new Set<string>(Object.values(EmploymentStatus));

export async function GET() {
  return NextResponse.json(getHrStore().employees);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<Employee>;
    const store = getHrStore();

    const id = body.id?.trim();
    const store_id = body.store_id?.trim();
    const name = body.name?.trim();
    const department = body.department?.trim();
    const phone = body.phone?.trim();
    const hire_date = body.hire_date?.trim();

    if (!id || !store_id || !name || !department || !phone || !hire_date) {
      return NextResponse.json(
        { error: '請完整填寫員工編號、門市、姓名、部門、電話與到職日期。' },
        { status: 400 }
      );
    }

    if (!body.employee_type || !VALID_EMPLOYEE_TYPES.has(body.employee_type)) {
      return NextResponse.json({ error: '無效的員工類型 (employee_type)。' }, { status: 400 });
    }

    if (!body.employment_status || !VALID_EMPLOYMENT_STATUSES.has(body.employment_status)) {
      return NextResponse.json({ error: '無效的在職狀態 (employment_status)。' }, { status: 400 });
    }

    if (store.employees.some((e) => e.id === id)) {
      return NextResponse.json({ error: `員工編號 ${id} 已存在。` }, { status: 409 });
    }

    const newEmployee: Employee = {
      id,
      store_id,
      name,
      employee_type: body.employee_type,
      department,
      phone,
      hire_date,
      employment_status: body.employment_status,
      skills: body.skills?.trim() ? body.skills.trim() : null,
    };

    store.employees.push(newEmployee);
    return NextResponse.json(newEmployee, { status: 201 });
  } catch {
    return NextResponse.json({ error: '請求格式錯誤。' }, { status: 400 });
  }
}
