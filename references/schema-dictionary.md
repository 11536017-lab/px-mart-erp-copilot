# 全聯 ERP 完整資料庫欄位字典 (Schema Dictionary)

> **Single Source of Truth**：本文件對應 [`schema-catalog.json`](./schema-catalog.json)（v2.0.0，源自團隊共識表《管理資訊系統 (Google Sheets)》），共 **4 大模組、29 張資料表、250 個欄位**。
> 所有程式碼、SQL DDL、API 契約與測試資料皆必須**嚴格逐字遵守**以下表名與欄位名稱，嚴禁私自增刪或改名。

## 重要治理提醒（Schema Governance Alerts）

### 1. 修正原版草稿的重大錯誤：`inventory_batches` 不存在
- **錯誤寫法**：`inventory_batches`
- **正確結構**：原版草稿誤用之不存在資料表！正確設計分為 product_batches（批號、效期 expiry_date、進價 unit_cost）與 inventory（門市 store_id、位置 storage_location、現有庫存 quantity）兩張表，以 batch_id 關聯。

### 2. 尚未建表的跨模組外部參照（External Master References）
目前 29 張表有多個欄位參照以下兩個尚未定義主檔的 ID，**嚴禁 AI 私自發明 `stores` 或 `members` 資料表結構**；開發時以 `VARCHAR(64)` 字串代碼處理，若團隊決議補建主檔須經全員確認：

- **`stores.id`**：多張資料表以 store_id / original_store_id / support_store_id 參照門市，但目前 29 張表尚未定義 stores 主檔。嚴禁 AI 私自發明 stores 欄位，暫以 VARCHAR(64) 字串代碼（如 STORE-TPE-001）儲存並於擴充前先向團隊確認。
- **`members.id`**：sales_orders.member_id（可空）參照全聯福利卡／PX Pay 會員編號，但目前 29 張表尚未定義 members 主檔。嚴禁 AI 私自發明 members 欄位，暫以可空 VARCHAR(64)（如 MEM-000123）儲存。

---

## 1. 行銷模組（Sales & Marketing）（共 4 張表）

### `promotions` — 促銷活動表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 活動編號 | `VARCHAR(64)` | **PK** | No | — |
| `name` | 活動名稱 | `VARCHAR(128)` | — | No | — |
| `promo_type` | 促銷類型 | `VARCHAR(32)` | — | No | `DISCOUNT_RATE`, `BOGO`, `POINTS_MULTIPLIER` |
| `discount_value` | 折扣數值 | `DECIMAL(6,4)` | — | No | — |
| `target_condition` | 觸發條件 | `TEXT` | — | Yes | — |
| `start_date` | 活動開始時間 | `TIMESTAMP` | — | No | — |
| `end_date` | 活動結束時間 | `TIMESTAMP` | — | No | — |
| `is_active` | 是否啟用 | `BOOLEAN` | — | No | — |

### `sales_orders` — 銷售訂單主表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 訂單編號 | `VARCHAR(64)` | **PK** | No | — |
| `store_id` | 門市編號 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `channel` | 銷售通路 | `VARCHAR(32)` | — | No | `POS_STORE`, `PX_GO_DELIVERY` |
| `member_id` | 會員編號 | `VARCHAR(64)` | External → `members.id` | Yes | — |
| `subtotal_amount` | 原價小計 | `DECIMAL(12,2)` | — | No | — |
| `discount_amount` | 促銷折讓金額 | `DECIMAL(12,2)` | — | No | — |
| `final_amount` | 實收總金額 | `DECIMAL(12,2)` | — | No | — |
| `earned_points` | 本單贈送福利點數 | `INTEGER` | — | No | — |
| `created_at` | 結帳時間 | `TIMESTAMP` | — | No | — |

