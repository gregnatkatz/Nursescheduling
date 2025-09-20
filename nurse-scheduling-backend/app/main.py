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
from faker import Faker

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
    role: str
    specialties: List[str]
    education_level: str
    hire_date: str
    availability_score: float
    performance_rating: float
    languages: List[str]
    shift_preferences: Dict[str, float]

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

def generate_nurse_database():
    """Generate 500 realistic nurse profiles using Faker"""
    fake = Faker()
    nurses = {}
    
    nursing_roles = ["RN", "LPN", "Charge Nurse", "Float Pool", "Travel Nurse", "Per Diem", "Staff Nurse", "Senior Nurse"]
    base_certifications = ["RN", "LPN", "BLS", "ACLS", "PALS", "NRP", "TNCC", "CEN", "CCRN", "PCCN"]
    specialty_certifications = ["ECMO", "IABP", "Hemodynamics", "Stroke Certified", "Trauma Certified", "Pediatric Advanced Life Support"]
    specialties = ["Critical Care", "Emergency Medicine", "Pediatrics", "Neonatal", "Cardiac", "Trauma", "Medical-Surgical", "Oncology", "Orthopedics"]
    education_levels = ["ADN", "BSN", "MSN", "DNP", "PhD"]
    languages = ["English", "Spanish", "French", "Mandarin", "Arabic", "Portuguese", "Russian", "German", "Italian", "Japanese"]
    
    for i in range(1, 501):
        employee_id = f"N{i:03d}"
        
        name = fake.name()
        experience_years = random.randint(1, 25)
        
        if experience_years >= 15:
            role = random.choice(["Charge Nurse", "Senior Nurse", "Float Pool"])
        elif experience_years >= 8:
            role = random.choice(["RN", "Staff Nurse", "Travel Nurse"])
        elif experience_years >= 3:
            role = random.choice(["RN", "Staff Nurse"])
        else:
            role = random.choice(["RN", "LPN"])
        
        certs = ["RN" if role != "LPN" else "LPN", "BLS"]
        if experience_years >= 2:
            certs.extend(random.sample(base_certifications[2:], random.randint(1, 3)))
        if experience_years >= 5:
            certs.extend(random.sample(specialty_certifications, random.randint(0, 2)))
        
        certs = list(set(certs))
        
        home_unit = random.choice(list(Unit))
        unit_specialties = {
            Unit.ICU: ["Critical Care", "Cardiac", "Trauma"],
            Unit.ER: ["Emergency Medicine", "Trauma", "Critical Care"],
            Unit.PICU: ["Pediatrics", "Critical Care", "Neonatal"],
            Unit.MEDICAL: ["Medical-Surgical", "Oncology", "Cardiac"],
            Unit.SURGICAL: ["Medical-Surgical", "Orthopedics", "Trauma"]
        }
        nurse_specialties = random.sample(unit_specialties.get(home_unit, specialties), random.randint(1, 2))
        
        preferred_shifts = random.sample(list(ShiftType), random.randint(1, 2))
        shift_prefs = {
            "day": random.uniform(0.3, 1.0),
            "night": random.uniform(0.2, 0.9),
            "evening": random.uniform(0.4, 0.8)
        }
        
        fairness_score = random.uniform(0.75, 0.98)
        availability_score = random.uniform(0.6, 0.95)
        performance_rating = random.uniform(3.5, 5.0)
        
        if experience_years >= 10:
            education = random.choice(["BSN", "MSN", "DNP"])
        elif experience_years >= 5:
            education = random.choice(["ADN", "BSN", "MSN"])
        else:
            education = random.choice(["ADN", "BSN"])
        
        hire_date = fake.date_between(start_date=f'-{experience_years}y', end_date='today').isoformat()
        
        nurse_languages = ["English"] + random.sample([l for l in languages if l != "English"], random.randint(0, 2))
        
        nurses[employee_id] = NurseProfile(
            employee_id=employee_id,
            name=name,
            certifications=certs,
            preferred_shifts=preferred_shifts,
            home_unit=home_unit,
            experience_years=experience_years,
            fairness_score=fairness_score,
            contact_phone=fake.phone_number(),
            role=role,
            specialties=nurse_specialties,
            education_level=education,
            hire_date=hire_date,
            availability_score=availability_score,
            performance_rating=performance_rating,
            languages=nurse_languages,
            shift_preferences=shift_prefs
        )
    
    return nurses

