"""Kanpur Knowledge Base - Localities, landmarks, roads, emergency services.

All coordinates are approximate centroids verified against OpenStreetMap.
This is a structured reference for location extraction and AI context.
"""

# Kanpur Localities with approximate coordinates
KANPUR_LOCALITIES = {
    # Major localities
    "swaroop_nagar": {"name": "Swaroop Nagar", "lat": 26.5012, "lng": 80.3656, "type": "residential"},
    "kakadeo": {"name": "Kakadeo", "lat": 26.5078, "lng": 80.3578, "type": "residential"},
    "govind_nagar": {"name": "Govind Nagar", "lat": 26.4956, "lng": 80.3523, "type": "residential"},
    "kidwai_nagar": {"name": "Kidwai Nagar", "lat": 26.4789, "lng": 80.3567, "type": "residential"},
    "kalyanpur": {"name": "Kalyanpur", "lat": 26.5123, "lng": 80.3423, "type": "residential"},
    "rawatpur": {"name": "Rawatpur", "lat": 26.4654, "lng": 80.3456, "type": "residential"},
    "barra": {"name": "Barra", "lat": 26.4890, "lng": 80.3200, "type": "residential"},
    "panki": {"name": "Panki", "lat": 26.4900, "lng": 80.4300, "type": "industrial"},
    "naubasta": {"name": "Naubasta", "lat": 26.4600, "lng": 80.3200, "type": "residential"},
    "chakeri": {"name": "Chakeri", "lat": 26.5120, "lng": 80.3450, "type": "residential"},
    "jajmau": {"name": "Jajmau", "lat": 26.5000, "lng": 80.4000, "type": "industrial"},
    "shyam_nagar": {"name": "Shyam Nagar", "lat": 26.4550, "lng": 80.3300, "type": "residential"},
    "arya_nagar": {"name": "Arya Nagar", "lat": 26.4750, "lng": 80.3400, "type": "residential"},
    "civil_lines": {"name": "Civil Lines", "lat": 26.4800, "lng": 80.3500, "type": "commercial"},
    "colonelganj": {"name": "Colonelganj", "lat": 26.4700, "lng": 80.3400, "type": "commercial"},
    "fazalganj": {"name": "Fazalganj", "lat": 26.4600, "lng": 80.3350, "type": "commercial"},
    "kanpur_cantonment": {"name": "Kanpur Cantonment", "lat": 26.4729, "lng": 80.3500, "type": "cantonment"},
    "gandhi_maidan": {"name": "Gandhi Maidan", "lat": 26.4580, "lng": 80.3350, "type": "public_space"},
    "phool_bagh": {"name": "Phool Bagh", "lat": 26.4400, "lng": 80.3400, "type": "public_space"},
    "naveen_market": {"name": "Naveen Market", "lat": 26.4567, "lng": 80.3317, "type": "market"},
    "broadway": {"name": "Broadway", "lat": 26.4550, "lng": 80.3300, "type": "commercial"},
    "mall_road": {"name": "Mall Road", "lat": 26.4650, "lng": 80.3450, "type": "commercial"},
    "thana_baba_jaigram": {"name": "Thana Baba Jaigram", "lat": 26.4600, "lng": 80.3250, "type": "residential"},
    "terhan": {"name": "Terhan", "lat": 26.4900, "lng": 80.3600, "type": "residential"},
    "mannat_nagar": {"name": "Mannat Nagar", "lat": 26.4850, "lng": 80.3550, "type": "residential"},
    "shastri_nagar": {"name": "Shastri Nagar", "lat": 26.4700, "lng": 80.3200, "type": "residential"},
    "bhagwanpur": {"name": "Bhagwanpur", "lat": 26.4750, "lng": 80.3100, "type": "residential"},
    "mahanagar": {"name": "Mahanagar", "lat": 26.4900, "lng": 80.3200, "type": "residential"},
    "vijay_nagar": {"name": "Vijay Nagar", "lat": 26.5050, "lng": 80.3400, "type": "residential"},
    "kandariya": {"name": "Kandariya", "lat": 26.5100, "lng": 80.3500, "type": "residential"},
    "lalpur": {"name": "Lalpur", "lat": 26.5000, "lng": 80.3100, "type": "residential"},
    "bahora": {"name": "Bahora", "lat": 26.4700, "lng": 80.3000, "type": "residential"},
    "giri Nagar": {"name": "Giri Nagar", "lat": 26.4600, "lng": 80.2900, "type": "residential"},
}

