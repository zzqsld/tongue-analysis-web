"""SQLite 知识库与离线降级查询。"""

from __future__ import annotations

import json
import sqlite3
import threading
from pathlib import Path
from typing import Any


class KnowledgeBase:
    """适配项目已有数据库，并补充白医生自己的规范化表。"""

    def __init__(self, db_path: str | Path) -> None:
        self.db_path = Path(db_path)
        self._database_existed = self.db_path.exists()
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._local = threading.local()
        if not self._database_existed:
            self._ensure_tables()

    @property
    def connection(self) -> sqlite3.Connection:
        connection = getattr(self._local, "connection", None)
        if connection is None:
            connection = sqlite3.connect(self.db_path, timeout=10)
            connection.row_factory = sqlite3.Row
            self._local.connection = connection
        return connection

    def _ensure_tables(self) -> None:
        self.connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS bai_food_therapy (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                constitution TEXT NOT NULL,
                ingredients TEXT NOT NULL DEFAULT '',
                effect TEXT NOT NULL DEFAULT '',
                source TEXT NOT NULL DEFAULT ''
            );
            CREATE VIRTUAL TABLE IF NOT EXISTS bai_knowledge_fts USING fts5(
                title, content, source, category, tokenize='unicode61'
            );
            """
        )
        self.connection.commit()

    def schema(self) -> dict[str, list[str]]:
        """返回数据库模式，便于部署时核对导入结果。"""
        tables = self.connection.execute(
            "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
        ).fetchall()
        return {
            row["name"]: [column["name"] for column in self.connection.execute(
                f'PRAGMA table_info("{row["name"]}")'
            ).fetchall()]
            for row in tables
            if not row["name"].startswith("sqlite_")
        }

    def query_food_therapy(
        self, constitution: str, category: str | None = None, top_k: int = 3
    ) -> list[dict[str, Any]]:
        conditions = ["constitution LIKE ?"]
        parameters: list[Any] = [f"%{constitution.replace('质', '')}%"]
        if category:
            conditions.append("category = ?")
            parameters.append(category)
        parameters.append(top_k)
        if "food_therapy" in self.schema():
            rows = self.connection.execute(
                "SELECT name, ingredients, method, effect, contraindication, source, daily_advice "
                f"FROM food_therapy WHERE {' AND '.join(conditions)} "
                "ORDER BY CASE WHEN source LIKE '%药食同源%' THEN 0 ELSE 1 END, id DESC LIMIT ?",
                parameters,
            ).fetchall()
            if rows:
                return [dict(row) for row in rows]
        if "bai_food_therapy" in self.schema():
            rows = self.connection.execute(
                "SELECT name, ingredients, effect, source FROM bai_food_therapy "
                "WHERE constitution LIKE ? ORDER BY id LIMIT ?",
                (f"%{constitution.replace('质', '')}%", top_k),
            ).fetchall()
            if rows:
                return [dict(row) for row in rows]
        return self._search_legacy_food(constitution, top_k)

    def _search_legacy_food(self, constitution: str, top_k: int) -> list[dict[str, Any]]:
        """对已有库做只读模式自省，兼容中文或历史字段名。"""
        aliases = {"constitution", "constitutions", "体质", "适宜体质", "target_constitution"}
        for table, columns in self.schema().items():
            if table.startswith("bai_") or table.endswith(("_fts_data", "_fts_idx", "_fts_docsize", "_fts_config")):
                continue
            match_column = next((column for column in columns if column.lower() in aliases), None)
            if match_column is None:
                continue
            rows = self.connection.execute(
                f'SELECT * FROM "{table}" WHERE CAST("{match_column}" AS TEXT) LIKE ? LIMIT ?',
                (f"%{constitution.replace('质', '')}%", top_k),
            ).fetchall()
            if rows:
                return [self._normalize_legacy_row(dict(row)) for row in rows]
        return []

    @staticmethod
    def _normalize_legacy_row(row: dict[str, Any]) -> dict[str, Any]:
        def first(*names: str, default: str = "") -> str:
            value = next((row[name] for name in names if row.get(name) not in (None, "")), default)
            if isinstance(value, (dict, list)):
                return json.dumps(value, ensure_ascii=False)
            return str(value)

        return {
            "name": first("name", "title", "recipe_name", "方案名", "名称", default="调理方案"),
            "ingredients": first("ingredients", "foods", "composition", "食材", "组成"),
            "effect": first("effect", "efficacy", "description", "功效", "说明"),
            "source": first("source", "出处", "来源", default="本地知识库"),
        }

    def search_classics(self, keyword: str, top_k: int = 3) -> list[dict[str, Any]]:
        keyword = keyword.strip()
        if not keyword:
            return []
        try:
            if "classics_fts" in self.schema() and len(keyword) >= 3:
                rows = self.connection.execute(
                    "SELECT classics.book AS title, classics.content, classics.source "
                    "FROM classics_fts JOIN classics ON classics.id = classics_fts.rowid "
                    "WHERE classics_fts MATCH ? LIMIT ?", (keyword, top_k)
                ).fetchall()
                if rows:
                    return [dict(row) for row in rows]
            if "bai_knowledge_fts" in self.schema():
                rows = self.connection.execute(
                    "SELECT title, content, source FROM bai_knowledge_fts "
                    "WHERE bai_knowledge_fts MATCH ? LIMIT ?", (keyword, top_k)
                ).fetchall()
                if rows:
                    return [dict(row) for row in rows]
        except sqlite3.OperationalError:
            pass
        rows = self.connection.execute(
            "SELECT book AS title, content, source FROM classics "
            "WHERE content LIKE ? OR keywords LIKE ? ORDER BY id DESC LIMIT ?",
            (f"%{keyword}%", f"%{keyword}%", top_k),
        ).fetchall()
        return [dict(row) for row in rows]

    def search_herbs(self, query: str, top_k: int = 3) -> list[dict[str, Any]]:
        query = query.strip()
        if not query or "herbs" not in self.schema():
            return []
        try:
            if "herbs_fts" in self.schema() and len(query) >= 3:
                rows = self.connection.execute(
                    "SELECT herbs.name, herbs.nature, herbs.taste, herbs.functions, "
                    "herbs.indications, herbs.contraindication, herbs.source "
                    "FROM herbs_fts JOIN herbs ON herbs.id = herbs_fts.rowid "
                    "WHERE herbs_fts MATCH ? LIMIT ?", (query, top_k)
                ).fetchall()
                if rows:
                    return [dict(row) for row in rows]
        except sqlite3.OperationalError:
            pass
        rows = self.connection.execute(
            "SELECT name, nature, taste, functions, indications, contraindication, source "
            "FROM herbs WHERE name LIKE ? OR functions LIKE ? OR indications LIKE ? "
            "ORDER BY id LIMIT ?",
            (f"%{query}%", f"%{query}%", f"%{query}%", top_k),
        ).fetchall()
        return [dict(row) for row in rows]

    def search_herbs_by_symptoms(
        self, symptoms: list[str], top_k: int = 5
    ) -> list[dict[str, Any]]:
        """根据标准症状映射召回药材，仅作为知识依据。"""
        normalized = [item.strip() for item in symptoms if item.strip()]
        if not normalized or "herb_symptom_map" not in self.schema():
            return []
        placeholders = ",".join("?" for _ in normalized)
        rows = self.connection.execute(
            "SELECT m.symptom, m.herb_name AS name, m.relation_type, m.confidence, "
            "h.category, h.functions, h.indications, h.contraindication, h.source "
            "FROM herb_symptom_map m JOIN herbs h ON h.name = m.herb_name "
            f"WHERE m.symptom IN ({placeholders}) AND COALESCE(h.category, '') <> '中成药' "
            "ORDER BY m.confidence DESC, m.herb_name LIMIT ?",
            (*normalized, top_k),
        ).fetchall()
        return [dict(row) for row in rows]

    def get_constitution_rules(
        self, constitution: str, symptoms: list[str] | None = None, top_k: int = 2
    ) -> list[dict[str, Any]]:
        """按体质检索规则，并优先选择与当前症状相符的亚型。"""
        if "constitution_rules" not in self.schema():
            return []
        rows = self.connection.execute(
            "SELECT * FROM constitution_rules WHERE constitution = ?",
            (constitution,),
        ).fetchall()
        symptom_text = " ".join(symptoms or [])
        results: list[dict[str, Any]] = []
        json_columns = {
            "tongue_features", "symptoms", "food_therapy_ids", "secondary_symptoms",
            "follow_up_questions", "herb_recommendations",
        }
        for row in rows:
            item = dict(row)
            for column in json_columns:
                value = item.get(column)
                if isinstance(value, str):
                    try:
                        item[column] = json.loads(value)
                    except json.JSONDecodeError:
                        item[column] = [value] if value else []
            rule_terms = item.get("symptoms", []) + item.get("secondary_symptoms", [])
            item["match_score"] = sum(
                1 for term in rule_terms if term and (term in symptom_text or symptom_text in term)
            )
            results.append(item)
        results.sort(
            key=lambda item: (
                item["match_score"],
                "通用型" not in (item.get("rule_name") or ""),
                item.get("confidence_weight") or 0,
            ),
            reverse=True,
        )
        return results[:top_k]

    def rag_context_for_prompt(self, constitution: str, symptoms: list[str]) -> str:
        food = self.query_food_therapy(constitution, top_k=3)
        rules = self.get_constitution_rules(constitution, symptoms, top_k=2)
        herbs = self.search_herbs_by_symptoms(symptoms, top_k=5)
        classics: list[dict[str, Any]] = []
        for symptom in symptoms[:3]:
            classics.extend(self.search_classics(symptom, top_k=1))
        sections = ["【体质辨识规则】"]
        sections.extend(
            f"- {item.get('rule_name') or item['constitution']}："
            f"主要表现{'、'.join(item.get('symptoms', []))}；"
            f"建议追问{'、'.join(item.get('follow_up_questions', []))}"
            for item in rules
        )
        sections.append("【药食同源方案】")
        sections.extend(
            f"- {item['name']}：{item['ingredients']}；功效：{item['effect']}；"
            f"禁忌：{item.get('contraindication') or '请结合个体情况'}；来源：{item['source']}"
            for item in food
        )
        sections.append("【症状关联药材（仅作检索依据，不可据此自行开方）】")
        sections.extend(
            f"- {item['symptom']} → {item['name']}：{item.get('functions') or item.get('indications', '')}；"
            f"禁忌：{(item.get('contraindication') or '详询医师')[:120]}"
            for item in herbs
        )
        sections.append("【经典依据】")
        sections.extend(
            f"- {item.get('title', '')}：{item.get('content', '')}（{item.get('source', '')}）"
            for item in classics
        )
        return "\n".join(sections) if len(sections) > 4 else "本地知识库暂无匹配记录。"

    def get_offline_response(self, constitution: str) -> str:
        plans = self.query_food_therapy(constitution, top_k=2)
        if not plans:
            return f"初步辨识为{constitution}。当前处于离线模式，建议规律作息、适度运动，并咨询专业医师。"
        names = "、".join(item["name"] for item in plans)
        return f"初步辨识为{constitution}。本地知识库建议参考：{names}。食疗仅作健康调养参考。"

    def close(self) -> None:
        connection = getattr(self._local, "connection", None)
        if connection is not None:
            connection.close()
            self._local.connection = None