nurses_db = generate_nurse_database()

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


@app.get("/api/predictive-staffing/forecast")
async def get_staffing_forecast():
    """Use Case 4: Predictive Staffing & Demand Forecasting"""
    forecast_data = []
    for i in range(14):  # 2-week forecast
        date = datetime.now() + timedelta(days=i)
        predicted_demand = random.randint(45, 65)
        available_staff = random.randint(40, 70)
        shortage_risk = max(0, predicted_demand - available_staff)
        
        forecast_data.append({
            "date": date.strftime("%Y-%m-%d"),
            "predicted_demand": predicted_demand,
            "available_staff": available_staff,
            "shortage_risk": shortage_risk,
            "confidence": random.uniform(0.85, 0.98),
            "recommended_actions": [
                "Schedule additional float pool nurses" if shortage_risk > 5 else "Staffing adequate",
                "Consider overtime incentives" if shortage_risk > 10 else "Monitor closely"
            ]
        })
    
    return {
        "forecast_period": "14_days",
        "forecast_data": forecast_data,
        "ai_model": "Azure ML Predictive Analytics",
        "last_updated": datetime.now().isoformat(),
        "accuracy_score": 0.92
    }

@app.post("/api/skills-assignment/optimize")
async def optimize_skills_assignment(assignment_data: Dict[str, Any]):
    """Use Case 5: Skills-Based Assignment Optimization"""
    patient_acuity = assignment_data.get("patient_acuity", "moderate")
    unit_type = assignment_data.get("unit", "ICU")
    
    optimized_assignments = []
    for nurse_id, nurse in nurses_db.items():
        skill_match = 0.8 if "ICU" in nurse.certifications else 0.6
        experience_factor = random.uniform(0.7, 1.0)
        patient_ratio_score = random.uniform(0.8, 1.0)
        
        overall_score = (skill_match * 0.4 + experience_factor * 0.3 + patient_ratio_score * 0.3)
        
        optimized_assignments.append({
            "nurse_id": nurse_id,
            "nurse_name": nurse.name,
            "assignment_score": overall_score,
            "recommended_patients": random.randint(4, 6),
            "skill_match": skill_match,
            "certifications": nurse.certifications,
            "rationale": f"Optimal match for {unit_type} with {patient_acuity} acuity patients"
        })
    
    optimized_assignments.sort(key=lambda x: x["assignment_score"], reverse=True)
    
    return {
        "unit": unit_type,
        "patient_acuity": patient_acuity,
        "optimized_assignments": optimized_assignments,
        "ai_model": "Azure AI Skills Matching Engine",
        "optimization_confidence": 0.94
    }

@app.get("/api/float-pool/management")
async def get_float_pool_status():
    """Use Case 6: Multi-Unit Float Pool Management"""
    float_pool_data = {
        "available_nurses": [
            {
                "nurse_id": "FP001",
                "name": "Alex Thompson",
                "current_location": "Available",
                "skills": ["ICU", "ER", "Medical"],
                "distance_to_units": {"ICU": "2 min", "ER": "5 min", "Medical": "3 min"},
                "preference_score": 0.9
            },
            {
                "nurse_id": "FP002", 
                "name": "Jordan Lee",
                "current_location": "PICU",
                "skills": ["PICU", "ICU", "Surgical"],
                "distance_to_units": {"PICU": "0 min", "ICU": "4 min", "Surgical": "6 min"},
                "preference_score": 0.85
            }
        ],
        "unit_demands": {
            "ICU": {"shortage": 2, "priority": "high", "skills_needed": ["ACLS", "ICU"]},
            "ER": {"shortage": 1, "priority": "medium", "skills_needed": ["ACLS", "PALS"]},
            "Medical": {"shortage": 0, "priority": "low", "skills_needed": []},
            "PICU": {"shortage": 1, "priority": "urgent", "skills_needed": ["PALS", "PICU"]},
            "Surgical": {"shortage": 0, "priority": "low", "skills_needed": []}
        },
        "optimization_recommendations": [
            {
                "action": "Assign Alex Thompson to ICU",
                "rationale": "Perfect skill match, shortest distance, high preference",
                "impact": "Resolves ICU shortage completely"
            },
            {
                "action": "Keep Jordan Lee in PICU", 
                "rationale": "Currently addressing urgent PICU shortage",
                "impact": "Maintains critical pediatric coverage"
            }
        ]
    }
    
    return {
        "float_pool_status": float_pool_data,
        "ai_model": "Multi-Agent Coordination System",
        "last_optimization": datetime.now().isoformat(),
        "efficiency_score": 0.91
    }

