'use client';

import type { HrPageId } from '@/hooks/useHrManagement';
import { summarizeStoreSalaries } from '@/services/hr.service';
import type { HrModuleDataset } from '@/types/hr';
import { badgeClassName, formatMoney } from './hr-ui-helpers';

interface HrHomeViewProps {
  dataset: HrModuleDataset;
  onNavigate: (page: HrPageId) => void;
}

export function HrHomeView({ dataset, onNavigate }: HrHomeViewProps) {
  const fullTimeCount = dataset.employees.filter((e) => e.employee_type === 'FULL_TIME').length;
  const partTimeCount = dataset.employees.filter((e) => e.employee_type === 'PART_TIME').length;
  const activeCount = dataset.employees.filter((e) => e.employment_status === 'ACTIVE').length;

  const storeSummaries = summarizeStoreSalaries(dataset.salary_records);
  const totalNetSalary = storeSummaries.reduce((acc, s) => acc + s.total_net_salary, 0);
  const totalSupportHours = dataset.support_records.reduce((acc, s) => acc + s.support_hours, 0);

  const modules: Array<{ id: HrPageId; icon: string; title: string; desc: string; cta: string }> = [
    {
      id: 'employees',
      icon: '♙',
      title: '員工主檔',
      desc: '管理員工基本資料、正職／PT 類型、所屬部門、到職日與能力資格。',
      cta: '進入員工主檔 →',
    },
    {
      id: 'schedule',
      icon: '▦',
      title: '排班管理',
      desc: '安排早班（MORNING）／晚班（EVENING）班表並防呆檢查時段重疊。',
      cta: '進入排班管理 →',
    },
    {
      id: 'attendance',
      icon: '◷',
      title: '出勤紀錄與加班',
      desc: '登錄實際上下班打卡、自動核算正常工時（8 小時上限）與加班時數。',
      cta: '進入出勤紀錄 →',
    },
    {
      id: 'support',
      icon: '⇄',
      title: '跨店支援管理',
      desc: '追蹤門市間人力支援、檢核不與排班重複計薪，並管理核准／完成狀態。',
      cta: '進入跨店支援 →',
    },
  ];

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            HUMAN RESOURCES
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">人力資源管理首頁</h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            全面覆蓋全聯 HR 模組 5 張官方資料表，即時對齊出勤工時、跨店支援與薪資公式。
          </p>
        </div>
        <span className={badgeClassName('blue')}>HR 管理模組 (--module hr)</span>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-3 text-[13px] text-[#7b8798]">員工總數（在職 {activeCount} 人）</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{dataset.employees.length}</div>
          <div className="mt-2 text-[11px] text-[#7b8798]">
            正職 {fullTimeCount} 人 ／ PT {partTimeCount} 人
          </div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-3 text-[13px] text-[#7b8798]">排班 ／ 出勤紀錄</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">
            {dataset.work_schedules.length} / {dataset.attendance_records.length}
          </div>
          <div className="mt-2 text-[11px] text-[#7b8798]">work_schedules ／ attendance_records</div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-3 text-[13px] text-[#7b8798]">跨店支援總時數</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{totalSupportHours} hr</div>
          <div className="mt-2 text-[11px] text-[#7b8798]">
            共 {dataset.support_records.length} 筆跨店調度
          </div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-3 text-[13px] text-[#7b8798]">本月應發薪資總額</div>
          <div className="text-[27px] font-extrabold text-[#d92332]">{formatMoney(totalNetSalary)}</div>
          <div className="mt-2 text-[11px] text-[#7b8798]">
            依 {dataset.salary_records.length} 筆 salary_records 即時加總
          </div>
        </div>
      </div>

      {/* Module Entry Cards */}
      <div className="mb-4 text-base font-extrabold text-[#142d52]">功能選單</div>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {modules.map((mod) => (
          <button
            key={mod.id}
            type="button"
            onClick={() => onNavigate(mod.id)}
            className="rounded-xl border border-[#e5e9ef] bg-white p-5 text-left shadow-[0_3px_14px_rgba(20,45,82,0.06)] transition hover:-translate-y-0.5 hover:border-[#d92332]"
          >
            <div className="mb-4 grid h-11 w-11 place-items-center rounded-[11px] bg-[#eef2f7] text-2xl text-[#142d52]">
              {mod.icon}
            </div>
            <h3 className="m-0 mb-2 text-base font-bold text-[#142d52]">{mod.title}</h3>
            <p className="min-h-[40px] text-xs leading-relaxed text-[#7b8798]">{mod.desc}</p>
            <div className="mt-3 text-xs font-bold text-[#d92332]">{mod.cta}</div>
          </button>
        ))}
      </div>

      {/* Overview & Reminders */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)] lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="m-0 text-base font-extrabold text-[#142d52]">HR 模組資料表狀態</h2>
            <button
              type="button"
              onClick={() => onNavigate('payroll')}
              className="rounded-lg bg-[#142d52] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#203e68]"
            >
              前往薪資管理 →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse whitespace-nowrap text-[13px]">
              <thead>
                <tr className="border-b border-[#e5e9ef] bg-[#f7f8fa] text-left text-[#64748b]">
                  <th className="px-3 py-3 font-bold">資料表</th>
                  <th className="px-3 py-3 font-bold">中文名稱</th>
                  <th className="px-3 py-3 font-bold">目前筆數</th>
                  <th className="px-3 py-3 font-bold">狀態</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#edf0f4]">
                  <td className="px-3 py-3 font-mono text-xs font-semibold">employees</td>
                  <td className="px-3 py-3">員工資訊表</td>
                  <td className="px-3 py-3">{dataset.employees.length}</td>
                  <td className="px-3 py-3"><span className={badgeClassName('green')}>Schema 對齊</span></td>
                </tr>
                <tr className="border-b border-[#edf0f4]">
                  <td className="px-3 py-3 font-mono text-xs font-semibold">work_schedules</td>
                  <td className="px-3 py-3">員工排班表</td>
                  <td className="px-3 py-3">{dataset.work_schedules.length}</td>
                  <td className="px-3 py-3"><span className={badgeClassName('blue')}>衝突檢核啟用</span></td>
                </tr>
                <tr className="border-b border-[#edf0f4]">
                  <td className="px-3 py-3 font-mono text-xs font-semibold">attendance_records</td>
                  <td className="px-3 py-3">出勤紀錄表</td>
                  <td className="px-3 py-3">{dataset.attendance_records.length}</td>
                  <td className="px-3 py-3"><span className={badgeClassName('green')}>工時連動</span></td>
                </tr>
                <tr className="border-b border-[#edf0f4]">
                  <td className="px-3 py-3 font-mono text-xs font-semibold">support_records</td>
                  <td className="px-3 py-3">支援紀錄表</td>
                  <td className="px-3 py-3">{dataset.support_records.length}</td>
                  <td className="px-3 py-3"><span className={badgeClassName('blue')}>防雙計檢核</span></td>
                </tr>
                <tr>
                  <td className="px-3 py-3 font-mono text-xs font-semibold">salary_records</td>
                  <td className="px-3 py-3">薪資紀錄表</td>
                  <td className="px-3 py-3">{dataset.salary_records.length}</td>
                  <td className="px-3 py-3"><span className={badgeClassName('orange')}>可確認拋轉</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)] lg:col-span-2">
          <h2 className="m-0 mb-4 text-base font-extrabold text-[#142d52]">HR 營運治理提醒</h2>
          <div className="rounded-lg border border-[#f5dfb7] bg-[#fff7e9] p-3.5 text-xs leading-relaxed text-[#8b641d]">
            <strong>薪資確認與財務拋轉</strong>
            <br />
            薪資單確認為 <code className="font-mono font-bold">CONFIRMED</code> 後，應透過跨模組拋轉介面交由財務模組執行撥款與傳票過帳，HR 模組不直接寫入財務資料表。
          </div>
          <div className="mt-4 rounded-lg bg-[#f2f5f9] p-3.5 text-xs leading-relaxed text-[#53647b]">
            <strong>正職 / PT 計薪不變式</strong>
            <br />
            • 正職：底薪 + 加班費 + 全勤 + 津貼 - 扣款
            <br />
            • PT：時薪 × 實作工時 + 加班費 + 全勤 + 津貼 - 扣款
          </div>
        </div>
      </div>
    </section>
  );
}