### `sales_order_items` — 銷售訂單明細表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 明細編號 | `VARCHAR(64)` | **PK** | No | — |
| `order_id` | 訂單編號 | `VARCHAR(64)` | FK → `sales_orders.id` | No | — |
| `product_id` | 商品編號 | `VARCHAR(64)` | FK → `products.id` | No | — |
| `batch_id` | 批號 | `VARCHAR(64)` | FK → `product_batches.id` | No | — |
| `quantity` | 購買數量 | `INTEGER` | — | No | — |
| `unit_price` | 成交單價 | `DECIMAL(12,2)` | — | No | — |
| `applied_promo_id` | 套用促銷活動編號 | `VARCHAR(64)` | FK → `promotions.id` | Yes | — |

### `scrap_records` — 商品報廢單

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 報廢單號 | `VARCHAR(64)` | **PK** | No | — |
| `store_id` | 門市編號 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `product_id` | 商品編號 | `VARCHAR(64)` | FK → `products.id` | No | — |
| `batch_id` | 批號 | `VARCHAR(64)` | FK → `product_batches.id` | No | — |
| `scrap_qty` | 報廢數量 | `INTEGER` | — | No | — |
| `cost_loss` | 報廢成本損失 | `DECIMAL(12,2)` | — | No | — |
| `reason` | 報廢原因 | `TEXT` | — | No | — |
| `created_at` | 報廢時間 | `TIMESTAMP` | — | No | — |

## 2. 生產／供應鏈與庫存模組（Production & Inventory）（共 10 張表）

### `products` — 商品基本資料表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 商品編號 | `VARCHAR(64)` | **PK** | No | — |
| `barcode` | 商品條碼 | `VARCHAR(128)` | — | No | — |
| `name` | 商品名稱 | `VARCHAR(128)` | — | No | — |
| `category` | 商品類別 | `VARCHAR(128)` | — | No | — |
| `unit` | 計量單位 | `VARCHAR(128)` | — | No | — |
| `storage_type` | 保存方式（常溫／冷藏／冷凍） | `VARCHAR(32)` | — | No | `AMBIENT`, `CHILLED`, `FROZEN` |
| `shelf_life_days` | 保存天數 | `INTEGER` | — | No | — |
| `selling_price` | 商品售價 | `DECIMAL(12,2)` | — | No | — |
| `is_active` | 是否販售 | `BOOLEAN` | — | No | — |

### `suppliers` — 供應商資料表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 供應商編號 | `VARCHAR(64)` | **PK** | No | — |
| `name` | 供應商名稱 | `VARCHAR(128)` | — | No | — |
| `tax_id` | 統一編號 | `VARCHAR(64)` | — | No | — |
| `contact_name` | 聯絡人 | `VARCHAR(128)` | — | No | — |
| `phone` | 聯絡電話 | `VARCHAR(128)` | — | No | — |
| `address` | 供應商地址 | `TEXT` | — | No | — |
| `payment_terms` | 付款條件 | `DECIMAL(12,2)` | — | No | — |
| `supplier_status` | 合作狀態 | `VARCHAR(32)` | — | No | `ACTIVE`, `SUSPENDED`, `TERMINATED` |

### `product_batches` — 商品批號資料表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 批號 | `VARCHAR(64)` | **PK** | No | — |
| `product_id` | 商品編號 | `VARCHAR(64)` | FK → `products.id` | No | — |
| `supplier_id` | 供應商編號 | `VARCHAR(64)` | FK → `suppliers.id` | No | — |
| `batch_number` | 供應商批次號碼 | `VARCHAR(128)` | — | No | — |
| `manufacture_date` | 製造日期 | `DATE` | — | Yes | — |
| `expiry_date` | 有效期限 | `DATE` | — | Yes | — |
| `unit_cost` | 批次單位成本 | `DECIMAL(12,2)` | — | No | — |

