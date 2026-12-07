#!/usr/bin/env python3
"""
PX Mart ERP SQL DDL Generator
Generates PostgreSQL or MySQL CREATE TABLE statements in valid foreign-key topological order
directly from references/schema-catalog.json (4 modules, 29 tables, 250 columns).

Usage:
  python3 scripts/generate_sql_ddl.py [--dialect postgres|mysql] [--module all|finance|marketing|hr|production] [--out schema.sql]
"""

import argparse
import json
from pathlib import Path
from typing import Any, Dict, List

CATALOG_PATH = Path(__file__).resolve().parent.parent / "references" / "schema-catalog.json"


def load_catalog() -> Dict[str, Any]:
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def map_sql_type(sql_type: str, dialect: str) -> str:
    if dialect == "mysql":
        if sql_type == "BOOLEAN":
            return "TINYINT(1)"
        if sql_type == "TIMESTAMP":
            return "DATETIME"
    return sql_type


def escape_sql_comment(text: str) -> str:
    return text.replace("'", "''")


def generate_ddl(catalog: Dict[str, Any], dialect: str, module_filter: str) -> str:
    # Build table lookup
    table_map: Dict[str, Dict[str, Any]] = {}
    for mkey, mdata in catalog["modules"].items():
        for tname, tdata in mdata["tables"].items():
            table_map[tname] = tdata

    selected_tables: List[str] = []
    for tname in catalog["ddl_creation_order"]:
        tdata = table_map[tname]
        if module_filter == "all" or tdata["module"] == module_filter:
            selected_tables.append(tname)

    selected_set = set(selected_tables)
    lines: List[str] = [
        "-- =============================================================================",
        f"-- PX Mart ERP Database Schema DDL ({dialect.upper()})",
        f"-- Source: references/schema-catalog.json (v{catalog['version']})",
        f"-- Scope : {module_filter} ({len(selected_tables)} tables)",
        "-- NOTE  : store_id / original_store_id / support_store_id / member_id are",
        "--         indexed VARCHAR(64) external references (stores & members master",
        "--         tables are not yet modeled in the 29-table team consensus schema).",
        "-- =============================================================================",
        "",
    ]

    if dialect == "mysql":
        lines.append("SET NAMES utf8mb4;")
        lines.append("")

    for tname in selected_tables:
        tdata = table_map[tname]
        lines.append(f"-- [{tdata['module'].upper()}] {tname} ({tdata['zh_name']})")
        lines.append(f"CREATE TABLE IF NOT EXISTS {tname} (")

        col_defs: List[str] = []
        fk_defs: List[str] = []
        idx_cols: List[str] = []

        for c in tdata["columns"]:
            cname = c["name"]
            ctype = map_sql_type(c["sql_type"], dialect)
            parts = [f"    {cname} {ctype}"]
            if c["primary_key"]:
                parts.append("PRIMARY KEY")
            elif not c["nullable"]:
                parts.append("NOT NULL")

            if "enum_values" in c:
                vals = ", ".join(f"'{v}'" for v in c["enum_values"])
                parts.append(f"CHECK ({cname} IN ({vals}))")

            if dialect == "mysql":
                parts.append(f"COMMENT '{escape_sql_comment(c['zh_name'])}'")

            comment_note = ""
            if "external_ref" in c:
                comment_note = f" -- External ref: {c['external_ref']}"
                idx_cols.append(cname)
            elif "foreign_key" in c:
                ref_t, ref_c = c["foreign_key"].split(".")
                idx_cols.append(cname)
                if ref_t in selected_set:
                    fk_defs.append(
                        f"    CONSTRAINT fk_{tname}_{cname} FOREIGN KEY ({cname}) REFERENCES {ref_t}({ref_c})"
                    )
                else:
                    comment_note = f" -- Cross-module FK -> {c['foreign_key']} (enable when full schema is loaded)"

            col_defs.append(" ".join(parts) + comment_note)

        body_lines = col_defs + fk_defs
        for i, bl in enumerate(body_lines):
            # Place comma before inline comment if present
            if i < len(body_lines) - 1:
                if " -- " in bl:
                    code, cmt = bl.split(" -- ", 1)
                    lines.append(f"{code}, -- {cmt}")
                else:
                    lines.append(f"{bl},")
            else:
                lines.append(bl)

        if dialect == "mysql":
            lines.append(
                f") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='{escape_sql_comment(tdata['zh_name'])}';"
            )
        else:
            lines.append(");")
            lines.append(f"COMMENT ON TABLE {tname} IS '{escape_sql_comment(tdata['zh_name'])}';")
            for c in tdata["columns"]:
                lines.append(
                    f"COMMENT ON COLUMN {tname}.{c['name']} IS '{escape_sql_comment(c['zh_name'])}';"
                )

        for idx_col in idx_cols:
            lines.append(f"CREATE INDEX idx_{tname}_{idx_col} ON {tname} ({idx_col});")

        lines.append("")

    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate SQL DDL from PX Mart ERP schema-catalog.json")
    parser.add_argument("--dialect", choices=["postgres", "mysql"], default="postgres")
    parser.add_argument("--module", choices=["all", "finance", "marketing", "hr", "production"], default="all")
    parser.add_argument("--out", help="Optional output file path (defaults to stdout)")
    args = parser.parse_args()

    catalog = load_catalog()
    sql = generate_ddl(catalog, args.dialect, args.module)

    if args.out:
        Path(args.out).write_text(sql, encoding="utf-8")
        print(f"Wrote {args.dialect.upper()} DDL ({args.module}) to {args.out}")
    else:
        print(sql)


if __name__ == "__main__":
    main()
