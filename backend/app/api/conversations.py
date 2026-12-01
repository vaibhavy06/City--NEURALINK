"""Conversation and memory endpoints for RNA Universal AI Companion."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
from ..database import get_db, engine, Base
from ..models import User
from sqlalchemy import Column, Integer, String, Text, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship

router = APIRouter()


def utcnow():
    return datetime.now(timezone.utc)


# --- Conversation Models (defined here to avoid circular imports) ---
class Conversation(Base):
    __tablename__ = "conversations"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String(255), default="New Conversation")
    mode = Column(String(50), default="companion")  # companion | city | study | emotional | brainstorm | research
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    messages = relationship("ChatMessage", back_populates="conversation", cascade="all, delete-orphan")


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # user | assistant | system
    content = Column(Text, nullable=False)
    mode = Column(String(50), default="companion")
    created_at = Column(DateTime, default=utcnow)

    conversation = relationship("Conversation", back_populates="messages")


# Create tables
Base.metadata.create_all(bind=engine, tables=[Conversation.__table__, ChatMessage.__table__])


# --- Schemas ---
class ConversationCreate(BaseModel):
    title: Optional[str] = "New Conversation"
    mode: str = "companion"


class ConversationOut(BaseModel):
    id: int
    title: str
    mode: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    message_count: int = 0
    class Config:
        from_attributes = True


class MessageCreate(BaseModel):
    content: str
    role: str = "user"
    mode: Optional[str] = None


class MessageOut(BaseModel):
    id: int
    role: str
    content: str
    mode: str
    created_at: Optional[datetime] = None
    class Config:
        from_attributes = True


class ConversationDetail(BaseModel):
    id: int
    title: str
    mode: str
    messages: List[MessageOut] = []
    class Config:
        from_attributes = True


# --- Endpoints ---
@router.get("/conversations", response_model=List[ConversationOut])
def list_conversations(db: Session = Depends(get_db)):
    convs = db.query(Conversation).order_by(Conversation.updated_at.desc()).all()
    result = []
    for c in convs:
        msg_count = db.query(ChatMessage).filter(ChatMessage.conversation_id == c.id).count()
        result.append(ConversationOut(
            id=c.id, title=c.title, mode=c.mode,
            created_at=c.created_at, updated_at=c.updated_at,
            message_count=msg_count
        ))
    return result


@router.post("/conversations", response_model=ConversationOut)
def create_conversation(data: ConversationCreate, db: Session = Depends(get_db)):
    conv = Conversation(title=data.title, mode=data.mode)
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return ConversationOut(id=conv.id, title=conv.title, mode=conv.mode, created_at=conv.created_at, updated_at=conv.updated_at, message_count=0)


@router.get("/conversations/{conv_id}", response_model=ConversationDetail)
def get_conversation(conv_id: int, db: Session = Depends(get_db)):
    conv = db.query(Conversation).filter(Conversation.id == conv_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    messages = db.query(ChatMessage).filter(ChatMessage.conversation_id == conv_id).order_by(ChatMessage.created_at).all()
    return ConversationDetail(
        id=conv.id, title=conv.title, mode=conv.mode,
        messages=[MessageOut.model_validate(m) for m in messages]
    )


@router.delete("/conversations/{conv_id}")
def delete_conversation(conv_id: int, db: Session = Depends(get_db)):
    conv = db.query(Conversation).filter(Conversation.id == conv_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    db.delete(conv)
    db.commit()
    return {"message": "Conversation deleted"}


@router.post("/conversations/{conv_id}/messages", response_model=MessageOut)
def add_message(conv_id: int, data: MessageCreate, db: Session = Depends(get_db)):
    conv = db.query(Conversation).filter(Conversation.id == conv_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    msg = ChatMessage(
        conversation_id=conv_id,
        role=data.role,
        content=data.content,
        mode=data.mode or conv.mode,
    )
    db.add(msg)
    conv.updated_at = utcnow()
    db.commit()
    db.refresh(msg)
    return MessageOut.model_validate(msg)


@router.get("/conversations/{conv_id}/messages", response_model=List[MessageOut])
def get_messages(conv_id: int, db: Session = Depends(get_db)):
    messages = db.query(ChatMessage).filter(ChatMessage.conversation_id == conv_id).order_by(ChatMessage.created_at).all()
    return [MessageOut.model_validate(m) for m in messages]


# --- Universal Chat Endpoint ---
class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[int] = None
    mode: str = "companion"


class ChatResponse(BaseModel):
    conversation_id: int
    message: str
    mode: str
    sources: List[dict] = []


@router.post("/chat", response_model=ChatResponse)
def universal_chat(request: ChatRequest, db: Session = Depends(get_db)):
    """Universal AI chat endpoint - handles all conversation modes."""
    # Get or create conversation
    if request.conversation_id:
        conv = db.query(Conversation).filter(Conversation.id == request.conversation_id).first()
        if not conv:
            conv = Conversation(title=request.message[:50], mode=request.mode)
            db.add(conv)
            db.commit()
            db.refresh(conv)
    else:
        conv = Conversation(title=request.message[:50], mode=request.mode)
        db.add(conv)
        db.commit()
        db.refresh(conv)

    # Save user message
    user_msg = ChatMessage(conversation_id=conv.id, role="user", content=request.message, mode=request.mode)
    db.add(user_msg)

    # Get conversation history for context
    history = db.query(ChatMessage).filter(
        ChatMessage.conversation_id == conv.id
    ).order_by(ChatMessage.created_at.desc()).limit(10).all()
    history.reverse()

    # Use AI/ML API for all responses
    try:
        from ..services.aimlapi_client import get_aimlapi_client
        aimlapi = get_aimlapi_client()
        if aimlapi.is_configured:
            # Build history for context
            history_list = [{"role": m.role, "content": m.content} for m in history]
            response_text = aimlapi.generate_response(
                prompt=request.message,
                history=history_list,
                system_instruction="""You are RNA, an intelligent, warm, naturally conversational female AI companion.