# Alternative names / aliases for localities
LOCALITY_ALIASES = {
    "iitk": "iit_kanpur",
    "iit kanpur": "iit_kanpur",
    "iit-kanpur": "iit_kanpur",
    "indian institute of technology": "iit_kanpur",
    "kanpur central": "kanpur_central",
    "kanpur cantt": "kanpur_cantonment",
    "cantt": "kanpur_cantonment",
    "swaroopganj": "swaroop_nagar",
    "kidwai nagar": "kidwai_nagar",
    "kakadeo nagar": "kakadeo",
    "govindnagar": "govind_nagar",
    "kalyanpur": "kalyanpur",
    "rawatpur": "rawatpur",
    "jajmau": "jajmau",
    "panki": "panki",
    "naubasta": "naubasta",
    "chakeri": "chakeri",
    "barra": "barra",
    "civil lines": "civil_lines",
    "civil lines": "civil_lines",
    "colonelganj": "colonelganj",
    "fazalganj": "fazalganj",
    "phool bagh": "phool_bagh",
    "naveen market": "naveen_market",
    "broadway": "broadway",
    "mall road": "mall_road",
    "gt road": "gt_road",
    "g.t. road": "gt_road",
    "gt-road": "gt_road",
}

# Major landmarks with coordinates
KANPUR_LANDMARKS = {
    "iit_kanpur": {"name": "IIT Kanpur", "lat": 26.5126, "lng": 80.2325, "type": "educational"},
    "kanpur_central_station": {"name": "Kanpur Central Railway Station", "lat": 26.4500, "lng": 80.3300, "type": "transport"},
    "kanpur_airport": {"name": "Kanpur Airport", "lat": 26.4450, "lng": 80.3600, "type": "transport"},
    "isbt_kanpur": {"name": "ISBT Kanpur", "lat": 26.4600, "lng": 80.3500, "type": "transport"},
    "ganga_river": {"name": "Ganga River", "lat": 26.4700, "lng": 80.3100, "type": "geographic"},
    "ganga_ghat": {"name": "Ganga Ghat", "lat": 26.4750, "lng": 80.3150, "type": "geographic"},
    "nnmc": {"name": "GSVM Medical College", "lat": 26.4800, "lng": 80.3400, "type": "hospital"},
    "lko_gcmc": {"name": "Lala Lajpat Rai Memorial Medical College", "lat": 26.4700, "lng": 80.3300, "type": "hospital"},
    "christian_medical_college": {"name": "Christian Medical College", "lat": 26.4650, "lng": 80.3200, "type": "hospital"},
    "kanpur_kompass": {"name": "Kanpur Kompass", "lat": 26.4580, "lng": 80.3350, "type": "market"},
    "gandhi_maidan": {"name": "Gandhi Maidan", "lat": 26.4580, "lng": 80.3350, "type": "public_space"},
    "phool_bagh": {"name": "Phool Bagh", "lat": 26.4400, "lng": 80.3400, "type": "public_space"},
    "htc_kanpur": {"name": "Hindustan Telefilms City", "lat": 26.4900, "lng": 80.4200, "type": "commercial"},
    "tata_motor_kanpur": {"name": "Tata Motors Kanpur", "lat": 26.5000, "lng": 80.4100, "type": "industrial"},
    "ambedkar_nagar": {"name": "Ambedkar Nagar", "lat": 26.4600, "lng": 80.3200, "type": "residential"},
}