### `purchase_orders` — 採購訂單主表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 採購單號 | `VARCHAR(64)` | **PK** | No | — |
| `supplier_id` | 供應商編號 | `VARCHAR(64)` | FK → `suppliers.id` | No | — |
| `store_id` | 收貨門市編號 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `employee_id` | 採購經辦員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `order_date` | 訂購日期 | `DATE` | — | No | — |
| `expected_delivery_date` | 預計到貨日期 | `DATE` | — | No | — |
| `total_amount` | 採購總金額 | `DECIMAL(12,2)` | — | No | — |
| `order_status` | 採購狀態 | `VARCHAR(32)` | — | No | `DRAFT`, `SUBMITTED`, `APPROVED`, `PARTIALLY_RECEIVED`, `RECEIVED`, `CANCELLED` |

### `purchase_order_items` — 採購訂單明細表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 採購明細編號 | `VARCHAR(64)` | **PK** | No | — |
| `purchase_order_id` | 採購單號 | `VARCHAR(64)` | FK → `purchase_orders.id` | No | — |
| `product_id` | 商品編號 | `VARCHAR(64)` | FK → `products.id` | No | — |
| `ordered_qty` | 訂購數量 | `INTEGER` | — | No | — |
| `unit_cost` | 採購單價 | `DECIMAL(12,2)` | — | No | — |
| `subtotal_amount` | 明細小計 | `DECIMAL(12,2)` | — | No | — |

### `receiving_records` — 進貨驗收紀錄表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 驗收紀錄編號 | `VARCHAR(64)` | **PK** | No | — |
| `purchase_order_item_id` | 採購明細編號 | `VARCHAR(64)` | FK → `purchase_order_items.id` | No | — |
| `batch_id` | 批號 | `VARCHAR(64)` | FK → `product_batches.id` | No | — |
| `employee_id` | 驗收員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `received_at` | 實際到貨時間 | `TIMESTAMP` | — | No | — |
| `received_qty` | 到貨數量 | `INTEGER` | — | No | — |
| `accepted_qty` | 驗收合格數量 | `INTEGER` | — | No | — |
| `rejected_qty` | 驗收不合格數量 | `INTEGER` | — | No | — |
| `inspection_status` | 驗收狀態 | `VARCHAR(32)` | — | No | `PASSED`, `PARTIAL_PASS`, `REJECTED` |
| `rejection_reason` | 不合格原因 | `TEXT` | — | Yes | — |

### `inventory` — 門市庫存資料表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 庫存編號 | `VARCHAR(64)` | **PK** | No | — |
| `store_id` | 門市編號 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `batch_id` | 批號 | `VARCHAR(64)` | FK → `product_batches.id` | No | — |
| `storage_location` | 存放位置（倉庫／賣場） | `VARCHAR(32)` | — | No | `WAREHOUSE`, `SALES_FLOOR` |
| `quantity` | 現有庫存數量 | `INTEGER` | — | No | — |
| `updated_at` | 最後更新時間 | `TIMESTAMP` | — | No | — |

### `replenishment_records` — 門市補貨紀錄表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 補貨紀錄編號 | `VARCHAR(64)` | **PK** | No | — |
| `store_id` | 門市編號 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `batch_id` | 批號 | `VARCHAR(64)` | FK → `product_batches.id` | No | — |
| `employee_id` | 補貨員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `source_location` | 來源位置（倉庫） | `VARCHAR(32)` | — | No | `WAREHOUSE`, `SALES_FLOOR` |
| `destination_location` | 補貨位置（賣場） | `VARCHAR(32)` | — | No | `SALES_FLOOR`, `WAREHOUSE` |
| `replenishment_qty` | 補貨數量 | `INTEGER` | — | No | — |
| `replenished_at` | 補貨時間 | `TIMESTAMP` | — | No | — |

### `stock_counts` — 庫存盤點主表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 盤點單號 | `VARCHAR(64)` | **PK** | No | — |
| `store_id` | 門市編號 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `employee_id` | 盤點負責員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `count_date` | 盤點日期 | `DATE` | — | No | — |
| `count_status` | 盤點狀態 | `VARCHAR(32)` | — | No | `IN_PROGRESS`, `PENDING_APPROVAL`, `APPROVED`, `CANCELLED` |
| `approved_by` | 覆核員工編號 | `VARCHAR(64)` | FK → `employees.id` | Yes | — |
| `approved_at` | 覆核時間 | `TIMESTAMP` | — | Yes | — |

