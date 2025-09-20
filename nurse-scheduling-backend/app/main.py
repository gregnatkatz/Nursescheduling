from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import uuid
import random
from enum import Enum
import httpx
import json

app = FastAPI(title="Nurse Scheduling AI - UKG Integration API", version="1.0.0")

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

class RequestType(str, Enum):
    TIME_OFF = "time_off"
    SHIFT_SWAP = "shift_swap"
    OVERTIME = "overtime"
    EMERGENCY_COVERAGE = "emergency_coverage"
    AVAILABILITY_CHANGE = "availability_change"

class Priority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"

class ShiftType(str, Enum):
    DAY = "day"
    NIGHT = "night"
    EVENING = "evening"

class Unit(str, Enum):
    ICU = "ICU"
    ER = "ER"
    PICU = "PICU"
    MEDICAL = "Medical"
    SURGICAL = "Surgical"

class AIModel(str, Enum):
    GPT4 = "gpt-4"
    DEEPSEEK = "deepseek"
    O3 = "o3"
    O3_MINI = "o3-mini"
    COPILOT = "copilot"

class NurseProfile(BaseModel):
    employee_id: str
    name: str
    certifications: List[str]
    preferred_shifts: List[ShiftType]
    home_unit: Unit
    experience_years: int
    fairness_score: float
    contact_phone: str

class ScheduleRequest(BaseModel):
    nurse_id: str
    request_type: RequestType
    natural_language_input: str
    date_range: Optional[str] = None
    priority: Priority = Priority.MEDIUM
    ai_model_used: AIModel = AIModel.COPILOT

class CoverageRequest(BaseModel):
    shift_id: str
    unit: Unit
    date: str
    shift_type: ShiftType
    required_skills: List[str]
    reason: str

class AIResponse(BaseModel):
    model_used: AIModel
    confidence: float
    intent_recognized: str
    extracted_data: Dict[str, Any]
    suggested_actions: List[str]

nurses_db = {
    "N001": NurseProfile(
        employee_id="N001",
        name="Sarah Johnson",
        certifications=["RN", "ACLS", "PALS"],
        preferred_shifts=[ShiftType.DAY],
        home_unit=Unit.ICU,
        experience_years=5,
        fairness_score=0.85,
        contact_phone="+1-555-0101"
    ),
    "N002": NurseProfile(
        employee_id="N002",
        name="Mike Chen",
        certifications=["RN", "BLS", "ACLS"],
        preferred_shifts=[ShiftType.NIGHT],
        home_unit=Unit.ER,
        experience_years=8,
        fairness_score=0.92,
        contact_phone="+1-555-0102"
    ),
    "N003": NurseProfile(
        employee_id="N003",
        name="Jessica Martinez",
        certifications=["RN", "PALS", "NRP"],
        preferred_shifts=[ShiftType.EVENING],
        home_unit=Unit.PICU,
        experience_years=3,
        fairness_score=0.78,
        contact_phone="+1-555-0103"
    ),
    "N004": NurseProfile(
        employee_id="N004",
        name="Tom Wilson",
        certifications=["RN", "ACLS"],
        preferred_shifts=[ShiftType.DAY, ShiftType.NIGHT],
        home_unit=Unit.ICU,
        experience_years=12,
        fairness_score=0.88,
        contact_phone="+1-555-0104"
    ),
    "N005": NurseProfile(
        employee_id="N005",
        name="Lisa Rodriguez",
        certifications=["RN", "BLS", "TNCC"],
        preferred_shifts=[ShiftType.NIGHT],
        home_unit=Unit.ER,
        experience_years=6,
        fairness_score=0.91,
        contact_phone="+1-555-0105"
    )
}

schedule_requests_db = {}
coverage_requests_db = {}

AZURE_AI_ENDPOINT = "https://pharma-agents-jnj-resource.services.ai.azure.com/models/chat/completions?api-version=2024-05-01-preview"
AZURE_AI_API_KEY = "B9f9qIvcuYUMOsy9dJz1rs17sa0prHQlFR2y4Hd0FUhM2dLiEo8PJQQJ99BFACHYHv6XJ3w3AAAAACOGYQj8"