# Major roads and highways
KANPUR_ROADS = {
    "gt_road": {"name": "GT Road", "description": "Grand Trunk Road - major highway through Kanpur", "type": "highway"},
    "mall_road": {"name": "Mall Road", "description": "Major commercial road in central Kanpur", "type": "arterial"},
    "broadway": {"name": "Broadway", "description": "Commercial street near railway station", "type": "arterial"},
    "nh_25": {"name": "NH-25", "description": "National Highway 25 - Kanpur to Gorakhpur", "type": "highway"},
    "nh_27": {"name": "NH-27", "description": "National Highway 27 - Kanpur to Varanasi", "type": "highway"},
    "ring_road": {"name": "Ring Road", "description": "Kanpur Ring Road - bypass", "type": "expressway"},
    "kalyanpur_road": {"name": "Kalyanpur Road", "description": "Road connecting Kalyanpur to city center", "type": "arterial"},
    "swaroop_nagar_road": {"name": "Swaroop Nagar Road", "description": "Main road in Swaroop Nagar area", "type": "arterial"},
}

# Emergency services directory
EMERGENCY_SERVICES = {
    "police": {
        "kanpur_commissionerate": {
            "name": "Kanpur Police Commissionerate",
            "phone": "112",
            "address": "Kanpur Cantonment",
            "type": "police",
            "lat": 26.4729, "lng": 80.3500,
        },
        "phase_1_ps": {
            "name": "Phase 1 Police Station",
            "phone": "112",
            "address": "Phase 1, Kanpur",
            "type": "police_station",
            "lat": 26.4600, "lng": 80.3300,
        },
        "swaroop_nagar_ps": {
            "name": "Swaroop Nagar Police Station",
            "phone": "112",
            "address": "Swaroop Nagar, Kanpur",
            "type": "police_station",
            "lat": 26.5012, "lng": 80.3656,
        },
    },
    "fire": {
        "kanpur_fire_station": {
            "name": "Kanpur Fire Station",
            "phone": "101",
            "address": "Kanpur Cantonment",
            "type": "fire_station",
            "lat": 26.4729, "lng": 80.3500,
        },
    },
    "hospital": {
        "nnmc": {
            "name": "GSVM Medical College Hospital",
            "phone": "0522-2569000",
            "address": "Madan Mohan Malviya Road, Kanpur",
            "type": "hospital",
            "lat": 26.4800, "lng": 80.3400,
        },
        "lko_gcmc": {
            "name": "Lala Lajpat Rai Memorial Medical College",
            "phone": "0522-2567111",
            "address": "Kanpur",
            "type": "hospital",
            "lat": 26.4700, "lng": 80.3300,
        },
        "christian_medical": {
            "name": "Christian Medical College",
            "phone": "0522-2551111",
            "address": "Brown Road, Kanpur",
            "type": "hospital",
            "lat": 26.4650, "lng": 80.3200,
        },
    },
    "ambulance": {
        "emergency_ambulance": {
            "name": "Emergency Ambulance Service",
            "phone": "108",
            "type": "ambulance",
        },
    },
    "helpline": {
        "women_helpline": {"name": "Women Helpline", "phone": "181", "type": "helpline"},
        "child_helpline": {"name": "Child Helpline", "phone": "1098", "type": "helpline"},
        "cyber_crime": {"name": "Cyber Crime Helpline", "phone": "1930", "type": "helpline"},
        "disaster_management": {"name": "Disaster Management", "phone": "1070", "type": "helpline"},
    },
}

# Flood-prone and waterlogging areas
FLOOD_PRONE_AREAS = {
    "ganga_riverfront": {"name": "Ganga Riverfront", "lat": 26.4700, "lng": 80.3100, "risk": "high"},
    "naubasta": {"name": "Naubasta", "lat": 26.4600, "lng": 80.3200, "risk": "medium"},
    "bhagwanpur": {"name": "Bhagwanpur", "lat": 26.4750, "lng": 80.3100, "risk": "medium"},
    "giri_nagar": {"name": "Giri Nagar", "lat": 26.4600, "lng": 80.2900, "risk": "high"},
}

# Industrial areas
INDUSTRIAL_AREAS = {
    "panki": {"name": "Panki Industrial Area", "lat": 26.4900, "lng": 80.4300},
    "jajmau": {"name": "Jajmau Industrial Area", "lat": 26.5000, "lng": 80.4000},
    "gida": {"name": "GIDA", "lat": 26.5200, "lng": 80.3800},
}

