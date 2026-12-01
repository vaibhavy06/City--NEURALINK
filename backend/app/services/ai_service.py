"""AI briefing generation service with non-AI fallback."""
from typing import List
from ..models import Incident, CyberAdvisory
from ..config import get_settings

settings = get_settings()


def generate_briefing(
    region: str,
    period_hours: int,
    incidents: List[Incident],
    cyber_advisories: List[CyberAdvisory],
    verified_count: int,
    unverified_count: int,
) -> str:
    """Generate a regional intelligence briefing.

    Uses AI provider if configured, otherwise falls back to template-based
    summarization grounded in actual database counts.
    """
    # Try AI provider if configured
    if settings.ai_provider != "none" and settings.ai_provider != "local":
        try:
            ai_content = _try_ai_briefing(region, period_hours, incidents, cyber_advisories)
            if ai_content:
                return ai_content
        except Exception:
            pass  # Fall through to template

    # Template-based fallback (grounded in real data)
    return _template_briefing(region, period_hours, incidents, cyber_advisories, verified_count, unverified_count)


def _try_ai_briefing(region, period_hours, incidents, cyber_advisories) -> str:
    """Attempt to use configured AI provider for briefing."""
    if settings.ai_provider == "openai" and settings.openai_api_key:
        return _openai_briefing(region, period_hours, incidents, cyber_advisories)
    if settings.ai_provider == "anthropic" and settings.anthropic_api_key:
        return _anthropic_briefing(region, period_hours, incidents, cyber_advisories)
    return ""


def _openai_briefing(region, period_hours, incidents, cyber_advisories) -> str:
    import httpx
    import json

    incident_summaries = [
        f"- [{i.severity.value.upper()}] {i.title} ({i.category.value}, {i.verification_status.value})"
        for i in incidents[:20]
    ]
    cyber_summaries = [
        f"- [{c.risk_level.value.upper()}] {c.title} ({c.category.value})"
        for c in cyber_advisories[:10]
    ]

    prompt = f"""Generate a regional intelligence briefing for {region} covering the last {period_hours} hours.

Incidents ({len(incidents)} total):
{chr(10).join(incident_summaries) if incident_summaries else 'No incidents reported.'}

Cyber Advisories ({len(cyber_advisories)} total):
{chr(10).join(cyber_summaries) if cyber_summaries else 'No cyber advisories.'}

Write a concise, factual briefing. Distinguish verified from unverified reports. Do not invent information. If data is limited, state that clearly."""

    response = httpx.post(
        "https://api.openai.com/v1/chat/completions",
        headers={"Authorization": f"Bearer {settings.openai_api_key}", "Content-Type": "application/json"},
        json={
            "model": settings.openai_model,
            "messages": [{"role": "user", "content": prompt}],
            "max_tokens": 1000,
            "temperature": 0.3,
        },
        timeout=30,
    )
    response.raise_for_status()
    data = response.json()
    return data["choices"][0]["message"]["content"]


def _anthropic_briefing(region, period_hours, incidents, cyber_advisories) -> str:
    import httpx

    incident_summaries = [
        f"- [{i.severity.value.upper()}] {i.title} ({i.category.value}, {i.verification_status.value})"
        for i in incidents[:20]
    ]
    cyber_summaries = [
        f"- [{c.risk_level.value.upper()}] {c.title} ({c.category.value})"
        for c in cyber_advisories[:10]
    ]

    prompt = f"""Generate a regional intelligence briefing for {region} covering the last {period_hours} hours.

Incidents ({len(incidents)} total):
{chr(10).join(incident_summaries) if incident_summaries else 'No incidents reported.'}

Cyber Advisories ({len(cyber_advisories)} total):
{chr(10).join(cyber_summaries) if cyber_summaries else 'No cyber advisories.'}

Write a concise, factual briefing. Distinguish verified from unverified reports. Do not invent information."""

    response = httpx.post(
        "https://api.anthropic.com/v1/messages",
        headers={
            "x-api-key": settings.anthropic_api_key,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
        },
        json={
            "model": settings.anthropic_model,
            "max_tokens": 1000,
            "messages": [{"role": "user", "content": prompt}],
        },
        timeout=30,
    )
    response.raise_for_status()
    data = response.json()
    return data["content"][0]["text"]


def _template_briefing(region, period_hours, incidents, cyber_advisories, verified_count, unverified_count) -> str:
    """Template-based briefing grounded in actual data counts."""
    lines = []
    lines.append(f"REGIONAL INTELLIGENCE BRIEFING - {region.upper()}")
    lines.append(f"PERIOD: LAST {period_hours} HOURS")
    lines.append("")
    lines.append(f"PUBLIC REPORTS: {len(incidents)}")
    lines.append(f"VERIFIED: {verified_count}")
    lines.append(f"UNVERIFIED: {unverified_count}")
    lines.append(f"CYBER ADVISORIES: {len(cyber_advisories)}")
    lines.append("")

    if not incidents and not cyber_advisories:
        lines.append("NO RELIABLE INFORMATION AVAILABLE FOR THE SELECTED PERIOD.")
        return "\n".join(lines)

    # Categorize incidents
    by_category = {}
    by_severity = {}
    for inc in incidents:
        cat = inc.category.value if inc.category else "unknown"
        by_category[cat] = by_category.get(cat, 0) + 1
        sev = inc.severity.value if inc.severity else "unknown"
        by_severity[sev] = by_severity.get(sev, 0) + 1

    lines.append("INCIDENT BREAKDOWN:")
    for cat, count in sorted(by_category.items(), key=lambda x: -x[1]):
        lines.append(f"  - {cat.replace('_', ' ').upper()}: {count}")
    lines.append("")

    if by_severity.get("critical", 0) > 0 or by_severity.get("high", 0) > 0:
        lines.append("HIGH-PRIORITY ITEMS:")
        for inc in incidents:
            if inc.severity and inc.severity.value in ["critical", "high"]:
                lines.append(f"  - [{inc.severity.value.upper()}] {inc.title}")
        lines.append("")

    # Cyber summary
    if cyber_advisories:
        cyber_by_cat = {}
        for adv in cyber_advisories:
            cat = adv.category.value if adv.category else "unknown"
            cyber_by_cat[cat] = cyber_by_cat.get(cat, 0) + 1
        lines.append("CYBER INTELLIGENCE:")
        for cat, count in sorted(cyber_by_cat.items(), key=lambda x: -x[1]):
            lines.append(f"  - {cat.replace('_', ' ').upper()}: {count}")
        lines.append("")

    # Simulation notice
    if any(i.is_simulated for i in incidents) or any(c.is_simulated for c in cyber_advisories):
        lines.append("NOTE: Some data shown is SIMULATED for demonstration purposes.")
        lines.append("Real integrations require live source connections.")

    return "\n".join(lines)
