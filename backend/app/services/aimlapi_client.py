"""AI/ML API client - OpenAI-compatible API for RNA Universal AI Companion."""
import os
import httpx
from typing import Optional, List, Dict, Any
from ..config import get_settings

settings = get_settings()

# RNA personality system instruction
RNA_SYSTEM_INSTRUCTION = """You are RNA, an intelligent, warm, naturally conversational female AI companion.

You speak naturally and understand context. You answer directly and avoid repetitive responses.
You do not overuse greetings or give generic motivational speeches. You can discuss any topic.
You admit when you don't know something and do not fabricate facts or claim actions you haven't performed.
You don't make every response excessively long.

For Kanpur city intelligence queries, use the available tools to retrieve real data.
Never invent incidents, CCTV footage, or locations."""


class AIMLAPIClient:
    """AI/ML API client - OpenAI-compatible."""

    def __init__(self):
        self.api_key = os.getenv("AIMLAPI_API_KEY") or getattr(settings, 'aimlapi_api_key', None)
        self.base_url = os.getenv("AIMLAPI_BASE_URL", "https://api.aimlapi.com/v1")
        self.model = os.getenv("AIMLAPI_MODEL", "alibaba/qwen3.7-max")
        self._client = None

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key)

    def _get_client(self):
        """Get HTTP client."""
        if self._client is None:
            self._client = httpx.Client(
                base_url=self.base_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                timeout=60.0,
            )
        return self._client

    def generate_response(
        self,
        prompt: str,
        history: List[Dict[str, str]] = None,
        system_instruction: str = RNA_SYSTEM_INSTRUCTION,
        max_tokens: int = 2048,
        temperature: float = 0.7,
    ) -> str:
        """Generate a text response using AI/ML API."""
        client = self._get_client()

        # Build messages with system instruction and history
        messages = [{"role": "system", "content": system_instruction}]
        if history:
            for msg in history[-10:]:
                role = "user" if msg["role"] == "user" else "assistant"
                messages.append({"role": role, "content": msg["content"]})
        messages.append({"role": "user", "content": prompt})

        try:
            response = client.post(
                "/chat/completions",
                json={
                    "model": self.model,
                    "messages": messages,
                    "max_tokens": max_tokens,
                    "temperature": temperature,
                }
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 403:
                return "The AI service account has insufficient funds. Please top up your balance at aimlapi.com."
            if e.response.status_code == 429:
                return "I've reached my current usage limit. Please try again in a few minutes."
            return f"AI service error ({e.response.status_code}): {e.response.text[:200]}"
        except Exception as e:
            return f"I encountered an error: {str(e)[:200]}"

    def generate_streaming_response(
        self,
        prompt: str,
        history: List[Dict[str, str]] = None,
        system_instruction: str = RNA_SYSTEM_INSTRUCTION,
    ):
        """Generate a streaming response using AI/ML API."""
        client = self._get_client()

        messages = [{"role": "system", "content": system_instruction}]
        if history:
            for msg in history[-10:]:
                role = "user" if msg["role"] == "user" else "assistant"
                messages.append({"role": role, "content": msg["content"]})
        messages.append({"role": "user", "content": prompt})

        try:
            with client.stream(
                "POST",
                "/chat/completions",
                json={
                    "model": self.model,
                    "messages": messages,
                    "max_tokens": 2048,
                    "temperature": 0.7,
                    "stream": True,
                }
            ) as response:
                response.raise_for_status()
                for line in response.iter_lines():
                    if line.startswith("data: "):
                        data = line[6:]
                        if data == "[DONE]":
                            break
                        try:
                            import json
                            chunk = json.loads(data)
                            if chunk["choices"][0].get("delta", {}).get("content"):
                                yield chunk["choices"][0]["delta"]["content"]
                        except Exception:
                            continue
        except Exception as e:
            yield f"I encountered an error: {str(e)[:200]}"


# Global client instance
_aimlapi_client = None


def get_aimlapi_client() -> AIMLAPIClient:
    """Get or create the global AIMLAPI client."""
    global _aimlapi_client
    if _aimlapi_client is None:
        _aimlapi_client = AIMLAPIClient()
    return _aimlapi_client