### `stock_count_items` — 庫存盤點明細表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 盤點明細編號 | `VARCHAR(64)` | **PK** | No | — |
| `stock_count_id` | 盤點單號 | `VARCHAR(64)` | FK → `stock_counts.id` | No | — |
| `inventory_id` | 庫存編號 | `VARCHAR(64)` | FK → `inventory.id` | No | — |
| `book_qty` | 帳面庫存數量 | `INTEGER` | — | No | — |
| `actual_qty` | 實際盤點數量 | `INTEGER` | — | No | — |
| `difference_qty` | 盤盈虧數量（實際減帳面） | `INTEGER` | — | No | — |
| `difference_reason` | 盤盈虧原因 | `DECIMAL(12,2)` | — | Yes | — |

## 3. 人力資源模組（Human Resources）（共 5 張表）

### `employees` — 員工資訊表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 員工編號 | `VARCHAR(64)` | **PK** | No | — |
| `store_id` | 所屬門市 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `name` | 員工姓名 | `VARCHAR(128)` | — | No | — |
| `employee_type` | 員工類型（正職/PT） | `VARCHAR(32)` | — | No | `FULL_TIME`, `PART_TIME` |
| `department` | 所屬部門 | `VARCHAR(128)` | — | No | — |
| `phone` | 聯絡電話 | `VARCHAR(128)` | — | No | — |
| `hire_date` | 到職日期 | `DATE` | — | No | — |
| `employment_status` | 在職狀態 | `VARCHAR(32)` | — | No | `ACTIVE`, `ON_LEAVE`, `RESIGNED` |
| `skills` | 能力資格 | `TEXT` | — | Yes | — |

### `work_schedules` — 員工排班表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 排班編號 | `VARCHAR(64)` | **PK** | No | — |
| `employee_id` | 員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `store_id` | 當日排班門市 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `work_date` | 排班日期 | `DATE` | — | No | — |
| `shift_type` | 班別（早班／晚班） | `VARCHAR(32)` | — | No | `MORNING`, `EVENING` |
| `start_time` | 預計上班時間 | `TIME` | — | No | — |
| `end_time` | 預計下班時間 | `TIME` | — | No | — |
| `department` | 排班部門 | `VARCHAR(128)` | — | No | — |

### `attendance_records` — 出勤紀錄表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 出勤編號 | `VARCHAR(64)` | **PK** | No | — |
| `employee_id` | 員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `schedule_id` | 排班編號 | `VARCHAR(64)` | FK → `work_schedules.id` | No | — |
| `clock_in` | 實際上班時間 | `TIMESTAMP` | — | Yes | — |
| `clock_out` | 實際下班時間 | `TIMESTAMP` | — | Yes | — |
| `actual_work_hours` | 實際工作時數 | `DECIMAL(6,2)` | — | No | — |
| `overtime_hours` | 加班時數 | `DECIMAL(6,2)` | — | No | — |
| `attendance_status` | 出勤狀態 | `VARCHAR(32)` | — | No | `NORMAL`, `LATE`, `EARLY_LEAVE`, `ABSENT`, `LEAVE` |

### `support_records` — 支援紀錄表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 支援編號 | `VARCHAR(64)` | **PK** | No | — |
| `employee_id` | 支援員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `original_store_id` | 原門市 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `support_store_id` | 支援門市 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `original_department` | 原部門 | `VARCHAR(128)` | — | No | — |
| `support_department` | 支援部門 | `VARCHAR(128)` | — | No | — |
| `support_date` | 支援日期 | `DATE` | — | No | — |
| `start_time` | 支援開始時間 | `TIME` | — | No | — |
| `end_time` | 支援結束時間 | `TIME` | — | No | — |
| `support_hours` | 支援時數 | `DECIMAL(6,2)` | — | No | — |
| `support_status` | 支援狀態 | `VARCHAR(32)` | — | No | `PENDING`, `APPROVED`, `COMPLETED`, `CANCELLED` |

