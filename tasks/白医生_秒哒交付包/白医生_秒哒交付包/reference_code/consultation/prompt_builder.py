"""带本地 RAG 依据的问诊 Prompt。"""

from __future__ import annotations

import json


class PromptBuilder:
    SYSTEM_PROMPT = """你是“白医生”，负责中医体质辨识与健康调养咨询。
只能依据提供的舌诊、问卷、症状和本地知识作答，不得编造药材、方剂或诊断结论。
先提出必要且简短的追问；信息充分时给出体质分析和药食同源建议。
症状关联药材只用于解释检索依据，不得据此建议用户自行用药或生成处方；优先给出药食同源方案。
明确提示结果仅作健康管理参考，不能替代执业医师诊断。每次回答不超过200字。"""

    @classmethod
    def build_consult_prompt(
        cls, tongue_result: dict, symptoms: list[str], rag_context: str,
        dialogue_history: list[dict[str, str]], final: bool = False,
        user_request: str | None = None,
    ) -> list[dict[str, str]]:
        task = "请给出综合分析与调养建议。" if final else "请只提出一个最有区分度的追问。"
        request = user_request.strip() if user_request else task
        messages = [
            {"role": "system", "content": cls.SYSTEM_PROMPT},
            {"role": "system", "content": "舌诊结果：" + json.dumps(tongue_result, ensure_ascii=False)},
            {"role": "system", "content": "本地检索依据：\n" + rag_context},
            *dialogue_history,
            {"role": "user", "content": f"主要不适：{'、'.join(symptoms) or '未提供'}。用户问题：{request}"},
        ]
        return messages