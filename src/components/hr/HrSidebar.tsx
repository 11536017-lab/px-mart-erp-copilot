'use client';

import type { HrPageId } from '@/hooks/useHrManagement';

interface HrSidebarProps {
  activePage: HrPageId;
  onNavigate: (page: HrPageId) => void;
}

const NAV_ITEMS: Array<{ id: HrPageId; matchPages: HrPageId[]; icon: string; label: string }> = [
  { id: 'home', matchPages: ['home'], icon: '⌂', label: 'HR 首頁' },
  { id: 'employees', matchPages: ['employees', 'addEmployee'], icon: '♙', label: '員工主檔' },
  { id: 'schedule', matchPages: ['schedule', 'addSchedule'], icon: '▦', label: '排班管理' },
  { id: 'attendance', matchPages: ['attendance', 'addAttendance'], icon: '◷', label: '出勤紀錄' },
  { id: 'support', matchPages: ['support', 'addSupport'], icon: '⇄', label: '跨店支援' },
  { id: 'payroll', matchPages: ['payroll'], icon: '＄', label: '薪資管理' },
  { id: 'storeSalary', matchPages: ['storeSalary'], icon: '▤', label: '門市薪資彙總' },
];

export function HrSidebar({ activePage, onNavigate }: HrSidebarProps) {
  return (
    <aside className="flex w-full shrink-0 flex-col bg-[#142d52] p-3 text-white md:w-[245px] md:px-4 md:py-6">
      <div className="flex items-center gap-3 border-b border-white/15 px-2 pb-3 md:pb-7">
        <div className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[10px] bg-[#d92332] text-2xl font-black">
          P
        </div>
        <div>
          <div className="text-[18px] font-extrabold tracking-wider">PX MART ERP</div>
          <div className="mt-0.5 text-[11px] text-[#bdc9d9]">人力資源管理系統 HRM</div>
        </div>
      </div>

      <div className="mx-2.5 mb-3 mt-7 hidden text-[11px] tracking-[1.5px] text-[#91a4bd] md:block">
        HR MANAGEMENT
      </div>

      <nav className="flex gap-1.5 overflow-x-auto pt-3 md:block md:pt-0">
        {NAV_ITEMS.map((item) => {
          const isActive = item.matchPages.includes(activePage);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-left text-xs transition md:mb-1.5 md:w-full md:text-sm ${
                isActive
                  ? 'border-l-4 border-[#ef4651] bg-white/15 pl-2 font-semibold text-white'
                  : 'text-[#d9e2ee] hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="w-[22px] text-center text-base">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto hidden border-t border-white/15 px-2.5 pt-4 text-xs leading-7 text-[#bdc9d9] md:block">
        PX MART 人力資源管理
        <br />
        HR Module (5 Tables)
        <br />
        Next.js / Schema Aligned
      </div>
    </aside>
  );
}
