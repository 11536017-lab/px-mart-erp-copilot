'use client';

import { useState } from 'react';
import type { HrPageId } from '@/hooks/useHrManagement';
import { calculateHoursBetweenTimes } from '@/services/hr.service';
import { SupportStatus, type Employee, type SupportRecord } from '@/types/hr';
import { PX_DEPARTMENTS, SUPPORT_STATUS_META, badgeClassName } from './hr-ui-helpers';

interface SupportsViewProps {
  supports: SupportRecord[];
  employeeMap: Map<string, Employee>;
  isSubmitting: boolean;
  onNavigate: (page: HrPageId) => void;
  onChangeStatus: (id: string, status: SupportStatus) => Promise<void>;
}

export function SupportsView({
  supports,
  employeeMap,
  isSubmitting,
  onNavigate,
  onChangeStatus,
}: SupportsViewProps) {
  const [keyword, setKeyword] = useState('');

  const filtered = supports.filter((item) => {
    const q = keyword.trim().toLowerCase();
    const empName = (employeeMap.get(item.employee_id)?.name ?? '').toLowerCase();
    return (
      !q ||
      item.id.toLowerCase().includes(q) ||
      empName.includes(q) ||
      item.original_store_id.toLowerCase().includes(q) ||
      item.support_store_id.toLowerCase().includes(q) ||
      item.support_department.toLowerCase().includes(q)
    );
  });

  const totalHours = supports.reduce((sum, s) => sum + s.support_hours, 0);
  const involvedStores = new Set(supports.flatMap((s) => [s.original_store_id, s.support_store_id]))
    .size;
  const completedCount = supports.filter((s) => s.support_status === 'COMPLETED').length;

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            CROSS-STORE SUPPORT
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">
            跨店支援管理 (support_records)
          </h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            追蹤跨門市／跨部門人力調度，並於新增時檢核不可與同日排班重疊雙計。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('addSupport')}
          className="rounded-lg bg-[#d92332] px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#bd1e2b]"
        >
          ＋ 新增支援紀錄
        </button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">支援紀錄筆數</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{supports.length}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">支援總時數</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{totalHours} hr</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">涉及門市數</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{involvedStores}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">已完成支援</div>
          <div className="text-[27px] font-extrabold text-[#18865b]">{completedCount}</div>
        </div>
      </div>

      <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜尋員工姓名、門市代碼或部門..."
            className="min-w-[230px] rounded-lg border border-[#e5e9ef] px-3 py-2 text-sm outline-none focus:border-[#203e68]"
          />
          <span className={badgeClassName('blue')}>共 {filtered.length} 筆支援</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse whitespace-nowrap text-[13px]">
            <thead>
              <tr className="border-b border-[#e5e9ef] bg-[#f7f8fa] text-left text-[#64748b]">
                <th className="px-3 py-3 font-bold">支援編號</th>
                <th className="px-3 py-3 font-bold">日期</th>
                <th className="px-3 py-3 font-bold">員工</th>
                <th className="px-3 py-3 font-bold">原門市／部門</th>
                <th className="px-3 py-3 font-bold">支援門市／部門</th>
                <th className="px-3 py-3 font-bold">支援時段</th>
                <th className="px-3 py-3 font-bold">時數</th>
                <th className="px-3 py-3 font-bold">狀態</th>
                <th className="px-3 py-3 font-bold">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-7 text-center text-sm text-[#7b8798]">
                    目前沒有符合條件的支援紀錄
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const emp = employeeMap.get(item.employee_id);
                  const meta = SUPPORT_STATUS_META[item.support_status];
                  return (
                    <tr key={item.id} className="border-b border-[#edf0f4] hover:bg-[#fafbfd]">
                      <td className="px-3 py-3.5 font-mono text-xs font-bold text-[#142d52]">
                        {item.id}
                      </td>
                      <td className="px-3 py-3.5">{item.support_date}</td>
                      <td className="px-3 py-3.5">
                        {emp ? `${emp.name} (${item.employee_id})` : item.employee_id}
                      </td>
                      <td className="px-3 py-3.5 text-xs">
                        <span className="font-mono">{item.original_store_id}</span> ・{' '}
                        {item.original_department}
                      </td>
                      <td className="px-3 py-3.5 text-xs">
                        <span className="font-mono font-semibold text-[#142d52]">
                          {item.support_store_id}
                        </span>{' '}
                        ・ {item.support_department}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs">
                        {item.start_time.slice(0, 5)} ~ {item.end_time.slice(0, 5)}
                      </td>
                      <td className="px-3 py-3.5 font-bold">{item.support_hours} hr</td>
                      <td className="px-3 py-3.5">
                        <span className={badgeClassName(meta.tone)}>{meta.label}</span>
                      </td>
                      <td className="px-3 py-3.5">
                        {item.support_status === 'PENDING' && (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => onChangeStatus(item.id, SupportStatus.APPROVED)}
                            className="rounded border border-[#e5e9ef] bg-white px-2.5 py-1 text-xs font-bold text-[#142d52] hover:bg-[#f3f5f8]"
                          >
                            核准
                          </button>
                        )}
                        {item.support_status === 'APPROVED' && (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => onChangeStatus(item.id, SupportStatus.COMPLETED)}
                            className="rounded bg-[#18865b] px-2.5 py-1 text-xs font-bold text-white hover:opacity-90"
                          >
                            標記完成
                          </button>
                        )}
                        {(item.support_status === 'COMPLETED' ||
                          item.support_status === 'CANCELLED') && (
                          <span className="text-xs text-[#7b8798]">—</span>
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

interface AddSupportViewProps {
  employees: Employee[];
  storeOptions: string[];
  isSubmitting: boolean;
  onSubmit: (input: Omit<SupportRecord, 'id'>) => Promise<boolean>;
  onCancel: () => void;
}

export function AddSupportView({
  employees,
  storeOptions,
  isSubmitting,
  onSubmit,
  onCancel,
}: AddSupportViewProps) {
  const activeEmployees = employees.filter((e) => e.employment_status === 'ACTIVE');
  const firstEmp = activeEmployees[0];

  const [employeeId, setEmployeeId] = useState(firstEmp?.id ?? '');
  const [originalStoreId, setOriginalStoreId] = useState(firstEmp?.store_id ?? 'STORE-TPE-001');
  const [supportStoreId, setSupportStoreId] = useState(
    storeOptions.find((s) => s !== (firstEmp?.store_id ?? 'STORE-TPE-001')) ?? 'STORE-TPE-002'
  );
  const [originalDepartment, setOriginalDepartment] = useState(
    firstEmp?.department ?? PX_DEPARTMENTS[0]
  );
  const [supportDepartment, setSupportDepartment] = useState(PX_DEPARTMENTS[0]);
  const [supportDate, setSupportDate] = useState('2026-12-16');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('13:00');
  const [supportStatus, setSupportStatus] = useState<SupportStatus>(SupportStatus.PENDING);

  const handleEmployeeChange = (nextId: string) => {
    setEmployeeId(nextId);
    const emp = activeEmployees.find((e) => e.id === nextId);
    if (emp) {
      setOriginalStoreId(emp.store_id);
      setOriginalDepartment(emp.department);
    }
  };

  const calculatedHours = calculateHoursBetweenTimes(startTime, endTime);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      employee_id: employeeId,
      original_store_id: originalStoreId,
      support_store_id: supportStoreId,
      original_department: originalDepartment,
      support_department: supportDepartment,
      support_date: supportDate,
      start_time: startTime,
      end_time: endTime,
      support_hours: calculatedHours,
      support_status: supportStatus,
    });
  };

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            CROSS-STORE SUPPORT
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">新增跨店支援紀錄</h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            依 <code className="font-mono">support_records</code> 規範填寫支援門市、部門與起迄時間。
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#e5e9ef] bg-white px-4 py-2 text-[13px] font-bold text-[#142d52] hover:bg-[#f3f5f8]"
        >
          ← 返回跨店支援
        </button>
      </div>

      <div className="rounded-xl border border-[#e5e9ef] bg-white p-6 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            支援員工 (employee_id) *
            <select
              required
              value={employeeId}
              onChange={(e) => handleEmployeeChange(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              {activeEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.id} - {emp.name}（{emp.store_id} / {emp.department}）
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            支援日期 (support_date) *
            <input
              type="date"
              required
              value={supportDate}
              onChange={(e) => setSupportDate(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            原門市 (original_store_id) *
            <select
              value={originalStoreId}
              onChange={(e) => setOriginalStoreId(e.target.value)}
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
            支援門市 (support_store_id) *
            <select
              value={supportStoreId}
              onChange={(e) => setSupportStoreId(e.target.value)}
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
            原部門 (original_department) *
            <select
              value={originalDepartment}
              onChange={(e) => setOriginalDepartment(e.target.value)}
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
            支援部門 (support_department) *
            <select
              value={supportDepartment}
              onChange={(e) => setSupportDepartment(e.target.value)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              {PX_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              開始時間 (start_time) *
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
              結束時間 (end_time) *
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="rounded-lg border border-[#e5e9ef] px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#53647b]">
            支援狀態 (support_status) *
            <select
              value={supportStatus}
              onChange={(e) => setSupportStatus(e.target.value as SupportStatus)}
              className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2.5 text-sm font-normal text-[#243247] outline-none focus:border-[#203e68]"
            >
              <option value={SupportStatus.PENDING}>待核准 (PENDING)</option>
              <option value={SupportStatus.APPROVED}>已核准 (APPROVED)</option>
              <option value={SupportStatus.COMPLETED}>已完成 (COMPLETED)</option>
            </select>
          </label>

          <div className="rounded-lg bg-[#f2f5f9] p-4 text-xs text-[#243247] md:col-span-2">
            預計支援時數（support_hours）：<strong>{calculatedHours} 小時</strong>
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
              disabled={isSubmitting || calculatedHours <= 0}
              className="rounded-lg bg-[#d92332] px-4 py-2.5 text-[13px] font-bold text-white hover:bg-[#bd1e2b] disabled:opacity-50"
            >
              {isSubmitting ? '儲存中...' : '儲存支援紀錄'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
