# RNA — Spidey Tracker

**Your city is speaking. RNA is listening.**

An AI-powered regional intelligence, public safety, and cyber threat awareness platform focused on Kanpur, Uttar Pradesh, India.

## Features

### Core Intelligence
- **Interactive Kanpur Map** — MapLibre GL JS with real incident markers, GPS tracking, and nearby incident detection
- **Real Data Ingestion** — RSS feeds from Times of India, Hindustan Times, NDTV, The Hacker News, SecurityWeek, BleepingComputer
- **Kanpur Knowledge Base** — 33 localities, 16 landmarks, 8 roads, emergency services directory with coordinates
- **Incident Correlation** — Clustering by location, time, category, and source
- **Cyber Threat Intelligence** — Real advisories from cybersecurity feeds

### AI Companion
- **Universal AI Chat** — 6 modes: Companion, City Intel, Study, Support, Brainstorm, Research
- **RNA Voice** — Female-voiced assistant with speech recognition and text-to-speech
- **Brainstorm Studio** — Idea board with AI thinking partner
- **Proactive Briefings** — AI-generated regional summaries from real data

### Technical
- **Backend:** FastAPI + SQLAlchemy + SQLite (PostgreSQL-ready)
- **Frontend:** React + TypeScript + Vite + Tailwind + Framer Motion
- **Real-time:** Background workers, WebSocket-ready architecture
- **Security:** Encrypted credentials, audit logs, no hardcoded secrets

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/vaibhavy06/City--NEURALINK.git
cd City--NEURALINK

# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env  # Edit with your API keys

# Frontend setup
cd ../frontend
npm install

# Run backend (terminal 1)
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Run frontend (terminal 2)
cd frontend
npm run dev
```

### Access
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs

## Configuration

### Environment Variables (`.env`)

```env
# AI Provider (choose one)
AI_PROVIDER=aimlapi  # or gemini, none

# AI/ML API (OpenAI-compatible)
AIMLAPI_API_KEY=your_aimlapi_key
AIMLAPI_BASE_URL=https://api.aimlapi.com/v1
AIMLAPI_MODEL=alibaba/qwen3.7-max

# Google Gemini (alternative)
GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-2.5-flash
GEMINI_LIVE_MODEL=gemini-2.5-flash-live

# Database
DATABASE_URL=sqlite:///./spidersense.db  # or postgresql://...