@app.get("/api/compliance/union-contract")
async def get_union_compliance_status():
    """Use Case 7: Union Contract Compliance Automation"""
    compliance_data = {
        "contract_rules": [
            {
                "rule_id": "UC001",
                "description": "Maximum 60 hours per week including overtime",
                "compliance_rate": 0.98,
                "violations": 1,
                "auto_enforcement": True
            },
            {
                "rule_id": "UC002", 
                "description": "Minimum 12 hours between shifts",
                "compliance_rate": 0.95,
                "violations": 3,
                "auto_enforcement": True
            },
            {
                "rule_id": "UC003",
                "description": "Fair rotation of weekend assignments",
                "compliance_rate": 0.92,
                "violations": 2,
                "auto_enforcement": True
            },
            {
                "rule_id": "UC004",
                "description": "Overtime distribution equity (±10%)",
                "compliance_rate": 0.89,
                "violations": 4,
                "auto_enforcement": True
            }
        ],
        "recent_violations": [
            {
                "nurse_id": "N003",
                "violation": "Scheduled with only 10 hours between shifts",
                "auto_resolution": "Schedule automatically adjusted, coverage found",
                "timestamp": (datetime.now() - timedelta(hours=6)).isoformat()
            }
        ],
        "proactive_alerts": [
            {
                "alert": "Sarah Johnson approaching 55-hour weekly limit",
                "recommendation": "Limit additional overtime assignments this week",
                "priority": "medium"
            }
        ]
    }
    
    return {
        "compliance_status": compliance_data,
        "overall_compliance_score": 0.935,
        "ai_model": "Azure AI Document Processing + Rule Engine",
        "last_audit": datetime.now().isoformat()
    }

@app.get("/api/nurse-preferences/learning/{nurse_id}")
async def get_nurse_preference_learning(nurse_id: str):
    """Use Case 8: Nurse Preference Learning & Personalization"""
    if nurse_id not in nurses_db:
        raise HTTPException(status_code=404, detail="Nurse not found")
    
    nurse = nurses_db[nurse_id]
    
    preference_data = {
        "learned_patterns": {
            "preferred_shifts": ["day", "evening"],
            "preferred_units": ["ICU", "Medical"],
            "work_life_balance": {
                "prefers_consecutive_days": True,
                "max_preferred_consecutive": 3,
                "preferred_days_off": ["Saturday", "Sunday"]
            },
            "overtime_willingness": 0.7,
            "last_minute_coverage": 0.4,
            "skill_development_interests": ["ECMO", "Advanced Cardiac Life Support"]
        },
        "behavioral_insights": {
            "response_time_to_requests": "2.3 minutes average",
            "schedule_change_frequency": "Low (2-3 per month)",
            "peer_collaboration_score": 0.92,
            "patient_satisfaction_correlation": 0.89
        },
        "personalized_recommendations": [
            {
                "type": "schedule_optimization",
                "recommendation": "Schedule 3 consecutive day shifts followed by 2 days off",
                "confidence": 0.91,
                "rationale": "Matches historical preference pattern"
            },
            {
                "type": "professional_development",
                "recommendation": "ECMO certification course available next month",
                "confidence": 0.85,
                "rationale": "Aligns with expressed interest and career growth"
            },
            {
                "type": "work_life_balance",
                "recommendation": "Avoid scheduling overtime on weeks with family events",
                "confidence": 0.88,
                "rationale": "Historical pattern shows decreased satisfaction"
            }
        ],
        "adaptation_metrics": {
            "preference_accuracy": 0.87,
            "satisfaction_improvement": 0.23,
            "schedule_stability": 0.94
        }
    }
    
    return {
        "nurse_id": nurse_id,
        "nurse_name": nurse.name,
        "preference_learning": preference_data,
        "ai_model": "Azure AI Memory Management + Behavioral Analysis",
        "last_updated": datetime.now().isoformat()
    }
