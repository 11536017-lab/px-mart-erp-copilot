#!/usr/bin/env python3
"""
PX Mart ERP Schema Guardrail Validator
Validates JSON mock data, SQL files, or TypeScript interfaces against
references/schema-catalog.json (Single Source of Truth: 4 modules, 29 tables, 250 columns).

Usage:
  python3 scripts/validate_schema.py <file_path> [--mode auto|json|sql|ts] [--strict-missing]
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Set, Tuple

CATALOG_PATH = Path(__file__).resolve().parent.parent / "references" / "schema-catalog.json"


def load_catalog() -> Dict[str, Any]:
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def build_lookup(catalog: Dict[str, Any]) -> Tuple[Dict[str, Dict[str, Any]], Dict[str, Set[str]]]:
    tables: Dict[str, Dict[str, Any]] = {}
    table_cols: Dict[str, Set[str]] = {}
    for mod_key, mod_data in catalog["modules"].items():
        for tname, tdata in mod_data["tables"].items():
            tables[tname] = tdata
            table_cols[tname] = {c["name"] for c in tdata["columns"]}
    return tables, table_cols


def to_snake(name: str) -> str:
    s1 = re.sub(r"(.)([A-Z][a-z]+)", r"\1_\2", name)
    return re.sub(r"([a-z0-9])([A-Z])", r"\1_\2", s1).lower()


def validate_json_data(
    data: Any,
    catalog: Dict[str, Any],
    tables: Dict[str, Dict[str, Any]],
    table_cols: Dict[str, Set[str]],
    strict_missing: bool,
) -> Tuple[List[str], List[str]]:
    errors: List[str] = []
    warnings: List[str] = []
    deprecated = catalog.get("legacy_deprecated_names", {})

    if not isinstance(data, dict):
        errors.append("JSON 根節點必須為物件（格式：{ \"<table_name>\": [ {...}, ... ] }）。")
        return errors, warnings

    # Collect PKs per table for FK validation
    pk_values: Dict[str, Set[Any]] = {}
    for tname, rows in data.items():
        if tname.startswith("_"):
            continue
        if tname in deprecated:
            errors.append(f"[DEPRECATED TABLE] `{tname}`: {deprecated[tname]}")
            continue
        if tname not in tables:
            errors.append(f"[UNKNOWN TABLE] `{tname}` 不存在於 29 張官方 Schema 中，嚴禁私自新增資料表。")
            continue
        if not isinstance(rows, list):
            errors.append(f"[FORMAT] `{tname}` 的值必須是陣列 (list of records)。")
            continue

        col_meta = {c["name"]: c for c in tables[tname]["columns"]}
        pk_values[tname] = set()

        for idx, row in enumerate(rows):
            if not isinstance(row, dict):
                errors.append(f"[{tname}[{idx}]] 紀錄必須是 JSON 物件。")
                continue

            if "id" in row and row["id"] is not None:
                pk_values[tname].add(row["id"])

            # 1. Check unauthorized columns
            for col in row.keys():
                if col not in table_cols[tname]:
                    errors.append(
                        f"[UNKNOWN COLUMN] `{tname}[{idx}].{col}` 不在 Schema 定義內（合法欄位：{', '.join(sorted(table_cols[tname]))}）。"
                    )

            # 2. Check missing required columns & nullability & enums
            for cname, meta in col_meta.items():
                if cname not in row:
                    if strict_missing and not meta["nullable"]:
                        errors.append(f"[MISSING REQUIRED] `{tname}[{idx}].{cname}` 為必填欄位。")
                    continue
                val = row[cname]
                if val is None:
                    if not meta["nullable"]:
                        errors.append(f"[NULL VIOLATION] `{tname}[{idx}].{cname}` 不可為 null。")
                    continue
                if "enum_values" in meta and val not in meta["enum_values"]:
                    errors.append(
                        f"[INVALID ENUM] `{tname}[{idx}].{cname}` = {val!r}，允許值：{meta['enum_values']}"
                    )

    # 3. Cross-table FK integrity check (only for tables present in this JSON payload)
    for tname, rows in data.items():
        if tname not in tables or not isinstance(rows, list):
            continue
        col_meta = {c["name"]: c for c in tables[tname]["columns"]}
        for idx, row in enumerate(rows):
            if not isinstance(row, dict):
                continue
            for cname, meta in col_meta.items():
                fk = meta.get("foreign_key")
                if fk and cname in row and row[cname] is not None:
                    ref_table, _ = fk.split(".")
                    if ref_table in pk_values and row[cname] not in pk_values[ref_table]:
                        errors.append(
                            f"[BROKEN FK] `{tname}[{idx}].{cname}` = {row[cname]!r} 在 `{ref_table}.id` 中找不到對應主鍵。"
                        )

    # 4. Domain invariants check (if relevant tables exist)
    if "journal_entries" in data and "journal_entry_lines" in data:
        by_je: Dict[str, Tuple[float, float]] = {}
        for line in data["journal_entry_lines"]:
            je_id = line.get("journal_entry_id")
            if je_id:
                d, c = by_je.get(je_id, (0.0, 0.0))
                by_je[je_id] = (d + float(line.get("debit_amount") or 0), c + float(line.get("credit_amount") or 0))
        for je_id, (debit, credit) in by_je.items():
            if round(debit - credit, 2) != 0:
                errors.append(
                    f"[ACCOUNTING IMBALANCE] 傳票 `{je_id}` 借貸不平：debit={debit:.2f}, credit={credit:.2f}"
                )

    if "receiving_records" in data:
        for idx, rec in enumerate(data["receiving_records"]):
            rq = rec.get("received_qty", 0)
            aq = rec.get("accepted_qty", 0)
            rej = rec.get("rejected_qty", 0)
            if rq != aq + rej:
                errors.append(
                    f"[RECEIVING INVARIANT] receiving_records[{idx}]: received_qty ({rq}) != accepted_qty ({aq}) + rejected_qty ({rej})"
                )

    return errors, warnings


def validate_sql_text(
    text: str,
    catalog: Dict[str, Any],
    tables: Dict[str, Dict[str, Any]],
    table_cols: Dict[str, Set[str]],
) -> Tuple[List[str], List[str]]:
    errors: List[str] = []
    warnings: List[str] = []
    deprecated = catalog.get("legacy_deprecated_names", {})

    # Strip SQL line & block comments before checking
    clean = re.sub(r"--[^\n]*", "", text)
    clean = re.sub(r"/\*.*?\*/", "", clean, flags=re.S)

    for bad_name, reason in deprecated.items():
        if re.search(rf"\b{re.escape(bad_name)}\b", clean):
            errors.append(f"[DEPRECATED TABLE] 偵測到不存在的資料表 `{bad_name}`：{reason}")

    # Validate CREATE TABLE blocks using balanced parenthesis matching (supports PostgreSQL & MySQL table options)
    create_header = re.compile(
        r"CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`\"\[]?(\w+)[`\"\]]?\s*\(",
        re.I,
    )
    for m in create_header.finditer(clean):
        tname = m.group(1)
        start = m.end()
        depth = 1
        pos = start
        in_str = False
        while pos < len(clean) and depth > 0:
            ch = clean[pos]
            if ch == "'":
                in_str = not in_str
            elif not in_str:
                if ch == "(":
                    depth += 1
                elif ch == ")":
                    depth -= 1
            pos += 1
        body = clean[start : pos - 1]
        if tname not in tables:
            errors.append(f"[UNKNOWN TABLE] CREATE TABLE `{tname}` 不存在於官方 29 張 Schema 中。")
            continue
        for line in body.splitlines():
            s = line.strip().rstrip(",")
            if not s:
                continue
            upper = s.upper()
            if upper.startswith(("PRIMARY ", "FOREIGN ", "UNIQUE ", "CONSTRAINT ", "INDEX ", "KEY ", "CHECK ")):
                continue
            col_match = re.match(r"^[`\"\[]?(\w+)[`\"\]]?\s+", s)
            if col_match:
                cname = col_match.group(1)
                if cname not in table_cols[tname]:
                    errors.append(f"[UNKNOWN COLUMN] CREATE TABLE `{tname}` 包含未定義欄位 `{cname}`。")

    # Validate INSERT INTO statements
    insert_pattern = re.compile(
        r"INSERT\s+INTO\s+[`\"\[]?(\w+)[`\"\]]?\s*\(([^)]+)\)",
        re.I,
    )
    for m in insert_pattern.finditer(clean):
        tname = m.group(1)
        cols_raw = m.group(2)
        if tname not in tables:
            errors.append(f"[UNKNOWN TABLE] INSERT INTO `{tname}` 不存在於官方 29 張 Schema 中。")
            continue
        cols = [c.strip().strip('`"[]') for c in cols_raw.split(",") if c.strip()]
        for cname in cols:
            if cname not in table_cols[tname]:
                errors.append(f"[UNKNOWN COLUMN] INSERT INTO `{tname}` 包含未定義欄位 `{cname}`。")

    return errors, warnings


def validate_ts_text(
    text: str,
    catalog: Dict[str, Any],
    tables: Dict[str, Dict[str, Any]],
    table_cols: Dict[str, Set[str]],
) -> Tuple[List[str], List[str]]:
    errors: List[str] = []
    warnings: List[str] = []
    deprecated = catalog.get("legacy_deprecated_names", {})

    clean = re.sub(r"//[^\n]*", "", text)
    clean = re.sub(r"/\*.*?\*/", "", clean, flags=re.S)

    for bad_name, reason in deprecated.items():
        if re.search(rf"\b{re.escape(bad_name)}\b", clean):
            errors.append(f"[DEPRECATED TABLE] 偵測到不存在的資料表 `{bad_name}`：{reason}")

    # Map singular/plural PascalCase interface names to table names
    name_to_table: Dict[str, str] = {}
    for tname in tables:
        name_to_table[tname] = tname
        if tname.endswith("ies"):
            name_to_table[tname[:-3] + "y"] = tname
        elif tname.endswith("ches"):
            name_to_table[tname[:-2]] = tname
        elif tname.endswith("s"):
            name_to_table[tname[:-1]] = tname

    iface_pattern = re.compile(r"export\s+interface\s+(\w+)\s*\{([^}]*)\}", re.S)
    matched_any = False
    for m in iface_pattern.finditer(clean):
        iname = m.group(1)
        body = m.group(2)
        snake = to_snake(iname)
        # Strip common suffixes like Row / Record / Entity / DTO if matching a table
        candidate = re.sub(r"_(row|entity|model)$", "", snake)
        tname = name_to_table.get(candidate) or name_to_table.get(snake)
        if not tname:
            continue
        matched_any = True
        for line in body.splitlines():
            s = line.strip()
            if not s or s.startswith("*"):
                continue
            prop = re.match(r"^(\w+)\??\s*:", s)
            if prop:
                cname = prop.group(1)
                if cname not in table_cols[tname]:
                    errors.append(
                        f"[UNKNOWN COLUMN] TypeScript interface `{iname}` (對應 `{tname}`) 含未定義欄位 `{cname}`。"
                    )

    if not matched_any:
        warnings.append("未在檔案中偵測到對應 29 張表名的 `export interface <TableName>` 定義，僅執行了禁詞檢查。")

    return errors, warnings


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate JSON/SQL/TS files against PX Mart ERP 29-table Schema.")
    parser.add_argument("file", help="Path to JSON, SQL, or TypeScript file to validate")
    parser.add_argument("--mode", choices=["auto", "json", "sql", "ts"], default="auto")
    parser.add_argument("--strict-missing", action="store_true", help="Fail if non-nullable fields are missing in JSON records")
    args = parser.parse_args()

    target = Path(args.file)
    if not target.exists():
        print(f"ERROR: 檔案不存在：{target}", file=sys.stderr)
        return 2

    catalog = load_catalog()
    tables, table_cols = build_lookup(catalog)

    mode = args.mode
    if mode == "auto":
        ext = target.suffix.lower()
        if ext == ".json":
            mode = "json"
        elif ext == ".sql":
            mode = "sql"
        elif ext in (".ts", ".tsx"):
            mode = "ts"
        else:
            print(f"ERROR: 無法由副檔名 `{ext}` 自動判斷模式，請指定 --mode json|sql|ts", file=sys.stderr)
            return 2

    text = target.read_text(encoding="utf-8")
    if mode == "json":
        try:
            data = json.loads(text)
        except json.JSONDecodeError as e:
            print(f"ERROR: JSON 解析失敗：{e}", file=sys.stderr)
            return 2
        errors, warnings = validate_json_data(data, catalog, tables, table_cols, args.strict_missing)
    elif mode == "sql":
        errors, warnings = validate_sql_text(text, catalog, tables, table_cols)
    else:
        errors, warnings = validate_ts_text(text, catalog, tables, table_cols)

    for w in warnings:
        print(f"WARN: {w}")

    if errors:
        print(f"\nFAILED: 發現 {len(errors)} 項 Schema 違規：")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(f"PASSED: `{target.name}` ({mode.upper()}) 完全符合全聯 ERP 29 張官方資料表 Schema！")
    return 0


if __name__ == "__main__":
    sys.exit(main())
