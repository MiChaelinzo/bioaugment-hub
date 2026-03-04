import { useState, useEffect, useRef } from 'react'
import { useKV } from '@github/spark/hooks'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { 
  UsersThree, 
  PaperPlaneTilt, 
  Brain, 
  Flask, 
  ShieldChevron,
  Sparkle,
  Robot,
  ChatsCircle,
  Pause,
  Play,
  ArrowsClockwise,
  ThumbsUp,
  Trophy,
  Crown,
  Gear,
  Lightbulb,
  ChatCenteredDots,
  SpeakerHigh,
  SpeakerSlash,
  SpeakerSimpleHigh,
  Microphone,
  MicrophoneSlash,
  User
} from '@phosphor-icons/react'
import { Augmentation } from '@/lib/types'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { invokeNova } from '@/lib/nova-client'

interface AIDebateModeProps {
  isOpen: boolean
  onClose: () => void
  augmentations: Augmentation[]
}

interface DebateMessage {
  id: string
  botId: string
  botName: string
  botRole: string
  content: string
  timestamp: string
  color: string
  icon: React.ReactNode
  votes: number
}

interface AIBot {
  id: string
  name: string
  role: string
  expertise: string
  personality: string
  color: string
  icon: React.ReactNode
  voiceSettings: {
    pitch: number
    rate: number
    voiceIndex: number
  }
}

const AI_BOTS: AIBot[] = [
  {
    id: 'neuroscientist',
    name: 'Dr. Neural',
    role: 'Neuroscientist',
    expertise: 'Neural interfaces, cognitive enhancement, brain-computer interfaces',
    personality: 'Scientific, data-driven, cautious about safety',
    color: 'oklch(0.75 0.15 195)',
    icon: <Brain size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 0.9,
      rate: 0.95,
      voiceIndex: 0
    }
  },
  {
    id: 'biohacker',
    name: 'Cipher',
    role: 'Biohacker',
    expertise: 'Nootropics, pharmaceutical stacks, self-experimentation',
    personality: 'Experimental, risk-tolerant, optimization-focused',
    color: 'oklch(0.80 0.20 150)',
    icon: <Flask size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 1.15,
      rate: 1.1,
      voiceIndex: 1
    }
  },
  {
    id: 'ethicist',
    name: 'Axiom',
    role: 'Bioethicist',
    expertise: 'Ethics, long-term implications, human enhancement philosophy',
    personality: 'Thoughtful, questions assumptions, considers societal impact',
    color: 'oklch(0.65 0.18 285)',
    icon: <ShieldChevron size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 0.85,
      rate: 0.85,
      voiceIndex: 2
    }
  },
  {
    id: 'clinician',
    name: 'Dr. Vitalis',
    role: 'Clinical Specialist',
    expertise: 'Medical safety, drug interactions, clinical trials',
    personality: 'Pragmatic, evidence-based, patient safety first',
    color: 'oklch(0.70 0.16 340)',
    icon: <Sparkle size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 1.0,
      rate: 1.0,
      voiceIndex: 3
    }
  },
  {
    id: 'transhumanist',
    name: 'Nexus',
    role: 'Transhumanist Philosopher',
    expertise: 'Post-human evolution, radical enhancement, technological singularity',
    personality: 'Visionary, utopian, advocates for aggressive enhancement',
    color: 'oklch(0.85 0.18 280)',
    icon: <Robot size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 1.1,
      rate: 1.05,
      voiceIndex: 4
    }
  },
  {
    id: 'conservative',
    name: 'Dr. Haven',
    role: 'Medical Conservationist',
    expertise: 'Traditional medicine, unintended consequences, precautionary principle',
    personality: 'Skeptical, risk-averse, values human nature preservation',
    color: 'oklch(0.65 0.12 50)',
    icon: <ShieldChevron size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 0.8,
      rate: 0.9,
      voiceIndex: 5
    }
  },
  {
    id: 'cyberneticist',
    name: 'Chrome',
    role: 'Cybernetic Engineer',
    expertise: 'Hardware implants, prosthetics, human-machine integration',
    personality: 'Technical, pragmatic, focuses on implementation details',
    color: 'oklch(0.70 0.15 220)',
    icon: <Gear size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 0.95,
      rate: 1.0,
      voiceIndex: 6
    }
  },
  {
    id: 'psychologist',
    name: 'Dr. Mindwell',
    role: 'Neuropsychologist',
    expertise: 'Mental health impacts, addiction potential, psychological effects',
    personality: 'Empathetic, holistic, concerned with wellbeing',
    color: 'oklch(0.75 0.14 330)',
    icon: <Brain size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 1.05,
      rate: 0.92,
      voiceIndex: 7
    }
  },
  {
    id: 'economist',
    name: 'Profit',
    role: 'Biotech Economist',
    expertise: 'Market dynamics, accessibility, cost-benefit analysis',
    personality: 'Analytical, market-focused, questions affordability and equity',
    color: 'oklch(0.70 0.16 120)',
    icon: <Sparkle size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 0.92,
      rate: 1.08,
      voiceIndex: 8
    }
  },
  {
    id: 'athlete',
    name: 'Olympus',
    role: 'Performance Specialist',
    expertise: 'Athletic enhancement, physical optimization, competitive edge',
    personality: 'Results-driven, competitive, peak performance mindset',
    color: 'oklch(0.72 0.18 25)',
    icon: <Sparkle size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 1.0,
      rate: 1.12,
      voiceIndex: 9
    }
  },
  {
    id: 'military',
    name: 'Commander Stark',
    role: 'Military Strategist',
    expertise: 'Combat augmentations, tactical advantages, soldier enhancement',
    personality: 'Strategic, mission-focused, values operational effectiveness',
    color: 'oklch(0.60 0.15 30)',
    icon: <ShieldChevron size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 0.75,
      rate: 1.0,
      voiceIndex: 10
    }
  },
  {
    id: 'futurist',
    name: 'Chronos',
    role: 'Technology Futurist',
    expertise: 'Emerging technologies, future trends, exponential innovation',
    personality: 'Forward-thinking, optimistic, embraces rapid change',
    color: 'oklch(0.78 0.20 190)',
    icon: <Robot size={20} weight="duotone" />,
    voiceSettings: {
      pitch: 1.08,
      rate: 1.15,
      voiceIndex: 11
    }
  }
]

