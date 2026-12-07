#!/usr/bin/env python3
"""
PX Mart ERP Realistic Mock Data Generator
Generates referentially consistent, domain-authentic seed data across ALL 4 modules
(29 tables) in JSON or SQL INSERT format, verified against references/schema-catalog.json.

Usage:
  python3 scripts/generate_mock_data.py [--format json|sql] [--module all|finance|marketing|hr|production] [--out seed.json]
"""

import argparse
import json
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Dict, List

CATALOG_PATH = Path(__file__).resolve().parent.parent / "references" / "schema-catalog.json"


def load_catalog() -> Dict[str, Any]:
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def build_seed_data(base_date_str: str = "2026-12-06") -> Dict[str, List[Dict[str, Any]]]:
    base_dt = datetime.strptime(base_date_str, "%Y-%m-%d")
    d_str = base_dt.strftime("%Y-%m-%d")
    yesterday_str = (base_dt - timedelta(days=1)).strftime("%Y-%m-%d")
    tomorrow_str = (base_dt + timedelta(days=1)).strftime("%Y-%m-%d")
    next_week_str = (base_dt + timedelta(days=7)).strftime("%Y-%m-%d")
    prev_3d_str = (base_dt - timedelta(days=3)).strftime("%Y-%m-%d")
    due_30d_str = (base_dt + timedelta(days=30)).strftime("%Y-%m-%d")

    return {
        # ==================== HR BASE ====================
        "employees": [
            {
                "id": "EMP-001",
                "store_id": "STORE-TPE-001",
                "name": "陳志明",
                "employee_type": "FULL_TIME",
                "department": "門市管理",
                "phone": "0912-345-678",
                "hire_date": "2022-03-01",
                "employment_status": "ACTIVE",
                "skills": "店長授權,POS覆核,盤點核准,日結覆核",
            },
            {
                "id": "EMP-002",
                "store_id": "STORE-TPE-001",
                "name": "林雅婷",
                "employee_type": "FULL_TIME",
                "department": "生鮮部",
                "phone": "0922-111-222",
                "hire_date": "2023-07-15",
                "employment_status": "ACTIVE",
                "skills": "生鮮驗收,惜食光貼標,冷鏈管理",
            },
            {
                "id": "EMP-003",
                "store_id": "STORE-TPE-001",
                "name": "王小明",
                "employee_type": "PART_TIME",
                "department": "收銀課",
                "phone": "0933-444-555",
                "hire_date": "2025-09-01",
                "employment_status": "ACTIVE",
                "skills": "POS收銀,小時達揀貨,賣場補貨",
            },
            {
                "id": "EMP-004",
                "store_id": "STORE-HQ-000",
                "name": "張美玲",
                "employee_type": "FULL_TIME",
                "department": "財務部",
                "phone": "0955-888-999",
                "hire_date": "2021-05-10",
                "employment_status": "ACTIVE",
                "skills": "總帳過帳,應付帳款,薪資撥款,關帳覆核",
            },
        ],

        # ==================== PRODUCTION BASE ====================
        "products": [
            {
                "id": "PROD-WS-001",
                "barcode": "4710018123456",
                "name": "We Sweet 鮮奶捲",
                "category": "冷藏甜點",
                "unit": "盒",
                "storage_type": "CHILLED",
                "shelf_life_days": 4,
                "selling_price": 99.00,
                "is_active": True,
            },
            {
                "id": "PROD-MK-002",
                "barcode": "4710105012345",
                "name": "光泉全脂鮮乳 936ml",
                "category": "冷藏乳品",
                "unit": "瓶",
                "storage_type": "CHILLED",
                "shelf_life_days": 12,
                "selling_price": 86.00,
                "is_active": True,
            },
            {
                "id": "PROD-VG-003",
                "barcode": "4719888000112",
                "name": "產銷履歷有機高麗菜",
                "category": "生鮮蔬果",
                "unit": "顆",
                "storage_type": "CHILLED",
                "shelf_life_days": 5,
                "selling_price": 65.00,
                "is_active": True,
            },
            {
                "id": "PROD-BK-004",
                "barcode": "4710099556677",
                "name": "全聯阪急麵包 奶酥菠蘿",
                "category": "烘焙麵包",
                "unit": "個",
                "storage_type": "AMBIENT",
                "shelf_life_days": 2,
                "selling_price": 39.00,
                "is_active": True,
            },
            {
                "id": "PROD-FZ-005",
                "barcode": "4710222334455",
                "name": "灣仔碼頭高麗菜豬肉水餃",
                "category": "冷凍食品",
                "unit": "包",
                "storage_type": "FROZEN",
                "shelf_life_days": 180,
                "selling_price": 135.00,
                "is_active": True,
            },
        ],
        "suppliers": [
            {
                "id": "SUP-001",
                "name": "光泉牧場股份有限公司",
                "tax_id": "04313172",
                "contact_name": "吳經理",
                "phone": "02-2798-1234",
                "address": "台北市內湖區瑞光路502號",
                "payment_terms": "月結30天",
                "supplier_status": "ACTIVE",
            },
            {
                "id": "SUP-002",
                "name": "全聯阪急烘焙中央工廠",
                "tax_id": "53928174",
                "contact_name": "許廠長",
                "phone": "03-321-8899",
                "address": "桃園市蘆竹區南崁路二段88號",
                "payment_terms": "月結15天",
                "supplier_status": "ACTIVE",
            },
            {
                "id": "SUP-003",
                "name": "雲林西螺產銷班農產公司",
                "tax_id": "28471920",
                "contact_name": "李班長",
                "phone": "05-586-2211",
                "address": "雲林縣西螺鎮振興路100號",
                "payment_terms": "月結30天",
                "supplier_status": "ACTIVE",
            },
        ],
        "product_batches": [
            {
                "id": "BATCH-WS-20261206",
                "product_id": "PROD-WS-001",
                "supplier_id": "SUP-002",
                "batch_number": "WS-261202-A",
                "manufacture_date": prev_3d_str,
                "expiry_date": d_str,  # 當日到期 -> 適用惜食光6折
                "unit_cost": 58.00,
            },
            {
                "id": "BATCH-MK-20261207",
                "product_id": "PROD-MK-002",
                "supplier_id": "SUP-001",
                "batch_number": "KC-261126-B",
                "manufacture_date": prev_3d_str,
                "expiry_date": tomorrow_str,  # 24小時內 -> 適用惜食光8折
                "unit_cost": 55.00,
            },
            {
                "id": "BATCH-VG-EXPIRED",
                "product_id": "PROD-VG-003",
                "supplier_id": "SUP-003",
                "batch_number": "VG-261130-C",
                "manufacture_date": prev_3d_str,
                "expiry_date": yesterday_str,  # 已過期 -> 報廢單範例
                "unit_cost": 35.00,
            },
            {
                "id": "BATCH-FZ-20270601",
                "product_id": "PROD-FZ-005",
                "supplier_id": "SUP-001",
                "batch_number": "WC-261201-F",
                "manufacture_date": prev_3d_str,
                "expiry_date": next_week_str,
                "unit_cost": 88.00,
            },
        ],

        # ==================== MARKETING ====================
        "promotions": [
            {
                "id": "PROMO-XSG-60",
                "name": "惜食光6折（當日16:00後即期品）",
                "promo_type": "DISCOUNT_RATE",
                "discount_value": 0.6000,
                "target_condition": "product_batches.expiry_date <= 8小時內到期之冷藏生鮮/甜點",
                "start_date": f"{d_str} 16:00:00",
                "end_date": f"{d_str} 23:00:00",
                "is_active": True,
            },
            {
                "id": "PROMO-XSG-80",
                "name": "惜食光8折（24小時內即期品）",
                "promo_type": "DISCOUNT_RATE",
                "discount_value": 0.8000,
                "target_condition": "product_batches.expiry_date 剩餘 8~24 小時之冷藏乳品/生鮮",
                "start_date": f"{d_str} 08:00:00",
                "end_date": f"{tomorrow_str} 23:00:00",
                "is_active": True,
            },
            {
                "id": "PROMO-WKND-PTS3",
                "name": "週末 PX Pay 福利點數 3 倍送",
                "promo_type": "POINTS_MULTIPLIER",
                "discount_value": 3.0000,
                "target_condition": "週六日單筆實收滿 100 元且具 member_id",
                "start_date": f"{d_str} 00:00:00",
                "end_date": f"{tomorrow_str} 23:59:59",
                "is_active": True,
            },
        ],
        "sales_orders": [
            {
                "id": "ORD-20261206-0001",
                "store_id": "STORE-TPE-001",
                "channel": "POS_STORE",
                "member_id": "MEM-880123",
                "subtotal_amount": 185.00,  # 99 + 86
                "discount_amount": 56.80,   # We Sweet 6折省39.60 + 鮮乳8折省17.20
                "final_amount": 128.20,
                "earned_points": 9,         # 滿100基本3點 * 週末3倍 = 9點
                "created_at": f"{d_str} 17:25:10",
            },
            {
                "id": "ORD-20261206-0002",
                "store_id": "STORE-TPE-001",
                "channel": "PX_GO_DELIVERY",
                "member_id": "MEM-880456",
                "subtotal_amount": 270.00,  # 135 * 2
                "discount_amount": 0.00,
                "final_amount": 270.00,
                "earned_points": 18,        # 滿200基本6點 * 週末3倍 = 18點
                "created_at": f"{d_str} 18:10:45",
            },
        ],
        "sales_order_items": [
            {
                "id": "SOI-0001-1",
                "order_id": "ORD-20261206-0001",
                "product_id": "PROD-WS-001",
                "batch_id": "BATCH-WS-20261206",
                "quantity": 1,
                "unit_price": 59.40,  # 99 * 0.6
                "applied_promo_id": "PROMO-XSG-60",
            },
            {
                "id": "SOI-0001-2",
                "order_id": "ORD-20261206-0001",
                "product_id": "PROD-MK-002",
                "batch_id": "BATCH-MK-20261207",
                "quantity": 1,
                "unit_price": 68.80,  # 86 * 0.8
                "applied_promo_id": "PROMO-XSG-80",
            },
            {
                "id": "SOI-0002-1",
                "order_id": "ORD-20261206-0002",
                "product_id": "PROD-FZ-005",
                "batch_id": "BATCH-FZ-20270601",
                "quantity": 2,
                "unit_price": 135.00,
                "applied_promo_id": None,
            },
        ],
        "scrap_records": [
            {
                "id": "SCRAP-20261206-001",
                "store_id": "STORE-TPE-001",
                "product_id": "PROD-VG-003",
                "batch_id": "BATCH-VG-EXPIRED",
                "scrap_qty": 4,
                "cost_loss": 140.00,  # 4 * product_batches.unit_cost (35.00)
                "reason": "過期報廢（葉菜枯黃逾效期）",
                "created_at": f"{d_str} 21:30:00",
            },
        ],

        # ==================== HR OPERATIONS ====================
        "work_schedules": [
            {
                "id": "SCH-20261206-01",
                "employee_id": "EMP-002",
                "store_id": "STORE-TPE-001",
                "work_date": d_str,
                "shift_type": "MORNING",
                "start_time": "07:30:00",
                "end_time": "16:30:00",
                "department": "生鮮部",
            },
            {
                "id": "SCH-20261206-02",
                "employee_id": "EMP-003",
                "store_id": "STORE-TPE-001",
                "work_date": d_str,
                "shift_type": "EVENING",
                "start_time": "14:00:00",
                "end_time": "22:00:00",
                "department": "收銀課",
            },
        ],
        "attendance_records": [
            {
                "id": "ATT-20261206-01",
                "employee_id": "EMP-002",
                "schedule_id": "SCH-20261206-01",
                "clock_in": f"{d_str} 07:28:00",
                "clock_out": f"{d_str} 17:30:00",
                "actual_work_hours": 9.00,
                "overtime_hours": 1.00,
                "attendance_status": "NORMAL",
            },
            {
                "id": "ATT-20261206-02",
                "employee_id": "EMP-003",
                "schedule_id": "SCH-20261206-02",
                "clock_in": f"{d_str} 13:57:00",
                "clock_out": f"{d_str} 22:05:00",
                "actual_work_hours": 8.00,
                "overtime_hours": 0.00,
                "attendance_status": "NORMAL",
            },
        ],
        "support_records": [
            {
                "id": "SUPP-20261206-01",
                "employee_id": "EMP-002",
                "original_store_id": "STORE-TPE-001",
                "support_store_id": "STORE-TPE-002",
                "original_department": "生鮮部",
                "support_department": "生鮮部",
                "support_date": d_str,
                "start_time": "13:00:00",
                "end_time": "16:00:00",
                "support_hours": 3.00,
                "support_status": "COMPLETED",
            },
        ],
        "salary_records": [
            {
                "id": "SAL-202611-EMP002",
                "employee_id": "EMP-002",
                "store_id": "STORE-TPE-001",
                "salary_year": 2026,
                "salary_month": 11,
                "base_salary": 36000.00,
                "hourly_rate": None,
                "total_work_hours": 176.00,
                "overtime_hours": 4.00,
                "overtime_pay": 804.00,
                "attendance_bonus": 2000.00,
                "other_allowance": 1500.00,
                "total_deduction": 1304.00,
                "net_salary": 39000.00,  # 36000 + 804 + 2000 + 1500 - 1304
                "payment_status": "PAID",
            },
            {
                "id": "SAL-202611-EMP003",
                "employee_id": "EMP-003",
                "store_id": "STORE-TPE-001",
                "salary_year": 2026,
                "salary_month": 11,
                "base_salary": None,
                "hourly_rate": 195.00,
                "total_work_hours": 96.00,
                "overtime_hours": 0.00,
                "overtime_pay": 0.00,
                "attendance_bonus": 0.00,
                "other_allowance": 500.00,
                "total_deduction": 420.00,
                "net_salary": 18800.00,  # 195 * 96 (=18720) + 500 - 420
                "payment_status": "CONFIRMED",
            },
        ],

        # ==================== PRODUCTION OPERATIONS ====================
        "purchase_orders": [
            {
                "id": "PO-20261203-001",
                "supplier_id": "SUP-001",
                "store_id": "STORE-TPE-001",
                "employee_id": "EMP-002",
                "order_date": prev_3d_str,
                "expected_delivery_date": yesterday_str,
                "total_amount": 5500.00,
                "order_status": "RECEIVED",
            },
        ],
        "purchase_order_items": [
            {
                "id": "POI-20261203-001-1",
                "purchase_order_id": "PO-20261203-001",
                "product_id": "PROD-MK-002",
                "ordered_qty": 100,
                "unit_cost": 55.00,
                "subtotal_amount": 5500.00,
            },
        ],
        "receiving_records": [
            {
                "id": "RCV-20261205-001",
                "purchase_order_item_id": "POI-20261203-001-1",
                "batch_id": "BATCH-MK-20261207",
                "employee_id": "EMP-002",
                "received_at": f"{yesterday_str} 06:45:00",
                "received_qty": 100,
                "accepted_qty": 98,
                "rejected_qty": 2,
                "inspection_status": "PARTIAL_PASS",
                "rejection_reason": "2瓶外包裝凹損退回供應商",
            },
        ],
        "inventory": [
            {
                "id": "INV-TPE001-WS-SF",
                "store_id": "STORE-TPE-001",
                "batch_id": "BATCH-WS-20261206",
                "storage_location": "SALES_FLOOR",
                "quantity": 6,
                "updated_at": f"{d_str} 17:25:10",
            },
            {
                "id": "INV-TPE001-MK-WH",
                "store_id": "STORE-TPE-001",
                "batch_id": "BATCH-MK-20261207",
                "storage_location": "WAREHOUSE",
                "quantity": 58,
                "updated_at": f"{d_str} 09:00:00",
            },
            {
                "id": "INV-TPE001-MK-SF",
                "store_id": "STORE-TPE-001",
                "batch_id": "BATCH-MK-20261207",
                "storage_location": "SALES_FLOOR",
                "quantity": 39,
                "updated_at": f"{d_str} 17:25:10",
            },
            {
                "id": "INV-TPE001-FZ-SF",
                "store_id": "STORE-TPE-001",
                "batch_id": "BATCH-FZ-20270601",
                "storage_location": "SALES_FLOOR",
                "quantity": 28,
                "updated_at": f"{d_str} 18:10:45",
            },
        ],
        "replenishment_records": [
            {
                "id": "REP-20261206-001",
                "store_id": "STORE-TPE-001",
                "batch_id": "BATCH-MK-20261207",
                "employee_id": "EMP-003",
                "source_location": "WAREHOUSE",
                "destination_location": "SALES_FLOOR",
                "replenishment_qty": 40,
                "replenished_at": f"{d_str} 09:00:00",
            },
        ],
        "stock_counts": [
            {
                "id": "SC-20261206-001",
                "store_id": "STORE-TPE-001",
                "employee_id": "EMP-002",
                "count_date": d_str,
                "count_status": "APPROVED",
                "approved_by": "EMP-001",
                "approved_at": f"{d_str} 22:15:00",
            },
        ],
        "stock_count_items": [
            {
                "id": "SCI-20261206-001-1",
                "stock_count_id": "SC-20261206-001",
                "inventory_id": "INV-TPE001-MK-SF",
                "book_qty": 39,
                "actual_qty": 38,
                "difference_qty": -1,
                "difference_reason": "賣場冷藏櫃破損1瓶未即時登記",
            },
        ],

        # ==================== FINANCE ====================
        "chart_of_accounts": [
            {
                "id": "COA-1101",
                "account_code": "1101",
                "account_name": "現金與銀行存款",
                "account_type": "ASSET",
                "parent_account_id": None,
                "normal_balance": "DEBIT",
                "is_active": True,
            },
            {
                "id": "COA-1131",
                "account_code": "1131",
                "account_name": "應收信用卡與電子支付款項",
                "account_type": "ASSET",
                "parent_account_id": None,
                "normal_balance": "DEBIT",
                "is_active": True,
            },
            {
                "id": "COA-1140",
                "account_code": "1140",
                "account_name": "存貨",
                "account_type": "ASSET",
                "parent_account_id": None,
                "normal_balance": "DEBIT",
                "is_active": True,
            },
            {
                "id": "COA-2141",
                "account_code": "2141",
                "account_name": "應付帳款",
                "account_type": "LIABILITY",
                "parent_account_id": None,
                "normal_balance": "CREDIT",
                "is_active": True,
            },
            {
                "id": "COA-4101",
                "account_code": "4101",
                "account_name": "銷貨收入",
                "account_type": "REVENUE",
                "parent_account_id": None,
                "normal_balance": "CREDIT",
                "is_active": True,
            },
            {
                "id": "COA-5120",
                "account_code": "5120",
                "account_name": "存貨報廢損失",
                "account_type": "EXPENSE",
                "parent_account_id": None,
                "normal_balance": "DEBIT",
                "is_active": True,
            },
            {
                "id": "COA-6101",
                "account_code": "6101",
                "account_name": "薪資費用",
                "account_type": "EXPENSE",
                "parent_account_id": None,
                "normal_balance": "DEBIT",
                "is_active": True,
            },
        ],
        "accounting_periods": [
            {
                "id": "AP-2026-12",
                "period_year": 2026,
                "period_month": 12,
                "start_date": "2026-12-01",
                "end_date": "2026-12-31",
                "period_status": "OPEN",
                "closed_by": None,
                "closed_at": None,
            },
        ],
        "journal_entries": [
            {
                "id": "JE-20261206-0001",
                "voucher_no": "VCH-20261206-0001",
                "voucher_date": d_str,
                "accounting_period_id": "AP-2026-12",
                "store_id": "STORE-TPE-001",
                "source_type": "SALES",
                "source_id": "ORD-20261206-0001",
                "description": "台北大安店 POS 惜食光銷貨入帳",
                "created_by": "EMP-004",
                "approved_by": "EMP-004",
                "approved_at": f"{d_str} 22:30:00",
                "posting_status": "POSTED",
                "posted_at": f"{d_str} 22:31:00",
            },
            {
                "id": "JE-20261206-0002",
                "voucher_no": "VCH-20261206-0002",
                "voucher_date": d_str,
                "accounting_period_id": "AP-2026-12",
                "store_id": "STORE-TPE-001",
                "source_type": "SCRAP",
                "source_id": "SCRAP-20261206-001",
                "description": "台北大安店生鮮過期報廢成本認列",
                "created_by": "EMP-004",
                "approved_by": "EMP-004",
                "approved_at": f"{d_str} 22:35:00",
                "posting_status": "POSTED",
                "posted_at": f"{d_str} 22:36:00",
            },
        ],
        "journal_entry_lines": [
            {
                "id": "JEL-0001-1",
                "journal_entry_id": "JE-20261206-0001",
                "account_id": "COA-1131",
                "debit_amount": 128.20,
                "credit_amount": 0.00,
                "line_description": "PX Pay 電子支付收款",
            },
            {
                "id": "JEL-0001-2",
                "journal_entry_id": "JE-20261206-0001",
                "account_id": "COA-4101",
                "debit_amount": 0.00,
                "credit_amount": 128.20,
                "line_description": "POS 門市銷貨淨額",
            },
            {
                "id": "JEL-0002-1",
                "journal_entry_id": "JE-20261206-0002",
                "account_id": "COA-5120",
                "debit_amount": 140.00,
                "credit_amount": 0.00,
                "line_description": "產銷履歷有機高麗菜過期報廢損失",
            },
            {
                "id": "JEL-0002-2",
                "journal_entry_id": "JE-20261206-0002",
                "account_id": "COA-1140",
                "debit_amount": 0.00,
                "credit_amount": 140.00,
                "line_description": "沖減生鮮存貨成本",
            },
        ],
        "sales_payments": [
            {
                "id": "SPAY-20261206-0001",
                "order_id": "ORD-20261206-0001",
                "payment_method": "PX_PAY",
                "transaction_type": "PAYMENT",
                "amount": 128.20,
                "payment_status": "SUCCESS",
                "transaction_reference": "PXPAY-9988776611",
                "paid_at": f"{d_str} 17:25:12",
            },
            {
                "id": "SPAY-20261206-0002",
                "order_id": "ORD-20261206-0002",
                "payment_method": "CREDIT_CARD",
                "transaction_type": "PAYMENT",
                "amount": 270.00,
                "payment_status": "SUCCESS",
                "transaction_reference": "CC-4455667788",
                "paid_at": f"{d_str} 18:10:48",
            },
        ],
        "store_daily_closings": [
            {
                "id": "CLOSE-TPE001-20261206",
                "store_id": "STORE-TPE-001",
                "business_date": d_str,
                "opening_cash_amount": 10000.00,
                "system_cash_amount": 10000.00,
                "counted_cash_amount": 10000.00,
                "cash_difference": 0.00,
                "system_card_amount": 270.00,
                "actual_card_amount": 270.00,
                "system_e_payment_amount": 128.20,
                "actual_e_payment_amount": 128.20,
                "closing_status": "CLOSED",
                "closed_by": "EMP-003",
                "reviewed_by": "EMP-001",
                "closed_at": f"{d_str} 22:20:00",
            },
        ],
        "expense_records": [
            {
                "id": "EXP-20261206-001",
                "store_id": "STORE-TPE-001",
                "submitted_by": "EMP-001",
                "expense_date": d_str,
                "expense_category": "水電冷鏈維修費",
                "description": "冷藏開放櫃濾網清潔與溫度校正",
                "amount": 1800.00,
                "payment_method": "PETTY_CASH",
                "receipt_number": "AB-12345678",
                "expense_status": "PAID",
                "approved_by": "EMP-004",
                "paid_at": f"{d_str} 15:00:00",
            },
        ],
        "accounts_payable": [
            {
                "id": "AP-20261205-001",
                "supplier_id": "SUP-001",
                "purchase_order_id": "PO-20261203-001",
                "invoice_number": "CD-87654321",
                "invoice_date": yesterday_str,
                "due_date": due_30d_str,
                "invoice_amount": 5390.00,  # 驗收合格 98 瓶 * 55.00
                "payable_status": "PARTIALLY_PAID",
                "created_at": f"{yesterday_str} 14:00:00",
            },
        ],
        "accounts_payable_payments": [
            {
                "id": "APP-20261206-001",
                "payable_id": "AP-20261205-001",
                "paid_by": "EMP-004",
                "payment_date": d_str,
                "payment_method": "BANK_TRANSFER",
                "paid_amount": 2000.00,
                "transaction_reference": "WIRE-20261206-0088",
            },
        ],
        "payroll_payments": [
            {
                "id": "PPAY-20261205-001",
                "salary_record_id": "SAL-202611-EMP002",
                "paid_amount": 39000.00,
                "payment_method": "BANK_TRANSFER",
                "transaction_reference": "PAYROLL-20261205-002",
                "paid_at": f"{yesterday_str} 10:00:00",
            },
        ],
    }


