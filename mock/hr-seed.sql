-- ============================================================================
-- 全聯（PX Mart）ERP — 人力資源模組（HR Module）MySQL 測試假資料 (Seed SQL)
-- 單一資料來源：.agents/skills/px-mart-erp-copilot/references/schema-catalog.json
-- 篩選條件：--module hr（僅包含 5 張 HR 模組資料表，依外鍵拓撲順序插入）
-- ============================================================================

SET NAMES utf8mb4;

-- 1. 員工資訊表 (employees)
INSERT INTO employees (
    id, store_id, name, employee_type, department, phone, hire_date, employment_status, skills
) VALUES
    ('EMP-HR-001', 'STORE-TPE-001', '林佳穎', 'FULL_TIME', '生鮮部', '0912-345-678', '2023-03-15', 'ACTIVE', '生鮮分切、HACCP 食品安全管理、惜食光即期檢核、收銀機操作'),
    ('EMP-HR-002', 'STORE-TPE-001', '陳冠宇', 'PART_TIME', '收銀服務部', '0928-654-321', '2024-07-01', 'ACTIVE', 'POS 收銀結帳、PX Pay 操作、小時達揀貨打包'),
    ('EMP-HR-003', 'STORE-TPE-002', '張雅婷', 'FULL_TIME', '乾貨理貨部', '0935-778-990', '2022-11-10', 'ON_LEAVE', '貨架陳列、FEFO 補貨管理、庫存盤點'),
    ('EMP-HR-004', 'STORE-TPE-002', '黃志明', 'PART_TIME', '烘焙麵包部', '0963-112-233', '2023-09-20', 'RESIGNED', '全聯阪急麵包烘焙、即期品貼標');

-- 2. 員工排班表 (work_schedules)
INSERT INTO work_schedules (
    id, employee_id, store_id, work_date, shift_type, start_time, end_time, department
) VALUES
    ('SCH-202612-001', 'EMP-HR-001', 'STORE-TPE-001', '2026-12-10', 'MORNING', '07:00:00', '16:00:00', '生鮮部'),
    ('SCH-202612-002', 'EMP-HR-001', 'STORE-TPE-001', '2026-12-11', 'MORNING', '07:00:00', '16:00:00', '生鮮部'),
    ('SCH-202612-003', 'EMP-HR-002', 'STORE-TPE-001', '2026-12-10', 'EVENING', '17:00:00', '22:00:00', '收銀服務部'),
    ('SCH-202612-004', 'EMP-HR-002', 'STORE-TPE-001', '2026-12-12', 'EVENING', '17:00:00', '22:00:00', '收銀服務部');

-- 3. 出勤紀錄表 (attendance_records)
INSERT INTO attendance_records (
    id, employee_id, schedule_id, clock_in, clock_out, actual_work_hours, overtime_hours, attendance_status
) VALUES
    ('ATT-202612-001', 'EMP-HR-001', 'SCH-202612-001', '2026-12-10 06:58:00', '2026-12-10 18:00:00', 10.00, 2.00, 'NORMAL'),
    ('ATT-202612-002', 'EMP-HR-001', 'SCH-202612-002', '2026-12-11 07:00:00', '2026-12-11 16:00:00', 8.00, 0.00, 'NORMAL'),
    ('ATT-202612-003', 'EMP-HR-002', 'SCH-202612-003', '2026-12-10 17:12:00', '2026-12-10 22:12:00', 5.00, 0.00, 'LATE'),
    ('ATT-202612-004', 'EMP-HR-002', 'SCH-202612-004', NULL, NULL, 0.00, 0.00, 'LEAVE');

-- 4. 支援紀錄表 (support_records)
INSERT INTO support_records (
    id, employee_id, original_store_id, support_store_id, original_department, support_department, support_date, start_time, end_time, support_hours, support_status
) VALUES
    ('SUP-202612-001', 'EMP-HR-001', 'STORE-TPE-001', 'STORE-TPE-002', '生鮮部', '生鮮部', '2026-12-13', '09:00:00', '13:00:00', 4.00, 'COMPLETED'),
    ('SUP-202612-002', 'EMP-HR-002', 'STORE-TPE-001', 'STORE-TPE-002', '收銀服務部', '小時達揀貨組', '2026-12-14', '13:00:00', '18:00:00', 5.00, 'APPROVED');

-- 5. 薪資紀錄表 (salary_records)
-- 正職 (FULL_TIME): net_salary = 36000 + 402 + 2000 + 1500 - 1680 = 38222.00
-- 計時 (PART_TIME): net_salary = (200 * 80) + 0 + 0 + 500 - 560 = 15940.00
INSERT INTO salary_records (
    id, employee_id, store_id, salary_year, salary_month, base_salary, hourly_rate, total_work_hours, overtime_hours, overtime_pay, attendance_bonus, other_allowance, total_deduction, net_salary, payment_status
) VALUES
    ('SAL-202612-001', 'EMP-HR-001', 'STORE-TPE-001', 2026, 12, 36000.00, NULL, 176.00, 2.00, 402.00, 2000.00, 1500.00, 1680.00, 38222.00, 'CONFIRMED'),
    ('SAL-202612-002', 'EMP-HR-002', 'STORE-TPE-001', 2026, 12, NULL, 200.00, 80.00, 0.00, 0.00, 0.00, 500.00, 560.00, 15940.00, 'DRAFT');