You speak naturally and understand context. You answer directly and avoid repetitive responses.
You do not overuse greetings or give generic motivational speeches. You can discuss any topic.
You admit when you don't know something and do not fabricate facts or claim actions you haven't performed.
You don't make every response excessively long.
For Kanpur city intelligence, use available tools to retrieve real data. Never invent incidents or CCTV footage."""
            )
        else:
            # Fallback to template-based response
            response_text = _generate_universal_response(request.message, request.mode, history, db)
    except Exception as e:
        print(f"AI/ML API error: {e}")
        response_text = _generate_universal_response(request.message, request.mode, history, db)

    # Save assistant message
    assistant_msg = ChatMessage(conversation_id=conv.id, role="assistant", content=response_text, mode=request.mode)
    db.add(assistant_msg)
    conv.updated_at = utcnow()
    db.commit()

    return ChatResponse(
        conversation_id=conv.id,
        message=response_text,
        mode=request.mode,
        sources=[]
    )


def _generate_universal_response(message: str, mode: str, history: list, db: Session) -> str:
    """Generate a universal AI response based on mode and context."""
    msg_lower = message.lower()

    # City intelligence mode - use existing assistant service
    if mode == "city" or any(w in msg_lower for w in ['incident', 'kanpur', 'nearby', 'locality', 'swaroop', 'civil', 'panki', 'jajmau', 'cctv', 'camera', 'alert', 'emergency', 'police', 'fire', 'hospital', 'weather', 'flood', 'accident', 'crime', 'safety', 'happening']):
        try:
            from ..services.assistant_service import answer_query
            from ..schemas import AssistantQuery
            result = answer_query(db, AssistantQuery(query=message, region="Kanpur, Uttar Pradesh, India"))
            return result.answer
        except Exception:
            pass

    # Study mode
    if mode == "study" or any(w in msg_lower for w in ['study', 'learn', 'dsa', 'coding', 'programming', 'python', 'java', 'c++', 'algorithm', 'data structure', 'interview', 'exam', 'revision']):
        return _study_response(message, msg_lower)

    # Emotional support mode
    if mode == "emotional" or any(w in msg_lower for w in ['feel', 'sad', 'happy', 'stress', 'anxious', 'overwhelmed', 'tired', 'depressed', 'lonely', 'worried', 'upset']):
        return _emotional_response(message, msg_lower)

    # Brainstorm mode
    if mode == "brainstorm" or any(w in msg_lower for w in ['brainstorm', 'idea', 'think', 'analyze', 'hypothesis', 'explore', 'creative', 'innovation']):
        return _brainstorm_response(message)

    # Research mode
    if mode == "research" or any(w in msg_lower for w in ['research', 'paper', 'study', 'analysis', 'data', 'statistics', 'findings']):
        return _research_response(message)

    # Default: universal companion response
    return _companion_response(message, msg_lower, history)


def _companion_response(message: str, msg_lower: str, history: list) -> str:
    """General companion response for everyday conversation."""
    greetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening']
    if any(g in msg_lower for g in greetings):
        return "Hey! I'm RNA, your AI companion. I can help with city intelligence, studying, brainstorming, or just chat. What's on your mind?"

    questions = ['how are you', 'how do you feel', 'what are you up to']
    if any(q in msg_lower for q in questions):
        return "I'm doing well, thanks for asking! I'm here to help you with whatever you need - city updates, studying, creative projects, or just conversation. What can I do for you?"

    # Context-aware responses based on history
    if history:
        last_user = next((m for m in reversed(history) if m.role == "user"), None)
        if last_user and last_user.content != message:
            return f"That's an interesting question. Based on our conversation about '{last_user.content[:50]}...', I'd say it depends on what you're looking for. Can you tell me more about what you need?"

    # Default thoughtful response
    return "I understand. That's a great topic to explore. I'm here to help you think through it, answer questions, or just chat. What aspect would you like to focus on?"


def _study_response(message: str, msg_lower: str) -> str:
    """Study and learning assistance."""
    if 'dsa' in msg_lower or 'data structure' in msg_lower or 'algorithm' in msg_lower:
        return "For DSA, I'd recommend starting with arrays and linked lists, then moving to trees and graphs. Would you like me to explain a specific concept or help you practice problems?"
    if 'python' in msg_lower or 'programming' in msg_lower or 'coding' in msg_lower:
        return "Programming is a great skill to develop! I can help you with Python, Java, C++, or any language. What are you working on?"
    if 'interview' in msg_lower or 'exam' in msg_lower:
        return "For interview prep, focus on core concepts, practice problems, and mock interviews. Want me to quiz you on a topic?"
    return "I can help you study anything - DSA, programming, math, AI/ML, or any subject. What would you like to learn today?"


def _emotional_response(message: str, msg_lower: str) -> str:
    """Empathetic emotional support."""
    if 'sad' in msg_lower or 'depressed' in msg_lower or 'unhappy' in msg_lower:
        return "I'm sorry you're feeling this way. It's okay to feel sad sometimes. Would you like to talk about what's bothering you, or would you prefer some practical suggestions?"
    if 'stress' in msg_lower or 'anxious' in msg_lower or 'overwhelmed' in msg_lower:
        return "That sounds really challenging. Stress can feel overwhelming, but you're not alone. Want to break down what's stressing you out, or would you prefer some relaxation techniques?"
    if 'happy' in msg_lower or 'good' in msg_lower or 'great' in msg_lower:
        return "That's wonderful to hear! I'm glad things are going well for you. What's making you happy today?"
    return "I hear you. How are you feeling today? I'm here to listen if you want to talk, or I can help you think through things."


def _brainstorm_response(message: str) -> str:
    """Creative brainstorming assistance."""
    return "Let's explore this idea together! What are you thinking about? I can help you analyze possibilities, identify gaps, generate hypotheses, or organize your thoughts. Where should we start?"


def _research_response(message: str) -> str:
    """Research and analysis assistance."""
    return "I can help you research this topic. Would you like me to: 1) Explain concepts, 2) Compare different approaches, 3) Analyze data, or 4) Help you find relevant sources? What's your goal?"
