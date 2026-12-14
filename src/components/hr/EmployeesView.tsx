'use client';

import { useState } from 'react';
import type { HrPageId } from '@/hooks/useHrManagement';
import {
  EmployeeType,
  EmploymentStatus,
  type Employee,
} from '@/types/hr';
import {
  EMPLOYEE_TYPE_META,
  EMPLOYMENT_STATUS_META,
  PX_DEPARTMENTS,
  badgeClassName,
} from './hr-ui-helpers';

interface EmployeesViewProps {
  employees: Employee[];
  storeOptions: string[];
  onNavigate: (page: HrPageId) => void;
}

export function EmployeesView({ employees, storeOptions, onNavigate }: EmployeesViewProps) {
  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [storeFilter, setStoreFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const filtered = employees.filter((emp) => {
    const q = keyword.trim().toLowerCase();
    const matchQ =
      !q ||
      emp.id.toLowerCase().includes(q) ||
      emp.name.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q);
    return (
      matchQ &&
      (!typeFilter || emp.employee_type === typeFilter) &&
      (!storeFilter || emp.store_id === storeFilter) &&
      (!statusFilter || emp.employment_status === statusFilter)
    );
  });

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            EMPLOYEE MANAGEMENT
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">員工主檔 (employees)</h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            管理門市員工編號、任職類型（FULL_TIME / PART_TIME）、部門、到職日與能力資格。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('addEmployee')}
          className="rounded-lg bg-[#d92332] px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#bd1e2b]"
        >
          ＋ 新增員工
        </button>
      </div>

      <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜尋姓名、編號或部門..."
              className="min-w-[210px] rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm outline-none focus:border-[#203e68]"
            />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2 text-sm outline-none focus:border-[#203e68]"
            >
              <option value="">全部員工類型</option>
              <option value={EmployeeType.FULL_TIME}>正職 (FULL_TIME)</option>
              <option value={EmployeeType.PART_TIME}>計時 PT (PART_TIME)</option>
            </select>
            <select
              value={storeFilter}
              onChange={(e) => setStoreFilter(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2 text-sm outline-none focus:border-[#203e68]"
            >
              <option value="">全部門市</option>
              {storeOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2 text-sm outline-none focus:border-[#203e68]"
            >
              <option value="">全部狀態</option>
              <option value={EmploymentStatus.ACTIVE}>在職 (ACTIVE)</option>
              <option value={EmploymentStatus.ON_LEAVE}>留停／請假 (ON_LEAVE)</option>
              <option value={EmploymentStatus.RESIGNED}>離職 (RESIGNED)</option>
            </select>
          </div>
          <span className={badgeClassName('blue')}>共 {filtered.length} 位員工</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse whitespace-nowrap text-[13px]">
            <thead>
              <tr className="border-b border-[#e5e9ef] bg-[#f7f8fa] text-left text-[#64748b]">
                <th className="px-3 py-3 font-bold">員工編號</th>
                <th className="px-3 py-3 font-bold">姓名</th>
                <th className="px-3 py-3 font-bold">員工類型</th>
                <th className="px-3 py-3 font-bold">所屬門市</th>
                <th className="px-3 py-3 font-bold">所屬部門</th>
                <th className="px-3 py-3 font-bold">聯絡電話</th>
                <th className="px-3 py-3 font-bold">到職日期</th>
                <th className="px-3 py-3 font-bold">能力資格</th>
                <th className="px-3 py-3 font-bold">在職狀態</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-7 text-center text-sm text-[#7b8798]">
                    查無符合條件的員工資料
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const typeMeta = EMPLOYEE_TYPE_META[emp.employee_type];
                  const statusMeta = EMPLOYMENT_STATUS_META[emp.employment_status];
                  return (
                    <tr key={emp.id} className="border-b border-[#edf0f4] hover:bg-[#fafbfd]">
                      <td className="px-3 py-3.5 font-mono text-xs font-bold text-[#142d52]">
                        {emp.id}
                      </td>
                      <td className="px-3 py-3.5 font-semibold">{emp.name}</td>
                      <td className="px-3 py-3.5">
                        <span className={badgeClassName(typeMeta.tone)}>{typeMeta.label}</span>
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs">{emp.store_id}</td>
                      <td className="px-3 py-3.5">{emp.department}</td>
                      <td className="px-3 py-3.5">{emp.phone}</td>
                      <td className="px-3 py-3.5">{emp.hire_date}</td>
                      <td className="max-w-[260px] truncate px-3 py-3.5 text-xs text-[#53647b]" title={emp.skills ?? ''}>
                        {emp.skills ?? '—'}
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={badgeClassName(statusMeta.tone)}>{statusMeta.label}</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

interface AddEmployeeViewProps {
  storeOptions: string[];
  isSubmitting: boolean;
  onSubmit: (employee: Employee) => Promise<boolean>;
  onCancel: () => void;
}

export function AddEmployeeView({
  storeOptions,
  isSubmitting,
  onSubmit,
  onCancel,
}: AddEmployeeViewProps) {
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [employeeType, setEmployeeType] = useState<EmployeeType>(EmployeeType.FULL_TIME);
  const [storeId, setStoreId] = useState(storeOptions[0] ?? 'STORE-TPE-001');
  const [department, setDepartment] = useState(PX_DEPARTMENTS[0]);
  const [phone, setPhone] = useState('');
  const [hireDate, setHireDate] = useState('2026-12-14');
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>(
    EmploymentStatus.ACTIVE
  );
  const [skills, setSkills] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSubmit({
      id: id.trim(),
      store_id: storeId,
      name: name.trim(),
      employee_type: employeeType,
      department,
      phone: phone.trim(),
      hire_date: hireDate,
      employment_status: employmentStatus,
      skills: skills.trim() ? skills.trim() : null,
    });
    if (ok) {
      setId('');
      setName('');
      setPhone('');
      setSkills('');
    }
  };

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            EMPLOYEE MANAGEMENT
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">新增員工</h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            依照 <code className="font-mono">employees</code> 官方欄位建立員工資料。
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#e5e9ef] bg-white px-4 py-2 text-[13px] font-bold text-[#142d52] hover:bg-[#f3f5f8]"
        >
          ← 返回員工主檔
        </button>
      </div>

      <div className="rounded-xl border border-[#e5e9ef] bg-white p-6 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            員工編號 (id) *
            <input
              required
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="例如 EMP-HR-005"
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            員工姓名 (name) *
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="請輸入姓名"
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            員工類型 (employee_type) *
            <select
              value={employeeType}
              onChange={(e) => setEmployeeType(e.target.value as EmployeeType)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              <option value={EmployeeType.FULL_TIME}>正職 (FULL_TIME)</option>
              <option value={EmployeeType.PART_TIME}>計時 PT (PART_TIME)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            所屬門市 (store_id) *
            <select
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              {storeOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            所屬部門 (department) *
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              {PX_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            聯絡電話 (phone) *
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="例如 0912-345-678"
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            到職日期 (hire_date) *
            <input
              type="date"
              required
              value={hireDate}
              onChange={(e) => setHireDate(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            在職狀態 (employment_status) *
            <select
              value={employmentStatus}
              onChange={(e) => setEmploymentStatus(e.target.value as EmploymentStatus)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              <option value={EmploymentStatus.ACTIVE}>在職 (ACTIVE)</option>
              <option value={EmploymentStatus.ON_LEAVE}>留停／請假 (ON_LEAVE)</option>
              <option value={EmploymentStatus.RESIGNED}>離職 (RESIGNED)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b] md:col-span-2">
            能力資格 (skills，可選填)
            <input
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="例如 生鮮分切、POS 收銀、惜食光檢核"
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            />
          </label>

          <div className="mt-2 flex justify-end gap-2.5 md:col-span-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[#e5e9ef] bg-white px-4 py-2.5 text-[13px] font-bold text-[#142d52] hover:bg-[#f3f5f8]"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#d92332] px-4 py-2.5 text-[13px] font-bold text-white hover:bg-[#bd1e2b] disabled:opacity-50"
            >
              {isSubmitting ? '儲存中...' : '儲存員工資料'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
