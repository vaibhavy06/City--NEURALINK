"""AI Intelligence Assistant - RAG-based query answering."""
from typing import List
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from datetime import datetime, timezone, timedelta
from ..models import Incident, CyberAdvisory, AIBriefing, SourceConfiguration
from ..schemas import AssistantQuery, AssistantResponse
from ..config import get_settings
from .kanpur_knowledge import find_locality, find_landmark, get_kanpur_context, KANPUR_LOCALITIES, KANPUR_LANDMARKS, EMERGENCY_SERVICES

settings = get_settings()


def utcnow():
    return datetime.now(timezone.utc)


def answer_query(db: Session, query: AssistantQuery) -> AssistantResponse:
    """Answer a user query using RAG: retrieve relevant data, then generate response."""
    query_text = query.query.lower()
    region = query.region or "Kanpur, Uttar Pradesh, India"

    # Step 1: Retrieve relevant incidents
    incidents = _retrieve_incidents(db, query_text, region)

    # Step 2: Retrieve relevant cyber advisories
    cyber = _retrieve_cyber(db, query_text)

    # Step 3: Retrieve latest briefing
    briefing = _retrieve_briefing(db, region)

    # Step 4: Retrieve source info
    sources = _retrieve_sources(db)

    # Step 5: Generate answer
    answer, is_ai, fallback = _generate_answer(
        query_text, region, incidents, cyber, briefing, sources
    )

    # Step 6: Build source references
    source_refs = _build_source_refs(incidents, cyber, briefing)

    return AssistantResponse(
        answer=answer,
        sources=source_refs,
        is_ai_generated=is_ai,
        fallback_used=fallback,
        timestamp=utcnow(),
    )


def _retrieve_incidents(db: Session, query_text: str, region: str) -> List[Incident]:
    """Retrieve incidents relevant to the query."""
    # Determine time window
    since = utcnow() - timedelta(hours=48)  # Last 48 hours by default
    if "today" in query_text or "24 hour" in query_text or "past 24" in query_text:
        since = utcnow() - timedelta(hours=24)
    elif "week" in query_text or "7 day" in query_text:
        since = utcnow() - timedelta(days=7)

    query = db.query(Incident).filter(Incident.reported_at >= since)

    # Category filtering based on query keywords
    if "fire" in query_text:
        query = query.filter(Incident.category == "fire")
    elif "accident" in query_text or "crash" in query_text or "collision" in query_text:
        query = query.filter(Incident.category == "road_accident")
    elif "flood" in query_text or "weather" in query_text or "rain" in query_text:
        query = query.filter(Incident.category.in_(["weather_hazard", "flooding"]))
    elif "power" in query_text or "outage" in query_text or "infrastructure" in query_text:
        query = query.filter(Incident.category == "infrastructure_hazard")
    elif "safety" in query_text or "emergency" in query_text:
        query = query.filter(Incident.category.in_(["public_safety", "official_emergency"]))

    # Verification filtering
    if "verified" in query_text:
        query = query.filter(Incident.verification_status.in_(["official", "verified", "multiple_sources"]))
    elif "unverified" in query_text:
        query = query.filter(Incident.verification_status == "unverified")

    # Severity filtering
    if "critical" in query_text or "urgent" in query_text or "serious" in query_text:
        query = query.filter(Incident.severity.in_(["high", "critical"]))

    return query.order_by(desc(Incident.reported_at)).limit(20).all()


def _retrieve_cyber(db: Session, query_text: str) -> List[CyberAdvisory]:
    """Retrieve cyber advisories relevant to the query."""
    since = utcnow() - timedelta(days=7)
    query = db.query(CyberAdvisory).filter(CyberAdvisory.publication_date >= since)

    if "phishing" in query_text:
        query = query.filter(CyberAdvisory.category == "phishing")
    elif "upi" in query_text or "fraud" in query_text:
        query = query.filter(CyberAdvisory.category.in_(["upi_fraud", "investment_fraud", "fake_job", "digital_arrest"]))
    elif "ransomware" in query_text or "malware" in query_text:
        query = query.filter(CyberAdvisory.category.in_(["ransomware", "malware"]))
    elif "job" in query_text:
        query = query.filter(CyberAdvisory.category == "fake_job")
    elif "breach" in query_text or "data" in query_text:
        query = query.filter(CyberAdvisory.category == "data_breach")

    return query.order_by(desc(CyberAdvisory.publication_date)).limit(10).all()


