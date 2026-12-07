# PX Mart ERP Copilot Skill (`px-mart-erp-copilot`)

專為 **全聯（PX Mart）ERP 管理資訊系統專題** 打造的 AI Agent Skill，涵蓋 **財務（Finance）**、**銷售與行銷（Sales & Marketing）**、**人力資源（HR）**、**生產／供應鏈與庫存（Production）** 四大模組，以團隊共識 **29 張資料表、250 個欄位** 作為唯一真理（Single Source of Truth）。

相容於 **Antigravity / Claude Code / Agent Skills 標準規格**（`SKILL.md` + `references/` + `scripts/`）。

---

## 相較原版草稿（v0）的重大改良

| 面向 | 原版草稿（Gemini 初版） | 改良版（v2.0 `px-mart-erp-copilot`） |
| :--- | :--- | :--- |
| **Schema 準確度（重大除錯）** | 誤引用不存在的資料表 `inventory_batches` 處理扣庫存與效期 | 完整對齊《管理資訊系統》試算表：正確拆分為 **`product_batches`**（`expiry_date`, `unit_cost`）與 **`inventory`**（`store_id`, `batch_id`, `storage_location`, `quantity`），並內建防呆檢查 |
| **模組覆蓋範圍** | 僅含行銷模組 4 張表；財務／人資／生產僅靠模糊註解 | 完整納入 **4 大模組、29 張表、250 個欄位**，明確規範各模組寫入權限與跨模組唯讀邊界 |
| **外部參照治理** | 未察覺 `store_id` / `member_id` 尚無主檔表 | 明確標記 `stores.id` 與 `members.id` 為外部參照，防止 AI 私自幻覺建表 |
| **Agent Skill 標準化** | 單一 78 行純文字 Prompt，無 YAML frontmatter 與漸進載入結構 | 標準 `SKILL.md`（YAML frontmatter + 5 大工作流）＋ `references/`（知識庫分離）＋ `scripts/`（零依賴自動化工具） |
| **自動化驗證與產碼** | 無驗證機制，完全仰賴模型記憶 | 附 4 支零依賴 Python 工具：**Schema 檢查器**、**PostgreSQL/MySQL DDL 產生器**、**TypeScript 型別產生器**、**29 表真實情境假資料產生器** |

---

## 專案結構

```text
px-mart-erp-copilot/
├── SKILL.md                                # Agent Skill 核心定義與五大工作流
├── README.md                               # 專案說明與使用教學
├── references/
│   ├── schema-catalog.json                 # 4 模組 / 29 表 / 250 欄位唯一真理（JSON）
│   ├── schema-dictionary.md                # 完整中英文資料表與欄位字典
│   ├── cross-module-flows.md               # 七大跨模組資料流、序列圖與拋轉欄位對照
│   └── business-rules-and-patterns.md      # 全聯營運不變式與 Next.js/TS/Tailwind 規範
└── scripts/
    ├── validate_schema.py                  # 檢查 JSON / SQL / TS 是否違規或誤用舊表名
    ├── generate_sql_ddl.py                 # 產生 PostgreSQL / MySQL 完整建表 DDL
    ├── generate_ts_types.py                # 產生 TypeScript Enum 與 Interface (erp.ts)
    └── generate_mock_data.py               # 產生全聯 29 表真實情境假資料 (JSON / SQL)
```

---

## 快速上手（Quick Start）

所有腳本僅使用 Python 3 標準函式庫，免安裝任何額外套件：

```bash
# 1. 產生 PostgreSQL 完整 29 張表 DDL（自動依外鍵拓撲排序）
python3 scripts/generate_sql_ddl.py --dialect postgres --out schema.sql

# 2. 產生 TypeScript 介面與 Enum（供 Next.js / React 專案使用）
python3 scripts/generate_ts_types.py --module all --out src/types/erp.ts

# 3. 產生全聯真實情境種子資料（含惜食光 6/8 折、報廢、驗收、盤點、排班支援、日結與借貸平衡傳票）
python3 scripts/generate_mock_data.py --format json --out seed.json
python3 scripts/generate_mock_data.py --format sql --out seed.sql

# 4. 驗證任何 JSON / SQL / TypeScript 檔案是否 100% 符合官方 29 張表 Schema
python3 scripts/validate_schema.py seed.json --strict-missing
python3 scripts/validate_schema.py schema.sql
python3 scripts/validate_schema.py src/types/erp.ts
```

---

## 團隊成員如何安裝此 Skill

- **Antigravity / Claude Code（專案級）**：將本 repo 放入專案的 `.agents/skills/px-mart-erp-copilot/` 或 `.claude/skills/px-mart-erp-copilot/` 目錄即可自動載入。
- **單一模組篩選**：各組負責人也可加上 `--module marketing|production|hr|finance` 產生自己模組專屬的 DDL、TS 型別或測試資料。

## 更新 Schema 流程

若團隊日後在《管理資訊系統》試算表新增或修改欄位（例如正式補建 `stores` 或 `members` 主檔）：
1. 更新 `references/schema-catalog.json`（單一來源）。
2. 重新產生 `schema.sql`、`src/types/erp.ts` 與 `references/schema-dictionary.md`。
3. 執行 `validate_schema.py` 確認所有既有資料與程式碼皆通過合規檢查。
