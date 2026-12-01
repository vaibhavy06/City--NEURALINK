"""AI Assistant API endpoint."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..schemas import AssistantQuery, AssistantResponse
from ..services.assistant_service import answer_query

router = APIRouter()


@router.post("/assistant/query", response_model=AssistantResponse)
def assistant_query(query: AssistantQuery, db: Session = Depends(get_db)):
    """Answer a query using RAG over incidents, cyber advisories, and briefings."""
    return answer_query(db, query)