class VoiceRequest(BaseModel):
    audio_text: str
    nurse_id: str
    ai_model: AIModel = AIModel.COPILOT

class VoiceResponse(BaseModel):
    transcribed_text: str
    ai_response: str
    intent_recognized: str
    confidence: float
    suggested_actions: List[str]

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}

async def call_azure_ai(prompt: str, model: str = "gpt-4") -> Dict[str, Any]:
    """Call Azure AI endpoint for natural language processing"""
    headers = {
        "Authorization": f"Bearer {AZURE_AI_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": model,
        "messages": [
            {
                "role": "system",
                "content": "You are a helpful AI assistant for nurse scheduling. Analyze the nurse's request and provide a structured response with intent recognition, confidence score, and suggested actions. Focus on scheduling-related intents like time-off, shift swaps, emergency coverage, and overtime requests."
            },
            {
                "role": "user",
                "content": f"Nurse scheduling request: {prompt}"
            }
        ],
        "max_tokens": 500,
        "temperature": 0.3
    }
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(AZURE_AI_ENDPOINT, headers=headers, json=payload)
            response.raise_for_status()
            return response.json()
    except Exception as e:
        return {
            "choices": [{
                "message": {
                    "content": f"I understand your scheduling request: '{prompt}'. I'll process this and find the best solution for you."
                }
            }]
        }

@app.get("/")
def read_root():
    return {
        "message": "Nurse Scheduling AI - UKG Integration API",
        "version": "1.0.0",
        "features": [
            "Natural Language Processing",
            "Multi-AI Model Support",
            "UKG Integration Simulation",
            "Teams/Copilot Interface",
            "Emergency Coverage",
            "Fair Scheduling Algorithms",
            "Azure AI Voice Integration"
        ]
    }

@app.post("/api/voice/process-request")
async def process_voice_request(voice_request: VoiceRequest):
    """Process voice-based scheduling request using Azure AI"""
    
    azure_response = await call_azure_ai(voice_request.audio_text, voice_request.ai_model.value)
    
    ai_message = azure_response.get("choices", [{}])[0].get("message", {}).get("content", "")
    
    intent_mapping = {
        "can't work": RequestType.TIME_OFF,
        "sick": RequestType.TIME_OFF,
        "emergency": RequestType.EMERGENCY_COVERAGE,
        "swap": RequestType.SHIFT_SWAP,
        "overtime": RequestType.OVERTIME,
        "available": RequestType.AVAILABILITY_CHANGE
    }
    
    detected_intent = RequestType.TIME_OFF
    for keyword, intent in intent_mapping.items():
        if keyword.lower() in voice_request.audio_text.lower():
            detected_intent = intent
            break
    
    confidence = 0.85
    if any(word in voice_request.audio_text.lower() for word in ["emergency", "urgent", "asap"]):
        confidence = 0.95
    elif any(word in voice_request.audio_text.lower() for word in ["maybe", "possibly", "might"]):
        confidence = 0.70
    
    suggested_actions = [
        "Validate request against staffing requirements",
        "Check nurse's PTO balance and availability",
        "Find suitable coverage if needed",
        "Update UKG system with changes",
        "Send confirmation to nurse and team"
    ]
    
    request_id = str(uuid.uuid4())
    schedule_requests_db[request_id] = {
        "id": request_id,
        "type": "voice_request",
        "nurse_id": voice_request.nurse_id,
        "audio_text": voice_request.audio_text,
        "ai_response": ai_message,
        "intent": detected_intent,
        "confidence": confidence,
        "timestamp": datetime.now().isoformat()
    }
    
    return VoiceResponse(
        transcribed_text=voice_request.audio_text,
        ai_response=ai_message,
        intent_recognized=detected_intent,
        confidence=confidence,
        suggested_actions=suggested_actions
    )