def _retrieve_briefing(db: Session, region: str) -> AIBriefing:
    """Get the latest briefing for the region."""
    return db.query(AIBriefing).filter(
        AIBriefing.region.ilike(f"%{region.split(',')[0]}%")
    ).order_by(desc(AIBriefing.generated_at)).first()


def _retrieve_sources(db: Session) -> List[SourceConfiguration]:
    """Get active source configurations."""
    return db.query(SourceConfiguration).filter(SourceConfiguration.is_enabled == True).all()


def _generate_answer(query_text, region, incidents, cyber, briefing, sources) -> tuple:
    """Generate an answer. Try AI first, fall back to template."""
    # Build context
    context_parts = []
    if incidents:
        context_parts.append(f"Found {len(incidents)} relevant incidents:")
        for inc in incidents[:10]:
            context_parts.append(f"- [{inc.severity.value.upper()}] {inc.title} ({inc.category.value}, {inc.verification_status.value}) at {inc.approximate_location or 'unknown location'}")
    else:
        context_parts.append("No relevant incidents found in the database for this query.")

    if cyber:
        context_parts.append(f"\nFound {len(cyber)} relevant cyber advisories:")
        for adv in cyber[:5]:
            context_parts.append(f"- [{adv.risk_level.value.upper()}] {adv.title} ({adv.category.value})")

    if briefing:
        context_parts.append(f"\nLatest briefing summary: {briefing.content[:500]}...")

    context = "\n".join(context_parts)

    # Try AI provider
    if settings.ai_provider != "none" and settings.ai_provider != "local":
        try:
            ai_answer = _try_ai_answer(query_text, region, context)
            if ai_answer:
                return ai_answer, True, False
        except Exception:
            pass

    # Fallback: template-based answer
    return _template_answer(query_text, region, incidents, cyber, briefing), False, True


def _try_ai_answer(query_text, region, context) -> str:
    """Try to get AI-generated answer."""
    if settings.ai_provider == "openai" and settings.openai_api_key:
        import httpx
        response = httpx.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.openai_api_key}", "Content-Type": "application/json"},
            json={
                "model": settings.openai_model,
                "messages": [
                    {"role": "system", "content": "You are the SPIDER-SENSE Intelligence Assistant. Answer based ONLY on the provided context. Never invent incidents or sources. Distinguish facts from interpretation. If data is unavailable, say so clearly."},
                    {"role": "user", "content": f"Region: {region}\nQuery: {query_text}\n\nContext:\n{context}"}
                ],
                "max_tokens": 800,
                "temperature": 0.3,
            },
            timeout=30,
        )
        response.raise_for_status()
        return response.json()["choices"][0]["message"]["content"]

    if settings.ai_provider == "anthropic" and settings.anthropic_api_key:
        import httpx
        response = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": settings.anthropic_api_key,
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            json={
                "model": settings.anthropic_model,
                "max_tokens": 800,
                "system": "You are the SPIDER-SENSE Intelligence Assistant. Answer based ONLY on the provided context. Never invent incidents or sources. Distinguish facts from interpretation.",
                "messages": [{"role": "user", "content": f"Region: {region}\nQuery: {query_text}\n\nContext:\n{context}"}]
            },
            timeout=30,
        )
        response.raise_for_status()
        return response.json()["content"][0]["text"]

    return ""


