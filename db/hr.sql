-- ============================================================================
-- 全聯（PX Mart）ERP — 人力資源模組（HR Module）MySQL DDL
-- 單一資料來源：.agents/skills/px-mart-erp-copilot/references/schema-catalog.json
-- 篩選條件：--module hr（僅包含 5 張 HR 模組資料表，依外鍵拓撲排序）
-- 治理提醒：store_id / original_store_id / support_store_id 為外部代碼參照（stores.id），
--           官方 29 張表中尚未建立 stores 主檔，請勿私自新增 stores 資料表。
-- ============================================================================

SET NAMES utf8mb4;

-- 1. 員工資訊表 (employees)
CREATE TABLE employees (
    id VARCHAR(64) NOT NULL COMMENT '員工編號',
    store_id VARCHAR(64) NOT NULL COMMENT '所屬門市（External -> stores.id）',
    name VARCHAR(128) NOT NULL COMMENT '員工姓名',
    employee_type VARCHAR(32) NOT NULL COMMENT '員工類型（正職/PT）：FULL_TIME, PART_TIME',
    department VARCHAR(128) NOT NULL COMMENT '所屬部門',
    phone VARCHAR(128) NOT NULL COMMENT '聯絡電話',
    hire_date DATE NOT NULL COMMENT '到職日期',
    employment_status VARCHAR(32) NOT NULL COMMENT '在職狀態：ACTIVE, ON_LEAVE, RESIGNED',
    skills TEXT NULL COMMENT '能力資格',
    PRIMARY KEY (id),
    CONSTRAINT chk_employees_employee_type CHECK (employee_type IN ('FULL_TIME', 'PART_TIME')),
    CONSTRAINT chk_employees_employment_status CHECK (employment_status IN ('ACTIVE', 'ON_LEAVE', 'RESIGNED')),
    INDEX idx_employees_store_id (store_id),
    INDEX idx_employees_status (employment_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='員工資訊表';

-- 2. 員工排班表 (work_schedules)
CREATE TABLE work_schedules (
    id VARCHAR(64) NOT NULL COMMENT '排班編號',
    employee_id VARCHAR(64) NOT NULL COMMENT '員工編號',
    store_id VARCHAR(64) NOT NULL COMMENT '當日排班門市（External -> stores.id）',
    work_date DATE NOT NULL COMMENT '排班日期',
    shift_type VARCHAR(32) NOT NULL COMMENT '班別（早班／晚班）：MORNING, EVENING',
    start_time TIME NOT NULL COMMENT '預計上班時間',
    end_time TIME NOT NULL COMMENT '預計下班時間',
    department VARCHAR(128) NOT NULL COMMENT '排班部門',
    PRIMARY KEY (id),
    CONSTRAINT fk_work_schedules_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
    CONSTRAINT chk_work_schedules_shift_type CHECK (shift_type IN ('MORNING', 'EVENING')),
    INDEX idx_work_schedules_employee_date (employee_id, work_date),
    INDEX idx_work_schedules_store_date (store_id, work_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='員工排班表';

-- 3. 出勤紀錄表 (attendance_records)
CREATE TABLE attendance_records (
    id VARCHAR(64) NOT NULL COMMENT '出勤編號',
    employee_id VARCHAR(64) NOT NULL COMMENT '員工編號',
    schedule_id VARCHAR(64) NOT NULL COMMENT '排班編號',
    clock_in TIMESTAMP NULL DEFAULT NULL COMMENT '實際上班時間',
    clock_out TIMESTAMP NULL DEFAULT NULL COMMENT '實際下班時間',
    actual_work_hours DECIMAL(6,2) NOT NULL COMMENT '實際工作時數',
    overtime_hours DECIMAL(6,2) NOT NULL COMMENT '加班時數',
    attendance_status VARCHAR(32) NOT NULL COMMENT '出勤狀態：NORMAL, LATE, EARLY_LEAVE, ABSENT, LEAVE',
    PRIMARY KEY (id),
    CONSTRAINT fk_attendance_records_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
    CONSTRAINT fk_attendance_records_schedule FOREIGN KEY (schedule_id) REFERENCES work_schedules (id),
    CONSTRAINT chk_attendance_records_status CHECK (attendance_status IN ('NORMAL', 'LATE', 'EARLY_LEAVE', 'ABSENT', 'LEAVE')),
    INDEX idx_attendance_records_employee_id (employee_id),
    INDEX idx_attendance_records_schedule_id (schedule_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='出勤紀錄表';

-- 4. 支援紀錄表 (support_records)
CREATE TABLE support_records (
    id VARCHAR(64) NOT NULL COMMENT '支援編號',
    employee_id VARCHAR(64) NOT NULL COMMENT '支援員工編號',
    original_store_id VARCHAR(64) NOT NULL COMMENT '原門市（External -> stores.id）',
    support_store_id VARCHAR(64) NOT NULL COMMENT '支援門市（External -> stores.id）',
    original_department VARCHAR(128) NOT NULL COMMENT '原部門',
    support_department VARCHAR(128) NOT NULL COMMENT '支援部門',
    support_date DATE NOT NULL COMMENT '支援日期',
    start_time TIME NOT NULL COMMENT '支援開始時間',
    end_time TIME NOT NULL COMMENT '支援結束時間',
    support_hours DECIMAL(6,2) NOT NULL COMMENT '支援時數',
    support_status VARCHAR(32) NOT NULL COMMENT '支援狀態：PENDING, APPROVED, COMPLETED, CANCELLED',
    PRIMARY KEY (id),
    CONSTRAINT fk_support_records_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
    CONSTRAINT chk_support_records_status CHECK (support_status IN ('PENDING', 'APPROVED', 'COMPLETED', 'CANCELLED')),
    INDEX idx_support_records_employee_date (employee_id, support_date),
    INDEX idx_support_records_support_store (support_store_id, support_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='支援紀錄表';

-- 5. 薪資紀錄表 (salary_records)
CREATE TABLE salary_records (
    id VARCHAR(64) NOT NULL COMMENT '薪資編號',
    employee_id VARCHAR(64) NOT NULL COMMENT '員工編號',
    store_id VARCHAR(64) NOT NULL COMMENT '薪資歸屬門市（External -> stores.id）',
    salary_year INT NOT NULL COMMENT '薪資年度',
    salary_month INT NOT NULL COMMENT '薪資月份',
    base_salary DECIMAL(12,2) NULL COMMENT '正職底薪',
    hourly_rate DECIMAL(12,2) NULL COMMENT 'PT 時薪',
    total_work_hours DECIMAL(6,2) NOT NULL COMMENT '實際計薪工時',
    overtime_hours DECIMAL(6,2) NOT NULL COMMENT '加班時數',
    overtime_pay DECIMAL(12,2) NOT NULL COMMENT '加班費',
    attendance_bonus DECIMAL(12,2) NOT NULL COMMENT '全勤獎金',
    other_allowance DECIMAL(12,2) NOT NULL COMMENT '其他津貼',
    total_deduction DECIMAL(12,2) NOT NULL COMMENT '扣款',
    net_salary DECIMAL(12,2) NOT NULL COMMENT '實際應發薪資',
    payment_status VARCHAR(32) NOT NULL COMMENT '薪資狀態：DRAFT, CONFIRMED, PAID',
    PRIMARY KEY (id),
    CONSTRAINT fk_salary_records_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
    CONSTRAINT chk_salary_records_payment_status CHECK (payment_status IN ('DRAFT', 'CONFIRMED', 'PAID')),
    INDEX idx_salary_records_employee_period (employee_id, salary_year, salary_month),
    INDEX idx_salary_records_store_period (store_id, salary_year, salary_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='薪資紀錄表';