def sql_literal(val: Any) -> str:
    if val is None:
        return "NULL"
    if isinstance(val, bool):
        return "TRUE" if val else "FALSE"
    if isinstance(val, (int, float)):
        return str(val)
    escaped = str(val).replace("'", "''")
    return f"'{escaped}'"


def format_as_sql(seed: Dict[str, List[Dict[str, Any]]], order: List[str]) -> str:
    lines = [
        "-- =============================================================================",
        "-- PX Mart ERP Realistic Seed Data (SQL INSERT)",
        "-- Generated in FK topological order for PostgreSQL / MySQL compatibility",
        "-- =============================================================================",
        "",
    ]
    for tname in order:
        rows = seed.get(tname)
        if not rows:
            continue
        lines.append(f"-- {tname} ({len(rows)} rows)")
        for row in rows:
            cols = ", ".join(row.keys())
            vals = ", ".join(sql_literal(v) for v in row.values())
            lines.append(f"INSERT INTO {tname} ({cols}) VALUES ({vals});")
        lines.append("")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate realistic PX Mart ERP mock data (JSON or SQL).")
    parser.add_argument("--format", choices=["json", "sql"], default="json")
    parser.add_argument("--module", choices=["all", "finance", "marketing", "hr", "production"], default="all")
    parser.add_argument("--date", default="2026-12-06", help="Base business date YYYY-MM-DD (default: 2026-12-06)")
    parser.add_argument("--out", help="Optional output file path (defaults to stdout)")
    args = parser.parse_args()

    catalog = load_catalog()
    full_seed = build_seed_data(args.date)

    if args.module == "all":
        selected_tables = catalog["ddl_creation_order"]
    else:
        mod_tables = set(catalog["modules"][args.module]["tables"].keys())
        selected_tables = [t for t in catalog["ddl_creation_order"] if t in mod_tables]

    filtered = {t: full_seed[t] for t in selected_tables if t in full_seed}

    if args.format == "json":
        output = json.dumps(filtered, ensure_ascii=False, indent=2)
    else:
        output = format_as_sql(filtered, selected_tables)

    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(output, encoding="utf-8")
        print(f"Wrote {args.format.upper()} mock data ({args.module}, {len(filtered)} tables) to {out_path}")
    else:
        print(output)


if __name__ == "__main__":
    main()