def _template_answer(query_text, region, incidents, cyber, briefing) -> str:
    """Template-based fallback answer grounded in retrieved data."""
    parts = []

    # Universal conversation handling - if no incidents/cyber match, treat as general chat
    is_city_query = any(w in query_text for w in ['incident', 'kanpur', 'nearby', 'locality', 'swaroop', 'civil', 'panki', 'jajmau', 'cctv', 'camera', 'alert', 'emergency', 'police', 'fire', 'hospital', 'weather', 'flood', 'accident', 'crime', 'safety'])

    if not is_city_query and not incidents and not cyber:
        # General conversation fallback
        parts.append("I'm here to help! I can discuss anything - city intelligence, technology, studying, brainstorming, or just chat. What would you like to talk about?")
        parts.append("\nFor Kanpur-specific queries, try asking about incidents, localities, emergency services, or current advisories.")
        return "\n".join(parts)

    # Kanpur-specific context
    locality = find_locality(query_text)
    landmark = find_landmark(query_text)

    if locality:
        parts.append(f"KANPUR LOCATION CONTEXT: {locality.get('name', 'Unknown')} ({locality.get('type', 'area')})")
        if locality.get('lat') and locality.get('lng'):
            parts.append(f"Coordinates: {locality['lat']:.4f}, {locality['lng']:.4f}")
        parts.append("")

    if landmark:
        parts.append(f"LANDMARK: {landmark.get('name', 'Unknown')} ({landmark.get('type', 'landmark')})")
        if landmark.get('lat') and landmark.get('lng'):
            parts.append(f"Coordinates: {landmark['lat']:.4f}, {landmark['lng']:.4f}")
        parts.append("")

    # Emergency services query
    if any(w in query_text for w in ['emergency', 'police', 'fire', 'hospital', 'ambulance', 'helpline', 'phone', 'contact', 'number']):
        parts.append("EMERGENCY SERVICES DIRECTORY:")
        for category, services in EMERGENCY_SERVICES.items():
            if isinstance(services, dict):
                for key, svc in services.items():
                    if isinstance(svc, dict) and 'name' in svc:
                        phone = svc.get('phone', 'N/A')
                        parts.append(f"  - {svc['name']}: {phone}")
        parts.append("")

    if incidents:
        parts.append(f"Based on the available data for {region}, I found {len(incidents)} relevant incident(s):\n")
        for inc in incidents[:8]:
            sim = " [SIMULATED]" if inc.is_simulated else ""
            parts.append(f"• {inc.title}{sim}")
            parts.append(f"  Category: {inc.category.value.replace('_', ' ')}, Severity: {inc.severity.value.upper()}, Verification: {inc.verification_status.value.upper()}")
            if inc.approximate_location:
                parts.append(f"  Location: {inc.approximate_location}")
            parts.append("")
    else:
        parts.append(f"No incidents found in the database matching your query for {region}. This does not mean no incidents occurred - it means none are in our current data sources.\n")

    if cyber:
        parts.append(f"\nI also found {len(cyber)} relevant cyber advisory/advisories:\n")
        for adv in cyber[:5]:
            sim = " [SIMULATED]" if adv.is_simulated else ""
            parts.append(f"• {adv.title}{sim}")
            parts.append(f"  Category: {adv.category.value.replace('_', ' ')}, Risk: {adv.risk_level.value.upper()}")
            parts.append("")

    if briefing:
        parts.append(f"\nLatest briefing for {region} was generated at {briefing.generated_at}. It covers {briefing.incident_count} incidents and {briefing.cyber_advisory_count} cyber advisories.\n")

    if any(i.is_simulated for i in incidents) or any(c.is_simulated for c in cyber):
        parts.append("\nNOTE: Some data shown is SIMULATED for demonstration purposes. Real integrations require live source connections.\n")

    if not incidents and not cyber:
        parts.append("NO RELIABLE INFORMATION AVAILABLE FOR THE SELECTED QUERY AND PERIOD.\n")

    return "\n".join(parts)


def _build_source_refs(incidents, cyber, briefing) -> List[dict]:
    """Build source references for citations."""
    refs = []
    seen_sources = set()

    for inc in incidents[:10]:
        if inc.source_name and inc.source_name not in seen_sources:
            seen_sources.add(inc.source_name)
            refs.append({
                "type": "incident",
                "title": inc.title,
                "source": inc.source_name,
                "url": inc.source_url,
                "timestamp": inc.reported_at.isoformat() if inc.reported_at else None,
                "is_simulated": inc.is_simulated,
            })

    for adv in cyber[:5]:
        if adv.source_name and adv.source_name not in seen_sources:
            seen_sources.add(adv.source_name)
            refs.append({
                "type": "cyber_advisory",
                "title": adv.title,
                "source": adv.source_name,
                "url": adv.source_url,
                "timestamp": adv.publication_date.isoformat() if adv.publication_date else None,
                "is_simulated": adv.is_simulated,
            })

    return refs