### `salary_records` — 薪資紀錄表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 薪資編號 | `VARCHAR(64)` | **PK** | No | — |
| `employee_id` | 員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `store_id` | 薪資歸屬門市 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `salary_year` | 薪資年度 | `INTEGER` | — | No | — |
| `salary_month` | 薪資月份 | `INTEGER` | — | No | — |
| `base_salary` | 正職底薪 | `DECIMAL(12,2)` | — | Yes | — |
| `hourly_rate` | PT 時薪 | `DECIMAL(12,2)` | — | Yes | — |
| `total_work_hours` | 實際計薪工時 | `DECIMAL(6,2)` | — | No | — |
| `overtime_hours` | 加班時數 | `DECIMAL(6,2)` | — | No | — |
| `overtime_pay` | 加班費 | `DECIMAL(12,2)` | — | No | — |
| `attendance_bonus` | 全勤獎金 | `DECIMAL(12,2)` | — | No | — |
| `other_allowance` | 其他津貼 | `DECIMAL(12,2)` | — | No | — |
| `total_deduction` | 扣款 | `DECIMAL(12,2)` | — | No | — |
| `net_salary` | 實際應發薪資 | `DECIMAL(12,2)` | — | No | — |
| `payment_status` | 薪資狀態 | `VARCHAR(32)` | — | No | `DRAFT`, `CONFIRMED`, `PAID` |

## 4. 財務會計模組（Finance & Accounting）（共 10 張表）

### `chart_of_accounts` — 會計科目表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 科目編號 | `VARCHAR(64)` | **PK** | No | — |
| `account_code` | 科目代碼 | `VARCHAR(128)` | — | No | — |
| `account_name` | 科目名稱 | `VARCHAR(128)` | — | No | — |
| `account_type` | 科目類型（資產／負債／權益／收入／費用） | `VARCHAR(32)` | — | No | `ASSET`, `LIABILITY`, `EQUITY`, `REVENUE`, `EXPENSE` |
| `parent_account_id` | 上層科目編號 | `VARCHAR(64)` | FK → `chart_of_accounts.id` | Yes | — |
| `normal_balance` | 正常餘額方向（借方／貸方） | `VARCHAR(32)` | — | No | `DEBIT`, `CREDIT` |
| `is_active` | 是否啟用 | `BOOLEAN` | — | No | — |

### `accounting_periods` — 會計期間表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 會計期間編號 | `VARCHAR(64)` | **PK** | No | — |
| `period_year` | 會計年度 | `INTEGER` | — | No | — |
| `period_month` | 會計月份 | `INTEGER` | — | No | — |
| `start_date` | 期間開始日期 | `DATE` | — | No | — |
| `end_date` | 期間結束日期 | `DATE` | — | No | — |
| `period_status` | 期間狀態（未關帳／已關帳） | `VARCHAR(32)` | — | No | `OPEN`, `CLOSED` |
| `closed_by` | 關帳員工編號 | `VARCHAR(64)` | FK → `employees.id` | Yes | — |
| `closed_at` | 關帳時間 | `TIMESTAMP` | — | Yes | — |

### `journal_entries` — 會計傳票主表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 傳票編號 | `VARCHAR(64)` | **PK** | No | — |
| `voucher_no` | 傳票號碼 | `VARCHAR(128)` | — | No | — |
| `voucher_date` | 傳票日期 | `DATE` | — | No | — |
| `accounting_period_id` | 會計期間編號 | `VARCHAR(64)` | FK → `accounting_periods.id` | No | — |
| `store_id` | 所屬門市編號（可空，代表總公司） | `VARCHAR(64)` | External → `stores.id` | Yes | — |
| `source_type` | 來源資料類型（銷售／採購／薪資／費用等） | `VARCHAR(32)` | — | No | `SALES`, `SCRAP`, `PURCHASE`, `PAYROLL`, `EXPENSE`, `DAILY_CLOSING`, `STOCK_COUNT`, `MANUAL` |
| `source_id` | 來源資料編號 | `VARCHAR(64)` | — | Yes | — |
| `description` | 傳票摘要 | `TEXT` | — | No | — |
| `created_by` | 建立員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `approved_by` | 覆核員工編號 | `VARCHAR(64)` | FK → `employees.id` | Yes | — |
| `approved_at` | 覆核時間 | `TIMESTAMP` | — | Yes | — |
| `posting_status` | 過帳狀態（草稿／已覆核／已過帳／作廢） | `VARCHAR(32)` | — | No | `DRAFT`, `APPROVED`, `POSTED`, `VOID` |
| `posted_at` | 過帳時間 | `TIMESTAMP` | — | Yes | — |

