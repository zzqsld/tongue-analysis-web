"""阿里云百炼 OpenAI 兼容接口。"""

from __future__ import annotations

import json
from collections.abc import Iterator

import requests


class BailianAPI:
    URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"

    def __init__(self, api_key: str, timeout: float = 30.0) -> None:
        self.api_key = api_key
        self.timeout = timeout

    @property
    def configured(self) -> bool:
        return bool(self.api_key)

    def chat(self, messages: list[dict[str, str]], stream: bool = False, model: str = "qwen-turbo"):
        if not self.api_key:
            raise RuntimeError("未配置 DASHSCOPE_API_KEY")
        response = requests.post(
            self.URL,
            headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
            json={"model": model, "messages": messages, "stream": stream},
            timeout=self.timeout,
            stream=stream,
        )
        response.raise_for_status()
        if stream:
            return self._stream_text(response)
        return response.json()["choices"][0]["message"]["content"]

    @staticmethod
    def _stream_text(response: requests.Response) -> Iterator[str]:
        for line in response.iter_lines(decode_unicode=True):
            if not line or not line.startswith("data: ") or line == "data: [DONE]":
                continue
            payload = json.loads(line[6:])
            text = payload["choices"][0].get("delta", {}).get("content", "")
            if text:
                yield text

    def check_network(self) -> bool:
        if not self.configured:
            return False
        try:
            response = requests.get("https://dashscope.aliyuncs.com", timeout=3)
            return response.status_code < 500
        except requests.RequestException:
            return False