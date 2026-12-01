"""Source adapters for data ingestion."""
from abc import ABC, abstractmethod
from typing import List, Dict, Any
from datetime import datetime, timezone


class BaseSourceAdapter(ABC):
    """Base class for all source adapters."""

    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.name = config.get("name", "Unknown Source")
        self.source_type = config.get("source_type", "manual")
        self.url = config.get("url")

    @abstractmethod
    def fetch(self) -> List[Dict[str, Any]]:
        """Fetch raw data from the source. Returns list of raw items."""
        pass

    @abstractmethod
    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        """Normalize a raw item into a standard format."""
        pass

    def validate(self, item: Dict[str, Any]) -> bool:
        """Validate a normalized item. Override for source-specific validation."""
        required = ["title"]
        return all(k in item and item[k] for k in required)

    def classify(self, item: Dict[str, Any]) -> Dict[str, Any]:
        """Classify an item (category, severity, etc.). Basic keyword matching."""
        title = item.get("title", "").lower()
        description = item.get("description", "").lower()
        text = f"{title} {description}"

        # Category classification
        category = "public_safety"
        if any(w in text for w in ["fire", "blaze", "burning"]):
            category = "fire"
        elif any(w in text for w in ["accident", "crash", "collision", "collision"]):
            category = "road_accident"
        elif any(w in text for w in ["flood", "waterlogging", "rain"]):
            category = "flooding"
        elif any(w in text for w in ["power", "outage", "electricity"]):
            category = "infrastructure_hazard"
        elif any(w in text for w in ["weather", "storm", "heat"]):
            category = "weather_hazard"

        # Severity classification
        severity = "moderate"
        if any(w in text for w in ["critical", "emergency", "urgent", "deadly"]):
            severity = "critical"
        elif any(w in text for w in ["high", "severe", "major"]):
            severity = "high"
        elif any(w in text for w in ["low", "minor", "small"]):
            severity = "low"

        item["category"] = category
        item["severity"] = severity
        item["verification_status"] = "unverified"
        item["status"] = "active"
        return item


class RSSSourceAdapter(BaseSourceAdapter):
    """Adapter for RSS/Atom feeds."""

    def fetch(self) -> List[Dict[str, Any]]:
        if not self.url:
            return []
        try:
            import feedparser
            feed = feedparser.parse(self.url)
            return feed.entries[:20]  # Limit to 20 items
        except Exception as e:
            print(f"RSS fetch error for {self.name}: {e}")
            return []

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "title": raw_item.get("title", ""),
            "description": raw_item.get("summary", raw_item.get("description", "")),
            "url": raw_item.get("link", ""),
            "published_at": raw_item.get("published_parsed"),
            "source_name": self.name,
        }


class APIAdapter(BaseSourceAdapter):
    """Adapter for REST API sources."""

    def fetch(self) -> List[Dict[str, Any]]:
        if not self.url:
            return []
        try:
            import httpx
            response = httpx.get(self.url, timeout=30)
            response.raise_for_status()
            return response.json() if isinstance(response.json(), list) else [response.json()]
        except Exception as e:
            print(f"API fetch error for {self.name}: {e}")
            return []

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "title": raw_item.get("title", raw_item.get("name", "")),
            "description": raw_item.get("description", raw_item.get("body", "")),
            "url": raw_item.get("url", raw_item.get("link", "")),
            "published_at": raw_item.get("published_at", raw_item.get("date", None)),
            "source_name": self.name,
            "lat": raw_item.get("lat", raw_item.get("latitude")),
            "lng": raw_item.get("lng", raw_item.get("longitude")),
            "location": raw_item.get("location", raw_item.get("address", "")),
        }


class GovernmentAdvisoryAdapter(BaseSourceAdapter):
    """Adapter for government advisory sources (CERT-In, police, etc.)."""

    def fetch(self) -> List[Dict[str, Any]]:
        # Government sites often don't have clean APIs
        # This adapter would need site-specific scraping or RSS
        # For now, return empty - real implementation requires per-site adapters
        return []

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "title": raw_item.get("title", ""),
            "description": raw_item.get("description", ""),
            "url": raw_item.get("url", ""),
            "published_at": raw_item.get("date", None),
            "source_name": self.name,
        }


class WeatherAdapter(BaseSourceAdapter):
    """Adapter for weather data sources."""

    def fetch(self) -> List[Dict[str, Any]]:
        # Would integrate with IMD API or OpenWeatherMap
        return []

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "title": raw_item.get("title", raw_item.get("alert", "")),
            "description": raw_item.get("description", raw_item.get("desc", "")),
            "url": raw_item.get("url", ""),
            "published_at": raw_item.get("time", None),
            "source_name": self.name,
        }


class ManualReportAdapter(BaseSourceAdapter):
    """Adapter for manually entered reports."""

    def fetch(self) -> List[Dict[str, Any]]:
        return []

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        return raw_item
