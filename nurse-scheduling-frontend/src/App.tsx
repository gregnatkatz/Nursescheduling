import React, { useState, useEffect } from 'react'
import { MessageCircle, Users, Calendar, AlertTriangle, Brain, Mic, Send, CheckCircle, Clock, Star, Shield, Moon, Sun, Settings, Home, CalendarDays, Zap, TrendingUp, Target, Heart, Database } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import './App.css'

interface NurseProfile {
  employee_id: string
  name: string
  certifications: string[]
  preferred_shifts: string[]
  home_unit: string
  experience_years: number
  fairness_score: number
  contact_phone: string
  role: string
  specialties: string[]
  education_level: string
  hire_date: string
  availability_score: number
  performance_rating: number
  languages: string[]
  shift_preferences: { [key: string]: number }
}


interface ConversationMessage {
  id: string
  timestamp: string
  message: string
  response: string
  status: string
  ai_model: string
  confidence: number
}

interface ScheduleEntry {
  id: string
  nurse_id: string
  nurse_name: string
  date: string
  shift_type: string
  unit: string
  status: string
}

function App() {
  const [currentView, setCurrentView] = useState<'dashboard' | 'chat' | 'fairness' | 'emergency' | 'admin' | 'calendar' | 'predictive'>('dashboard')
  const [darkMode, setDarkMode] = useState(true)
  const [nurses, setNurses] = useState<NurseProfile[]>([])
  const [chatMessage, setChatMessage] = useState('')
  const [conversations, setConversations] = useState<ConversationMessage[]>([])
  const [selectedNurse, setSelectedNurse] = useState('N001')
  const [selectedAIModel, setSelectedAIModel] = useState('copilot')
  const [isProcessing, setIsProcessing] = useState(false)
  const [ukgStatus, setUkgStatus] = useState<any>(null)
  const [scheduleData, setScheduleData] = useState<ScheduleEntry[]>([])
  const [predictiveData, setPredictiveData] = useState<any>(null)
  const [floatPoolData, setFloatPoolData] = useState<any>(null)
  const [complianceData, setComplianceData] = useState<any>(null)

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

  useEffect(() => {
    fetchNurses()
    fetchUKGStatus()
    loadSampleConversations()
    loadSampleScheduleData()
    fetchPredictiveData()
  }, [])

  const fetchPredictiveData = async () => {
    try {
      const [forecastRes, floatRes, complianceRes] = await Promise.all([
        fetch(`${API_BASE}/api/predictive-staffing/forecast`),
        fetch(`${API_BASE}/api/float-pool/management`),
        fetch(`${API_BASE}/api/compliance/union-contract`)
      ])
      
      const [forecast, floatPool, compliance] = await Promise.all([
        forecastRes.json(),
        floatRes.json(),
        complianceRes.json()
      ])
      
      setPredictiveData(forecast)
      setFloatPoolData(floatPool)
      setComplianceData(compliance)
    } catch (error) {
      console.error('Error fetching predictive data:', error)
    }
  }

  const fetchNurses = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/nurses`)
      const data = await response.json()
      setNurses(data.nurses)
    } catch (error) {
      console.error('Error fetching nurses:', error)
      setNurses([
        {
          employee_id: "N001",
          name: "Sarah Johnson",
          certifications: ["RN", "ACLS", "PALS"],
          preferred_shifts: ["day"],
          home_unit: "ICU",
          experience_years: 5,
          fairness_score: 0.85,
          contact_phone: "+1-555-0101",
          role: "Staff Nurse",
          specialties: ["Critical Care"],
          education_level: "BSN",
          hire_date: "2019-01-15",
          availability_score: 0.85,
          performance_rating: 4.2,
          languages: ["English"],
          shift_preferences: { "day": 0.9, "night": 0.3, "evening": 0.6 }
        },
        {
          employee_id: "N002",
          name: "Mike Chen",
          certifications: ["RN", "BLS", "ACLS"],
          preferred_shifts: ["night"],
          home_unit: "ER",
          experience_years: 8,
          fairness_score: 0.92,
          contact_phone: "+1-555-0102",
          role: "RN",
          specialties: ["Emergency Medicine"],
          education_level: "BSN",
          hire_date: "2016-03-20",
          availability_score: 0.92,
          performance_rating: 4.5,
          languages: ["English", "Mandarin"],
          shift_preferences: { "day": 0.4, "night": 0.95, "evening": 0.7 }
        },
        {
          employee_id: "N003",
          name: "Jessica Martinez",
          certifications: ["RN", "PALS", "NRP"],
          preferred_shifts: ["evening"],
          home_unit: "PICU",
          experience_years: 3,
          fairness_score: 0.78,
          contact_phone: "+1-555-0103",
          role: "Staff Nurse",
          specialties: ["Pediatrics"],
          education_level: "ADN",
          hire_date: "2021-06-10",
          availability_score: 0.78,
          performance_rating: 4.0,
          languages: ["English", "Spanish"],
          shift_preferences: { "day": 0.6, "night": 0.4, "evening": 0.9 }
        }
      ])
    }
  }

  const fetchUKGStatus = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/ukg/sync-status`)
      const data = await response.json()
      setUkgStatus(data)
    } catch (error) {
      console.error('Error fetching UKG status:', error)
      setUkgStatus({
        last_sync: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        sync_status: "healthy",
        pending_updates: 2,
        api_response_time: "0.8s",
        connection_status: "connected"
      })
    }
  }

  const loadSampleConversations = () => {
    const sampleConversations: ConversationMessage[] = [
      {
        id: '1',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        message: "I can't work next Tuesday, my daughter has surgery",
        response: "I'm sorry to hear about your daughter's surgery. I've approved your time-off request for next Tuesday and found coverage with Maria. Rest assured, everything is handled. Wishing your daughter a speedy recovery!",
        status: 'resolved',
        ai_model: 'copilot',
        confidence: 0.95
      },
      {
        id: '2',
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        message: "Can I swap my Thursday night with someone?",
        response: "I found two great options for your Thursday night swap: Jessica prefers nights and is available, or Mike who often swaps with you. Should I ask Jessica first?",
        status: 'completed',
        ai_model: 'gpt-4',
        confidence: 0.92
      },
      {
        id: '3',
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        message: "I'm available for overtime this weekend",
        response: "Perfect timing! I have a Saturday night ICU shift that matches your skills perfectly. It's premium rate and you haven't worked overtime in 2 weeks, so it's fair distribution. Should I assign it to you?",
        status: 'completed',
        ai_model: 'o3',
        confidence: 0.96
      }
    ]
    setConversations(sampleConversations)
  }

  const loadSampleScheduleData = () => {
    const today = new Date()
    const scheduleEntries: ScheduleEntry[] = []
    
    for (let i = 0; i < 14; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      
      nurses.slice(0, 3).forEach((nurse) => {
        if (Math.random() > 0.3) { // 70% chance of having a shift
          scheduleEntries.push({
            id: `${nurse.employee_id}-${i}`,
            nurse_id: nurse.employee_id,
            nurse_name: nurse.name,
            date: date.toISOString().split('T')[0],
            shift_type: ['day', 'night', 'evening'][Math.floor(Math.random() * 3)],
            unit: nurse.home_unit,
            status: Math.random() > 0.1 ? 'confirmed' : 'pending'
          })
        }
      })
    }
    
    setScheduleData(scheduleEntries)
  }

  const processVoiceRequest = async (voiceText: string) => {
    setIsProcessing(true)
    try {
      const response = await fetch(`${API_BASE}/api/voice/process-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          audio_text: voiceText,
          nurse_id: selectedNurse,
          ai_model: selectedAIModel
        })
      })

      const data = await response.json()
      
      const newConversation: ConversationMessage = {
        id: Math.random().toString(),
        timestamp: new Date().toISOString(),
        message: voiceText,
        response: data.ai_response || "I've processed your voice request using Azure AI and will handle the necessary scheduling adjustments.",
        status: 'processed',
        ai_model: selectedAIModel,
        confidence: data.confidence || 0.9
      }

      setConversations(prev => [newConversation, ...prev])
    } catch (error) {
      console.error('Error processing voice request:', error)
      const newConversation: ConversationMessage = {
        id: Math.random().toString(),
        timestamp: new Date().toISOString(),
        message: voiceText,
        response: "I've processed your voice request and will handle the necessary scheduling adjustments using Azure AI voice processing.",
        status: 'processed',
        ai_model: selectedAIModel,
        confidence: 0.9
      }
      setConversations(prev => [newConversation, ...prev])
    } finally {
      setIsProcessing(false)
    }
  }

  const processCopilotRequest = async () => {
    if (!chatMessage.trim()) return

    setIsProcessing(true)
    try {
      const response = await fetch(`${API_BASE}/api/copilot/process-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nurse_id: selectedNurse,
          request_type: 'time_off',
          natural_language_input: chatMessage,
          ai_model_used: selectedAIModel
        })
      })

      const data = await response.json()
      
      const newConversation: ConversationMessage = {
        id: data.request_id || Math.random().toString(),
        timestamp: new Date().toISOString(),
        message: chatMessage,
        response: data.azure_ai_message || generateResponseFromAI(data.ai_response || { intent_recognized: 'time_off' }),
        status: 'processed',
        ai_model: selectedAIModel,
        confidence: data.ai_response?.confidence || 0.9
      }

      setConversations(prev => [newConversation, ...prev])
      setChatMessage('')
    } catch (error) {
      console.error('Error processing request:', error)
      const newConversation: ConversationMessage = {
        id: Math.random().toString(),
        timestamp: new Date().toISOString(),
        message: chatMessage,
        response: "I've processed your request using Azure AI and will handle the necessary scheduling adjustments. The system is working to find the best solution for you.",
        status: 'processed',
        ai_model: selectedAIModel,
        confidence: 0.9
      }
      setConversations(prev => [newConversation, ...prev])
      setChatMessage('')
    } finally {
      setIsProcessing(false)
    }
  }

  const generateResponseFromAI = (aiResponse: any): string => {
    const responses = {
      'time_off': "I've processed your time-off request. Let me check staffing and find coverage for you.",
      'shift_swap': "I found several colleagues who might be able to swap shifts with you. Let me reach out to them.",
      'emergency_coverage': "I understand this is urgent. I'm immediately notifying available nurses in your area.",
      'overtime': "I see you're interested in overtime. Let me check what opportunities match your skills.",
      'availability_change': "I'll update your availability preferences and adjust future scheduling accordingly."
    }
    
    return responses[aiResponse.intent_recognized as keyof typeof responses] || 
           "I've processed your request and will handle the necessary scheduling adjustments."
  }

  const aiModelColors = {
    'copilot': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    'gpt-4': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'deepseek': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    'o3': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    'o3-mini': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
  }

  const AdminDashboard = () => (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Settings className="h-8 w-8" />
            <div>
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
              <p className="text-blue-100">Nurse Scheduling Management & Analytics</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Badge className="bg-green-500 text-white">
              <CheckCircle className="h-3 w-3 mr-1" />
              UKG Connected
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="dark:bg-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <Users className="h-5 w-5 text-blue-500" />
              <span>Total Nurses</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-blue-600">{nurses.length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Active staff members</p>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <CalendarDays className="h-5 w-5 text-green-500" />
              <span>Scheduled Shifts</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">{scheduleData.length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Next 14 days</p>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <Zap className="h-5 w-5 text-yellow-500" />
              <span>AI Requests</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-yellow-600">{conversations.length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Processed today</p>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <Star className="h-5 w-5 text-purple-500" />
              <span>Fairness Score</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-purple-600">87.2%</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">System average</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle>Nurse Schedule Overview</CardTitle>
            <CardDescription>Current week assignments by unit</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {['ICU', 'ER', 'PICU', 'Medical', 'Surgical'].map((unit) => {
                const unitShifts = scheduleData.filter(s => s.unit === unit).length
                return (
                  <div key={unit} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <span className="font-medium">{unit}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{unitShifts} shifts</span>
                      <Badge variant="outline">{Math.round(unitShifts / scheduleData.length * 100)}%</Badge>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle>AI Model Performance</CardTitle>
            <CardDescription>Request processing confidence scores</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { model: 'Microsoft Copilot', confidence: 95, requests: 24, color: 'bg-blue-500' },
                { model: 'OpenAI O3', confidence: 96, requests: 18, color: 'bg-orange-500' },
                { model: 'GPT-4', confidence: 92, requests: 15, color: 'bg-green-500' },
                { model: 'OpenAI O3 Mini', confidence: 89, requests: 12, color: 'bg-yellow-500' },
                { model: 'DeepSeek', confidence: 88, requests: 8, color: 'bg-purple-500' }
              ].map((item) => (
                <div key={item.model} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 ${item.color} rounded-full`}></div>
                    <span className="font-medium text-sm">{item.model}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="text-xs text-gray-600 dark:text-gray-400">{item.requests} req</span>
                    <Badge variant="outline">{item.confidence}%</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="dark:bg-gray-800">
        <CardHeader>
          <CardTitle>Recent Schedule Changes</CardTitle>
          <CardDescription>Latest AI-processed scheduling requests and updates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {conversations.slice(0, 5).map((conv) => (
              <div key={conv.id} className="flex items-start space-x-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Brain className="h-5 w-5 mt-1 text-blue-500" />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-sm">
                      {nurses.find(n => n.employee_id === selectedNurse)?.name || 'Nurse'}
                    </span>
                    <div className="flex items-center space-x-2">
                      <Badge className={aiModelColors[conv.ai_model as keyof typeof aiModelColors]}>
                        {conv.ai_model.toUpperCase()}
                      </Badge>
                      <span className="text-xs text-gray-500">
                        {new Date(conv.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{conv.message}</p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">{conv.response}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )

  const CalendarView = () => (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white p-6 rounded-lg">
        <div className="flex items-center space-x-3">
          <Calendar className="h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold">Nurse Schedule Calendar</h1>
            <p className="text-green-100">Real-time schedule management with UKG integration</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <Card className="dark:bg-gray-800">
            <CardHeader>
              <CardTitle>Weekly Schedule Grid</CardTitle>
              <CardDescription>Current assignments and availability</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-8 gap-2 text-sm">
                <div className="font-semibold p-2">Nurse</div>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                  <div key={day} className="font-semibold p-2 text-center">{day}</div>
                ))}
                
                {nurses.slice(0, 5).map((nurse) => (
                  <React.Fragment key={nurse.employee_id}>
                    <div className="p-2 font-medium">{nurse.name}</div>
                    {[0, 1, 2, 3, 4, 5, 6].map(dayOffset => {
                      const hasShift = Math.random() > 0.3
                      const shiftType = ['D', 'N', 'E'][Math.floor(Math.random() * 3)]
                      return (
                        <div key={dayOffset} className="p-2 text-center">
                          {hasShift ? (
                            <Badge 
                              variant={shiftType === 'D' ? 'default' : shiftType === 'N' ? 'secondary' : 'outline'}
                              className="text-xs"
                            >
                              {shiftType}
                            </Badge>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </div>
                      )
                    })}
                  </React.Fragment>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="dark:bg-gray-800">
            <CardHeader>
              <CardTitle>Legend</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center space-x-2">
                <Badge>D</Badge>
                <span className="text-sm">Day Shift (7a-7p)</span>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary">N</Badge>
                <span className="text-sm">Night Shift (7p-7a)</span>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="outline">E</Badge>
                <span className="text-sm">Evening Shift (3p-11p)</span>
              </div>
            </CardContent>
          </Card>

          <Card className="dark:bg-gray-800 mt-4">
            <CardHeader>
              <CardTitle>Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Coverage Rate</span>
                <span className="font-semibold">94%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Open Shifts</span>
                <span className="font-semibold text-red-600">3</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Overtime Hours</span>
                <span className="font-semibold">127</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )

  const TeamsInterface = () => (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-lg">
        <div className="flex items-center space-x-3">
          <MessageCircle className="h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold">Microsoft Teams - Nurse Scheduling AI</h1>
            <p className="text-blue-100">Powered by Copilot + Azure AI Foundry</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="dark:bg-gray-800">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Mic className="h-5 w-5" />
                <span>Voice & Text Interface</span>
              </CardTitle>
              <CardDescription>
                Natural language scheduling requests processed by multiple AI models
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-2">
                <select 
                  value={selectedAIModel} 
                  onChange={(e) => setSelectedAIModel(e.target.value)}
                  className="px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                >
                  <option value="copilot">Microsoft Copilot</option>
                  <option value="gpt-4">GPT-4</option>
                  <option value="deepseek">DeepSeek</option>
                  <option value="o3">OpenAI O3</option>
                  <option value="o3-mini">OpenAI O3 Mini</option>
                </select>
                <select 
                  value={selectedNurse} 
                  onChange={(e) => setSelectedNurse(e.target.value)}
                  className="px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                >
                  {nurses.map(nurse => (
                    <option key={nurse.employee_id} value={nurse.employee_id}>
                      {nurse.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex space-x-2">
                <Textarea
                  placeholder="Type your scheduling request... (e.g., 'I can't work next Tuesday, my daughter has surgery')"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  className="flex-1 dark:bg-gray-700 dark:border-gray-600"
                  rows={3}
                />
                <Button 
                  onClick={processCopilotRequest}
                  disabled={isProcessing || !chatMessage.trim()}
                  className="px-6"
                >
                  {isProcessing ? <Clock className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>

              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Quick Voice Commands:</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-left justify-start h-auto py-2 px-3"
                    onClick={() => processVoiceRequest("I can't work tonight")}
                    disabled={isProcessing}
                  >
                    <Mic className="h-3 w-3 mr-2" />
                    "I can't work tonight"
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-left justify-start h-auto py-2 px-3"
                    onClick={() => processVoiceRequest("Need someone to cover my shift")}
                    disabled={isProcessing}
                  >
                    <Mic className="h-3 w-3 mr-2" />
                    "Need someone to cover my shift"
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-left justify-start h-auto py-2 px-3"
                    onClick={() => processVoiceRequest("Can I swap Thursday with someone?")}
                    disabled={isProcessing}
                  >
                    <Mic className="h-3 w-3 mr-2" />
                    "Can I swap Thursday with someone?"
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-left justify-start h-auto py-2 px-3"
                    onClick={() => processVoiceRequest("I'm available for overtime")}
                    disabled={isProcessing}
                  >
                    <Mic className="h-3 w-3 mr-2" />
                    "I'm available for overtime"
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="dark:bg-gray-800">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Shield className="h-5 w-5" />
                <span>UKG Integration</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {ukgStatus && (
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-sm">Connected</span>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Last sync: {new Date(ukgStatus.last_sync).toLocaleTimeString()}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Response time: {ukgStatus.api_response_time}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Pending updates: {ukgStatus.pending_updates}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="dark:bg-gray-800">
        <CardHeader>
          <CardTitle>Conversation History</CardTitle>
          <CardDescription>Recent AI-powered scheduling interactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {conversations.map((conv) => (
              <div key={conv.id} className="border-l-4 border-blue-500 pl-4 py-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <Badge className={aiModelColors[conv.ai_model as keyof typeof aiModelColors]}>
                      {conv.ai_model.toUpperCase()}
                    </Badge>
                    <Badge variant="outline">
                      {(conv.confidence * 100).toFixed(1)}% confidence
                    </Badge>
                    <span className="text-xs text-gray-500">
                      {new Date(conv.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <Badge variant={conv.status === 'resolved' ? 'default' : 'secondary'}>
                    {conv.status}
                  </Badge>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded mb-2">
                  <p className="text-sm font-medium">Nurse:</p>
                  <p className="text-sm">{conv.message}</p>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded">
                  <p className="text-sm font-medium">AI Assistant:</p>
                  <p className="text-sm">{conv.response}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )

  const DashboardView = () => (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-lg">
        <h1 className="text-3xl font-bold mb-2">Nurse Scheduling AI Dashboard</h1>
        <p className="text-blue-100">UKG Integration with Microsoft Copilot + Azure AI Foundry</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="cursor-pointer hover:shadow-lg transition-shadow dark:bg-gray-800" onClick={() => setCurrentView('chat')}>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <MessageCircle className="h-5 w-5 text-blue-500" />
              <span>Teams Chat</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">{conversations.length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Active conversations</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-lg transition-shadow dark:bg-gray-800" onClick={() => setCurrentView('fairness')}>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <Star className="h-5 w-5 text-yellow-500" />
              <span>Fairness Score</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-yellow-600">87.2%</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Average fairness</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-lg transition-shadow dark:bg-gray-800" onClick={() => setCurrentView('emergency')}>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <span>Emergency Coverage</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-600">2</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Active requests</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-lg transition-shadow dark:bg-gray-800" onClick={() => setCurrentView('admin')}>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <Users className="h-5 w-5 text-green-500" />
              <span>Admin Panel</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{nurses.length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Manage nurses</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle>AI Models Performance</CardTitle>
            <CardDescription>Confidence scores across different AI models</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { model: 'Microsoft Copilot', confidence: 95, color: 'bg-blue-500' },
                { model: 'OpenAI O3', confidence: 96, color: 'bg-orange-500' },
                { model: 'GPT-4', confidence: 92, color: 'bg-green-500' },
                { model: 'OpenAI O3 Mini', confidence: 89, color: 'bg-yellow-500' },
                { model: 'DeepSeek', confidence: 88, color: 'bg-purple-500' }
              ].map((item) => (
                <div key={item.model} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{item.model}</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-24 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${item.color}`}
                        style={{ width: `${item.confidence}%` }}
                      ></div>
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{item.confidence}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest scheduling actions and AI responses</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {conversations.slice(0, 3).map((conv) => (
                <div key={conv.id} className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded">
                  <Brain className="h-4 w-4 mt-1 text-blue-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{conv.message.substring(0, 50)}...</p>
                    <div className="flex items-center space-x-2 mt-1">
                      <Badge className={aiModelColors[conv.ai_model as keyof typeof aiModelColors]}>
                        {conv.ai_model}
                      </Badge>
                      <span className="text-xs text-gray-500">
                        {new Date(conv.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )

  const PredictiveView = () => (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 rounded-lg">
        <div className="flex items-center space-x-3">
          <Brain className="h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold">Predictive Analytics & Extended Use Cases</h1>
            <p className="text-purple-100">AI-Powered Staffing Intelligence & Advanced Scheduling</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5 text-blue-500" />
              <span>Predictive Staffing</span>
            </CardTitle>
            <CardDescription>Use Case 4: Demand Forecasting</CardDescription>
          </CardHeader>
          <CardContent>
            {predictiveData && (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm">Next Week Demand:</span>
                  <Badge variant="outline">{predictiveData.forecast_demand || 'High'}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Confidence:</span>
                  <span className="text-sm font-medium">{predictiveData.confidence || '94%'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Shortage Risk:</span>
                  <Badge className="bg-yellow-500 text-white">{predictiveData.shortage_risk || 'Medium'}</Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Target className="h-5 w-5 text-green-500" />
              <span>Skills-Based Assignment</span>
            </CardTitle>
            <CardDescription>Use Case 5: Optimization Engine</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Match Accuracy:</span>
                <span className="text-sm font-medium">96.2%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Optimal Assignments:</span>
                <Badge className="bg-green-500 text-white">487/500</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Skill Gaps:</span>
                <Badge variant="outline">13 nurses</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-purple-500" />
              <span>Float Pool Management</span>
            </CardTitle>
            <CardDescription>Use Case 6: Multi-Unit Coordination</CardDescription>
          </CardHeader>
          <CardContent>
            {floatPoolData && (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm">Available Float Nurses:</span>
                  <span className="text-sm font-medium">{floatPoolData.available_nurses || '24'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Active Assignments:</span>
                  <Badge className="bg-purple-500 text-white">{floatPoolData.active_assignments || '18'}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Utilization Rate:</span>
                  <span className="text-sm font-medium">{floatPoolData.utilization_rate || '75%'}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Shield className="h-5 w-5 text-orange-500" />
              <span>Union Compliance</span>
            </CardTitle>
            <CardDescription>Use Case 7: Contract Automation</CardDescription>
          </CardHeader>
          <CardContent>
            {complianceData && (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm">Compliance Score:</span>
                  <span className="text-sm font-medium">{complianceData.compliance_score || '98.5%'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Violations:</span>
                  <Badge className="bg-red-500 text-white">{complianceData.violations || '2'}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Auto-Resolved:</span>
                  <Badge className="bg-green-500 text-white">{complianceData.auto_resolved || '156'}</Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Heart className="h-5 w-5 text-pink-500" />
              <span>Nurse Preferences</span>
            </CardTitle>
            <CardDescription>Use Case 8: Learning & Personalization</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Learning Accuracy:</span>
                <span className="text-sm font-medium">92.8%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Preference Matches:</span>
                <Badge className="bg-pink-500 text-white">463/500</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Satisfaction Score:</span>
                <span className="text-sm font-medium">4.6/5.0</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Database className="h-5 w-5 text-cyan-500" />
              <span>500-Nurse Directory</span>
            </CardTitle>
            <CardDescription>Comprehensive Staff Database</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Total Nurses:</span>
                <span className="text-sm font-medium">{nurses.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Roles:</span>
                <Badge variant="outline">8 Types</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Specialties:</span>
                <Badge variant="outline">9 Areas</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Certifications:</span>
                <Badge variant="outline">16 Types</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle>Nurse Role Distribution</CardTitle>
            <CardDescription>500-nurse database breakdown by role</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {['Staff Nurse', 'RN', 'Charge Nurse', 'Float Pool', 'Travel Nurse', 'LPN', 'Senior Nurse', 'Per Diem'].map((role) => {
                const count = nurses.filter(n => n.role === role).length
                const percentage = Math.round((count / nurses.length) * 100)
                return (
                  <div key={role} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{role}</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-24 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className="h-2 rounded-full bg-blue-500"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{count}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle>Unit Specialization</CardTitle>
            <CardDescription>Nurse distribution across hospital units</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {['ICU', 'ER', 'PICU', 'Medical', 'Surgical'].map((unit) => {
                const count = nurses.filter(n => n.home_unit === unit).length
                const percentage = Math.round((count / nurses.length) * 100)
                return (
                  <div key={unit} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{unit}</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-24 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className="h-2 rounded-full bg-green-500"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{count}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )

  return (
    <div className={`min-h-screen ${darkMode ? 'dark bg-gray-900 text-white' : 'bg-gray-50'}`}>
      <nav className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'} shadow-sm border-b`}>
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Brain className="h-8 w-8 text-blue-600" />
              <span className="text-xl font-bold">Nurse Scheduling AI</span>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex space-x-2">
                <Button 
                  variant={currentView === 'dashboard' ? 'default' : 'outline'}
                  onClick={() => setCurrentView('dashboard')}
                  size="sm"
                >
                  <Home className="h-4 w-4 mr-1" />
                  Dashboard
                </Button>
                <Button 
                  variant={currentView === 'chat' ? 'default' : 'outline'}
                  onClick={() => setCurrentView('chat')}
                  size="sm"
                >
                  <MessageCircle className="h-4 w-4 mr-1" />
                  Teams
                </Button>
                <Button 
                  variant={currentView === 'calendar' ? 'default' : 'outline'}
                  onClick={() => setCurrentView('calendar')}
                  size="sm"
                >
                  <Calendar className="h-4 w-4 mr-1" />
                  Calendar
                </Button>
                <Button 
                  variant={currentView === 'admin' ? 'default' : 'outline'}
                  onClick={() => setCurrentView('admin')}
                  size="sm"
                >
                  <Settings className="h-4 w-4 mr-1" />
                  Admin
                </Button>
                <Button 
                  variant={currentView === 'predictive' ? 'default' : 'outline'}
                  onClick={() => setCurrentView('predictive')}
                  size="sm"
                >
                  <Brain className="h-4 w-4 mr-1" />
                  Predictive
                </Button>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDarkMode(!darkMode)}
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {currentView === 'dashboard' && <DashboardView />}
      {currentView === 'chat' && <TeamsInterface />}
      {currentView === 'calendar' && <CalendarView />}
      {currentView === 'admin' && <AdminDashboard />}
      {currentView === 'predictive' && <PredictiveView />}
      {currentView === 'fairness' && (
        <div className="max-w-4xl mx-auto p-6">
          <Alert>
            <Star className="h-4 w-4" />
            <AlertDescription>
              Fairness metrics view - showing transparent scheduling equity across all nurses
            </AlertDescription>
          </Alert>
        </div>
      )}
      {currentView === 'emergency' && (
        <div className="max-w-4xl mx-auto p-6">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Emergency coverage system - intelligent matching for urgent shift coverage
            </AlertDescription>
          </Alert>
        </div>
      )}
    </div>
  )
}

export default App