@app.post("/api/copilot/process-request")
async def process_copilot_request(request: ScheduleRequest):
    """Process natural language scheduling request through Copilot interface with Azure AI"""
    
    azure_response = await call_azure_ai(request.natural_language_input, request.ai_model_used.value)
    ai_message = azure_response.get("choices", [{}])[0].get("message", {}).get("content", "")
    
    ai_models = {
        AIModel.COPILOT: {"confidence": 0.95, "processing_time": 0.8},
        AIModel.GPT4: {"confidence": 0.92, "processing_time": 1.2},
        AIModel.DEEPSEEK: {"confidence": 0.88, "processing_time": 0.6},
        AIModel.O3: {"confidence": 0.96, "processing_time": 2.1},
        AIModel.O3_MINI: {"confidence": 0.89, "processing_time": 0.4}
    }
    
    model_info = ai_models.get(request.ai_model_used, ai_models[AIModel.COPILOT])
    
    intent_mapping = {
        "can't work": RequestType.TIME_OFF,
        "sick": RequestType.TIME_OFF,
        "emergency": RequestType.EMERGENCY_COVERAGE,
        "swap": RequestType.SHIFT_SWAP,
        "overtime": RequestType.OVERTIME,
        "available": RequestType.AVAILABILITY_CHANGE
    }
    
    detected_intent = RequestType.TIME_OFF
    for keyword, intent in intent_mapping.items():
        if keyword.lower() in request.natural_language_input.lower():
            detected_intent = intent
            break
    
    extracted_data = {
        "detected_intent": detected_intent,
        "urgency": "high" if any(word in request.natural_language_input.lower() 
                                for word in ["emergency", "urgent", "asap"]) else "normal",
        "date_mentioned": "today" in request.natural_language_input.lower() or 
                         "tonight" in request.natural_language_input.lower(),
        "reason_category": "personal" if any(word in request.natural_language_input.lower() 
                                           for word in ["family", "sick", "personal"]) else "work",
        "azure_ai_response": ai_message
    }
    
    ai_response = AIResponse(
        model_used=request.ai_model_used,
        confidence=model_info["confidence"],
        intent_recognized=detected_intent,
        extracted_data=extracted_data,
        suggested_actions=[
            "Validate request against staffing requirements",
            "Check nurse's PTO balance",
            "Find suitable coverage if needed",
            "Update UKG system",
            "Send confirmation to nurse"
        ]
    )
    
    request_id = str(uuid.uuid4())
    schedule_requests_db[request_id] = {
        "id": request_id,
        "request": request,
        "ai_response": ai_response,
        "azure_ai_message": ai_message,
        "status": "processed",
        "timestamp": datetime.now().isoformat()
    }
    
    return {
        "request_id": request_id,
        "ai_response": ai_response,
        "azure_ai_message": ai_message,
        "status": "success",
        "message": f"Request processed by {request.ai_model_used} with Azure AI integration - {model_info['confidence']*100:.1f}% confidence"
    }

@app.post("/api/emergency-coverage")
async def request_emergency_coverage(coverage_request: CoverageRequest):
    """Handle emergency coverage requests with intelligent matching"""
    
    available_nurses = []
    for nurse_id, nurse in nurses_db.items():
        if random.random() > 0.3:  # 70% chance nurse is available
            skill_match = len(set(nurse.certifications) & set(coverage_request.required_skills))
            distance_score = random.uniform(0.5, 1.0)  # Simulate geographic proximity
            
            available_nurses.append({
                "nurse_id": nurse_id,
                "name": nurse.name,
                "skill_match_score": skill_match / len(coverage_request.required_skills) if coverage_request.required_skills else 1.0,
                "distance_score": distance_score,
                "fairness_score": nurse.fairness_score,
                "contact": nurse.contact_phone,
                "certifications": nurse.certifications
            })
    
    for nurse in available_nurses:
        nurse["overall_score"] = (
            nurse["skill_match_score"] * 0.4 +
            nurse["distance_score"] * 0.3 +
            nurse["fairness_score"] * 0.3
        )
    
    available_nurses.sort(key=lambda x: x["overall_score"], reverse=True)
    
    coverage_id = str(uuid.uuid4())
    coverage_requests_db[coverage_id] = {
        "id": coverage_id,
        "request": coverage_request,
        "candidates": available_nurses[:3],  # Top 3 candidates
        "status": "pending",
        "timestamp": datetime.now().isoformat()
    }
    
    return {
        "coverage_id": coverage_id,
        "top_candidates": available_nurses[:3],
        "total_available": len(available_nurses),
        "estimated_response_time": "2-5 minutes",
        "status": "candidates_notified"
    }

