"""Seed demo data for SPIDER-SENSE.

All synthetic data is clearly labeled with is_simulated=True.
Real-world integration data is NOT fabricated here.
"""
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from ..models import (
    User, MonitoringArea, Incident, IncidentSource, IncidentCluster,
    CyberAdvisory, SourceConfiguration, NotificationPreference,
    CameraGroup, CameraConfiguration, AIBriefing,
    IncidentCategory, Severity, VerificationStatus, IncidentStatus,
    DataSourceType, DataSourceStatus, CyberCategory, RiskLevel,
    CameraStatus, StreamType, NotificationChannel
)
from ..config import get_settings

settings = get_settings()


def utcnow():
    return datetime.now(timezone.utc)


def hours_ago(h):
    return utcnow() - timedelta(hours=h)


def seed_demo_data(db: Session):
    """Seed the database with demo data. Idempotent - checks if already seeded."""
    # Check if already seeded
    existing = db.query(Incident).first()
    if existing:
        return

    # ---- Create demo user ----
    demo_user = User(
        email="demo@spidersense.local",
        hashed_password="$2b$12$demo_hash_not_real_password",  # placeholder
        full_name="Demo Operator",
        is_active=True,
        is_admin=True,
    )
    db.add(demo_user)
    db.flush()

    # ---- Monitoring Areas ----
    monitoring_areas = [
        MonitoringArea(
            user_id=demo_user.id, name="Kanpur Central", region="KANPUR, UTTAR PRADESH, INDIA",
            center_lat=26.4499, center_lng=80.3319, radius_km=15.0, is_active=True
        ),
        MonitoringArea(
            user_id=demo_user.id, name="Kanpur Cantonment", region="KANPUR, UTTAR PRADESH, INDIA",
            center_lat=26.4729, center_lng=80.3500, radius_km=8.0, is_active=True
        ),
        MonitoringArea(
            user_id=demo_user.id, name="Lucknow", region="LUCKNOW, UTTAR PRADESH, INDIA",
            center_lat=26.8467, center_lng=80.9462, radius_km=20.0, is_active=False
        ),
    ]
    db.add_all(monitoring_areas)
    db.flush()

    # ---- Source Configurations (REAL RSS FEEDS) ----
    sources = [
        # Indian News - Incidents & Public Safety
        SourceConfiguration(
            name="Times of India India", source_type=DataSourceType.RSS,
            data_status=DataSourceStatus.REAL, url="https://timesofindia.indiatimes.com/rssfeedstopstories.cms",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"category_filter": "incident", "region_filter": "india"}
        ),
        SourceConfiguration(
            name="Hindustan Times India", source_type=DataSourceType.RSS,
            data_status=DataSourceStatus.REAL, url="https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"category_filter": "incident", "region_filter": "india"}
        ),
        SourceConfiguration(
            name="NDTV India", source_type=DataSourceType.RSS,
            data_status=DataSourceStatus.REAL, url="https://feeds.feedburner.com/ndtvnews-top-stories",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"category_filter": "incident", "region_filter": "india"}
        ),
        # Cyber Security Feeds
        SourceConfiguration(
            name="The Hacker News", source_type=DataSourceType.RSS,
            data_status=DataSourceStatus.REAL, url="https://feeds.feedburner.com/TheHackersNews",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"category_filter": "cyber", "region_filter": "global"}
        ),
        SourceConfiguration(
            name="SecurityWeek", source_type=DataSourceType.RSS,
            data_status=DataSourceStatus.REAL, url="https://www.securityweek.com/feed/",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"category_filter": "cyber", "region_filter": "global"}
        ),
        SourceConfiguration(
            name="BleepingComputer", source_type=DataSourceType.RSS,
            data_status=DataSourceStatus.REAL, url="https://www.bleepingcomputer.com/feed/",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"category_filter": "cyber", "region_filter": "global"}
        ),
        SourceConfiguration(
            name="Cyber Security News", source_type=DataSourceType.RSS,
            data_status=DataSourceStatus.REAL, url="https://cybersecuritynews.com/feed/",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"category_filter": "cyber", "region_filter": "global"}
        ),
        # Tech News
        SourceConfiguration(
            name="The Hindu Tech", source_type=DataSourceType.RSS,
            data_status=DataSourceStatus.REAL, url="https://www.thehindu.com/sci-tech/technology/feeder/default.rss",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"category_filter": "tech", "region_filter": "india"}
        ),
        SourceConfiguration(
            name="Indian Express Tech", source_type=DataSourceType.RSS,
            data_status=DataSourceStatus.REAL, url="https://indianexpress.com/section/technology/feed/",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"category_filter": "tech", "region_filter": "india"}
        ),
        # Government sources (stubs - need live integration)
        SourceConfiguration(
            name="CERT-In Advisories", source_type=DataSourceType.GOVERNMENT_ADVISORY,
            data_status=DataSourceStatus.REAL, url="https://www.cert-in.org.in/",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"note": "Requires manual integration - no public RSS API"}
        ),
        SourceConfiguration(
            name="UP Police Announcements", source_type=DataSourceType.GOVERNMENT_ADVISORY,
            data_status=DataSourceStatus.REAL, url="https://uppolice.gov.in/",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"note": "Requires manual integration - no public RSS API"}
        ),
        SourceConfiguration(
            name="IMD Weather Alerts", source_type=DataSourceType.WEATHER,
            data_status=DataSourceStatus.REAL, url="https://mausam.imd.gov.in/",
            is_enabled=True, is_simulated=False, reports_ingested=0,
            config={"note": "Requires API integration - no public RSS"}
        ),
        # Simulated Kanpur feed (clearly labeled)
        SourceConfiguration(
            name="Kanpur Demo Feed", source_type=DataSourceType.SIMULATED,
            data_status=DataSourceStatus.SIMULATED, url=None,
            config={"seed": "kanpur_demo_v1"},
            is_enabled=True, is_simulated=True, reports_ingested=0
        ),
    ]
    db.add_all(sources)
    db.flush()

    # ---- Notification Preferences ----
    notif_prefs = [
        NotificationPreference(
            user_id=demo_user.id, channel=NotificationChannel.BROWSER,
            categories=[], min_severity=Severity.MODERATE,
            min_verification=VerificationStatus.UNVERIFIED,
            frequency="immediate", is_enabled=True
        ),
        NotificationPreference(
            user_id=demo_user.id, channel=NotificationChannel.TELEGRAM,
            categories=[], min_severity=Severity.HIGH,
            min_verification=VerificationStatus.VERIFIED,
            frequency="immediate", is_enabled=False
        ),
    ]
    db.add_all(notif_prefs)

    # ===================== SIMULATED INCIDENTS =====================
    # All is_simulated=True. Clearly labeled in UI.
    simulated_incidents = [
        Incident(
            title="Vehicle Collision on GT Road Near Naveen Market",
            description="SIMULATED DATA. A multi-vehicle collision has been reported on GT Road near Naveen Market, Kanpur. Traffic is being diverted. Emergency services are responding.",
            category=IncidentCategory.ROAD_ACCIDENT,
            severity=Severity.HIGH,
            verification_status=VerificationStatus.UNVERIFIED,
            status=IncidentStatus.ACTIVE,
            lat=26.4567, lng=80.3317, approximate_location="GT Road, Near Naveen Market, Kanpur",
            reported_at=hours_ago(0.5), is_simulated=True,
            source_name="Kanpur Demo Feed", source_url=None,
            ai_summary="SIMULATED: A road accident involving multiple vehicles has been reported on GT Road near Naveen Market. Traffic disruption is expected. Verification pending.",
            tags=["traffic", "emergency-response", "gt-road"],
        ),
        Incident(
            title="Industrial Fire Reported in Panki Industrial Area",
            description="SIMULATED DATA. A fire has been reported at an industrial unit in Panki. Fire services have been alerted. Thick smoke visible from a distance.",
            category=IncidentCategory.FIRE,
            severity=Severity.HIGH,
            verification_status=VerificationStatus.UNVERIFIED,
            status=IncidentStatus.ACTIVE,
            lat=26.4900, lng=80.4300, approximate_location="Panki Industrial Area, Kanpur",
            reported_at=hours_ago(1.2), is_simulated=True,
            source_name="Kanpur Demo Feed", source_url=None,
            ai_summary="SIMULATED: Industrial fire reported in Panki area. Fire services responding. Adjacent areas should remain alert.",
            tags=["fire", "industrial", "panki"],
        ),
        Incident(
            title="Power Outage Affecting Several Wards in Kanpur",
            description="SIMULATED DATA. Reports of power outage across multiple wards in Kanpur including Kidwai Nagar, Swaroop Nagar, and parts of Civil Lines. Restoration work in progress.",
            category=IncidentCategory.INFRASTRUCTURE_HAZARD,
            severity=Severity.MODERATE,
            verification_status=VerificationStatus.MULTIPLE_SOURCES,
            status=IncidentStatus.ACTIVE,
            lat=26.4600, lng=80.3400, approximate_location="Multiple Wards, Kanpur",
            reported_at=hours_ago(2.0), is_simulated=True,
            source_name="Kanpur Demo Feed + Community", source_url=None,
            ai_summary="SIMULATED: Widespread power outage reported across several Kanpur wards. Multiple community reports corroborate the outage.",
            tags=["power", "outage", "infrastructure"],
        ),
        Incident(
            title="Waterlogging on Mall Road Due to Heavy Rainfall",
            description="SIMULATED DATA. Severe waterlogging reported on Mall Road and surrounding areas due to heavy rainfall. Traffic movement severely affected. Municipal corporation alerted.",
            category=IncidentCategory.WEATHER_HAZARD,
            severity=Severity.MODERATE,
            verification_status=VerificationStatus.VERIFIED,
            status=IncidentStatus.ACTIVE,
            lat=26.4650, lng=80.3450, approximate_location="Mall Road, Kanpur",
            reported_at=hours_ago(3.5), is_simulated=True,
            source_name="Kanpur Demo Feed", source_url=None,
            ai_summary="SIMULATED: Heavy rainfall causing waterlogging on Mall Road. Verified by multiple reports. Commuters advised to avoid the area.",
            tags=["weather", "rain", "waterlogging", "mall-road"],
        ),
        Incident(
            title="Public Protest Near Phool Bagh Intersection",
            description="SIMULATED DATA. A public gathering/protest has been reported near Phool Bagh intersection. Traffic is being diverted by police. Situation being monitored.",
            category=IncidentCategory.PUBLIC_DISRUPTION,
            severity=Severity.MODERATE,
            verification_status=VerificationStatus.UNVERIFIED,
            status=IncidentStatus.MONITORING,
            lat=26.4400, lng=80.3400, approximate_location="Phool Bagh, Kanpur",
            reported_at=hours_ago(5.0), is_simulated=True,
            source_name="Community Report", source_url=None,
            ai_summary="SIMULATED: Public gathering reported near Phool Bagh. Police present. Traffic diversions in effect. Monitoring ongoing.",
            tags=["protest", "public-gathering", "traffic"],
        ),
        Incident(
            title="Gas Pipeline Leak Reported in Jajmau Area",
            description="SIMULATED DATA. A gas pipeline leak has been reported in the Jajmau industrial area. Evacuation of nearby areas is underway. Emergency services on site.",
            category=IncidentCategory.PUBLIC_SAFETY,
            severity=Severity.CRITICAL,
            verification_status=VerificationStatus.VERIFIED,
            status=IncidentStatus.ACTIVE,
            lat=26.5000, lng=80.4000, approximate_location="Jajmau, Kanpur",
            reported_at=hours_ago(0.3), is_simulated=True,
            source_name="Kanpur Demo Feed", source_url=None,
            ai_summary="SIMULATED: CRITICAL - Gas pipeline leak in Jajmau. Evacuation underway. Avoid the area immediately. Emergency services responding.",
            tags=["gas-leak", "emergency", "evacuation", "critical"],
        ),
        Incident(
            title="Road Work Causing Delays on Flyover Near Railway Station",
            description="SIMULATED DATA. Ongoing road work on the flyover near Kanpur railway station is causing significant traffic delays. Commuters advised to plan alternate routes.",
            category=IncidentCategory.INFRASTRUCTURE_HAZARD,
            severity=Severity.LOW,
            verification_status=VerificationStatus.OFFICIAL,
            status=IncidentStatus.MONITORING,
            lat=26.4500, lng=80.3300, approximate_location="Flyover near Kanpur Railway Station",
            reported_at=hours_ago(8.0), is_simulated=True,
            source_name="Kanpur Municipal Corporation", source_url=None,
            ai_summary="SIMULATED: Road work on railway station flyover causing delays. Official advisory issued. Low severity but ongoing impact.",
            tags=["roadwork", "traffic", "railway-station"],
        ),
        Incident(
            title="Stray Dog Incident Reported in Civil Lines",
            description="SIMULATED DATA. A stray dog incident has been reported in Civil Lines area. Animal control has been notified.",
            category=IncidentCategory.COMMUNITY_REPORT,
            severity=Severity.LOW,
            verification_status=VerificationStatus.UNVERIFIED,
            status=IncidentStatus.ACTIVE,
            lat=26.4800, lng=80.3500, approximate_location="Civil Lines, Kanpur",
            reported_at=hours_ago(1.8), is_simulated=True,
            source_name="Community Report", source_url=None,
            ai_summary="SIMULATED: Low-severity community report about a stray animal. Animal control notified.",
            tags=["community", "animal", "low-priority"],
        ),
        Incident(
            title="Flood Warning Issued for Ganga River Basin Areas",
            description="SIMULATED DATA. IMD has issued a flood warning for areas along the Ganga river basin in Kanpur district. Low-lying areas should take precautions.",
            category=IncidentCategory.FLOODING,
            severity=Severity.HIGH,
            verification_status=VerificationStatus.OFFICIAL,
            status=IncidentStatus.ACTIVE,
            lat=26.4700, lng=80.3100, approximate_location="Ganga River Basin, Kanpur",
            reported_at=hours_ago(4.0), is_simulated=True,
            source_name="IMD (Simulated Advisory)", source_url=None,
            ai_summary="SIMULATED: Official flood warning for Ganga basin areas in Kanpur. Residents in low-lying areas should prepare for potential flooding.",
            tags=["flood", "weather", "imd", "official"],
        ),
        Incident(
            title="Cyber Attack Reported on Local Business Website",
            description="SIMULATED DATA. A local business reports their website has been defaced. IT team is investigating. No customer data appears compromised.",
            category=IncidentCategory.PUBLIC_SAFETY,
            severity=Severity.MODERATE,
            verification_status=VerificationStatus.UNVERIFIED,
            status=IncidentStatus.MONITORING,
            lat=26.4550, lng=80.3350, approximate_location="Kanpur Nagar, Kanpur",
            reported_at=hours_ago(6.0), is_simulated=True,
            source_name="Community Report", source_url=None,
            ai_summary="SIMULATED: Reported website defacement of a local business. Under investigation. No evidence of data breach yet.",
            tags=["cyber", "website", "business"],
        ),
    ]
    db.add_all(simulated_incidents)
    db.flush()

    # ---- Incident Sources (link simulated incidents to demo source) ----
    demo_source = db.query(SourceConfiguration).filter(SourceConfiguration.name == "Kanpur Demo Feed").first()
    for inc in simulated_incidents:
        db.add(IncidentSource(
            incident_id=inc.id,
            source_name=inc.source_name or "Unknown",
            source_url=inc.source_url,
            source_type=DataSourceType.SIMULATED,
            published_at=inc.reported_at,
            raw_content=inc.description[:500] if inc.description else None,
        ))

    # ---- Incident Clusters (correlation demo) ----
    # Cluster the fire incidents together
    fire_incidents = [i for i in simulated_incidents if i.category == IncidentCategory.FIRE]
    if fire_incidents:
        cluster = IncidentCluster(
            category=IncidentCategory.FIRE,
            centroid_lat=26.4900, centroid_lng=80.4300,
            report_count=len(fire_incidents), source_count=1,
            verification_status=VerificationStatus.UNVERIFIED,
            title="Fire Incident Cluster - Panki Area",
        )
        db.add(cluster)
        db.flush()
        for inc in fire_incidents:
            inc.cluster_id = cluster.id

    # Cluster power outage reports
    power_incidents = [i for i in simulated_incidents if i.category == IncidentCategory.INFRASTRUCTURE_HAZARD and "power" in (inc.tags or [])]
    if power_incidents:
        cluster2 = IncidentCluster(
            category=IncidentCategory.INFRASTRUCTURE_HAZARD,
            centroid_lat=26.4600, centroid_lng=80.3400,
            report_count=len(power_incidents), source_count=2,
            verification_status=VerificationStatus.MULTIPLE_SOURCES,
            title="Power Outage Cluster - Multiple Wards",
        )
        db.add(cluster2)
        db.flush()
        for inc in power_incidents:
            inc.cluster_id = cluster2.id

    # ===================== SIMULATED CYBER ADVISORIES =====================
    cyber_advisories = [
        CyberAdvisory(
            title="UPI Fraud Alert: Fake KYC Verification Scam Targeting Kanpur Residents",
            category=CyberCategory.UPI_FRAUD,
            risk_level=RiskLevel.HIGH,
            publication_date=hours_ago(2.0),
            source_name="CERT-In (Simulated Advisory)",
            source_url=None,
            description="SIMULATED DATA. An advisory warns residents about a fake KYC verification scam. Fraudsters call victims pretending to be bank officials and ask them to share UPI PINs.",
            ai_summary="SIMULATED: Fake KYC verification scam targeting Kanpur residents. Never share UPI PIN, OTP, or banking passwords over phone. Verify caller identity independently.",
            geographic_relevance="Kanpur, Uttar Pradesh, India",
            affected_sector="General Public",
            recommended_actions=[
                "Never share UPI PIN, OTP, or banking passwords over phone calls",
                "Verify caller identity by calling the official bank helpline",
                "Report suspicious calls to cybercrime.gov.in",
                "Enable transaction alerts on your UPI app"
            ],
            verification_status=VerificationStatus.OFFICIAL,
            is_simulated=True,
        ),
        CyberAdvisory(
            title="Phishing Campaign Impersonating Indian Post via SMS",
            category=CyberCategory.PHISHING,
            risk_level=RiskLevel.MEDIUM,
            publication_date=hours_ago(6.0),
            source_name="CERT-In (Simulated Advisory)",
            source_url=None,
            description="SIMULATED DATA. A phishing campaign is sending SMS messages impersonating India Post, claiming parcels are held and asking recipients to click a link and pay a fee.",
            ai_summary="SIMULATED: SMS phishing campaign impersonating India Post. Do not click links or pay fees through suspicious messages. Verify through official India Post channels.",
            geographic_relevance="India",
            affected_sector="General Public",
            recommended_actions=[
                "Do not click links in unsolicited SMS messages",
                "Verify parcel status through official India Post website or app",
                "Report phishing SMS to 1909 or cybercrime.gov.in"
            ],
            verification_status=VerificationStatus.OFFICIAL,
            is_simulated=True,
        ),
        CyberAdvisory(
            title="Ransomware Advisory: Targeting Healthcare Sector in North India",
            category=CyberCategory.RANSOMWARE,
            risk_level=RiskLevel.CRITICAL,
            publication_date=hours_ago(12.0),
            source_name="CERT-In (Simulated Advisory)",
            source_url=None,
            description="SIMULATED DATA. CERT-In has issued an advisory about ransomware attacks targeting healthcare facilities in North India, including Uttar Pradesh. Attackers exploit unpatched VPN and RDP services.",
            ai_summary="SIMULATED: Ransomware threat targeting healthcare sector in UP. Ensure all systems are patched, especially VPN and RDP. Maintain offline backups.",
            geographic_relevance="Uttar Pradesh, North India",
            affected_sector="Healthcare",
            recommended_actions=[
                "Patch all VPN and RDP services immediately",
                "Maintain offline, encrypted backups of critical data",
                "Enable multi-factor authentication on all systems",
                "Monitor network traffic for unusual activity",
                "Report incidents to CERT-In at incident@cert-in.org.in"
            ],
            verification_status=VerificationStatus.OFFICIAL,
            is_simulated=True,
        ),
        CyberAdvisory(
            title="Fake Job Scam Alert: Fraudulent Recruitment via WhatsApp",
            category=CyberCategory.FAKE_JOB,
            risk_level=RiskLevel.MEDIUM,
            publication_date=hours_ago(18.0),
            source_name="UP Police Cyber Cell (Simulated)",
            source_url=None,
            description="SIMULATED DATA. Reports of fake job offers being sent via WhatsApp promising high salaries for part-time work. Victims are asked to pay registration fees or share personal documents.",
            ai_summary="SIMULATED: Fake job scam via WhatsApp. Never pay registration fees for jobs. Verify employer legitimacy through official channels.",
            geographic_relevance="Uttar Pradesh",
            affected_sector="Job Seekers",
            recommended_actions=[
                "Never pay money to get a job",
                "Verify company registration on official government portals",
                "Do not share Aadhaar, PAN, or bank details with unknown recruiters",
                "Report to cybercrime.gov.in"
            ],
            verification_status=VerificationStatus.VERIFIED,
            is_simulated=True,
        ),
        CyberAdvisory(
            title="Investment Fraud: Ponzi Scheme Targeting Retirees in Kanpur",
            category=CyberCategory.INVESTMENT_FRAUD,
            risk_level=RiskLevel.HIGH,
            publication_date=hours_ago(24.0),
            source_name="SEBI (Simulated Advisory)",
            source_url=None,
            description="SIMULATED DATA. A Ponzi scheme is targeting retirees in Kanpur with promises of high returns on investments. The scheme operates through WhatsApp groups and local agents.",
            ai_summary="SIMULATED: Ponzi scheme targeting Kanpur retirees. Any investment promising guaranteed high returns is likely a scam. Check SEBI registration before investing.",
            geographic_relevance="Kanpur, Uttar Pradesh",
            affected_sector="Retirees, Investors",
            recommended_actions=[
                "Verify investment schemes are SEBI-registered",
                "Be skeptical of guaranteed high returns",
                "Do not invest based on WhatsApp recommendations",
                "Report to SEBI at scores.gov.in or cybercrime.gov.in"
            ],
            verification_status=VerificationStatus.VERIFIED,
            is_simulated=True,
        ),
        CyberAdvisory(
            title="Malware Advisory: Android Banking Trojan 'Anubis' Variant Active in India",
            category=CyberCategory.MALWARE,
            risk_level=RiskLevel.HIGH,
            publication_date=hours_ago(36.0),
            source_name="CERT-In (Simulated Advisory)",
            source_url=None,
            description="SIMULATED DATA. A new variant of the Anubis banking trojan is targeting Android users in India. It spreads through fake apps and SMS links, stealing banking credentials.",
            ai_summary="SIMULATED: Banking trojan targeting Android users. Install apps only from official Play Store. Enable Play Protect. Never sideload APKs from unknown sources.",
            geographic_relevance="India",
            affected_sector="Android Users, Banking Customers",
            recommended_actions=[
                "Install apps only from Google Play Store",
                "Enable Google Play Protect",
                "Never download APKs from unknown sources",
                "Use strong, unique passwords for banking apps",
                "Enable transaction alerts"
            ],
            verification_status=VerificationStatus.OFFICIAL,
            is_simulated=True,
        ),
    ]
    db.add_all(cyber_advisories)
    db.flush()

    # ---- Camera Groups ----
    cam_groups = [
        CameraGroup(name="Kanpur Central", description="Cameras in central Kanpur area"),
        CameraGroup(name="Industrial Areas", description="Cameras in Panki, Jajmau industrial zones"),
        CameraGroup(name="Transit Hubs", description="Railway station, bus stand cameras"),
    ]
    db.add_all(cam_groups)
    db.flush()

    # ---- Camera Configurations (all simulated) ----
    cameras = [
        CameraConfiguration(
            name="GT Road - Naveen Market Cam 01", group_id=cam_groups[0].id,
            approximate_location="GT Road, Near Naveen Market, Kanpur",
            lat=26.4567, lng=80.3317, stream_type=StreamType.SIMULATED,
            auth_status="authorized", status=CameraStatus.ONLINE,
            last_connection=utcnow(), health_status="good", is_simulated=True
        ),
        CameraConfiguration(
            name="Mall Road Entrance Cam", group_id=cam_groups[0].id,
            approximate_location="Mall Road, Kanpur",
            lat=26.4650, lng=80.3450, stream_type=StreamType.SIMULATED,
            auth_status="authorized", status=CameraStatus.ONLINE,
            last_connection=utcnow(), health_status="good", is_simulated=True
        ),
        CameraConfiguration(
            name="Phool Bagh Intersection Cam", group_id=cam_groups[0].id,
            approximate_location="Phool Bagh, Kanpur",
            lat=26.4400, lng=80.3400, stream_type=StreamType.SIMULATED,
            auth_status="authorized", status=CameraStatus.CONNECTING,
            last_connection=hours_ago(0.1), health_status="fair", is_simulated=True
        ),
        CameraConfiguration(
            name="Panki Industrial Gate Cam", group_id=cam_groups[1].id,
            approximate_location="Panki Industrial Area, Kanpur",
            lat=26.4900, lng=80.4300, stream_type=StreamType.SIMULATED,
            auth_status="authorized", status=CameraStatus.ONLINE,
            last_connection=utcnow(), health_status="good", is_simulated=True
        ),
        CameraConfiguration(
            name="Jajmau Pipeline Monitor", group_id=cam_groups[1].id,
            approximate_location="Jajmau, Kanpur",
            lat=26.5000, lng=80.4000, stream_type=StreamType.SIMULATED,
            auth_status="authorized", status=CameraStatus.ONLINE,
            last_connection=utcnow(), health_status="good", is_simulated=True
        ),
        CameraConfiguration(
            name="Kanpur Railway Station Platform Cam", group_id=cam_groups[2].id,
            approximate_location="Kanpur Railway Station",
            lat=26.4500, lng=80.3300, stream_type=StreamType.SIMULATED,
            auth_status="authorized", status=CameraStatus.OFFLINE,
            last_connection=hours_ago(2.0), health_status="poor", is_simulated=True
        ),
        CameraConfiguration(
            name="ISBT Kanpur Bus Stand Cam", group_id=cam_groups[2].id,
            approximate_location="ISBT Kanpur",
            lat=26.4600, lng=80.3500, stream_type=StreamType.SIMULATED,
            auth_status="authorized", status=CameraStatus.ONLINE,
            last_connection=utcnow(), health_status="good", is_simulated=True
        ),
        CameraConfiguration(
            name="Civil Lines Watch Tower Cam", group_id=cam_groups[0].id,
            approximate_location="Civil Lines, Kanpur",
            lat=26.4800, lng=80.3500, stream_type=StreamType.SIMULATED,
            auth_status="access_restricted", status=CameraStatus.ACCESS_RESTRICTED,
            last_connection=None, health_status="unknown", is_simulated=True
        ),
    ]
    db.add_all(cameras)

    # ---- Initial AI Briefing ----
    briefing = AIBriefing(
        region="Kanpur, Uttar Pradesh, India",
        period_hours=24,
        content="""REGIONAL INTELLIGENCE BRIEFING - KANPUR (LAST 24 HOURS)

SIMULATED DATA SUMMARY:

Public Safety Reports: 10 simulated incidents ingested.
Verified: 4 | Unverified: 5 | Official: 1

Key developments:
- A critical gas pipeline leak was reported in Jajmau with evacuation underway (VERIFIED, CRITICAL).
- A multi-vehicle collision on GT Road near Naveen Market is causing traffic disruption (UNVERIFIED, HIGH).
- An industrial fire in Panki is being responded to by fire services (UNVERIFIED, HIGH).
- Widespread power outage across multiple wards (MULTIPLE SOURCES, MODERATE).
- Flood warning issued for Ganga river basin areas (OFFICIAL, HIGH).

Cyber Intelligence: 6 simulated advisories, including UPI fraud, phishing, ransomware, and investment fraud alerts targeting UP residents.

NOTE: All data shown is SIMULATED for demonstration purposes. Real integrations are configured but require live source connections.

Recommendation: Monitor Jajmau evacuation zone and GT Road traffic. Review cyber advisories for fraud prevention.""",
        incident_count=10,
        verified_count=4,
        unverified_count=5,
        cyber_advisory_count=6,
        generated_at=utcnow(),
        is_simulated=True,
    )
    db.add(briefing)

    db.commit()
    print("Demo data seeded successfully.")