### `journal_entry_lines` — 會計分錄明細表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 分錄明細編號 | `VARCHAR(64)` | **PK** | No | — |
| `journal_entry_id` | 傳票編號 | `VARCHAR(64)` | FK → `journal_entries.id` | No | — |
| `account_id` | 會計科目編號 | `VARCHAR(64)` | FK → `chart_of_accounts.id` | No | — |
| `debit_amount` | 借方金額 | `DECIMAL(12,2)` | — | No | — |
| `credit_amount` | 貸方金額 | `DECIMAL(12,2)` | — | No | — |
| `line_description` | 分錄說明 | `TEXT` | — | No | — |

### `sales_payments` — 銷售收款紀錄表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 收款紀錄編號 | `VARCHAR(64)` | **PK** | No | — |
| `order_id` | 銷售訂單編號 | `VARCHAR(64)` | FK → `sales_orders.id` | No | — |
| `payment_method` | 收款方式（現金／刷卡／電子支付等） | `VARCHAR(32)` | — | No | `CASH`, `CREDIT_CARD`, `PX_PAY`, `E_PAYMENT` |
| `transaction_type` | 交易類型（收款／退款） | `VARCHAR(32)` | — | No | `PAYMENT`, `REFUND` |
| `amount` | 交易金額 | `DECIMAL(12,2)` | — | No | — |
| `payment_status` | 收款狀態（成功／失敗／作廢） | `VARCHAR(32)` | — | No | `SUCCESS`, `FAILED`, `VOID` |
| `transaction_reference` | 支付平台或刷卡交易序號 | `VARCHAR(128)` | — | Yes | — |
| `paid_at` | 收款時間 | `TIMESTAMP` | — | No | — |

### `store_daily_closings` — 門市日結表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 日結編號 | `VARCHAR(64)` | **PK** | No | — |
| `store_id` | 門市編號 | `VARCHAR(64)` | External → `stores.id` | No | — |
| `business_date` | 營業日期 | `DATE` | — | No | — |
| `opening_cash_amount` | 期初備用金 | `DECIMAL(12,2)` | — | No | — |
| `system_cash_amount` | 系統應有現金 | `DECIMAL(12,2)` | — | No | — |
| `counted_cash_amount` | 實際清點現金 | `DECIMAL(12,2)` | — | No | — |
| `cash_difference` | 現金短溢額（實際減系統應有） | `DECIMAL(12,2)` | — | No | — |
| `system_card_amount` | 系統刷卡金額 | `DECIMAL(12,2)` | — | No | — |
| `actual_card_amount` | 刷卡機結帳金額 | `DECIMAL(12,2)` | — | No | — |
| `system_e_payment_amount` | 系統電子支付金額 | `DECIMAL(12,2)` | — | No | — |
| `actual_e_payment_amount` | 電子支付對帳金額 | `DECIMAL(12,2)` | — | No | — |
| `closing_status` | 日結狀態（未結帳／已結帳／待覆核） | `VARCHAR(32)` | — | No | `OPEN`, `PENDING_REVIEW`, `CLOSED` |
| `closed_by` | 結帳員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `reviewed_by` | 覆核員工編號 | `VARCHAR(64)` | FK → `employees.id` | Yes | — |
| `closed_at` | 結帳時間 | `TIMESTAMP` | — | Yes | — |

