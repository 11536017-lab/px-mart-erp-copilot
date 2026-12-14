'use client';

import { useState } from 'react';
import type { HrPageId } from '@/hooks/useHrManagement';
import { ShiftType, type Employee, type WorkSchedule } from '@/types/hr';
import { PX_DEPARTMENTS, SHIFT_TYPE_META, badgeClassName } from './hr-ui-helpers';

interface SchedulesViewProps {
  schedules: WorkSchedule[];
  employeeMap: Map<string, Employee>;
  storeOptions: string[];
  onNavigate: (page: HrPageId) => void;
}

export function SchedulesView({
  schedules,
  employeeMap,
  storeOptions,
  onNavigate,
}: SchedulesViewProps) {
  const [storeFilter, setStoreFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filtered = schedules.filter(
    (s) => (!storeFilter || s.store_id === storeFilter) && (!dateFilter || s.work_date === dateFilter)
  );

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            WORK SCHEDULE
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">排班管理 (work_schedules)</h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            安排門市早班（MORNING）／晚班（EVENING），並自動防止同日重疊排班。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('addSchedule')}
          className="rounded-lg bg-[#d92332] px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#bd1e2b]"
        >
          ＋ 新增班表
        </button>
      </div>

      <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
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
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm outline-none focus:border-[#203e68]"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-xs font-semibold text-[#53647b] hover:bg-[#f3f5f8]"
              >
                清除日期
              </button>
            )}
          </div>
          <span className={badgeClassName('blue')}>共 {filtered.length} 筆班表</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse whitespace-nowrap text-[13px]">
            <thead>
              <tr className="border-b border-[#e5e9ef] bg-[#f7f8fa] text-left text-[#64748b]">
                <th className="px-3 py-3 font-bold">排班編號</th>
                <th className="px-3 py-3 font-bold">日期</th>
                <th className="px-3 py-3 font-bold">員工</th>
                <th className="px-3 py-3 font-bold">門市</th>
                <th className="px-3 py-3 font-bold">排班部門</th>
                <th className="px-3 py-3 font-bold">班別</th>
                <th className="px-3 py-3 font-bold">預計上班</th>
                <th className="px-3 py-3 font-bold">預計下班</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-7 text-center text-sm text-[#7b8798]">
                    目前沒有符合條件的班表
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const emp = employeeMap.get(item.employee_id);
                  const shiftMeta = SHIFT_TYPE_META[item.shift_type];
                  return (
                    <tr key={item.id} className="border-b border-[#edf0f4] hover:bg-[#fafbfd]">
                      <td className="px-3 py-3.5 font-mono text-xs font-bold text-[#142d52]">
                        {item.id}
                      </td>
                      <td className="px-3 py-3.5">{item.work_date}</td>
                      <td className="px-3 py-3.5">
                        {emp ? `${emp.name} (${item.employee_id})` : item.employee_id}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs">{item.store_id}</td>
                      <td className="px-3 py-3.5">{item.department}</td>
                      <td className="px-3 py-3.5">
                        <span className={badgeClassName(shiftMeta.tone)}>{shiftMeta.label}</span>
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs">{item.start_time}</td>
                      <td className="px-3 py-3.5 font-mono text-xs">{item.end_time}</td>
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

interface AddScheduleViewProps {
  employees: Employee[];
  storeOptions: string[];
  isSubmitting: boolean;
  onSubmit: (input: Omit<WorkSchedule, 'id'>) => Promise<boolean>;
  onCancel: () => void;
}

export function AddScheduleView({
  employees,
  storeOptions,
  isSubmitting,
  onSubmit,
  onCancel,
}: AddScheduleViewProps) {
  const activeEmployees = employees.filter((e) => e.employment_status === 'ACTIVE');
  const [employeeId, setEmployeeId] = useState(activeEmployees[0]?.id ?? '');
  const [storeId, setStoreId] = useState(storeOptions[0] ?? 'STORE-TPE-001');
  const [workDate, setWorkDate] = useState('2026-12-15');
  const [shiftType, setShiftType] = useState<ShiftType>(ShiftType.MORNING);
  const [startTime, setStartTime] = useState('07:00');
  const [endTime, setEndTime] = useState('16:00');
  const [department, setDepartment] = useState(PX_DEPARTMENTS[0]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      employee_id: employeeId,
      store_id: storeId,
      work_date: workDate,
      shift_type: shiftType,
      start_time: startTime,
      end_time: endTime,
      department,
    });
  };

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            WORK SCHEDULE
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">新增班表</h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">建立員工工作班次並自動檢核時段衝突。</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#e5e9ef] bg-white px-4 py-2 text-[13px] font-bold text-[#142d52] hover:bg-[#f3f5f8]"
        >
          ← 返回排班管理
        </button>
      </div>

      <div className="rounded-xl border border-[#e5e9ef] bg-white p-6 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            在職員工 (employee_id) *
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              {activeEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.id} - {emp.name}（{emp.department}）
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            排班日期 (work_date) *
            <input
              type="date"
              required
              value={workDate}
              onChange={(e) => setWorkDate(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            當日排班門市 (store_id) *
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
            排班部門 (department) *
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              {PX_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            班別 (shift_type) *
            <select
              value={shiftType}
              onChange={(e) => setShiftType(e.target.value as ShiftType)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              <option value={ShiftType.MORNING}>早班 (MORNING)</option>
              <option value={ShiftType.EVENING}>晚班 (EVENING)</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              上班時間 (start_time) *
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              下班時間 (end_time) *
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
              />
            </label>
          </div>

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
              {isSubmitting ? '儲存中...' : '儲存班表'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
