"""Kanpur Knowledge Base API endpoints."""
from fastapi import APIRouter, Query
from ..services.kanpur_knowledge import (
    KANPUR_LOCALITIES, KANPUR_LANDMARKS, KANPUR_ROADS,
    EMERGENCY_SERVICES, FLOOD_PRONE_AREAS, INDUSTRIAL_AREAS,
    EDUCATIONAL_INSTITUTIONS, find_locality, find_landmark,
    find_nearby_landmarks, get_emergency_services, get_kanpur_context
)

router = APIRouter()


@router.get("/knowledge/localities")
def list_localities():
    """List all Kanpur localities with coordinates."""
    return {
        "items": [
            {"key": k, "name": v["name"], "lat": v["lat"], "lng": v["lng"], "type": v["type"]}
            for k, v in KANPUR_LOCALITIES.items()
        ],
        "total": len(KANPUR_LOCALITIES),
    }


@router.get("/knowledge/landmarks")
def list_landmarks():
    """List all Kanpur landmarks with coordinates."""
    return {
        "items": [
            {"key": k, "name": v["name"], "lat": v.get("lat"), "lng": v.get("lng"), "type": v["type"]}
            for k, v in KANPUR_LANDMARKS.items()
        ],
        "total": len(KANPUR_LANDMARKS),
    }


@router.get("/knowledge/roads")
def list_roads():
    """List major Kanpur roads and highways."""
    return {
        "items": [
            {"key": k, "name": v["name"], "description": v["description"], "type": v["type"]}
            for k, v in KANPUR_ROADS.items()
        ],
        "total": len(KANPUR_ROADS),
    }


@router.get("/knowledge/emergency-services")
def emergency_services(category: str = Query(None)):
    """Get emergency services directory."""
    return get_emergency_services(category)


@router.get("/knowledge/flood-prone")
def flood_prone():
    """List flood-prone areas in Kanpur."""
    return {
        "items": [
            {"key": k, "name": v["name"], "lat": v["lat"], "lng": v["lng"], "risk": v["risk"]}
            for k, v in FLOOD_PRONE_AREAS.items()
        ],
        "total": len(FLOOD_PRONE_AREAS),
    }


@router.get("/knowledge/industrial")
def industrial_areas():
    """List industrial areas in Kanpur."""
    return {
        "items": [
            {"key": k, "name": v["name"], "lat": v["lat"], "lng": v["lng"]}
            for k, v in INDUSTRIAL_AREAS.items()
        ],
        "total": len(INDUSTRIAL_AREAS),
    }


@router.get("/knowledge/education")
def educational():
    """List educational institutions in Kanpur."""
    return {
        "items": [
            {"key": k, "name": v["name"], "lat": v["lat"], "lng": v["lng"]}
            for k, v in EDUCATIONAL_INSTITUTIONS.items()
        ],
        "total": len(EDUCATIONAL_INSTITUTIONS),
    }


@router.get("/knowledge/search")
def search_knowledge(q: str = Query(..., min_length=1)):
    """Search Kanpur knowledge base for localities and landmarks."""
    locality = find_locality(q)
    landmark = find_landmark(q)

    results = []
    if locality:
        results.append({"type": "locality", "data": locality})
    if landmark:
        results.append({"type": "landmark", "data": landmark})

    return {"query": q, "results": results}


@router.get("/knowledge/nearby")
def nearby_landmarks(lat: float, lng: float, radius_km: float = 2.0):
    """Find landmarks near coordinates."""
    landmarks = find_nearby_landmarks(lat, lng, radius_km)
    return {"lat": lat, "lng": lng, "radius_km": radius_km, "landmarks": landmarks}


@router.get("/knowledge/context")
def kanpur_context():
    """Get Kanpur context string for AI."""
    return {"context": get_kanpur_context()}