export function AIDebateMode({ isOpen, onClose, augmentations }: AIDebateModeProps) {
  const [messages, setMessages] = useState<DebateMessage[]>([])
  const [isDebating, setIsDebating] = useState(false)
  const [debateTopic, setDebateTopic] = useState<string>('')
  const [customTopic, setCustomTopic] = useState('')
  const [selectedBots, setSelectedBots] = useState<string[]>(AI_BOTS.map(bot => bot.id))
  const scrollRef = useRef<HTMLDivElement>(null)
  const [debateRound, setDebateRound] = useState(0)
  const maxRounds = 3
  const [votedMessages, setVotedMessages] = useKV<string[]>('debate-voted-messages', [])
  const [activeTab, setActiveTab] = useState('debate')
  const [thinkingBot, setThinkingBot] = useState<string | null>(null)
  const [typingBot, setTypingBot] = useState<string | null>(null)
  const [activeSpeaker, setActiveSpeaker] = useState<string | null>(null)
  const [voiceEnabled, setVoiceEnabled] = useKV<boolean>('debate-voice-enabled', true)
  const [voiceVolume, setVoiceVolume] = useKV<number>('debate-voice-volume', 0.8)
  const [voiceSpeed, setVoiceSpeed] = useKV<number>('debate-voice-speed', 1.0)
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])
  const currentUtterance = useRef<SpeechSynthesisUtterance | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [userInput, setUserInput] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices()
      setAvailableVoices(voices)
    }

    loadVoices()
    
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices
    }

    return () => {
      if (currentUtterance.current) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  useEffect(() => {
    if (!isOpen) {
      stopSpeaking()
      stopListening()
    }
  }, [isOpen])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    
    if (!SpeechRecognition) {
      console.warn('Speech recognition not supported in this browser')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onresult = (event: any) => {
      let interim = ''
      let final = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          final += transcript + ' '
        } else {
          interim += transcript
        }
      }

      if (final) {
        setUserInput(prev => prev + final)
        setInterimTranscript('')
      } else {
        setInterimTranscript(interim)
      }
    }

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error)
      if (event.error === 'no-speech') {
        toast.error('No speech detected. Please try again.')
      } else if (event.error === 'not-allowed') {
        toast.error('Microphone access denied. Please enable microphone permissions.')
      } else {
        toast.error('Speech recognition error. Please try again.')
      }
      setIsListening(false)
    }

    recognition.onend = () => {
      if (isListening) {
        try {
          recognition.start()
        } catch (error) {
          setIsListening(false)
        }
      }
    }

    recognitionRef.current = recognition

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (error) {
          console.error('Error stopping recognition:', error)
        }
      }
    }
  }, [isListening])

  const startListening = () => {
    if (!recognitionRef.current) {
      toast.error('Speech recognition not supported in this browser')
      return
    }

    try {
      setIsListening(true)
      recognitionRef.current.start()
      toast.success('Listening... Speak your contribution to the debate')
    } catch (error) {
      console.error('Error starting recognition:', error)
      setIsListening(false)
      toast.error('Failed to start microphone. Please try again.')
    }
  }

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop()
        setIsListening(false)
        setInterimTranscript('')
        toast.info('Stopped listening')
      } catch (error) {
        console.error('Error stopping recognition:', error)
      }
    }
  }

  const toggleListening = () => {
    if (isListening) {
      stopListening()
    } else {
      startListening()
    }
  }

  const submitUserContribution = async () => {
    if (!userInput.trim()) {
      toast.error('Please type or speak your contribution first')
      return
    }

    if (isDebating) {
      toast.error('Cannot add contributions while debate is in progress')
      return
    }

    const userMessage: DebateMessage = {
      id: `user-${Date.now()}`,
      botId: 'user',
      botName: 'You',
      botRole: 'Participant',
      content: userInput.trim(),
      timestamp: new Date().toISOString(),
      color: 'oklch(0.80 0.20 150)',
      icon: <User size={20} weight="duotone" />,
      votes: 0
    }

    setMessages(prev => [...prev, userMessage])
    setUserInput('')
    stopListening()
    toast.success('Your contribution has been added!')
  }

  const clearUserInput = () => {
    setUserInput('')
    setInterimTranscript('')
    stopListening()
  }

  const speak = (text: string, bot: AIBot) => {
    if (!voiceEnabled || typeof window === 'undefined' || !window.speechSynthesis) {
      return Promise.resolve()
    }

    return new Promise<void>((resolve) => {
      stopSpeaking()

      const utterance = new SpeechSynthesisUtterance(text)
      currentUtterance.current = utterance

      if (availableVoices.length > 0) {
        const voiceIndex = bot.voiceSettings.voiceIndex % availableVoices.length
        utterance.voice = availableVoices[voiceIndex]
      }

      utterance.pitch = bot.voiceSettings.pitch
      utterance.rate = bot.voiceSettings.rate * (voiceSpeed || 1.0)
      utterance.volume = voiceVolume || 0.8

      utterance.onstart = () => {
        setIsSpeaking(true)
        setActiveSpeaker(bot.id)
      }

      utterance.onend = () => {
        setIsSpeaking(false)
        setActiveSpeaker(null)
        currentUtterance.current = null
        resolve()
      }

      utterance.onerror = () => {
        setIsSpeaking(false)
        setActiveSpeaker(null)
        currentUtterance.current = null
        resolve()
      }

      window.speechSynthesis.speak(utterance)
    })
  }

  const stopSpeaking = () => {
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      setActiveSpeaker(null)
      currentUtterance.current = null
    }
  }

  const toggleVoice = () => {
    setVoiceEnabled(!voiceEnabled)
    if (voiceEnabled) {
      stopSpeaking()
      toast.info('Voice synthesis disabled')
    } else {
      toast.success('Voice synthesis enabled')
    }
  }

  const getDebateTopics = () => {
    const topics = [
      'Optimal nootropic stack for cognitive enhancement',
      'Safety vs effectiveness in neural augmentations',
      'Pharmaceutical vs cybernetic enhancement approaches',
      'Long-term implications of genetic modifications',
      'Combat augmentations: necessity vs ethical concerns',
      'Balancing multiple augmentations for synergy'
    ]

    if (augmentations.length > 0) {
      topics.unshift(`Analysis of current augmentation stack`)
    }

    return topics
  }

  const generateBotResponse = async (bot: AIBot, topic: string, previousMessages: DebateMessage[], round: number): Promise<string> => {
    const context = previousMessages.length > 0 
      ? previousMessages.slice(-4).map(m => `${m.botName} (${m.botRole}): ${m.content}`).join('\n\n')
      : 'No previous messages'

    const augmentationContext = augmentations.length > 0
      ? `Current augmentations: ${augmentations.map(a => `${a.name} (${a.type})`).join(', ')}`
      : 'No current augmentations'

    const roundContext = round === 0 
      ? 'Opening statement - present your initial perspective'
      : round === maxRounds - 1
      ? 'Final statement - summarize your position and recommendations'
      : 'Respond to previous points and add new insights'

    const prompt = `You are ${bot.name}, a ${bot.role} with expertise in ${bot.expertise}.
Your personality: ${bot.personality}

Debate Topic: ${topic}

${augmentationContext}

Context - Round ${round + 1} of ${maxRounds} (${roundContext}):
${context}

Provide a focused, insightful response (2-3 sentences) from your expert perspective. ${round > 0 ? 'Reference specific points made by other experts and provide your counterpoints or supporting arguments.' : 'Present your initial position on this topic.'} Be specific and actionable.`

    try {
      const response = await invokeNova(prompt)
      return response
    } catch (error) {
      console.error('Error generating bot response:', error)
      return `As a ${bot.role}, I believe this topic requires careful consideration of multiple factors.`
    }
  }

  const startDebate = async () => {
    if (!debateTopic) {
      toast.error('Please select a debate topic')
      return
    }

    if (selectedBots.length < 2) {
      toast.error('Please select at least 2 AI bots for the debate')
      return
    }

    setIsDebating(true)
    setMessages([])
    setDebateRound(0)

    const topic = debateTopic === 'custom' ? customTopic : debateTopic

    setMessages([{
      id: 'intro',
      botId: 'system',
      botName: 'Debate Moderator',
      botRole: 'System',
      content: `Welcome to the AI Debate Forum. Topic: "${topic}". ${selectedBots.length} experts will discuss this topic over ${maxRounds} rounds.`,
      timestamp: new Date().toISOString(),
      color: 'oklch(0.75 0.15 195)',
      icon: <ChatsCircle size={20} weight="duotone" />,
      votes: 0
    }])

    for (let round = 0; round < maxRounds; round++) {
      setDebateRound(round)
      
      const activeBots = AI_BOTS.filter(bot => selectedBots.includes(bot.id))
      
      for (const bot of activeBots) {
        setThinkingBot(bot.id)
        setActiveSpeaker(bot.id)
        await new Promise(resolve => setTimeout(resolve, 800))
        
        const currentMessages = [...messages]
        
        setThinkingBot(null)
        setTypingBot(bot.id)
        
        const response = await generateBotResponse(bot, topic, currentMessages, round)
        
        await new Promise(resolve => setTimeout(resolve, 1200))
        
        setTypingBot(null)
        
        const newMessage: DebateMessage = {
          id: `${bot.id}-${Date.now()}-${Math.random()}`,
          botId: bot.id,
          botName: bot.name,
          botRole: bot.role,
          content: response,
          timestamp: new Date().toISOString(),
          color: bot.color,
          icon: bot.icon,
          votes: 0
        }

        setMessages(prev => [...prev, newMessage])
        
        if (voiceEnabled) {
          await speak(response, bot)
        } else {
          await new Promise(resolve => setTimeout(resolve, 600))
        }
        
        await new Promise(resolve => setTimeout(resolve, 400))
      }

      if (round < maxRounds - 1) {
        setMessages(prev => [...prev, {
          id: `round-${round}`,
          botId: 'system',
          botName: 'Debate Moderator',
          botRole: 'System',
          content: `Round ${round + 1} complete. Moving to round ${round + 2}...`,
          timestamp: new Date().toISOString(),
          color: 'oklch(0.55 0.05 265)',
          icon: <ArrowsClockwise size={20} weight="duotone" />,
          votes: 0
        }])
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }

    setMessages(prev => [...prev, {
      id: 'conclusion',
      botId: 'system',
      botName: 'Debate Moderator',
      botRole: 'System',
      content: `Debate concluded. All experts have presented their perspectives. Vote for the best arguments and check the leaderboard to see which expert won!`,
      timestamp: new Date().toISOString(),
      color: 'oklch(0.75 0.15 195)',
      icon: <ChatsCircle size={20} weight="duotone" />,
      votes: 0
    }])

    setIsDebating(false)
    toast.success('Debate completed!')
  }

  const stopDebate = () => {
    setIsDebating(false)
    setThinkingBot(null)
    setTypingBot(null)
    stopSpeaking()
    toast.info('Debate stopped')
  }

  const resetDebate = () => {
    setMessages([])
    setDebateRound(0)
    setDebateTopic('')
    setCustomTopic('')
    setActiveTab('debate')
    setThinkingBot(null)
    setTypingBot(null)
    stopSpeaking()
  }

  const toggleBot = (botId: string) => {
    setSelectedBots(prev => 
      prev.includes(botId) 
        ? prev.filter(id => id !== botId)
        : [...prev, botId]
    )
  }

  const handleVote = (messageId: string) => {
    if (votedMessages?.includes(messageId)) {
      toast.error('You already voted for this argument')
      return
    }

    setMessages(prev => prev.map(msg => 
      msg.id === messageId 
        ? { ...msg, votes: msg.votes + 1 }
        : msg
    ))

    setVotedMessages(current => [...(current || []), messageId])
    
    toast.success('Vote recorded!', {
      description: 'Your vote for the best argument has been counted.'
    })
  }

  const hasVoted = (messageId: string) => {
    return votedMessages?.includes(messageId) || false
  }

  const getBotStats = () => {
    const stats = new Map<string, { name: string, role: string, color: string, votes: number, messages: number }>()
    
    messages.forEach(msg => {
      if (msg.botId !== 'system') {
        if (!stats.has(msg.botId)) {
          stats.set(msg.botId, {
            name: msg.botName,
            role: msg.botRole,
            color: msg.color,
            votes: 0,
            messages: 0
          })
        }
        const botStats = stats.get(msg.botId)!
        botStats.votes += msg.votes
        botStats.messages += 1
      }
    })

    return Array.from(stats.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.votes - a.votes)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[98vw] w-[98vw] h-[98vh] bg-card border-primary/30 flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border shrink-0">
          <DialogTitle className="text-3xl flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <UsersThree size={32} weight="duotone" />
            </div>
            <div>
              <div className="text-gradient">AI Debate Forum</div>
              <DialogDescription className="text-sm mt-1">
                Multiple AI experts discuss augmentation strategies
              </DialogDescription>
            </div>
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden min-h-0">
          <div className="px-6 pt-4 shrink-0">
            <TabsList className="bg-secondary/50 border border-border w-full justify-start">
              <TabsTrigger value="debate" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <ChatsCircle size={18} className="mr-2" />
                Debate
              </TabsTrigger>
              <TabsTrigger value="leaderboard" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Trophy size={18} className="mr-2" />
                Leaderboard
              </TabsTrigger>
              <TabsTrigger value="settings" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Gear size={18} className="mr-2" />
                Settings
              </TabsTrigger>
              <div className="ml-auto flex items-center gap-2">
                <Button
                  size="sm"
                  variant={voiceEnabled ? "default" : "outline"}
                  onClick={toggleVoice}
                  className={voiceEnabled ? "bg-primary hover:bg-primary/90" : "border-primary/30"}
                >
                  {voiceEnabled ? (
                    <>
                      <SpeakerHigh size={16} weight="fill" className="mr-1.5" />
                      Voice On
                    </>
                  ) : (
                    <>
                      <SpeakerSlash size={16} weight="fill" className="mr-1.5" />
                      Voice Off
                    </>
                  )}
                </Button>
              </div>
            </TabsList>
          </div>

          <TabsContent value="debate" className="flex-1 flex gap-6 px-6 pb-6 overflow-hidden mt-0 min-h-0">
            <div className="w-96 space-y-4 flex flex-col py-4 shrink-0">
              <Card className="p-4 bg-secondary/30 border-border max-h-[45vh] overflow-y-auto">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2 sticky top-0 bg-secondary/30 pb-2">
                  <Robot size={18} weight="duotone" />
                  AI Experts
                </h3>
                <div className="space-y-2 mb-4">
                  {AI_BOTS.filter(bot => selectedBots.includes(bot.id)).map((bot) => (
                    <motion.div
                      key={bot.id}
                      animate={{
                        scale: activeSpeaker === bot.id ? 1.05 : 1,
                        borderColor: activeSpeaker === bot.id ? bot.color : 'var(--border)',
                      }}
                      transition={{ duration: 0.3 }}
                      className={`p-3 rounded-lg border bg-card relative overflow-hidden ${
                        activeSpeaker === bot.id ? 'glow-effect' : ''
                      }`}
                      style={activeSpeaker === bot.id ? { 
                        borderColor: bot.color,
                        boxShadow: `0 0 20px ${bot.color}40`
                      } : {}}
                    >
                      <div className="flex items-center gap-3 relative z-10">
                        <div className="relative">
                          <Avatar className="h-10 w-10 border-2" style={{ borderColor: bot.color }}>
                            <AvatarFallback 
                              className="font-bold text-sm"
                              style={{ 
                                backgroundColor: `${bot.color}20`,
                                color: bot.color
                              }}
                            >
                              {bot.name.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          {activeSpeaker === bot.id && (
                            <motion.div
                              className="absolute -inset-1 rounded-full border-2"
                              style={{ borderColor: bot.color }}
                              animate={{ 
                                scale: [1, 1.2, 1],
                                opacity: [0.5, 0.8, 0.5]
                              }}
                              transition={{ 
                                duration: 1.5, 
                                repeat: Infinity,
                                ease: "easeInOut"
                              }}
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm text-foreground truncate">
                            {bot.name}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {bot.role}
                          </div>
                        </div>
                        {thinkingBot === bot.id && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex items-center gap-1"
                          >
                            <Lightbulb 
                              size={16} 
                              weight="duotone" 
                              className="animate-pulse"
                              style={{ color: bot.color }}
                            />
                          </motion.div>
                        )}
                        {typingBot === bot.id && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex gap-1"
                          >
                            {[0, 1, 2].map((i) => (
                              <motion.div
                                key={i}
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: bot.color }}
                                animate={{ 
                                  y: [-2, 2, -2],
                                  opacity: [0.5, 1, 0.5]
                                }}
                                transition={{ 
                                  duration: 0.8, 
                                  repeat: Infinity,
                                  delay: i * 0.15
                                }}
                              />
                            ))}
                          </motion.div>
                        )}
                        {activeSpeaker === bot.id && !thinkingBot && !typingBot && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex gap-0.5 items-center"
                          >
                            {[0, 1, 2, 3, 4].map((i) => (
                              <motion.div
                                key={i}
                                className="w-0.5 rounded-full"
                                style={{ backgroundColor: bot.color }}
                                animate={{ 
                                  height: [4, 12, 6, 14, 8, 4],
                                  opacity: [0.5, 1, 0.7, 1, 0.6, 0.5]
                                }}
                                transition={{ 
                                  duration: 1.2, 
                                  repeat: Infinity,
                                  delay: i * 0.1,
                                  ease: "easeInOut"
                                }}
                              />
                            ))}
                          </motion.div>
                        )}
                      </div>
                      {activeSpeaker === bot.id && (
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"
                          animate={{
                            x: ['-100%', '100%']
                          }}
                          transition={{
                            duration: 1.5,
                            repeat: Infinity,
                            ease: "linear"
                          }}
                        />
                      )}
                    </motion.div>
                  ))}
                </div>
              </Card>

              <Card className="p-4 bg-secondary/30 border-border flex-1 overflow-y-auto min-h-0">
                <h3 className="text-sm font-semibold text-foreground mb-3 sticky top-0 bg-secondary/30 pb-2">Debate Topic</h3>
                <Select 
                  value={debateTopic} 
                  onValueChange={setDebateTopic}
                  disabled={isDebating}
                >
                  <SelectTrigger className="bg-background border-input">
                    <SelectValue placeholder="Choose topic..." />
                  </SelectTrigger>
                  <SelectContent>
                    {getDebateTopics().map((topic, idx) => (
                      <SelectItem key={idx} value={topic}>
                        {topic}
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">Custom Topic...</SelectItem>
                  </SelectContent>
                </Select>

                {debateTopic === 'custom' && (
                  <Textarea
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="Enter your custom debate topic..."
                    className="mt-3 bg-background border-input min-h-[80px]"
                    disabled={isDebating}
                  />
                )}

                <div className="mt-4 space-y-2">
                  {!isDebating && messages.length === 0 && (
                    <Button
                      onClick={startDebate}
                      className="w-full bg-primary hover:bg-primary/90 glow-effect"
                      disabled={!debateTopic || (debateTopic === 'custom' && !customTopic)}
                    >
                      <Play size={18} weight="fill" className="mr-2" />
                      Start Debate
                    </Button>
                  )}

                  {isDebating && (
                    <Button
                      onClick={stopDebate}
                      variant="destructive"
                      className="w-full"
                    >
                      <Pause size={18} weight="fill" className="mr-2" />
                      Stop Debate
                    </Button>
                  )}

                  {!isDebating && messages.length > 0 && (
                    <>
                      <Button
                        onClick={startDebate}
                        className="w-full bg-primary hover:bg-primary/90 glow-effect"
                        disabled={!debateTopic || (debateTopic === 'custom' && !customTopic)}
                      >
                        <Play size={18} weight="fill" className="mr-2" />
                        Start New Debate
                      </Button>
                      <Button
                        onClick={resetDebate}
                        variant="outline"
                        className="w-full border-border"
                      >
                        <ArrowsClockwise size={18} weight="bold" className="mr-2" />
                        Reset
                      </Button>
                    </>
                  )}
                </div>

                {isDebating && (
                  <div className="mt-4 p-3 bg-primary/10 rounded-lg border border-primary/30">
                    <div className="text-xs text-muted-foreground mb-1">Debate Progress</div>
                    <div className="text-sm font-semibold text-primary">
                      Round {debateRound + 1} of {maxRounds}
                    </div>
                    <div className="flex gap-1 mt-2">
                      {Array.from({ length: maxRounds }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-1 flex-1 rounded-full ${
                            idx <= debateRound ? 'bg-primary' : 'bg-border'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            </div>

            <Card className="flex-1 bg-secondary/30 border-border flex flex-col overflow-hidden my-4 min-h-0">
              <div className="p-4 border-b border-border shrink-0">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <ChatsCircle size={18} weight="duotone" />
                  Debate Discussion
                  {messages.length > 0 && (
                    <Badge variant="outline" className="ml-auto">
                      {messages.length} messages
                    </Badge>
                  )}
                </h3>
              </div>

              <div className="flex-1 overflow-y-auto min-h-0 p-4" ref={scrollRef}>
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center py-16">
                    <UsersThree size={64} className="text-primary/50 mb-4" weight="duotone" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">No Active Debate</h3>
                    <p className="text-sm text-muted-foreground max-w-md">
                      Select a debate topic and click "Start Debate" to see AI experts discuss augmentation strategies.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <AnimatePresence mode="popLayout">
                      {messages.map((message) => (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 20, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -20, scale: 0.95 }}
                          transition={{ duration: 0.4, ease: "easeOut" }}
                        >
                          <Card 
                            className={`p-4 border ${
                              message.botId === 'system' 
                                ? 'bg-muted/30 border-border' 
                                : message.botId === 'user'
                                ? 'bg-accent/10 border-accent/50'
                                : 'bg-card border-border hover:border-primary/30'
                            } transition-all duration-300 relative overflow-hidden`}
                            style={message.botId !== 'system' && message.botId !== 'user' ? {
                              borderLeftWidth: '3px',
                              borderLeftColor: message.color
                            } : message.botId === 'user' ? {
                              borderLeftWidth: '3px',
                              borderLeftColor: message.color
                            } : {}}
                          >
                            {activeSpeaker === message.botId && (
                              <motion.div
                                className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/10 to-transparent"
                                animate={{
                                  x: ['-100%', '100%']
                                }}
                                transition={{
                                  duration: 2,
                                  repeat: Infinity,
                                  ease: "linear"
                                }}
                              />
                            )}
                            <div className="flex items-start gap-3 relative z-10">
                              <motion.div 
                                className={`p-2 rounded-lg ${
                                  message.botId === 'system' 
                                    ? 'bg-muted text-muted-foreground' 
                                    : 'bg-primary/10'
                                }`}
                                style={message.botId !== 'system' ? { color: message.color } : {}}
                                animate={activeSpeaker === message.botId ? {
                                  scale: [1, 1.1, 1],
                                  rotate: [0, 5, -5, 0]
                                } : {}}
                                transition={{
                                  duration: 2,
                                  repeat: activeSpeaker === message.botId ? Infinity : 0
                                }}
                              >
                                {message.icon}
                              </motion.div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-semibold text-foreground">
                                    {message.botName}
                                  </span>
                                  <Badge 
                                    variant="outline" 
                                    className="text-xs"
                                    style={message.botId !== 'system' ? { 
                                      borderColor: message.color,
                                      color: message.color 
                                    } : {}}
                                  >
                                    {message.botRole}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground ml-auto">
                                    {new Date(message.timestamp).toLocaleTimeString()}
                                  </span>
                                </div>
                                <motion.p 
                                  className="text-sm text-foreground/90 leading-relaxed"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  transition={{ delay: 0.2, duration: 0.4 }}
                                >
                                  {message.content}
                                </motion.p>
                                
                                {message.botId !== 'system' && (
                                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border">
                                    <Button
                                      size="sm"
                                      variant={hasVoted(message.id) ? "default" : "outline"}
                                      onClick={() => handleVote(message.id)}
                                      disabled={hasVoted(message.id) || isDebating}
                                      className={`h-8 ${
                                        hasVoted(message.id) 
                                          ? 'bg-primary hover:bg-primary/90' 
                                          : 'border-primary/30 hover:bg-primary/10 hover:border-primary'
                                      }`}
                                    >
                                      <ThumbsUp 
                                        size={14} 
                                        weight={hasVoted(message.id) ? "fill" : "regular"} 
                                        className="mr-1.5" 
                                      />
                                      {hasVoted(message.id) ? 'Voted' : 'Vote'}
                                    </Button>
                                    {message.votes > 0 && (
                                      <motion.div 
                                        className="flex items-center gap-1.5 text-primary"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ type: "spring", stiffness: 300 }}
                                      >
                                        <ThumbsUp size={14} weight="fill" />
                                        <span className="font-bold font-mono text-sm">
                                          {message.votes}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                          {message.votes === 1 ? 'vote' : 'votes'}
                                        </span>
                                      </motion.div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    
                    {(thinkingBot || typingBot) && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="flex items-center gap-3 p-4 bg-card/50 rounded-lg border border-border"
                      >
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        >
                          {thinkingBot ? (
                            <Lightbulb 
                              size={20} 
                              weight="duotone" 
                              className="text-primary"
                            />
                          ) : (
                            <ChatCenteredDots 
                              size={20} 
                              weight="duotone" 
                              className="text-accent"
                            />
                          )}
                        </motion.div>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-foreground">
                            {AI_BOTS.find(b => b.id === (thinkingBot || typingBot))?.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {thinkingBot ? 'Analyzing arguments...' : 'Crafting response...'}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          {[0, 1, 2].map((i) => (
                            <motion.div
                              key={i}
                              className="w-2 h-2 rounded-full bg-primary"
                              animate={{ 
                                scale: [1, 1.5, 1],
                                opacity: [0.3, 1, 0.3]
                              }}
                              transition={{ 
                                duration: 1, 
                                repeat: Infinity,
                                delay: i * 0.2
                              }}
                            />
                          ))}
                        </div>
                      </motion.div>
                    )}
                    
                    {isDebating && !thinkingBot && !typingBot && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center justify-center gap-2 text-primary py-4"
                      >
                        <Robot size={20} className="animate-pulse" weight="duotone" />
                        <span className="text-sm font-medium">Preparing next round...</span>
                      </motion.div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-border bg-card/50 shrink-0">
                <div className="space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <User size={16} weight="duotone" />
                      Your Contribution
                    </Label>
                    {isListening && (
                      <motion.div
                        className="flex items-center gap-2 text-accent"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      >
                        <Microphone size={16} weight="fill" />
                        <span className="text-xs font-medium">Listening...</span>
                      </motion.div>
                    )}
                  </div>
                  
                  <div className="relative">
                    <Textarea
                      value={userInput + (interimTranscript ? ' ' + interimTranscript : '')}
                      onChange={(e) => setUserInput(e.target.value)}
                      placeholder="Type or speak your contribution to the debate..."
                      className="bg-background border-input min-h-[100px] pr-12"
                      disabled={isDebating}
                    />
                    {interimTranscript && (
                      <div className="absolute bottom-3 left-3 text-xs text-muted-foreground italic">
                        {interimTranscript}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={toggleListening}
                      variant={isListening ? "default" : "outline"}
                      className={`flex-1 ${
                        isListening 
                          ? 'bg-accent hover:bg-accent/90 glow-accent' 
                          : 'border-primary/30 hover:bg-primary/10'
                      }`}
                      disabled={isDebating}
                    >
                      {isListening ? (
                        <>
                          <MicrophoneSlash size={18} weight="fill" className="mr-2" />
                          Stop Recording
                        </>
                      ) : (
                        <>
                          <Microphone size={18} weight="fill" className="mr-2" />
                          Start Recording
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={submitUserContribution}
                      disabled={!userInput.trim() || isDebating}
                      className="bg-primary hover:bg-primary/90 glow-effect"
                    >
                      <PaperPlaneTilt size={18} weight="fill" className="mr-2" />
                      Submit
                    </Button>
                    {userInput && (
                      <Button
                        onClick={clearUserInput}
                        variant="outline"
                        className="border-destructive/30 hover:bg-destructive/10 text-destructive"
                        disabled={isDebating}
                      >
                        Clear
                      </Button>
                    )}
                  </div>

                  {messages.length === 0 && (
                    <div className="p-3 bg-primary/10 rounded-lg border border-primary/30">
                      <p className="text-xs text-muted-foreground">
                        💡 <span className="font-medium text-foreground">Tip:</span> You can contribute to debates by typing or using voice input. Click the microphone button to speak your thoughts!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="leaderboard" className="flex-1 px-6 py-4 overflow-hidden min-h-0">
            <ScrollArea className="h-full">
            <Card className="p-6 bg-secondary/30 border-border">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-semibold text-foreground flex items-center gap-2">
                  <Trophy size={24} weight="duotone" className="text-accent" />
                  Leaderboard
                </h3>
              </div>

              <div className="space-y-3 max-w-3xl">
                {getBotStats().length === 0 ? (
                  <div className="text-center py-16">
                    <Trophy size={64} className="text-muted-foreground/50 mb-4 mx-auto" weight="duotone" />
                    <p className="text-lg text-muted-foreground">No debate data yet</p>
                    <p className="text-sm text-muted-foreground/70 mt-2">Start a debate and vote to see the leaderboard</p>
                  </div>
                ) : (
                  getBotStats().map((bot, index) => (
                    <motion.div
                      key={bot.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="relative"
                    >
                      <motion.div 
                        className={`p-4 rounded-lg border transition-all ${
                          index === 0 
                            ? 'border-accent bg-accent/10 glow-accent' 
                            : 'border-border bg-card'
                        }`}
                        whileHover={{ scale: 1.02 }}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        <div className="flex items-center gap-4">
                          <motion.div 
                            className="flex items-center justify-center w-12 h-12 rounded-full bg-background/50 font-bold text-foreground text-lg"
                            animate={index === 0 ? {
                              scale: [1, 1.1, 1],
                              rotate: [0, 5, -5, 0]
                            } : {}}
                            transition={{
                              duration: 2,
                              repeat: index === 0 ? Infinity : 0
                            }}
                          >
                            {index === 0 ? (
                              <Crown size={24} weight="fill" className="text-accent" />
                            ) : (
                              <span>{index + 1}</span>
                            )}
                          </motion.div>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-lg text-foreground truncate">
                              {bot.name}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {bot.role}
                            </div>
                          </div>
                          <div className="text-right">
                            <motion.div 
                              className="flex items-center gap-2 text-primary"
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ 
                                delay: index * 0.1 + 0.3,
                                type: "spring",
                                stiffness: 200
                              }}
                            >
                              <ThumbsUp size={18} weight="fill" />
                              <span className="font-bold text-2xl font-mono">{bot.votes}</span>
                            </motion.div>
                            <div className="text-sm text-muted-foreground">
                              {bot.messages} arguments
                            </div>
                          </div>
                        </div>
                        {index === 0 && bot.votes > 0 && (
                          <motion.div 
                            className="mt-3 pt-3 border-t border-accent/30"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5 }}
                          >
                            <p className="text-sm text-accent font-medium">
                              🏆 Most Convincing Expert
                            </p>
                          </motion.div>
                        )}
                        {index === 0 && (
                          <motion.div
                            className="absolute inset-0 bg-gradient-to-r from-transparent via-accent/20 to-transparent rounded-lg"
                            animate={{
                              x: ['-100%', '100%']
                            }}
                            transition={{
                              duration: 3,
                              repeat: Infinity,
                              ease: "linear"
                            }}
                          />
                        )}
                      </motion.div>
                    </motion.div>
                  ))
                )}
              </div>

              {!isDebating && messages.length > 0 && getBotStats().length > 0 && (
                <div className="mt-6 p-4 bg-primary/10 rounded-lg border border-primary/30 max-w-3xl">
                  <div className="text-sm text-muted-foreground mb-1">Total Votes Cast</div>
                  <div className="text-3xl font-bold text-primary font-mono">
                    {messages.reduce((sum, msg) => sum + msg.votes, 0)}
                  </div>
                </div>
              )}
            </Card>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="settings" className="flex-1 px-6 py-4 overflow-hidden min-h-0">
            <ScrollArea className="h-full">
            <Card className="p-6 bg-secondary/30 border-border">
              <h3 className="text-2xl font-semibold text-foreground mb-6 flex items-center gap-2">
                <Gear size={24} weight="duotone" />
                Debate Settings
              </h3>

              <div className="space-y-6 max-w-2xl">
                <div>
                  <h4 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                    <Robot size={20} weight="duotone" />
                    Select AI Experts
                  </h4>
                  <p className="text-sm text-muted-foreground mb-4">
                    Choose which AI experts will participate in the debate
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {AI_BOTS.map(bot => (
                      <motion.div
                        key={bot.id}
                        onClick={() => !isDebating && toggleBot(bot.id)}
                        className={`p-4 rounded-lg border cursor-pointer transition-all relative overflow-hidden ${
                          selectedBots.includes(bot.id)
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-card hover:border-primary/50'
                        } ${isDebating ? 'opacity-50 cursor-not-allowed' : ''}`}
                        whileHover={!isDebating ? { scale: 1.03 } : {}}
                        whileTap={!isDebating ? { scale: 0.98 } : {}}
                        animate={selectedBots.includes(bot.id) ? {
                          borderColor: bot.color,
                        } : {}}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        {selectedBots.includes(bot.id) && (
                          <motion.div
                            className="absolute top-2 right-2"
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div 
                              className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                              style={{ 
                                backgroundColor: bot.color,
                                color: 'oklch(0.15 0.02 265)'
                              }}
                            >
                              ✓
                            </div>
                          </motion.div>
                        )}
                        <div className="flex items-center gap-3 mb-2">
                          <motion.div 
                            style={{ color: bot.color }}
                            animate={selectedBots.includes(bot.id) ? {
                              rotate: [0, 10, -10, 0],
                              scale: [1, 1.1, 1]
                            } : {}}
                            transition={{
                              duration: 0.5
                            }}
                          >
                            {bot.icon}
                          </motion.div>
                          <div>
                            <div className="font-semibold text-foreground">{bot.name}</div>
                            <div className="text-xs text-muted-foreground">{bot.role}</div>
                          </div>
                        </div>
                        <p className="text-xs text-foreground/70">{bot.expertise}</p>
                        {selectedBots.includes(bot.id) && (
                          <motion.div
                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"
                            animate={{
                              x: ['-100%', '100%']
                            }}
                            transition={{
                              duration: 2,
                              repeat: Infinity,
                              ease: "linear"
                            }}
                          />
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-lg font-semibold text-foreground mb-3">Debate Info</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <motion.div 
                      className="p-4 bg-secondary/50 rounded-lg border border-border relative overflow-hidden"
                      whileHover={{ scale: 1.05, borderColor: 'oklch(0.75 0.15 195)' }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <div className="text-sm text-muted-foreground mb-1">Selected Experts</div>
                      <motion.div 
                        className="text-2xl font-bold text-primary font-mono"
                        key={selectedBots.length}
                        initial={{ scale: 1.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 200 }}
                      >
                        {selectedBots.length}
                      </motion.div>
                      <motion.div
                        className="absolute inset-0 bg-primary/5 rounded-lg"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: selectedBots.length > 0 ? 1 : 0 }}
                      />
                    </motion.div>
                    <motion.div 
                      className="p-4 bg-secondary/50 rounded-lg border border-border"
                      whileHover={{ scale: 1.05, borderColor: 'oklch(0.80 0.20 150)' }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <div className="text-sm text-muted-foreground mb-1">Debate Rounds</div>
                      <div className="text-2xl font-bold text-primary font-mono">{maxRounds}</div>
                    </motion.div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-border">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <SpeakerSimpleHigh size={20} weight="duotone" className="text-primary" />
                    Voice Synthesis Settings
                  </h4>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <Label htmlFor="voice-toggle" className="text-sm font-medium text-foreground">
                          Enable Voice Synthesis
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          AI experts will speak their arguments aloud during debates
                        </p>
                      </div>
                      <Switch
                        id="voice-toggle"
                        checked={voiceEnabled || false}
                        onCheckedChange={(checked) => {
                          setVoiceEnabled(checked)
                          if (!checked) stopSpeaking()
                          toast.success(checked ? 'Voice synthesis enabled' : 'Voice synthesis disabled')
                        }}
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="volume-slider" className="text-sm font-medium text-foreground">
                          Volume
                        </Label>
                        <span className="text-sm font-mono text-primary">
                          {Math.round((voiceVolume || 0.8) * 100)}%
                        </span>
                      </div>
                      <Slider
                        id="volume-slider"
                        min={0}
                        max={1}
                        step={0.1}
                        value={[voiceVolume || 0.8]}
                        onValueChange={([value]) => setVoiceVolume(value)}
                        disabled={!voiceEnabled}
                        className="w-full"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="speed-slider" className="text-sm font-medium text-foreground">
                          Speech Speed
                        </Label>
                        <span className="text-sm font-mono text-primary">
                          {(voiceSpeed || 1.0).toFixed(1)}x
                        </span>
                      </div>
                      <Slider
                        id="speed-slider"
                        min={0.5}
                        max={2.0}
                        step={0.1}
                        value={[voiceSpeed || 1.0]}
                        onValueChange={([value]) => setVoiceSpeed(value)}
                        disabled={!voiceEnabled}
                        className="w-full"
                      />
                    </div>

                    {availableVoices.length > 0 && (
                      <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
                        <div className="flex items-center gap-2 text-sm">
                          <SpeakerSimpleHigh size={16} weight="duotone" className="text-primary" />
                          <span className="text-foreground font-medium">
                            {availableVoices.length} voices available
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Each AI expert uses a unique voice profile for distinct personality
                        </p>
                      </div>
                    )}

                    {isSpeaking && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 bg-accent/10 rounded-lg border border-accent/30"
                      >
                        <div className="flex items-center gap-3">
                          <motion.div
                            animate={{ 
                              scale: [1, 1.2, 1],
                              rotate: [0, 10, -10, 0]
                            }}
                            transition={{ 
                              duration: 1,
                              repeat: Infinity,
                              ease: "easeInOut"
                            }}
                          >
                            <SpeakerHigh size={20} weight="duotone" className="text-accent" />
                          </motion.div>
                          <div className="flex-1">
                            <div className="text-sm font-medium text-foreground">
                              {AI_BOTS.find(b => b.id === activeSpeaker)?.name} is speaking
                            </div>
                            <div className="flex gap-1 mt-2">
                              {[0, 1, 2, 3, 4].map((i) => (
                                <motion.div
                                  key={i}
                                  className="w-1 bg-accent rounded-full"
                                  animate={{ 
                                    height: [8, 20, 12, 24, 8],
                                    opacity: [0.5, 1, 0.7, 1, 0.5]
                                  }}
                                  transition={{ 
                                    duration: 0.8, 
                                    repeat: Infinity,
                                    delay: i * 0.1,
                                    ease: "easeInOut"
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={stopSpeaking}
                            className="border-accent/30 hover:bg-accent/10"
                          >
                            <Pause size={14} weight="fill" className="mr-1" />
                            Stop
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-border">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Microphone size={20} weight="duotone" className="text-accent" />
                    Speech-to-Text Settings
                  </h4>
                  <div className="space-y-4">
                    <div className="p-4 bg-accent/10 rounded-lg border border-accent/30">
                      <div className="flex items-start gap-3">
                        <Microphone size={20} weight="duotone" className="text-accent mt-0.5" />
                        <div>
                          <h5 className="text-sm font-medium text-foreground mb-1">
                            Voice Input Available
                          </h5>
                          <p className="text-xs text-muted-foreground mb-2">
                            Participate in debates using your voice. Click the microphone button to start recording your contribution.
                          </p>
                          <div className="flex flex-wrap gap-2 mt-3">
                            <Badge variant="outline" className="text-xs border-accent/30 text-accent">
                              Real-time transcription
                            </Badge>
                            <Badge variant="outline" className="text-xs border-accent/30 text-accent">
                              Continuous listening
                            </Badge>
                            <Badge variant="outline" className="text-xs border-accent/30 text-accent">
                              Auto-pause when speaking
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>

                    {typeof window !== 'undefined' && !(window as any).SpeechRecognition && !(window as any).webkitSpeechRecognition && (
                      <div className="p-4 bg-destructive/10 rounded-lg border border-destructive/30">
                        <div className="flex items-start gap-3">
                          <MicrophoneSlash size={20} weight="duotone" className="text-destructive mt-0.5" />
                          <div>
                            <h5 className="text-sm font-medium text-foreground mb-1">
                              Speech Recognition Not Available
                            </h5>
                            <p className="text-xs text-muted-foreground">
                              Your browser doesn't support speech recognition. Please use a modern browser like Chrome, Edge, or Safari to enable voice input.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="p-3 bg-muted/30 rounded-lg border border-border">
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">How to use:</span> Click the microphone button in the debate view, speak clearly, and your words will be transcribed in real-time. Click "Stop Recording" when finished, then "Submit" to add your contribution to the debate.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
