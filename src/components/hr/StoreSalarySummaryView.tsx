'use client';

import { useState } from 'react';
import type { HrPageId } from '@/hooks/useHrManagement';
import { summarizeStoreSalaries } from '@/services/hr.service';
import type { SalaryRecord } from '@/types/hr';
import { badgeClassName, formatMoney } from './hr-ui-helpers';

interface StoreSalarySummaryViewProps {
  salaries: SalaryRecord[];
  onNavigate: (page: HrPageId) => void;
}

export function StoreSalarySummaryView({ salaries, onNavigate }: StoreSalarySummaryViewProps) {
  const years = Array.from(new Set(salaries.map((s) => s.salary_year))).sort((a, b) => b - a);
  const months = Array.from(new Set(salaries.map((s) => s.salary_month))).sort((a, b) => b - a);

  const [yearFilter, setYearFilter] = useState<number>(years[0] ?? 2026);
  const [monthFilter, setMonthFilter] = useState<number>(months[0] ?? 12);

  const summaries = summarizeStoreSalaries(salaries, yearFilter, monthFilter);
  const totalEmployees = summaries.reduce((sum, s) => sum + s.employee_count, 0);
  const totalOvertime = summaries.reduce((sum, s) => sum + s.total_overtime_pay, 0);
  const totalNet = summaries.reduce((sum, s) => sum + s.total_net_salary, 0);

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 text-[11px] font-bold tracking-[1.5px] text-[#d92332]">
            STORE PAYROLL SUMMARY
          </div>
          <h1 className="m-0 text-2xl font-extrabold text-[#142d52]">門市薪資彙總</h1>
          <p className="mt-2 text-[13px] text-[#7b8798]">
            即時彙整 <code className="font-mono">salary_records</code> 各門市薪資總額，供財務會計執行撥款與費用過帳。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('payroll')}
          className="rounded-lg border border-[#e5e9ef] bg-white px-4 py-2 text-[13px] font-bold text-[#142d52] hover:bg-[#f3f5f8]"
        >
          ← 返回薪資管理
        </button>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(Number(e.target.value))}
            className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2 text-sm outline-none focus:border-[#203e68]"
          >
            {(years.length ? years : [2026]).map((y) => (
              <option key={y} value={y}>
                {y} 年
              </option>
            ))}
          </select>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(Number(e.target.value))}
            className="rounded-lg border border-[#e5e9ef] bg-white px-3 py-2 text-sm outline-none focus:border-[#203e68]"
          >
            {(months.length ? months : [12]).map((m) => (
              <option key={m} value={m}>
                {m} 月
              </option>
            ))}
          </select>
        </div>
        <span className={badgeClassName('blue')}>財務交接參考資料</span>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">彙總門市數</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{summaries.length}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">計薪人次</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{totalEmployees}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">加班費合計</div>
          <div className="text-[27px] font-extrabold text-[#142d52]">{formatMoney(totalOvertime)}</div>
        </div>
        <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
          <div className="mb-2 text-[13px] text-[#7b8798]">薪資總額</div>
          <div className="text-[27px] font-extrabold text-[#d92332]">{formatMoney(totalNet)}</div>
        </div>
      </div>

      {/* Store Cards */}
      <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {summaries.map((item) => (
          <div
            key={`${item.store_id}-${item.salary_year}-${item.salary_month}`}
            className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]"
          >
            <h3 className="m-0 mb-2 font-mono text-sm font-extrabold text-[#142d52]">
              {item.store_id}
            </h3>
            <div className="text-2xl font-extrabold text-[#d92332]">
              {formatMoney(item.total_net_salary)}
            </div>
            <div className="mt-2.5 text-xs leading-7 text-[#7b8798]">
              計薪人數：{item.employee_count} 人（已確認／已撥款 {item.confirmed_or_paid_count} 筆）
              <br />
              加班費：{formatMoney(item.total_overtime_pay)} ｜ 全勤獎金：
              {formatMoney(item.total_attendance_bonus)}
              <br />
              薪資年月：{item.salary_year} 年 {item.salary_month} 月
            </div>
            <div className="mt-3">
              <span className={badgeClassName(item.all_confirmed_or_paid ? 'green' : 'orange')}>
                {item.all_confirmed_or_paid ? '全數已確認可拋轉' : '尚有草稿待確認'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Hand-off Workflow */}
      <div className="rounded-xl border border-[#e5e9ef] bg-white p-5 shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
        <div className="mb-4 text-base font-extrabold text-[#142d52]">
          HR → Finance 薪資跨模組交接規範
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg bg-[#f2f5f9] p-4 text-xs leading-7 text-[#53647b]">
            <strong className="text-[#142d52]">HR 人資模組（寫入 salary_records）</strong>
            <br />
            1. 彙整出勤紀錄（attendance_records）與跨店支援（support_records）
            <br />
            2. 依正職／PT 公式計算 net_salary 建立薪資草稿
            <br />
            3. 覆核無誤後將 payment_status 確認為 CONFIRMED
          </div>
          <div className="rounded-lg bg-[#f2f5f9] p-4 text-xs leading-7 text-[#53647b]">
            <strong className="text-[#142d52]">Finance 財務模組（跨模組拋轉目標）</strong>
            <br />
            1. 讀取 payment_status = &apos;CONFIRMED&apos; 之薪資紀錄
            <br />
            2. 執行撥款寫入 payroll_payments（關聯 salary_record_id）
            <br />
            3. 立帳 journal_entries（source_type=&apos;PAYROLL&apos;）並通知回寫 PAID
          </div>
        </div>
      </div>
    </section>
  );
}
