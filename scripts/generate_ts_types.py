#!/usr/bin/env python3
"""
PX Mart ERP TypeScript Interface Generator
Generates strict TypeScript enum unions and interfaces directly from references/schema-catalog.json.

Usage:
  python3 scripts/generate_ts_types.py [--module all|finance|marketing|hr|production] [--out src/types/erp.ts]
"""

import argparse
import json
from pathlib import Path
from typing import Any, Dict, List

CATALOG_PATH = Path(__file__).resolve().parent.parent / "references" / "schema-catalog.json"


def load_catalog() -> Dict[str, Any]:
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def to_pascal(snake: str) -> str:
    return "".join(part.capitalize() for part in snake.split("_"))


def singularize_table(tname: str) -> str:
    if tname.endswith("ies"):
        return tname[:-3] + "y"
    if tname.endswith("ches"):
        return tname[:-2]
    if tname.endswith("s") and not tname.endswith("ss"):
        return tname[:-1]
    return tname


def generate_ts(catalog: Dict[str, Any], module_filter: str) -> str:
    lines: List[str] = [
        "/**",
        " * PX Mart ERP Official TypeScript Schema Types",
        f" * Auto-generated from references/schema-catalog.json (v{catalog['version']})",
        " * DO NOT manually add, rename, or remove fields outside the 29-table team schema.",
        " */",
        "",
    ]

    mod_keys = (
        ["marketing", "production", "hr", "finance"]
        if module_filter == "all"
        else [module_filter]
    )

    table_map_entries: List[str] = []

    for mkey in mod_keys:
        mdata = catalog["modules"][mkey]
        lines.append(f"// =============================================================================")
        lines.append(f"// Module: {mkey.upper()} ({mdata['zh_name']})")
        lines.append(f"// =============================================================================")
        lines.append("")

        for tname, tdata in mdata["tables"].items():
            iface_name = to_pascal(singularize_table(tname))
            table_map_entries.append(f"  {tname}: {iface_name};")

            # Emit named enum types for this table
            enum_type_names: Dict[str, str] = {}
            for c in tdata["columns"]:
                if "enum_values" in c:
                    etype = f"{iface_name}{to_pascal(c['name'])}"
                    enum_type_names[c["name"]] = etype
                    union = " | ".join(f"'{v}'" for v in c["enum_values"])
                    lines.append(f"export type {etype} = {union};")

            if enum_type_names:
                lines.append("")

            lines.append(f"/** {tdata['zh_name']} (`{tname}`) */")
            lines.append(f"export interface {iface_name} {{")
            for c in tdata["columns"]:
                cname = c["name"]
                ts_base = enum_type_names.get(cname, c["ts_type"])
                ts_type = f"{ts_base} | null" if c["nullable"] else ts_base
                notes = [c["zh_name"]]
                if c["primary_key"]:
                    notes.append("PK")
                if "foreign_key" in c:
                    notes.append(f"FK -> {c['foreign_key']}")
                if "external_ref" in c:
                    notes.append(f"External -> {c['external_ref']}")
                lines.append(f"  /** {' | '.join(notes)} */")
                lines.append(f"  {cname}: {ts_type};")
            lines.append("}")
            lines.append("")

    lines.append("/** Mapping from official SQL table name to TypeScript row interface */")
    lines.append("export interface ErpTableMap {")
    lines.extend(table_map_entries)
    lines.append("}")
    lines.append("")
    lines.append("export type ErpTableName = keyof ErpTableMap;")
    lines.append("")

    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate TypeScript interfaces from PX Mart ERP schema-catalog.json")
    parser.add_argument("--module", choices=["all", "finance", "marketing", "hr", "production"], default="all")
    parser.add_argument("--out", help="Optional output .ts file path (defaults to stdout)")
    args = parser.parse_args()

    catalog = load_catalog()
    ts_code = generate_ts(catalog, args.module)

    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(ts_code, encoding="utf-8")
        print(f"Wrote TypeScript definitions ({args.module}) to {out_path}")
    else:
        print(ts_code)


if __name__ == "__main__":
    main()
