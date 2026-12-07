# 全聯 ERP 跨模組資料流與拋轉規格 (Cross-Module Integration Flows)

本文件定義「財務（Finance）」、「行銷（Marketing）」、「人力（HR）」、「生產（Production）」四大模組之間的所有核心跨模組事件流、讀寫邊界與拋轉欄位。

> **模組寫入邊界原則（Ownership Boundary）**：
> 每個模組僅能 **直接寫入（Write）** 自己所屬資料表，並 **唯讀（Read）** 其他模組資料表；跨模組狀態變更必須透過 API / Service Contract 或標準 `// TODO` 拋轉鉤子（Hook）通知目標模組執行，確保職責分離與事務一致性。

---

## 總覽：四大模組互動矩陣

| 業務場景 | 發起模組 | 寫入本模組資料表 | 唯讀參考外部表 | 需拋轉觸發的目標模組與資料表 |
| :--- | :--- | :--- | :--- | :--- |
| 1. POS / 小時達結帳（含惜食光） | 行銷 | `sales_orders`, `sales_order_items` | `products`, `product_batches`, `inventory`, `promotions` | **生產**：扣減 `inventory.quantity`（`storage_location='SALES_FLOOR'`）<br>**財務**：新增 `sales_payments`、計入 `store_daily_closings`、立帳 `journal_entries` + `journal_entry_lines`<br>**人力**：提供 `sales_orders.created_at` 時段單量給 `work_schedules` 排班預測 |
| 2. 生鮮／即期品報廢 | 行銷 | `scrap_records` | `products`, `product_batches` (`unit_cost`, `expiry_date`), `inventory` | **生產**：扣減 `inventory.quantity`（依 `store_id` + `batch_id`）<br>**財務**：拋轉 `scrap_records.cost_loss` 立傳票（借：存貨報廢損失 / 貸：存貨）至 `journal_entries` (`source_type='SCRAP'`, `source_id=scrap_records.id`) |
| 3. 門市採購 → 驗收 → 入庫 → 補貨 | 生產 | `purchase_orders`, `purchase_order_items`, `product_batches`, `receiving_records`, `inventory`, `replenishment_records` | `products`, `suppliers`, `employees` | **財務**：驗收合格後建立 `accounts_payable`（關聯 `supplier_id`, `purchase_order_id`），付款後寫入 `accounts_payable_payments` 與 `journal_entries` (`source_type='PURCHASE'`) |
| 4. 門市庫存盤點與盤盈虧 | 生產 | `stock_counts`, `stock_count_items`, `inventory` | `employees`, `product_batches` (`unit_cost`) | **財務**：覆核通過（`count_status='APPROVED'`）後，依 `difference_qty * product_batches.unit_cost` 拋轉盤盈／盤損傳票至 `journal_entries` (`source_type='STOCK_COUNT'`) |
| 5. 排班 → 出勤／跨店支援 → 薪資發放 | 人力 | `work_schedules`, `attendance_records`, `support_records`, `salary_records` | `employees`, `sales_orders`（尖峰單量參考） | **財務**：薪資確認（`payment_status='CONFIRMED'`）後，由財務執行 `payroll_payments`（關聯 `salary_record_id`）並立傳票 `journal_entries` (`source_type='PAYROLL'`)，回寫 `salary_records.payment_status='PAID'` |
| 6. 門市日結與會計關帳 | 財務 | `store_daily_closings`, `journal_entries`, `journal_entry_lines`, `accounting_periods` | `sales_payments`, `sales_orders`, `employees`, `chart_of_accounts` | **跨模組鎖帳**：`accounting_periods.period_status='CLOSED'` 後，禁止任何模組補建或異動該期間內的傳票與帳務紀錄 |
| 7. 營業費用報銷 | 財務 | `expense_records`, `journal_entries`, `journal_entry_lines` | `employees`, `chart_of_accounts` | 核准付款（`expense_status='PAID'`）後立傳票 `journal_entries` (`source_type='EXPENSE'`, `source_id=expense_records.id`) |

---

## 詳細流程規格

### 流程 1：POS 結帳 / 全聯小時達（`PX_GO_DELIVERY`）與惜食光自動折價