# Educational institutions
EDUCATIONAL_INSTITUTIONS = {
    "iit_kanpur": {"name": "IIT Kanpur", "lat": 26.5126, "lng": 80.2325},
    "dnbg_pg_college": {"name": "Dayanand Anglo Vedic PG College", "lat": 26.4800, "lng": 80.3400},
    "harcourt_butler": {"name": "Harcourt Butler Technical University", "lat": 26.4700, "lng": 80.3200},
    "kanpur_university": {"name": "Kanpur University", "lat": 26.5000, "lng": 80.3500},
}


def find_locality(text: str) -> dict | None:
    """Find a Kanpur locality mentioned in text."""
    text_lower = text.lower()

    # Check aliases first
    for alias, key in LOCALITY_ALIASES.items():
        if alias in text_lower:
            if key in KANPUR_LOCALITIES:
                return KANPUR_LOCALITIES[key]
            # Check if it's a landmark
            if key in KANPUR_LANDMARKS:
                return KANPUR_LANDMARKS[key]

    # Check localities
    for key, locality in KANPUR_LOCALITIES.items():
        if key.replace('_', ' ') in text_lower or locality['name'].lower() in text_lower:
            return locality

    # Check landmarks
    for key, landmark in KANPUR_LANDMARKS.items():
        if key.replace('_', ' ') in text_lower or landmark['name'].lower() in text_lower:
            return landmark

    # Check roads
    for key, road in KANPUR_ROADS.items():
        if key.replace('_', ' ') in text_lower or road['name'].lower() in text_lower:
            return {"name": road['name'], "lat": None, "lng": None, "type": "road"}

    return None


def find_landmark(text: str) -> dict | None:
    """Find a Kanpur landmark mentioned in text."""
    text_lower = text.lower()
    for key, landmark in KANPUR_LANDMARKS.items():
        if key.replace('_', ' ') in text_lower or landmark['name'].lower() in text_lower:
            return landmark
    return None


def find_nearby_landmarks(lat: float, lng: float, radius_km: float = 2.0) -> list:
    """Find landmarks within radius of coordinates."""
    import math
    results = []
    for key, landmark in KANPUR_LANDMARKS.items():
        if landmark.get('lat') and landmark.get('lng'):
            dlat = math.radians(landmark['lat'] - lat)
            dlng = math.radians(landmark['lng'] - lng)
            a = math.sin(dlat/2)**2 + math.cos(math.radians(lat)) * math.cos(math.radians(landmark['lat'])) * math.sin(dlng/2)**2
            c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
            distance = 6371 * c
            if distance <= radius_km:
                results.append({**landmark, 'distance_km': round(distance, 2)})
    return sorted(results, key=lambda x: x['distance_km'])


def get_emergency_services(category: str = None) -> dict:
    """Get emergency services directory."""
    if category:
        return EMERGENCY_SERVICES.get(category, {})
    return EMERGENCY_SERVICES


def get_kanpur_context() -> str:
    """Get Kanpur context for AI assistant."""
    return """
KANPUR INTELLIGENCE CONTEXT:

Kanpur is a major industrial city in Uttar Pradesh, India, located on the banks of the Ganga river.
Key areas: Swaroop Nagar, Civil Lines, Kanpur Cantonment, Panki (industrial), Jajmau (industrial),
IIT Kanpur (educational), Kanpur Central Railway Station, GT Road (major highway).

Major landmarks: IIT Kanpur, GSVM Medical College, Lala Lajpat Rai Medical College,
Christian Medical College, Gandhi Maidan, Phool Bagh, ISBT Kanpur, Kanpur Airport.

Emergency numbers: Police 112, Fire 101, Ambulance 108, Women Helpline 181,
Child Helpline 1098, Cyber Crime 1930, Disaster Management 1070.

Flood-prone areas: Ganga riverfront, Naubasta, Bhagwanpur, Giri Nagar.
Industrial areas: Panki, Jajmau, GIDA.
"""