### `expense_records` — 營業費用紀錄表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 費用紀錄編號 | `VARCHAR(64)` | **PK** | No | — |
| `store_id` | 費用歸屬門市編號（可空，代表總公司） | `VARCHAR(64)` | External → `stores.id` | Yes | — |
| `submitted_by` | 申請員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `expense_date` | 費用發生日 | `DATE` | — | No | — |
| `expense_category` | 費用類別 | `VARCHAR(128)` | — | No | — |
| `description` | 費用說明 | `TEXT` | — | No | — |
| `amount` | 費用金額 | `DECIMAL(12,2)` | — | No | — |
| `payment_method` | 付款方式（現金／轉帳／信用卡等） | `VARCHAR(32)` | — | No | `CASH`, `BANK_TRANSFER`, `CREDIT_CARD`, `PETTY_CASH` |
| `receipt_number` | 發票或收據號碼 | `VARCHAR(128)` | — | Yes | — |
| `expense_status` | 費用狀態（待審／核准／退回／已付款） | `VARCHAR(32)` | — | No | `PENDING`, `APPROVED`, `REJECTED`, `PAID` |
| `approved_by` | 核准員工編號 | `VARCHAR(64)` | FK → `employees.id` | Yes | — |
| `paid_at` | 實際付款時間 | `TIMESTAMP` | — | Yes | — |

### `accounts_payable` — 應付帳款主表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 應付帳款編號 | `VARCHAR(64)` | **PK** | No | — |
| `supplier_id` | 供應商編號 | `VARCHAR(64)` | FK → `suppliers.id` | No | — |
| `purchase_order_id` | 採購訂單編號（可空） | `VARCHAR(64)` | FK → `purchase_orders.id` | Yes | — |
| `invoice_number` | 供應商發票號碼 | `VARCHAR(128)` | — | No | — |
| `invoice_date` | 發票日期 | `DATE` | — | No | — |
| `due_date` | 付款到期日 | `DATE` | — | No | — |
| `invoice_amount` | 應付金額 | `DECIMAL(12,2)` | — | No | — |
| `payable_status` | 付款狀態（未付款／部分付款／已付款／逾期／作廢） | `VARCHAR(32)` | — | No | `UNPAID`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`, `VOID` |
| `created_at` | 建檔時間 | `TIMESTAMP` | — | No | — |

### `accounts_payable_payments` — 應付帳款付款紀錄表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 付款紀錄編號 | `VARCHAR(64)` | **PK** | No | — |
| `payable_id` | 應付帳款編號 | `VARCHAR(64)` | FK → `accounts_payable.id` | No | — |
| `paid_by` | 付款經辦員工編號 | `VARCHAR(64)` | FK → `employees.id` | No | — |
| `payment_date` | 付款日期 | `DATE` | — | No | — |
| `payment_method` | 付款方式（轉帳／支票等） | `VARCHAR(32)` | — | No | `BANK_TRANSFER`, `CHECK`, `CASH` |
| `paid_amount` | 本次付款金額 | `DECIMAL(12,2)` | — | No | — |
| `transaction_reference` | 銀行交易或支票號碼 | `VARCHAR(128)` | — | Yes | — |

### `payroll_payments` — 薪資付款紀錄表

| 欄位名稱 | 中文說明 | SQL 型別 | 鍵值／關聯 | 可空 | Enum／備註 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `id` | 薪資付款編號 | `VARCHAR(64)` | **PK** | No | — |
| `salary_record_id` | 薪資紀錄編號 | `VARCHAR(64)` | FK → `salary_records.id` | No | — |
| `paid_amount` | 本次支付金額 | `DECIMAL(12,2)` | — | No | — |
| `payment_method` | 付款方式（轉帳／現金等） | `VARCHAR(32)` | — | No | `BANK_TRANSFER`, `CASH` |
| `transaction_reference` | 銀行交易序號 | `VARCHAR(128)` | — | Yes | — |
| `paid_at` | 實際付款時間 | `TIMESTAMP` | — | No | — |