# App
DEBUG=true
SECRET_KEY=your-secret-key
CORS_ORIGINS=http://localhost:5173
```

## API Endpoints

### Core
- `GET /api/v1/incidents` — List incidents with filters
- `GET /api/v1/incidents/{id}` — Incident details
- `GET /api/v1/incidents/nearby` — Nearby incidents by GPS
- `GET /api/v1/incidents/summary` — Incident statistics
- `GET /api/v1/cyber/advisories` — Cyber advisories
- `GET /api/v1/briefings/latest` — AI briefing

### Knowledge Base
- `GET /api/v1/knowledge/localities` — Kanpur localities
- `GET /api/v1/knowledge/landmarks` — Kanpur landmarks
- `GET /api/v1/knowledge/roads` — Major roads
- `GET /api/v1/knowledge/emergency-services` — Emergency contacts
- `GET /api/v1/knowledge/search?q=` — Search localities/landmarks

### AI Companion
- `POST /api/v1/chat` — Universal AI chat (6 modes)
- `GET /api/v1/conversations` — Conversation history
- `POST /api/v1/conversations` — New conversation
- `POST /api/v1/assistant/query` — Kanpur intelligence query

### System
- `GET /api/v1/system/health` — System status
- `GET /api/v1/sources` — Data sources
- `GET /api/v1/monitoring-areas` — Monitoring zones
- `GET /api/v1/cameras` — Camera configurations

## Data Sources

### Real RSS Feeds (Active)
- **Times of India India** — Public safety incidents
- **Hindustan Times India** — News and incidents
- **NDTV India** — Breaking news
- **The Hacker News** — Cybersecurity threats
- **SecurityWeek** — Security advisories
- **BleepingComputer** — Malware/ransomware
- **Cyber Security News** — Threat intelligence
- **The Hindu Tech** — Technology news
- **Indian Express Tech** — Tech news

### Kanpur Knowledge Base
- 33 localities with coordinates (Swaroop Nagar, Civil Lines, Panki, etc.)
- 16 landmarks (IIT Kanpur, GSVM Medical College, Ganga Ghat, etc.)
- 8 major roads (GT Road, NH-25, NH-27, Mall Road, etc.)
- Emergency services (Police 112, Fire 101, Ambulance 108, etc.)
- Flood-prone areas, industrial zones, educational institutions

## Project Structure

```
RNA-07/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI endpoints
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── services/     # Business logic
│   │   │   ├── aimlapi_client.py    # AI/ML API client
│   │   │   ├── gemini_client.py     # Gemini client
│   │   │   ├── kanpur_knowledge.py  # Kanpur data
│   │   │   ├── real_ingestion.py    # RSS ingestion
│   │   │   └── seed.py               # Demo data
│   │   ├── workers/      # Background jobs
│   │   └── adapters/     # Source adapters
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API client
│   │   ├── store/        # State management
│   │   └── types/        # TypeScript types
│   └── package.json
└── README.md
```

## Features in Detail

### Radar Dashboard
- Interactive Kanpur map with MapLibre GL JS
- Real incident markers with severity/verification colors
- GPS tracking with GeolocateControl
- Nearby incident detection within configurable radius
- Radar animation overlay (toggleable)
- Layer toggles for incidents, cameras, monitoring zones

### Incident Intelligence
- Categories: fire, road accidents, flooding, infrastructure, weather, public safety
- Severity levels: low, moderate, high, critical
- Verification: official, verified, unverified, disputed, resolved
- Filtering by category, severity, verification, date, location
- Incident clustering and correlation
- Source attribution with original URLs

### Cyber Threat Intelligence
- Real advisories from cybersecurity RSS feeds
- Categories: phishing, ransomware, malware, vulnerability, data breach
- Risk levels: low, medium, high, critical
- Geographic relevance tracking
- Recommended safety actions

### AI Companion
- **6 Conversation Modes:**
  - Companion — General conversation
  - City Intel — Kanpur incidents and localities
  - Study — Learning and coding help
  - Support — Emotional support
  - Brainstorm — Creative thinking
  - Research — Analysis and investigation
- Persistent conversation history
- Context-aware responses
- Voice input/output (browser speech recognition + TTS)

### Kanpur Knowledge Base
- **Localities:** Swaroop Nagar, Kakadeo, Govind Nagar, Kidwai Nagar, Kalyanpur, Rawatpur, Barra, Panki, Naubasta, Chakeri, Jajmau, Civil Lines, Colonelganj, Fazalganj, Kanpur Cantonment, and 18 more
- **Landmarks:** IIT Kanpur, Kanpur Central Station, GSVM Medical College, Ganga Ghat, ISBT, Airport, Gandhi Maidan, Phool Bagh
- **Roads:** GT Road, NH-25, NH-27, Mall Road, Ring Road, Broadway, Kalyanpur Road
- **Emergency:** Police 112, Fire 101, Ambulance 108, Women 181, Child 1098, Cyber Crime 1930, Disaster 1070

## Development

### Backend Development
```bash
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend Development
```bash
cd frontend
npm run dev  # Runs on http://localhost:5173
```

### Testing
```bash
# Backend tests
cd backend
pytest

# Frontend build
cd frontend
npm run build
```

## Deployment

### Docker (Coming Soon)
```bash
docker-compose up -d
```

### Production
- Set `DEBUG=false`
- Use PostgreSQL instead of SQLite
- Configure `SECRET_KEY` properly
- Set `CORS_ORIGINS` to your domain
- Use environment variables for all secrets

## Privacy & Security

- No personal data collection without consent
- GPS tracking is user-controlled and opt-in
- Camera credentials are encrypted
- No facial recognition or individual tracking
- All AI responses are grounded in real database records
- Source attribution for all incidents and advisories

## Roadmap

- [ ] PostgreSQL + PostGIS migration
- [ ] WebSocket real-time updates
- [ ] Redis caching
- [ ] Docker deployment
- [ ] Telegram notifications
- [ ] Email notifications
- [ ] PWA support
- [ ] Mobile app
- [ ] Additional city support (Lucknow, Prayagraj, Varanasi)

## License

MIT License — See LICENSE file for details.

## Contributing

Contributions are welcome! Please read the contributing guidelines before submitting PRs.

## Support

For issues and questions, please open a GitHub issue.

---

**Built with ❤️ for Kanpur and beyond**
