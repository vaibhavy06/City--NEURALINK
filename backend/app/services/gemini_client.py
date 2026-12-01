"""Gemini API client for RNA Universal AI Companion."""
import os
import time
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


class GeminiClient:
    """Gemini API client with model fallback and retry logic."""

    # Models to try in order (latest first, then fallbacks)
    MODELS_TO_TRY = [
        "gemini-2.5-flash",
        "gemini-2.5-flash",
        "gemini-2.5-pro",
    ]

    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY") or getattr(settings, 'gemini_api_key', None)
        self.model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        self.live_model = os.getenv("GEMINI_LIVE_MODEL", "gemini-2.5-flash-live")
        self._client = None
        self._last_error = None

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key)

    def _get_client(self):
        """Lazy-load the Gemini client."""
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY not configured")
        if self._client is None:
            try:
                from google import genai
                self._client = genai.Client(api_key=self.api_key)
            except ImportError:
                raise ImportError("google-genai package not installed. Run: pip install google-genai")
        return self._client

    def _try_model(self, model: str, contents: list, system_instruction: str, max_tokens: int, temperature: float) -> str:
        """Try generating with a specific model."""
        client = self._get_client()
        try:
            response = client.models.generate_content(
                model=model,
                contents=contents,
                config={
                    "system_instruction": system_instruction,
                    "max_output_tokens": max_tokens,
                    "temperature": temperature,
                }
            )
            return response.text if response.text else None
        except Exception as e:
            self._last_error = str(e)
            return None

    def generate_response(
        self,
        prompt: str,
        history: List[Dict[str, str]] = None,
        system_instruction: str = RNA_SYSTEM_INSTRUCTION,
        max_tokens: int = 2048,
        temperature: float = 0.7,
    ) -> str:
        """Generate a text response using Gemini with model fallback."""
        # Build contents with history
        contents = []
        if history:
            for msg in history[-10:]:
                role = "user" if msg["role"] == "user" else "model"
                contents.append({"role": role, "parts": [{"text": msg["content"]}]})

        contents.append({"role": "user", "parts": [{"text": prompt}]})

        # Try each model in order
        for model in self.MODELS_TO_TRY:
            result = self._try_model(model, contents, system_instruction, max_tokens, temperature)
            if result:
                return result

        # All models failed - return fallback
        error_lower = self._last_error.lower() if self._last_error else ""
        if "quota" in error_lower or "rate" in error_lower:
            return "I've reached my current usage limit. Please try again in a few minutes."
        if "503" in error_lower or "unavailable" in error_lower or "high demand" in error_lower:
            return "The AI service is temporarily busy. Please try again in a moment."
        if "invalid" in error_lower or "api key" in error_lower or "404" in error_lower:
            return "There's an issue with the AI service configuration. Please check the API key."
        return f"I encountered an error: {self._last_error[:200] if self._last_error else 'Unknown error'}"

    def generate_streaming_response(
        self,
        prompt: str,
        history: List[Dict[str, str]] = None,
        system_instruction: str = RNA_SYSTEM_INSTRUCTION,
    ):
        """Generate a streaming response using Gemini with model fallback."""
        contents = []
        if history:
            for msg in history[-10:]:
                role = "user" if msg["role"] == "user" else "model"
                contents.append({"role": role, "parts": [{"text": msg["content"]}]})

        contents.append({"role": "user", "parts": [{"text": prompt}]})

        client = self._get_client()
        last_error = None

        for model in self.MODELS_TO_TRY:
            try:
                for chunk in client.models.generate_content_stream(
                    model=model,
                    contents=contents,
                    config={
                        "system_instruction": system_instruction,
                        "max_output_tokens": 2048,
                        "temperature": 0.7,
                    }
                ):
                    if chunk.text:
                        yield chunk.text
                return  # Success - exit
            except Exception as e:
                last_error = str(e)
                continue

        yield f"I encountered an error: {last_error[:200] if last_error else 'Unknown error'}"


# Global Gemini client instance
_gemini_client = None


def get_gemini_client() -> GeminiClient:
    """Get or create the global Gemini client."""
    global _gemini_client
    if _gemini_client is None:
        _gemini_client = GeminiClient()
    return _gemini_client
