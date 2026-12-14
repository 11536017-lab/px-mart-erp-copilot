'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createAttendanceRecord,
  createEmployee,
  createSalaryRecord,
  createSupportRecord,
  createWorkSchedule,
  fetchHrDataset,
  updateSalaryPaymentStatus,
  updateSupportStatus,
} from '@/services/hr.service';
import type {
  AttendanceRecord,
  Employee,
  HrModuleDataset,
  SalaryPaymentStatus,
  SalaryRecord,
  SupportRecord,
  SupportStatus,
  WorkSchedule,
} from '@/types/hr';

export type HrPageId =
  | 'home'
  | 'employees'
  | 'addEmployee'
  | 'schedule'
  | 'addSchedule'
  | 'attendance'
  | 'addAttendance'
  | 'support'
  | 'addSupport'
  | 'payroll'
  | 'storeSalary';

export interface HrFeedback {
  type: 'success' | 'error';
  message: string;
}

const EMPTY_DATASET: HrModuleDataset = {
  employees: [],
  work_schedules: [],
  attendance_records: [],
  support_records: [],
  salary_records: [],
};

/**
 * HR 模組核心狀態管理 Hook（Layer 2：只負責狀態與呼叫 hr.service.ts）
 */
export function useHrManagement() {
  const [dataset, setDataset] = useState<HrModuleDataset>(EMPTY_DATASET);
  const [activePage, setActivePage] = useState<HrPageId>('home');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<HrFeedback | null>(null);

  const loadDataset = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchHrDataset();
      setDataset(data);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : '無法載入 HR 資料。',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDataset();
  }, [loadDataset]);

  const navigateTo = useCallback((page: HrPageId) => {
    setActivePage(page);
    setFeedback(null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const employeeMap = useMemo(() => {
    const map = new Map<string, Employee>();
    for (const emp of dataset.employees) {
      map.set(emp.id, emp);
    }
    return map;
  }, [dataset.employees]);

  const storeOptions = useMemo(() => {
    const stores = new Set<string>(['STORE-TPE-001', 'STORE-TPE-002']);
    for (const emp of dataset.employees) stores.add(emp.store_id);
    for (const sch of dataset.work_schedules) stores.add(sch.store_id);
    for (const sup of dataset.support_records) {
      stores.add(sup.original_store_id);
      stores.add(sup.support_store_id);
    }
    for (const sal of dataset.salary_records) stores.add(sal.store_id);
    return Array.from(stores).sort();
  }, [dataset]);

  const handleAddEmployee = useCallback(
    async (input: Employee) => {
      setIsSubmitting(true);
      setFeedback(null);
      try {
        const created = await createEmployee(input);
        setDataset((prev) => ({
          ...prev,
          employees: [...prev.employees, created],
        }));
        setActivePage('employees');
        setFeedback({ type: 'success', message: `已新增員工 ${created.id}（${created.name}）。` });
        return true;
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : '新增員工失敗。',
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const handleAddSchedule = useCallback(
    async (input: Omit<WorkSchedule, 'id'> & { id?: string }) => {
      setIsSubmitting(true);
      setFeedback(null);
      try {
        const created = await createWorkSchedule(input);
        setDataset((prev) => ({
          ...prev,
          work_schedules: [...prev.work_schedules, created],
        }));
        setActivePage('schedule');
        setFeedback({ type: 'success', message: `已建立排班紀錄 ${created.id}。` });
        return true;
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : '建立排班失敗。',
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const handleAddAttendance = useCallback(
    async (input: Omit<AttendanceRecord, 'id'> & { id?: string }) => {
      setIsSubmitting(true);
      setFeedback(null);
      try {
        const created = await createAttendanceRecord(input);
        setDataset((prev) => ({
          ...prev,
          attendance_records: [...prev.attendance_records, created],
        }));
        setActivePage('attendance');
        setFeedback({ type: 'success', message: `已登錄出勤紀錄 ${created.id}。` });
        return true;
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : '登錄出勤紀錄失敗。',
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const handleAddSupport = useCallback(
    async (input: Omit<SupportRecord, 'id'> & { id?: string }) => {
      setIsSubmitting(true);
      setFeedback(null);
      try {
        const created = await createSupportRecord(input);
        setDataset((prev) => ({
          ...prev,
          support_records: [...prev.support_records, created],
        }));
        setActivePage('support');
        setFeedback({ type: 'success', message: `已新增跨店支援紀錄 ${created.id}。` });
        return true;
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : '新增跨店支援紀錄失敗。',
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const handleChangeSupportStatus = useCallback(
    async (id: string, support_status: SupportStatus) => {
      setIsSubmitting(true);
      setFeedback(null);
      try {
        const updated = await updateSupportStatus(id, support_status);
        setDataset((prev) => ({
          ...prev,
          support_records: prev.support_records.map((item) =>
            item.id === id ? updated : item
          ),
        }));
        setFeedback({ type: 'success', message: `支援單 ${id} 狀態已更新為 ${support_status}。` });
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : '更新支援狀態失敗。',
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const handleAddSalary = useCallback(
    async (input: Omit<SalaryRecord, 'id' | 'net_salary'> & { id?: string }) => {
      setIsSubmitting(true);
      setFeedback(null);
      try {
        const created = await createSalaryRecord(input);
        setDataset((prev) => ({
          ...prev,
          salary_records: [...prev.salary_records, created],
        }));
        setActivePage('payroll');
        setFeedback({ type: 'success', message: `已建立薪資單 ${created.id}。` });
        return true;
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : '建立薪資紀錄失敗。',
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const handleConfirmSalary = useCallback(
    async (id: string, payment_status: SalaryPaymentStatus) => {
      setIsSubmitting(true);
      setFeedback(null);
      try {
        const updated = await updateSalaryPaymentStatus(id, payment_status);
        setDataset((prev) => ({
          ...prev,
          salary_records: prev.salary_records.map((item) =>
            item.id === id ? updated : item
          ),
        }));
        setFeedback({
          type: 'success',
          message: `薪資單 ${id} 已更新為 ${payment_status}（待財務模組撥款立帳）。`,
        });
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : '更新薪資狀態失敗。',
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  return {
    dataset,
    activePage,
    isLoading,
    isSubmitting,
    feedback,
    employeeMap,
    storeOptions,
    navigateTo,
    clearFeedback: () => setFeedback(null),
    reload: loadDataset,
    handleAddEmployee,
    handleAddSchedule,
    handleAddAttendance,
    handleAddSupport,
    handleChangeSupportStatus,
    handleAddSalary,
    handleConfirmSalary,
  };
}
