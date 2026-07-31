#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 DocW 本地 SQLite 知识库导出为秒哒 Supabase 可导入的 PostgreSQL seed SQL。

用法：
    python supabase/export_knowledge_seed.py \
        --db "D:/TCM-Tongue/DocW/knowledge/tcm_knowledge.db" \
        --out supabase/seed_knowledge.sql

然后在秒哒/Supabase 的 SQL Editor 中执行生成的 seed_knowledge.sql，
或用 psql 导入：psql "$SUPABASE_DB_URL" -f supabase/seed_knowledge.sql
"""

from __future__ import annotations

import argparse
import json
import sqlite3
from pathlib import Path

# 秒哒 Supabase 建表语句中的列顺序（与 00001 migration 一致）
TABLES: dict[str, list[str]] = {
    "herbs": [
        "id", "name", "alias", "category", "nature", "taste", "meridian",
        "functions", "indications", "dosage", "contraindication", "source",
    ],
    "formulas": [
        "id", "name", "ingredients", "ingredient_details", "effect",
        "indications", "usage", "source", "related_constitution",
    ],
    "food_therapy": [
        "id", "constitution", "category", "name", "ingredients", "method",
        "effect", "contraindication", "source", "daily_advice",
    ],
    "classics": [
        "id", "book", "chapter", "paragraph", "content", "keywords", "source",
    ],
    "constitution_rules": [
        "id", "constitution", "tongue_features", "face_color", "symptoms",
        "food_therapy_ids", "lifestyle_advice", "herbs_advice", "rule_name",
        "secondary_symptoms", "follow_up_questions", "herb_recommendations",
        "confidence_weight",
    ],
    "herb_symptom_map": [
        "id", "herb_name", "symptom", "relation_type", "confidence",
    ],
}

# 这些列在 Supabase 里是 JSONB，SQLite 里存的是 JSON 文本
JSONB_COLUMNS = {
    "ingredient_details", "tongue_features", "symptoms", "food_therapy_ids",
    "secondary_symptoms", "follow_up_questions", "herb_recommendations",
}


def pg_escape(value) -> str:
    """把 Python 值转成 PostgreSQL 字面量。"""
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, (int, float)):
        return str(value)
    text = str(value)
    # 标准 SQL 字符串转义：单引号翻倍
    return "'" + text.replace("'", "''") + "'"


def pg_jsonb(value) -> str:
    """JSONB 列：确保是合法 JSON 文本，否则包成 JSON null。"""
    if value is None or value == "":
        return "NULL"
    if isinstance(value, (list, dict)):
        return pg_escape(json.dumps(value, ensure_ascii=False))
    text = str(value)
    try:
        json.loads(text)
        return pg_escape(text)
    except (json.JSONDecodeError, ValueError):
        # 不是合法 JSON，当作普通文本包成 JSON 字符串
        return pg_escape(json.dumps(text, ensure_ascii=False))


def export_table(conn: sqlite3.Connection, table: str, columns: list[str], out, batch: int = 500) -> int:
    # 只取 SQLite 里实际存在的列，缺的补 NULL
    existing = {row[1] for row in conn.execute(f'PRAGMA table_info("{table}")').fetchall()}
    select_cols = [c for c in columns if c in existing]
    if not select_cols:
        out.write(f"-- 表 {table} 在 SQLite 中不存在，跳过\n\n")
        return 0

    rows = conn.execute(f'SELECT {", ".join(select_cols)} FROM "{table}"').fetchall()
    if not rows:
        out.write(f"-- 表 {table} 无数据\n\n")
        return 0

    out.write(f"-- 表 {table}：{len(rows)} 行\n")
    out.write(f"TRUNCATE TABLE {table} RESTART IDENTITY CASCADE;\n")

    for i in range(0, len(rows), batch):
        chunk = rows[i:i + batch]
        out.write(f"INSERT INTO {table} ({', '.join(columns)}) VALUES\n")
        values_sql = []
        for row in chunk:
            row_map = dict(zip(select_cols, row))
            cells = []
            for col in columns:
                val = row_map.get(col)
                if col in JSONB_COLUMNS:
                    cells.append(pg_jsonb(val))
                else:
                    cells.append(pg_escape(val))
            values_sql.append("(" + ", ".join(cells) + ")")
        out.write(",\n".join(values_sql))
        out.write(";\n\n")
    return len(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description="导出 SQLite 知识库为 Supabase seed SQL")
    parser.add_argument("--db", required=True, help="SQLite 知识库路径")
    parser.add_argument("--out", required=True, help="输出 SQL 文件路径")
    args = parser.parse_args()

    db_path = Path(args.db)
    if not db_path.exists():
        raise SystemExit(f"SQLite 文件不存在: {db_path}")

    conn = sqlite3.connect(str(db_path))
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    total = 0
    with open(out_path, "w", encoding="utf-8") as out:
        out.write("-- 秒哒 Supabase 知识库 seed 数据\n")
        out.write(f"-- 来源: {db_path}\n")
        out.write("-- 由 export_knowledge_seed.py 生成\n\n")
        out.write("BEGIN;\n\n")
        for table, columns in TABLES.items():
            count = export_table(conn, table, columns, out)
            total += count
            print(f"{table}: {count} rows")
        out.write("COMMIT;\n")

    size_mb = out_path.stat().st_size / 1024 / 1024
    print(f"\n已生成: {out_path} ({size_mb:.1f} MB, 共 {total} 行)")
    print("导入方式：")
    print("  1. 秒哒/Supabase SQL Editor 中直接执行该文件内容")
    print("  2. 或 psql \"$SUPABASE_DB_URL\" -f " + str(out_path))


if __name__ == "__main__":
    main()