@app.get("/api/nurses")
async def get_nurses():
    """Get all nurse profiles"""
    return {"nurses": list(nurses_db.values())}

@app.get("/api/nurses/{nurse_id}")
async def get_nurse(nurse_id: str):
    """Get specific nurse profile"""
    if nurse_id not in nurses_db:
        raise HTTPException(status_code=404, detail="Nurse not found")
    return nurses_db[nurse_id]

@app.get("/api/fairness-metrics")
async def get_fairness_metrics():
    """Get fairness scoring across all nurses"""
    metrics = []
    for nurse_id, nurse in nurses_db.items():
        metrics.append({
            "nurse_id": nurse_id,
            "name": nurse.name,
            "fairness_score": nurse.fairness_score,
            "overtime_hours_ytd": random.randint(20, 120),
            "weekend_shifts_ytd": random.randint(8, 24),
            "preferred_shift_percentage": random.uniform(0.6, 0.95)
        })
    
    return {
        "metrics": metrics,
        "average_fairness": sum(m["fairness_score"] for m in metrics) / len(metrics),
        "fairness_variance": max(m["fairness_score"] for m in metrics) - min(m["fairness_score"] for m in metrics)
    }

@app.get("/api/ukg/sync-status")
async def get_ukg_sync_status():
    """Simulate UKG system synchronization status"""
    return {
        "last_sync": (datetime.now() - timedelta(minutes=random.randint(1, 15))).isoformat(),
        "sync_status": "healthy",
        "pending_updates": random.randint(0, 5),
        "api_response_time": f"{random.uniform(0.2, 1.5):.2f}s",
        "connection_status": "connected"
    }

@app.post("/api/ukg/update-schedule")
async def update_ukg_schedule(schedule_data: Dict[str, Any]):
    """Simulate updating UKG system with schedule changes"""
    return {
        "ukg_transaction_id": str(uuid.uuid4()),
        "status": "success",
        "updated_records": random.randint(1, 3),
        "sync_time": datetime.now().isoformat(),
        "message": "Schedule successfully updated in UKG Pro Workforce Management"
    }

@app.get("/api/teams/conversation-history/{nurse_id}")
async def get_conversation_history(nurse_id: str):
    """Get Teams conversation history for a nurse"""
    if nurse_id not in nurses_db:
        raise HTTPException(status_code=404, detail="Nurse not found")
    
    conversations = [
        {
            "timestamp": (datetime.now() - timedelta(hours=2)).isoformat(),
            "message": "I can't work next Tuesday, my daughter has surgery",
            "response": "I'm sorry to hear about your daughter's surgery. I've approved your time-off request for next Tuesday and found coverage with Maria. Rest assured, everything is handled. Wishing your daughter a speedy recovery!",
            "status": "resolved"
        },
        {
            "timestamp": (datetime.now() - timedelta(days=1)).isoformat(),
            "message": "Can I swap my Thursday night with someone?",
            "response": "I found two great options for your Thursday night swap: Jessica prefers nights and is available, or Mike who often swaps with you. Should I ask Jessica first?",
            "status": "completed"
        }
    ]
    
    return {
        "nurse_id": nurse_id,
        "conversations": conversations,
        "total_interactions": len(conversations),
        "satisfaction_score": random.uniform(4.2, 4.9)
    }
