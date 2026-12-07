# 全聯業務規則與全端開發模式 (Business Rules & Next.js Coding Patterns)

本文件彙整全聯福利中心（PX Mart）真實零售營運邏輯、跨模組數值不變式（Invariants），以及團隊統一的 React / Next.js / TypeScript / Tailwind CSS 開發規範。

---

## 1. 全聯零售核心業務規則（Domain Rules）

### A. 銷售與行銷模組（Sales & Marketing）
1. **惜食光即期折價規則（Near-Expiry Discount）**：
   - 依 `product_batches.expiry_date` 與當前時間比較（限 `inventory.quantity > 0` 且 `storage_location = 'SALES_FLOOR'` 的生鮮／冷藏／烘焙商品）：
     - **6 折（`discount_value = 0.6`）**：距離 `expiry_date` 剩餘 **≤ 8 小時**（例如當日 16:00 後針對當日到期商品貼標 6 折）。
     - **8 折（`discount_value = 0.8`）**：距離 `expiry_date` 剩餘 **8 ~ 24 小時**。
   - **已過期阻擋（Hard Block）**：若 `expiry_date < NOW()`，POS 必須**禁止結帳**並引導轉入「商品報廢單（`scrap_records`）」。
   - 折扣後成交單價 `sales_order_items.unit_price = ROUND(products.selling_price * promotions.discount_value, 2)`。
2. **促銷類型計算（`promotions.promo_type`）**：
   - `DISCOUNT_RATE`：打折（`discount_value` 為折數，如 `0.6` 代表 6 折、`0.8` 代表 8 折；折讓金額 = `原價 * (1 - discount_value)`）。
   - `BOGO`：買一送一（每滿 2 件折讓 1 件售價；`discount_value` 設為 `0.5` 或依 `target_condition` 判定）。
   - `POINTS_MULTIPLIER`：福利點數倍數贈送（如週末點數 3 倍，`discount_value = 3.0`，不折抵金額但放大 `earned_points`）。
   - 僅套用 `is_active = true` 且 `start_date <= NOW() <= end_date` 的活動。
3. **福利點數規則（`sales_orders.earned_points`）**：
   - 僅當 `member_id` 不為空時累計點數；未報會員（`member_id = null`）時 `earned_points = 0`。
   - 預設每消費 NT\$100 贈 3 點（`Math.floor(final_amount / 100) * 3`），若命中 `POINTS_MULTIPLIER` 促銷則乘上倍率。
4. **通道區分（`sales_orders.channel`）**：
   - `POS_STORE`：實體門市收銀機結帳。
   - `PX_GO_DELIVERY`：全聯小時達外送／線上訂購（揀貨以門市賣場或倉庫 FEFO 批號優先）。
5. **商品報廢（`scrap_records`）**：
   - 必須指定 `store_id`, `product_id`, `batch_id`, `scrap_qty > 0`, `reason`（如：`過期報廢`、`包裝破損`、`冷鏈異常`）。
   - `cost_loss = scrap_qty * product_batches.unit_cost`（嚴禁使用 `products.selling_price` 計算報廢成本損失！）。

### B. 生產／供應鏈與庫存模組（Production & Inventory）
1. **FEFO（First Expired, First Out，先進先出／先到期先出）**：
   - 補貨（`WAREHOUSE` → `SALES_FLOOR`）與小時達揀貨時，同一 `product_id` 必須優先選擇 `product_batches.expiry_date` 最接近且尚未過期的批號。
2. **溫層控管（`products.storage_type`）**：
   - `AMBIENT`（常溫）、`CHILLED`（冷藏 0~7°C）、`FROZEN`（冷凍 -18°C 以下）。生鮮、乳品、We Sweet 甜點皆屬 `CHILLED`，報廢率與惜食光監控優先度最高。
3. **驗收數量不變式（`receiving_records`）**：
   - `received_qty === accepted_qty + rejected_qty`
   - 若 `rejected_qty > 0`，`rejection_reason` 必填且 `inspection_status` 應為 `PARTIAL_PASS` 或 `REJECTED`。
4. **庫存非負不變式（`inventory`）**：
   - 任何結帳、報廢、補貨轉出前必須檢查 `inventory.quantity >= 異動數量`，禁止出現負庫存。
5. **盤點差異公式（`stock_count_items`）**：
   - `difference_qty = actual_qty - book_qty`（正數＝盤盈，負數＝盤損；`difference_qty !== 0` 時應填寫 `difference_reason`）。

### C. 人力資源模組（Human Resources）
1. **正職 vs PT 計薪區分（`employees.employee_type`）**：
   - `FULL_TIME`（正職）：月薪制（`base_salary` 有值、`hourly_rate` 可空），可享 `attendance_bonus`（全勤獎金）。
   - `PART_TIME`（計時 PT）：時薪制（`hourly_rate` 有值、`base_salary` 可空），依 `total_work_hours * hourly_rate` 計算基本工資。
2. **出勤與加班工時（`attendance_records`）**：
   - 單日正常工時上限 8 小時；超過部分計入 `overtime_hours`，加班費計算應符合勞基法倍率（前 2 小時 1.34 倍、第 3 小時起 1.67 倍）。
3. **跨店支援追蹤（`support_records`）**：
   - `original_store_id !== support_store_id` 或 `original_department !== support_department`；支援時數需與排班／出勤避免重疊雙計。