```mermaid
sequenceDiagram
    participant POS as 行銷模組 (POS / PX Go)
    participant PROD as 生產模組 (Products / Batches / Inventory)
    participant FIN as 財務模組 (Payments / Daily Closing / GL)
    participant HR as 人力模組 (Work Schedules)

    POS->>PROD: 1. 依 barcode / store_id 查 products + product_batches + inventory
    PROD-->>POS: 回傳 selling_price, expiry_date, batch_id, quantity (SALES_FLOOR)
    POS->>POS: 2. 檢核 promotions (惜食光/BOGO/點數倍數) 計算 subtotal/discount/final/earned_points
    POS->>POS: 3. 寫入 sales_orders & sales_order_items (含 batch_id, applied_promo_id)
    POS->>PROD: 4. 拋轉扣庫存: inventory.quantity -= sales_order_items.quantity
    POS->>FIN: 5. 拋轉收款: 建立 sales_payments (order_id, payment_method, amount)
    FIN->>FIN: 6. 日終彙總至 store_daily_closings 並過帳 journal_entries (source_type='SALES')
    POS-->>HR: 7. 非同步提供門市時段訂單量 (store_id, created_at) 作為排班尖峰參考
```

- **關鍵欄位對照**：
  - 查價與效期：`products.selling_price`, `product_batches.expiry_date`, `inventory.quantity`（條件：`inventory.store_id = sales_orders.store_id` 且 `inventory.storage_location = 'SALES_FLOOR'`）
  - 訂單金額檢核：`sales_orders.final_amount === sales_orders.subtotal_amount - sales_orders.discount_amount`
  - 扣庫存目標：`inventory`（`store_id`, `batch_id`, `storage_location='SALES_FLOOR'`）更新 `quantity` 與 `updated_at`
  - 收款對接：`sales_payments.order_id = sales_orders.id`，多支付拆分時 `SUM(sales_payments.amount WHERE transaction_type='PAYMENT' AND payment_status='SUCCESS') === sales_orders.final_amount`

---

### 流程 2：生鮮／破損商品報廢（Scrap Flow）

1. **查詢成本與庫存（唯讀生產模組）**：
   - 依 `store_id` + `product_id` + `batch_id` 查詢 `inventory.quantity`（確認報廢量不超過現有庫存）與 `product_batches.unit_cost`。
2. **計算成本損失並寫入行銷模組**：
   - `scrap_records.cost_loss = scrap_records.scrap_qty * product_batches.unit_cost`
   - 寫入 `scrap_records`（`id`, `store_id`, `product_id`, `batch_id`, `scrap_qty`, `cost_loss`, `reason`, `created_at`）。
3. **跨模組拋轉**：
   - **→ 生產模組**：扣減 `inventory.quantity`（對應 `store_id`, `batch_id`），並更新 `inventory.updated_at`。
   - **→ 財務模組**：建立 `journal_entries`（`source_type='SCRAP'`, `source_id=scrap_records.id`, `store_id`）及兩筆 `journal_entry_lines`：
     - 借方（Debit）：存貨報廢損失（費用類科目） = `cost_loss`
     - 貸方（Credit）：存貨（資產類科目） = `cost_loss`

---

### 流程 3：採購 → 進貨驗收 → 倉庫入庫 → 賣場補貨 → 應付帳款（Procure-to-Pay）

1. **建立採購單（生產）**：寫入 `purchase_orders` + `purchase_order_items`（`subtotal_amount = ordered_qty * unit_cost`；`total_amount = SUM(subtotal_amount)`）。
2. **到貨驗收（生產）**：
   - 建立或對照 `product_batches`（記錄 `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`）。
   - 寫入 `receiving_records`（不變式：`received_qty === accepted_qty + rejected_qty`；若有 `rejected_qty > 0`，必填 `rejection_reason`）。
