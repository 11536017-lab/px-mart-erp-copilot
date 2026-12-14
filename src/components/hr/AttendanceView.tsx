'use client';

import { useState } from 'react';
import type { HrPageId } from '@/hooks/useHrManagement';
import { calculateAttendanceHours } from '@/services/hr.service';
import {
  AttendanceStatus,
  type AttendanceRecord,
  type Employee,
  type WorkSchedule,
} from '@/types/hr';
import { ATTENDANCE_STATUS_META, badgeClassName } from './hr-ui-helpers';

interface AttendanceViewProps {
  records: AttendanceRecord[];
  employeeMap: Map<string, Employee>;
  onNavigate: (page: HrPageId) => void;
}

export function AttendanceView({ records, employeeMap, onNavigate }: AttendanceViewProps) {
  const [statusFilter, setStatusFilter] = useState('');
  const [keyword, setKeyword] = useState('');

  const filtered = records.filter((rec) => {
    const empName = employeeMap.get(rec.employee_id)?.name ?? '';
    const q = keyword.trim().toLowerCase();
    const matchQ =
      !q ||
      rec.id.toLowerCase().includes(q) ||
      rec.employee_id.toLowerCase().includes(q) ||
      rec.schedule_id.toLowerCase().includes(q) ||
      empName.toLowerCase().includes(q);
    return matchQ && (!statusFilter || rec.attendance_status === statusFilter);
  });

  const normalCount = records.filter((r) => r.attendance_status === 'NORMAL').length;
  const issueCount = records.filter(
    (r) =>
      r.attendance_status === 'LATE' ||
      r.attendance_status === 'EARLY_LEAVE' ||
      r.attendance_status === 'ABSENT'
  ).length;
  const totalOvertimeHours = records.reduce((sum, r) => sum + r.overtime_hours, 0);

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            ATTENDANCE & OVERTIME
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">
            出勤紀錄與加班 (attendance_records)
          </h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            關聯員工排班登錄實際打卡時間，單日正常工時上限 8 小時，超時自動計入加班時數。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('addAttendance')}
          className="rounded-lg bg-[#d92332] px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#bd1e2b]"
        >
          ＋ 登錄出勤打卡
        </button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">出勤紀錄總筆數</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{records.length}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">正常出勤 (NORMAL)</div>
          <div className="text-[27px] font-extrabold text-[#18865b]">{normalCount}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">異常（遲到／早退／曠職）</div>
          <div className="text-[27px] font-extrabold text-[#d58a24]">{issueCount}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">累積加班時數</div>
          <div className="text-[27px] font-extrabold text-[#d92332]">{totalOvertimeHours} hr</div>
        </div>
      </div>

      <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜尋員工姓名、出勤或排班編號..."
              className="min-w-[230px] rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm outline-none focus:border-[#203e68]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2 text-sm outline-none focus:border-[#203e68]"
            >
              <option value="">全部出勤狀態</option>
              <option value={AttendanceStatus.NORMAL}>正常 (NORMAL)</option>
              <option value={AttendanceStatus.LATE}>遲到 (LATE)</option>
              <option value={AttendanceStatus.EARLY_LEAVE}>早退 (EARLY_LEAVE)</option>
              <option value={AttendanceStatus.ABSENT}>曠職 (ABSENT)</option>
              <option value={AttendanceStatus.LEAVE}>請假 (LEAVE)</option>
            </select>
          </div>
          <span className={badgeClassName('blue')}>共 {filtered.length} 筆紀錄</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse whitespace-nowrap text-[13px]">
            <thead>
              <tr className="border-b border-[#e5e9ef] bg-[#f7f8fa] text-left text-[#64748b]">
                <th className="px-3 py-3 font-bold">出勤編號</th>
                <th className="px-3 py-3 font-bold">員工</th>
                <th className="px-3 py-3 font-bold">排班編號</th>
                <th className="px-3 py-3 font-bold">實際上班 (clock_in)</th>
                <th className="px-3 py-3 font-bold">實際下班 (clock_out)</th>
                <th className="px-3 py-3 font-bold">實作工時</th>
                <th className="px-3 py-3 font-bold">加班時數</th>
                <th className="px-3 py-3 font-bold">出勤狀態</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-7 text-center text-sm text-[#7b8798]">
                    查無符合條件的出勤紀錄
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => {
                  const emp = employeeMap.get(rec.employee_id);
                  const meta = ATTENDANCE_STATUS_META[rec.attendance_status];
                  return (
                    <tr key={rec.id} className="border-b border-[#edf0f4] hover:bg-[#fafbfd]">
                      <td className="px-3 py-3.5 font-mono text-xs font-bold text-[#142d52]">
                        {rec.id}
                      </td>
                      <td className="px-3 py-3.5">
                        {emp ? `${emp.name} (${rec.employee_id})` : rec.employee_id}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs">{rec.schedule_id}</td>
                      <td className="px-3 py-3.5 font-mono text-xs">{rec.clock_in ?? '—'}</td>
                      <td className="px-3 py-3.5 font-mono text-xs">{rec.clock_out ?? '—'}</td>
                      <td className="px-3 py-3.5 font-semibold">{rec.actual_work_hours} hr</td>
                      <td className="px-3 py-3.5 font-semibold text-[#d92332]">
                        {rec.overtime_hours} hr
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={badgeClassName(meta.tone)}>{meta.label}</span>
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

interface AddAttendanceViewProps {
  employees: Employee[];
  schedules: WorkSchedule[];
  isSubmitting: boolean;
  onSubmit: (input: Omit<AttendanceRecord, 'id'>) => Promise<boolean>;
  onCancel: () => void;
}

export function AddAttendanceView({
  employees,
  schedules,
  isSubmitting,
  onSubmit,
  onCancel,
}: AddAttendanceViewProps) {
  const [scheduleId, setScheduleId] = useState(schedules[0]?.id ?? '');
  const selectedSchedule = schedules.find((s) => s.id === scheduleId);
  const employeeId = selectedSchedule?.employee_id ?? employees[0]?.id ?? '';
  const defaultDate = selectedSchedule?.work_date ?? '2026-12-14';

  const [status, setStatus] = useState<AttendanceStatus>(AttendanceStatus.NORMAL);
  const [clockIn, setClockIn] = useState(`${defaultDate}T07:00`);
  const [clockOut, setClockOut] = useState(`${defaultDate}T16:00`);
  const [breakHours, setBreakHours] = useState(1);

  const handleScheduleChange = (nextId: string) => {
    setScheduleId(nextId);
    const sch = schedules.find((s) => s.id === nextId);
    if (sch) {
      setClockIn(`${sch.work_date}T${sch.start_time.slice(0, 5)}`);
      setClockOut(`${sch.work_date}T${sch.end_time.slice(0, 5)}`);
    }
  };

  const isNoClock = status === AttendanceStatus.ABSENT || status === AttendanceStatus.LEAVE;
  const preview = calculateAttendanceHours(
    isNoClock ? null : `${clockIn}:00`,
    isNoClock ? null : `${clockOut}:00`,
    status,
    breakHours
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      employee_id: employeeId,
      schedule_id: scheduleId,
      clock_in: isNoClock ? null : `${clockIn.replace('T', ' ')}:00`,
      clock_out: isNoClock ? null : `${clockOut.replace('T', ' ')}:00`,
      actual_work_hours: preview.actual_work_hours,
      overtime_hours: preview.overtime_hours,
      attendance_status: status,
    });
  };

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            ATTENDANCE & OVERTIME
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">登錄出勤打卡</h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            自動依打卡時間扣除休息時數計算實作與加班時數（每日正常上限 8 小時）。
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#e5e9ef] bg-white px-4 py-2 text-[13px] font-bold text-[#142d52] hover:bg-[#f3f5f8]"
        >
          ← 返回出勤紀錄
        </button>
      </div>

      <div className="rounded-xl border border-[#e5e9ef] bg-white p-6 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b] md:col-span-2">
            關聯排班 (schedule_id → employee_id) *
            <select
              required
              value={scheduleId}
              onChange={(e) => handleScheduleChange(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              {schedules.map((sch) => {
                const emp = employees.find((e) => e.id === sch.employee_id);
                return (
                  <option key={sch.id} value={sch.id}>
                    {sch.id} | {sch.work_date} | {emp?.name ?? sch.employee_id} ({sch.store_id}{' '}
                    {sch.start_time.slice(0, 5)}~{sch.end_time.slice(0, 5)})
                  </option>
                );
              })}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            出勤狀態 (attendance_status) *
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              <option value={AttendanceStatus.NORMAL}>正常 (NORMAL)</option>
              <option value={AttendanceStatus.LATE}>遲到 (LATE)</option>
              <option value={AttendanceStatus.EARLY_LEAVE}>早退 (EARLY_LEAVE)</option>
              <option value={AttendanceStatus.ABSENT}>曠職 (ABSENT)</option>
              <option value={AttendanceStatus.LEAVE}>請假 (LEAVE)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            休息扣除時數（小時）
            <input
              type="number"
              min={0}
              max={4}
              step={0.5}
              disabled={isNoClock}
              value={breakHours}
              onChange={(e) => setBreakHours(Number(e.target.value))}
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68] disabled:bg-[#f3f5f8]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            實際上班時間 (clock_in)
            <input
              type="datetime-local"
              disabled={isNoClock}
              value={clockIn}
              onChange={(e) => setClockIn(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68] disabled:bg-[#f3f5f8]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            實際下班時間 (clock_out)
            <input
              type="datetime-local"
              disabled={isNoClock}
              value={clockOut}
              onChange={(e) => setClockOut(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68] disabled:bg-[#f3f5f8]"
            />
          </label>

          <div className="rounded-lg bg-[#f2f5f9] p-4 text-xs text-[#243247] md:col-span-2">
            試算結果：實際工作時數 <strong>{preview.actual_work_hours} 小時</strong> ／ 加班時數{' '}
            <strong className="text-[#d92332]">{preview.overtime_hours} 小時</strong>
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
              disabled={isSubmitting || !scheduleId}
              className="rounded-lg bg-[#d92332] px-4 py-2.5 text-[13px] font-bold text-white hover:bg-[#bd1e2b] disabled:opacity-50"
            >
              {isSubmitting ? '儲存中...' : '儲存出勤紀錄'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