4. **實發薪資不變式（`salary_records`）**：
   - `FULL_TIME`：`net_salary = (base_salary ?? 0) + overtime_pay + attendance_bonus + other_allowance - total_deduction`
   - `PART_TIME`：`net_salary = (hourly_rate ?? 0) * total_work_hours + overtime_pay + attendance_bonus + other_allowance - total_deduction`

### D. 財務會計模組（Finance & Accounting）
1. **複式簿記借貸平衡（Double-Entry Invariant）**：
   - 每張傳票 `journal_entries` 底下所有 `journal_entry_lines` 必須滿足：`SUM(debit_amount) === SUM(credit_amount)` 且 `SUM(debit_amount) > 0`，否則禁止過帳（`posting_status = 'POSTED'`）。
   - 每筆明細行不得同時有借方與貸方金額（其中一側必須為 `0`）。
2. **會計期間鎖帳（`accounting_periods`）**：
   - 寫入或過帳 `journal_entries` 前，必須確認目標 `accounting_period_id` 之 `period_status === 'OPEN'`；若為 `CLOSED` 一律拒絕異動。
3. **門市日結差異公式（`store_daily_closings`）**：
   - `cash_difference = counted_cash_amount - system_cash_amount`
   - 若 `cash_difference !== 0` 或刷卡／電支帳面與實收不符，需轉為 `PENDING_REVIEW` 待店長／財務覆核（`reviewed_by`）。
4. **應付帳款狀態流轉（`accounts_payable`）**：
   - 依 `SUM(accounts_payable_payments.paid_amount)` 與 `invoice_amount` 比對更新 `payable_status`：`0` → `UNPAID`、`0 < sum < invoice_amount` → `PARTIALLY_PAID`、`sum === invoice_amount` → `PAID`（禁止超付）。

---

## 2. React / Next.js / TypeScript / Tailwind CSS 開發規範

### 建議專案目錄結構（App Router）
```text
src/
├── types/
│   └── erp.ts                     # 由 scripts/generate_ts_types.py 統一產生，嚴禁手動偏離 Schema
├── services/
│   ├── marketing.service.ts       # 行銷模組 API 呼叫與純商業邏輯（惜食光計算、結帳組裝）
│   ├── production.service.ts      # 生產／庫存 API（驗收、補貨、盤點、扣庫存）
│   ├── hr.service.ts              # 人資 API（排班、出勤、支援、計薪）
│   └── finance.service.ts         # 財務 API（收款、日結、傳票、應付、費用、薪資撥款）
├── hooks/                         # 模組狀態管理（如 usePosCheckout.ts, useDailyClosing.ts）
├── components/
│   ├── marketing/                 # POS 收銀、促銷管理、報廢單 UI（Tailwind CSS）
│   ├── production/                # 採購、驗收、補貨、盤點 UI
│   ├── hr/                        # 排班、出勤打卡、支援、薪資單 UI
│   └── finance/                   # 日結對帳、傳票分錄、應付帳款 UI
└── app/
    └── api/                       # Next.js Route Handlers（嚴格做請求驗證與交易保護）
```

### 程式碼分離與跨模組連動註解規範
1. **三層分離**：UI Component 僅負責渲染與使用者互動；狀態放 Custom Hook；API 呼叫與金額公式放 `services/*.service.ts`。
2. **強制跨模組連動註解**：凡撰寫涉及跨模組異動的 Handler（如結帳、報廢、驗收、盤點核准、薪資確認、日結覆核），必須標註明確的目標表與欄位 `// TODO [Cross-Module -> <模組>]`：

```ts
// 範例：行銷模組 POS 結帳完成後的標準跨模組鉤子註解
// TODO [Cross-Module -> Production]: 呼叫 POST /api/production/inventory/deduct，依 store_id + batch_id + storage_location='SALES_FLOOR' 扣減 inventory.quantity 並更新 updated_at
// TODO [Cross-Module -> Finance]: 呼叫 POST /api/finance/sales-payments 建立 sales_payments (order_id, payment_method, transaction_type='PAYMENT', amount, payment_status='SUCCESS')，供 store_daily_closings 與 journal_entries (source_type='SALES') 立帳
// TODO [Cross-Module -> HR]: 非同步推送門市時段單量 (store_id, created_at) 供 work_schedules 尖峰排班預測參考
```

```ts
// 範例：行銷模組商品報廢單提交後的標準跨模組鉤子註解
// TODO [Cross-Module -> Production]: 呼叫 POST /api/production/inventory/deduct，依 store_id + batch_id 扣減 inventory.quantity (= scrap_qty)
// TODO [Cross-Module -> Finance]: 呼叫 POST /api/finance/journal-entries，以 source_type='SCRAP', source_id=scrapRecord.id, store_id 立帳（借：存貨報廢損失 / 貸：存貨，金額 = scrapRecord.cost_loss）
```

3. **金額精度提醒**：
   - 前端計算金額（`subtotal_amount`, `discount_amount`, `final_amount`, `cost_loss`, `debit_amount`, `credit_amount`）時，避免 JS 浮點誤差（如 `0.1 + 0.2 = 0.30000000000000004`），一律使用整數分位或 `Math.round(val * 100) / 100`（或台幣整數 `Math.round` 依商品定價策略）並於後端 SQL `DECIMAL(12,2)` 做最終權威計算。
