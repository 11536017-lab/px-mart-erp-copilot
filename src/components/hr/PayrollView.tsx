'use client';

import { useState } from 'react';
import type { HrPageId } from '@/hooks/useHrManagement';
import { calculateNetSalary, calculateOvertimePay } from '@/services/hr.service';
import {
  SalaryPaymentStatus,
  type Employee,
  type SalaryRecord,
} from '@/types/hr';
import { SALARY_STATUS_META, badgeClassName, formatMoney } from './hr-ui-helpers';

interface PayrollViewProps {
  salaries: SalaryRecord[];
  employees: Employee[];
  employeeMap: Map<string, Employee>;
  storeOptions: string[];
  isSubmitting: boolean;
  onNavigate: (page: HrPageId) => void;
  onCreateSalary: (input: Omit<SalaryRecord, 'id' | 'net_salary'>) => Promise<boolean>;
  onConfirmSalary: (id: string, status: SalaryPaymentStatus) => Promise<void>;
}

export function PayrollView({
  salaries,
  employees,
  employeeMap,
  storeOptions,
  isSubmitting,
  onNavigate,
  onCreateSalary,
  onConfirmSalary,
}: PayrollViewProps) {
  const [storeFilter, setStoreFilter] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const filtered = salaries.filter((row) => !storeFilter || row.store_id === storeFilter);
  const totalOvertime = filtered.reduce((sum, r) => sum + r.overtime_pay, 0);
  const totalBonus = filtered.reduce((sum, r) => sum + r.attendance_bonus, 0);
  const totalNet = filtered.reduce((sum, r) => sum + r.net_salary, 0);

  // 新增薪資試算表單狀態
  const firstEmp = employees[0];
  const [employeeId, setEmployeeId] = useState(firstEmp?.id ?? '');
  const selectedEmp = employeeMap.get(employeeId) ?? firstEmp;
  const [storeId, setStoreId] = useState(selectedEmp?.store_id ?? 'STORE-TPE-001');
  const [salaryYear, setSalaryYear] = useState(2026);
  const [salaryMonth, setSalaryMonth] = useState(12);
  const [baseSalary, setBaseSalary] = useState(36000);
  const [hourlyRate, setHourlyRate] = useState(200);
  const [totalWorkHours, setTotalWorkHours] = useState(160);
  const [overtimeHours, setOvertimeHours] = useState(0);
  const [attendanceBonus, setAttendanceBonus] = useState(2000);
  const [otherAllowance, setOtherAllowance] = useState(0);
  const [totalDeduction, setTotalDeduction] = useState(1200);

  const empType = selectedEmp?.employee_type ?? 'FULL_TIME';
  const effectiveBase = empType === 'FULL_TIME' ? baseSalary : null;
  const effectiveHourly = empType === 'PART_TIME' ? hourlyRate : null;
  const computedOvertimePay = calculateOvertimePay(
    empType,
    effectiveBase,
    effectiveHourly,
    overtimeHours
  );
  const previewNet = calculateNetSalary(empType, {
    base_salary: effectiveBase,
    hourly_rate: effectiveHourly,
    total_work_hours: totalWorkHours,
    overtime_pay: computedOvertimePay,
    attendance_bonus: attendanceBonus,
    other_allowance: otherAllowance,
    total_deduction: totalDeduction,
  });

  const handleEmployeeSelect = (nextId: string) => {
    setEmployeeId(nextId);
    const emp = employeeMap.get(nextId);
    if (emp) {
      setStoreId(emp.store_id);
      if (emp.employee_type === 'PART_TIME') {
        setTotalWorkHours(80);
        setAttendanceBonus(0);
      } else {
        setTotalWorkHours(176);
        setAttendanceBonus(2000);
      }
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onCreateSalary({
      employee_id: employeeId,
      store_id: storeId,
      salary_year: salaryYear,
      salary_month: salaryMonth,
      base_salary: effectiveBase,
      hourly_rate: effectiveHourly,
      total_work_hours: totalWorkHours,
      overtime_hours: overtimeHours,
      overtime_pay: computedOvertimePay,
      attendance_bonus: attendanceBonus,
      other_allowance: otherAllowance,
      total_deduction: totalDeduction,
      payment_status: SalaryPaymentStatus.DRAFT,
    });
    if (ok) setShowCreateForm(false);
  };

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            PAYROLL MANAGEMENT
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">
            薪資管理 (salary_records)
          </h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            依正職（FULL_TIME）與計時（PART_TIME）公式核算實發薪資，並支援確認後通知財務撥款。
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="rounded-lg bg-[#d92332] px-4 py-2.5 text-[13px] font-bold text-white hover:bg-[#bd1e2b]"
          >
            {showCreateForm ? '關閉試算表單' : '＋ 新增薪資試算'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('storeSalary')}
            className="rounded-lg bg-[#142d52] px-4 py-2.5 text-[13px] font-bold text-white hover:bg-[#203e68]"
          >
            查看門市薪資彙總 →
          </button>
        </div>
      </div>

      {showCreateForm && (
        <div className="mb-6 rounded-xl border border-[#e5e9ef] bg-white p-6 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <h2 className="m-0 mb-4 text-base font-extrabold text-[#142d52]">
            新增員工薪資試算（{empType === 'FULL_TIME' ? '正職月薪制' : 'PT 時薪制'}）
          </h2>
          <form onSubmit={handleCreateSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b] md:col-span-2">
              員工 (employee_id) *
              <select
                value={employeeId}
                onChange={(e) => handleEmployeeSelect(e.target.value)}
                className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2 text-sm font-normal text-[#243247]"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.id} - {emp.name} ({emp.employee_type})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              歸屬門市 (store_id) *
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2 text-sm font-normal text-[#243247]"
              >
                {storeOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
                年度
                <input
                  type="number"
                  value={salaryYear}
                  onChange={(e) => setSalaryYear(Number(e.target.value))}
                  className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm font-normal"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
                月份
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={salaryMonth}
                  onChange={(e) => setSalaryMonth(Number(e.target.value))}
                  className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm font-normal"
                />
              </label>
            </div>

            {empType === 'FULL_TIME' ? (
              <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
                正職底薪 (base_salary)
                <input
                  type="number"
                  min={0}
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(Number(e.target.value))}
                  className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm font-normal"
                />
              </label>
            ) : (
              <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
                PT 時薪 (hourly_rate)
                <input
                  type="number"
                  min={0}
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(Number(e.target.value))}
                  className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm font-normal"
                />
              </label>
            )}

            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              計薪工時 (total_work_hours)
              <input
                type="number"
                min={0}
                step={0.5}
                value={totalWorkHours}
                onChange={(e) => setTotalWorkHours(Number(e.target.value))}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm font-normal"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              加班時數 (overtime_hours)
              <input
                type="number"
                min={0}
                step={0.5}
                value={overtimeHours}
                onChange={(e) => setOvertimeHours(Number(e.target.value))}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm font-normal"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              全勤獎金 (attendance_bonus)
              <input
                type="number"
                min={0}
                value={attendanceBonus}
                onChange={(e) => setAttendanceBonus(Number(e.target.value))}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm font-normal"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              其他津貼 (other_allowance)
              <input
                type="number"
                min={0}
                value={otherAllowance}
                onChange={(e) => setOtherAllowance(Number(e.target.value))}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm font-normal"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              扣款 (total_deduction)
              <input
                type="number"
                min={0}
                value={totalDeduction}
                onChange={(e) => setTotalDeduction(Number(e.target.value))}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm font-normal"
              />
            </label>

            <div className="flex items-center justify-between rounded-lg bg-[#f2f5f9] px-4 py-3 text-xs md:col-span-2">
              <span>
                勞基法加班費試算：<strong>{formatMoney(computedOvertimePay)}</strong> ｜ 應發淨額（net_salary）：
                <strong className="ml-1 text-base text-[#d92332]">{formatMoney(previewNet)}</strong>
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-[#d92332] px-4 py-2 text-xs font-bold text-white hover:bg-[#bd1e2b]"
              >
                建立草稿
              </button>
            </div>
          </form>
        </div>
      )}

      {/* KPI */}
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">薪資明細筆數</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{filtered.length}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">加班費合計</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{formatMoney(totalOvertime)}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">全勤獎金合計</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{formatMoney(totalBonus)}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">實發薪資總額</div>
          <div className="text-[27px] font-extrabold text-[#d92332]">{formatMoney(totalNet)}</div>
        </div>
      </div>

      {/* Filter + Table */}
      <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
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
          </div>
          <span className={badgeClassName('blue')}>共 {filtered.length} 筆薪資單</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse whitespace-nowrap text-[13px]">
            <thead>
              <tr className="border-b border-[#e5e9ef] bg-[#f7f8fa] text-left text-[#64748b]">
                <th className="px-3 py-3 font-bold">薪資編號</th>
                <th className="px-3 py-3 font-bold">員工</th>
                <th className="px-3 py-3 font-bold">門市</th>
                <th className="px-3 py-3 font-bold">年月</th>
                <th className="px-3 py-3 font-bold">底薪 / 時薪</th>
                <th className="px-3 py-3 font-bold">計薪 / 加班工時</th>
                <th className="px-3 py-3 font-bold">加班費</th>
                <th className="px-3 py-3 font-bold">全勤 / 津貼</th>
                <th className="px-3 py-3 font-bold">扣款</th>
                <th className="px-3 py-3 font-bold">實發薪資</th>
                <th className="px-3 py-3 font-bold">狀態</th>
                <th className="px-3 py-3 font-bold">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-7 text-center text-sm text-[#7b8798]">
                    目前沒有符合條件的薪資紀錄
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const emp = employeeMap.get(row.employee_id);
                  const meta = SALARY_STATUS_META[row.payment_status];
                  return (
                    <tr key={row.id} className="border-b border-[#edf0f4] hover:bg-[#fafbfd]">
                      <td className="px-3 py-3.5 font-mono text-xs font-bold text-[#142d52]">
                        {row.id}
                      </td>
                      <td className="px-3 py-3.5">
                        {emp ? `${emp.name} (${emp.employee_type === 'FULL_TIME' ? '正職' : 'PT'})` : row.employee_id}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs">{row.store_id}</td>
                      <td className="px-3 py-3.5">
                        {row.salary_year}-{String(row.salary_month).padStart(2, '0')}
                      </td>
                      <td className="px-3 py-3.5">
                        {row.base_salary !== null
                          ? `底薪 ${formatMoney(row.base_salary)}`
                          : `時薪 ${formatMoney(row.hourly_rate ?? 0)}`}
                      </td>
                      <td className="px-3 py-3.5">
                        {row.total_work_hours}h / {row.overtime_hours}h
                      </td>
                      <td className="px-3 py-3.5">{formatMoney(row.overtime_pay)}</td>
                      <td className="px-3 py-3.5">
                        {formatMoney(row.attendance_bonus)} / {formatMoney(row.other_allowance)}
                      </td>
                      <td className="px-3 py-3.5 text-[#7b8798]">
                        -{formatMoney(row.total_deduction)}
                      </td>
                      <td className="px-3 py-3.5 font-extrabold text-[#d92332]">
                        {formatMoney(row.net_salary)}
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={badgeClassName(meta.tone)}>{meta.label}</span>
                      </td>
                      <td className="px-3 py-3.5">
                        {row.payment_status === 'DRAFT' ? (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => onConfirmSalary(row.id, SalaryPaymentStatus.CONFIRMED)}
                            className="rounded bg-[#142d52] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#203e68]"
                          >
                            確認薪資
                          </button>
                        ) : (
                          <span className="text-xs text-[#7b8798]">待財務撥款</span>
                        )}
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
