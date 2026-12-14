'use client';

import { useHrManagement, type HrPageId } from '@/hooks/useHrManagement';
import { AddAttendanceView, AttendanceView } from './AttendanceView';
import { AddEmployeeView, EmployeesView } from './EmployeesView';
import { HrHomeView } from './HrHomeView';
import { HrSidebar } from './HrSidebar';
import { PayrollView } from './PayrollView';
import { AddScheduleView, SchedulesView } from './SchedulesView';
import { StoreSalarySummaryView } from './StoreSalarySummaryView';
import { AddSupportView, SupportsView } from './SupportsView';

const PAGE_TITLES: Record<HrPageId, string> = {
  home: 'HR 首頁',
  employees: '員工主檔',
  addEmployee: '新增員工',
  schedule: '排班管理',
  addSchedule: '新增班表',
  attendance: '出勤紀錄與加班',
  addAttendance: '登錄出勤打卡',
  support: '跨店支援管理',
  addSupport: '新增支援紀錄',
  payroll: '薪資管理',
  storeSalary: '門市薪資彙總',
};

export function HrDashboard() {
  const {
    dataset,
    activePage,
    isLoading,
    isSubmitting,
    feedback,
    employeeMap,
    storeOptions,
    navigateTo,
    clearFeedback,
    handleAddEmployee,
    handleAddSchedule,
    handleAddAttendance,
    handleAddSupport,
    handleChangeSupportStatus,
    handleAddSalary,
    handleConfirmSalary,
  } = useHrManagement();

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f5f8] text-[#243247] md:flex-row">
      <HrSidebar activePage={activePage} onNavigate={navigateTo} />

      <main className="min-w-0 flex-1">
        <header className="flex h-[55px] items-center justify-between border-b border-[#e5e9ef] bg-white px-4 md:h-[70px] md:px-8">
          <div className="text-sm text-[#7b8798]">
            PX MART ERP ／ {PAGE_TITLES[activePage]}
          </div>
          <div className="flex items-center gap-2.5 text-[13px]">
            <div className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[#142d52] text-xs font-bold text-white">
              HR
            </div>
            <span>人資管理人員</span>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] px-4 py-5 md:px-8 md:py-7">
          {feedback && (
            <div
              className={`mb-5 flex items-center justify-between rounded-lg border px-4 py-3 text-xs font-semibold ${
                feedback.type === 'success'
                  ? 'border-[#b9e6d0] bg-[#e6f5ed] text-[#18865b]'
                  : 'border-[#f6c5c9] bg-[#fff0f1] text-[#d92332]'
              }`}
            >
              <span>{feedback.message}</span>
              <button
                type="button"
                onClick={clearFeedback}
                className="ml-4 text-xs font-bold underline"
              >
                關閉
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="rounded-xl border border-[#e5e9ef] bg-white p-10 text-center text-sm text-[#7b8798] shadow-[0_3px_14px_rgba(20,45,82,0.06)]">
              載入 HR 模組資料中...
            </div>
          ) : (
            <>
              {activePage === 'home' && (
                <HrHomeView dataset={dataset} onNavigate={navigateTo} />
              )}

              {activePage === 'employees' && (
                <EmployeesView
                  employees={dataset.employees}
                  storeOptions={storeOptions}
                  onNavigate={navigateTo}
                />
              )}

              {activePage === 'addEmployee' && (
                <AddEmployeeView
                  storeOptions={storeOptions}
                  isSubmitting={isSubmitting}
                  onSubmit={handleAddEmployee}
                  onCancel={() => navigateTo('employees')}
                />
              )}

              {activePage === 'schedule' && (
                <SchedulesView
                  schedules={dataset.work_schedules}
                  employeeMap={employeeMap}
                  storeOptions={storeOptions}
                  onNavigate={navigateTo}
                />
              )}

              {activePage === 'addSchedule' && (
                <AddScheduleView
                  employees={dataset.employees}
                  storeOptions={storeOptions}
                  isSubmitting={isSubmitting}
                  onSubmit={handleAddSchedule}
                  onCancel={() => navigateTo('schedule')}
                />
              )}

              {activePage === 'attendance' && (
                <AttendanceView
                  records={dataset.attendance_records}
                  employeeMap={employeeMap}
                  onNavigate={navigateTo}
                />
              )}

              {activePage === 'addAttendance' && (
                <AddAttendanceView
                  employees={dataset.employees}
                  schedules={dataset.work_schedules}
                  isSubmitting={isSubmitting}
                  onSubmit={handleAddAttendance}
                  onCancel={() => navigateTo('attendance')}
                />
              )}

              {activePage === 'support' && (
                <SupportsView
                  supports={dataset.support_records}
                  employeeMap={employeeMap}
                  isSubmitting={isSubmitting}
                  onNavigate={navigateTo}
                  onChangeStatus={handleChangeSupportStatus}
                />
              )}

              {activePage === 'addSupport' && (
                <AddSupportView
                  employees={dataset.employees}
                  storeOptions={storeOptions}
                  isSubmitting={isSubmitting}
                  onSubmit={handleAddSupport}
                  onCancel={() => navigateTo('support')}
                />
              )}

              {activePage === 'payroll' && (
                <PayrollView
                  salaries={dataset.salary_records}
                  employees={dataset.employees}
                  employeeMap={employeeMap}
                  storeOptions={storeOptions}
                  isSubmitting={isSubmitting}
                  onNavigate={navigateTo}
                  onCreateSalary={handleAddSalary}
                  onConfirmSalary={handleConfirmSalary}
                />
              )}

              {activePage === 'storeSalary' && (
                <StoreSalarySummaryView
                  salaries={dataset.salary_records}
                  onNavigate={navigateTo}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