3. **倉庫入庫（生產）**：依 `accepted_qty` 新增或累加 `inventory`（`store_id`, `batch_id`, `storage_location='WAREHOUSE'`）。
4. **賣場補貨（生產）**：寫入 `replenishment_records`（`source_location='WAREHOUSE'`, `destination_location='SALES_FLOOR'`, `replenishment_qty`），同步扣減 `WAREHOUSE` 庫存並累加 `SALES_FLOOR` 庫存。
5. **拋轉應付帳款（生產 → 財務）**：
   - 建立 `accounts_payable`（`supplier_id`, `purchase_order_id`, `invoice_number`, `invoice_date`, `due_date`, `invoice_amount`, `payable_status='UNPAID'`）。
   - 付款時建立 `accounts_payable_payments`（`payable_id`, `paid_by`, `payment_date`, `payment_method`, `paid_amount`），並立傳票 `journal_entries`（`source_type='PURCHASE'`）。

---

### 流程 4：庫存盤點與盤盈虧調整（Stock Count → Finance）

1. **建立盤點單（生產）**：寫入 `stock_counts`（`count_status='IN_PROGRESS'`）與 `stock_count_items`（鎖定 `inventory_id` 的 `book_qty`，輸入 `actual_qty`，計算 `difference_qty = actual_qty - book_qty`）。
2. **店長／主管覆核（生產）**：更新 `stock_counts.approved_by`, `approved_at`, `count_status='APPROVED'`，並將 `inventory.quantity` 調整為 `actual_qty`。
3. **拋轉財務（生產 → 財務）**：
   - 盤損（`difference_qty < 0`）：`loss = ABS(difference_qty) * product_batches.unit_cost` → 借：盤損費用／貸：存貨。
   - 盤盈（`difference_qty > 0`）：`gain = difference_qty * product_batches.unit_cost` → 借：存貨／貸：盤盈收入。

---

### 流程 5：排班、跨店支援與薪資發放（HR → Finance）

1. **排班與尖峰參考（行銷 → 人力）**：參考各門市 `sales_orders` 尖峰時段，建立 `work_schedules`（`shift_type`: `MORNING`/`EVENING`）。
2. **打卡與跨店支援（人力）**：
   - 依 `schedule_id` 寫入 `attendance_records`（`clock_in`, `clock_out`, `actual_work_hours`, `overtime_hours`, `attendance_status`）。
   - 若員工跨店支援（如 A 店人力調度至 B 店生鮮部），寫入 `support_records`（`original_store_id`, `support_store_id`, `support_hours`, `support_status`），並作為門市人力成本分攤依據。
3. **月結薪資計算（人力）**：彙總 `attendance_records` 與 `support_records`，寫入 `salary_records`：
   - 正職（`FULL_TIME`）：以 `base_salary` + `overtime_pay` + `attendance_bonus` + `other_allowance` - `total_deduction` = `net_salary`
   - 計時（`PART_TIME`）：以 `hourly_rate * total_work_hours` + `overtime_pay` + `other_allowance` - `total_deduction` = `net_salary`
4. **薪資撥款與傳票（人力 → 財務）**：
   - 財務針對 `salary_records.payment_status='CONFIRMED'` 的紀錄執行撥款，寫入 `payroll_payments`（`salary_record_id`, `paid_amount`, `payment_method`, `transaction_reference`, `paid_at`）。
   - 建立 `journal_entries`（`source_type='PAYROLL'`, `source_id=salary_records.id`, `store_id`），借：薪資費用／貸：銀行存款或現金，並通知人力模組更新 `salary_records.payment_status='PAID'`。

---

### 流程 6：門市日結與總帳過帳（Finance Daily Closing）

1. **系統金額彙總**：依 `store_id` + `business_date` 彙總當日 `sales_payments`（`payment_status='SUCCESS'`，扣減 `transaction_type='REFUND'`）：
   - `system_cash_amount` = `opening_cash_amount` + 當日現金淨收款
   - `system_card_amount` = 當日刷卡淨收款
   - `system_e_payment_amount` = 當日 PX Pay + 其他電子支付淨收款
2. **實際清點與差異計算**：
   - 門市輸入 `counted_cash_amount`, `actual_card_amount`, `actual_e_payment_amount`。
   - `cash_difference = counted_cash_amount - system_cash_amount`（正為溢收，負為短少）。
3. **覆核與過帳**：
   - 經 `reviewed_by` 覆核將 `closing_status` 改為 `CLOSED`，自動產生 `journal_entries`（`source_type='DAILY_CLOSING'`）並檢核 `SUM(debit_amount) === SUM(credit_amount)`。
