import { useState, useEffect, useRef } from 'react'
import { useKV } from '@github/spark/hooks'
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

interface AIDebateTabProps {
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
    expertise: 'Neural interfaces, cognitive enhancement',
    personality: 'Scientific, data-driven, cautious',
    color: 'oklch(0.75 0.15 195)',
    icon: <Brain size={20} weight="duotone" />,
    voiceSettings: { pitch: 0.9, rate: 0.95, voiceIndex: 0 }
  },
  {
    id: 'biohacker',
    name: 'Cipher',
    role: 'Biohacker',
    expertise: 'Nootropics, self-experimentation',
    personality: 'Experimental, risk-tolerant',
    color: 'oklch(0.80 0.20 150)',
    icon: <Flask size={20} weight="duotone" />,
    voiceSettings: { pitch: 1.15, rate: 1.1, voiceIndex: 1 }
  },
  {
    id: 'ethicist',
    name: 'Axiom',
    role: 'Bioethicist',
    expertise: 'Ethics, long-term implications',
    personality: 'Thoughtful, considers societal impact',
    color: 'oklch(0.65 0.18 285)',
    icon: <ShieldChevron size={20} weight="duotone" />,
    voiceSettings: { pitch: 0.85, rate: 0.85, voiceIndex: 2 }
  },
  {
    id: 'transhumanist',
    name: 'Nexus',
    role: 'Transhumanist',
    expertise: 'Post-human evolution, radical enhancement',
    personality: 'Visionary, advocates for aggressive enhancement',
    color: 'oklch(0.85 0.18 280)',
    icon: <Robot size={20} weight="duotone" />,
    voiceSettings: { pitch: 1.1, rate: 1.05, voiceIndex: 4 }
  }
]

export function AIDebateTab({ augmentations }: AIDebateTabProps) {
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
  const [voiceEnabled, setVoiceEnabled] = useKV<boolean>('debate-voice-enabled', false)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const getDebateTopics = () => {
    const topics = [
      'Optimal nootropic stack for cognitive enhancement',
      'Safety vs effectiveness in neural augmentations',
      'Pharmaceutical vs cybernetic enhancement approaches',
      'Long-term implications of genetic modifications'
    ]
    if (augmentations.length > 0) {
      topics.unshift(`Analysis of current augmentation stack`)
    }
    return topics
  }

  const generateBotResponse = async (bot: AIBot, topic: string, previousMessages: DebateMessage[], round: number): Promise<string> => {
    const context = previousMessages.length > 0 
      ? previousMessages.slice(-4).map(m => `${m.botName}: ${m.content}`).join('\n\n')
      : 'No previous messages'

    const prompt = `You are ${bot.name}, a ${bot.role}. ${bot.personality}.

Debate Topic: ${topic}

Context - Round ${round + 1} of ${maxRounds}:
${context}

Provide a focused 2-3 sentence response from your expert perspective.`

    try {
      const response = await invokeNova(prompt)
      return response
    } catch (error) {
      return `As a ${bot.role}, I believe this topic requires careful consideration.`
    }
  }

  const startDebate = async () => {
    if (!debateTopic) {
      toast.error('Please select a debate topic')
      return
    }

    setIsDebating(true)
    setMessages([])
    setDebateRound(0)

    const topic = debateTopic === 'custom' ? customTopic : debateTopic

    setMessages([{
      id: 'intro',
      botId: 'system',
      botName: 'Moderator',
      botRole: 'System',
      content: `Topic: "${topic}". ${selectedBots.length} experts will discuss over ${maxRounds} rounds.`,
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
        await new Promise(resolve => setTimeout(resolve, 600))
      }
    }

    setMessages(prev => [...prev, {
      id: 'conclusion',
      botId: 'system',
      botName: 'Moderator',
      botRole: 'System',
      content: `Debate concluded. Vote for the best arguments!`,
      timestamp: new Date().toISOString(),
      color: 'oklch(0.75 0.15 195)',
      icon: <ChatsCircle size={20} weight="duotone" />,
      votes: 0
    }])

    setIsDebating(false)
    toast.success('Debate completed!')
  }

  const handleVote = (messageId: string) => {
    if (votedMessages?.includes(messageId)) {
      toast.error('You already voted')
      return
    }

    setMessages(prev => prev.map(msg => 
      msg.id === messageId ? { ...msg, votes: msg.votes + 1 } : msg
    ))

    setVotedMessages(current => [...(current || []), messageId])
    toast.success('Vote recorded!')
  }

  const getBotStats = () => {
    const stats = new Map()
    messages.forEach(msg => {
      if (msg.botId !== 'system') {
        if (!stats.has(msg.botId)) {
          stats.set(msg.botId, { name: msg.botName, role: msg.botRole, color: msg.color, votes: 0, messages: 0 })
        }
        const botStats = stats.get(msg.botId)!
        botStats.votes += msg.votes
        botStats.messages += 1
      }
    })
    return Array.from(stats.entries()).map(([id, data]) => ({ id, ...data })).sort((a, b) => b.votes - a.votes)
  }

  return (
    <div className="h-full flex flex-col bg-card/30 rounded-xl border border-border overflow-hidden">
      <div className="px-6 py-4 border-b border-border">
        <h2 className="text-2xl font-bold text-gradient flex items-center gap-3">
          <UsersThree size={32} weight="duotone" className="text-primary" />
          AI Debate Forum
        </h2>
        <p className="text-sm text-muted-foreground mt-1">Multiple AI experts discuss augmentation strategies</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="mx-6 mt-4 bg-secondary/50 border border-border">
          <TabsTrigger value="debate">
            <ChatsCircle size={18} className="mr-2" />
            Debate
          </TabsTrigger>
          <TabsTrigger value="leaderboard">
            <Trophy size={18} className="mr-2" />
            Leaderboard
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Gear size={18} className="mr-2" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="debate" className="flex-1 flex gap-6 px-6 pb-6 mt-4 overflow-hidden min-h-0">
          <div className="w-80 space-y-4">
            <Card className="p-4 bg-secondary/30 border-border">
              <h3 className="text-sm font-semibold mb-3">Debate Topic</h3>
              <Select value={debateTopic} onValueChange={setDebateTopic} disabled={isDebating}>
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Choose topic..." />
                </SelectTrigger>
                <SelectContent>
                  {getDebateTopics().map((topic, idx) => (
                    <SelectItem key={idx} value={topic}>{topic}</SelectItem>
                  ))}
                  <SelectItem value="custom">Custom Topic...</SelectItem>
                </SelectContent>
              </Select>

              {debateTopic === 'custom' && (
                <Textarea
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="Enter custom topic..."
                  className="mt-3 bg-background"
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
                  <Button onClick={() => setIsDebating(false)} variant="destructive" className="w-full">
                    <Pause size={18} weight="fill" className="mr-2" />
                    Stop
                  </Button>
                )}

                {!isDebating && messages.length > 0 && (
                  <Button
                    onClick={() => { setMessages([]); setDebateRound(0); setDebateTopic(''); }}
                    variant="outline"
                    className="w-full"
                  >
                    <ArrowsClockwise size={18} className="mr-2" />
                    Reset
                  </Button>
                )}
              </div>
            </Card>
          </div>

          <Card className="flex-1 flex flex-col overflow-hidden bg-secondary/30 border-border">
            <div className="p-4 border-b border-border">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <ChatsCircle size={18} weight="duotone" />
                Discussion ({messages.length} messages)
              </h3>
            </div>

            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full">
                  <UsersThree size={64} className="text-primary/50 mb-4" weight="duotone" />
                  <h3 className="text-lg font-semibold mb-2">No Active Debate</h3>
                  <p className="text-sm text-muted-foreground">Select a topic to begin</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((message) => (
                    <Card key={message.id} className="p-4 border-l-4" style={{ borderLeftColor: message.color }}>
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-primary/10" style={{ color: message.color }}>
                          {message.icon}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold">{message.botName}</span>
                            <Badge variant="outline" className="text-xs">{message.botRole}</Badge>
                          </div>
                          <p className="text-sm text-foreground/90">{message.content}</p>
                          
                          {message.botId !== 'system' && (
                            <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border">
                              <Button
                                size="sm"
                                variant={votedMessages?.includes(message.id) ? "default" : "outline"}
                                onClick={() => handleVote(message.id)}
                                disabled={votedMessages?.includes(message.id) || isDebating}
                                className="h-8"
                              >
                                <ThumbsUp size={14} weight={votedMessages?.includes(message.id) ? "fill" : "regular"} className="mr-1.5" />
                                {votedMessages?.includes(message.id) ? 'Voted' : 'Vote'}
                              </Button>
                              {message.votes > 0 && (
                                <div className="flex items-center gap-1.5 text-primary">
                                  <ThumbsUp size={14} weight="fill" />
                                  <span className="font-bold font-mono text-sm">{message.votes}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </Card>
        </TabsContent>

        <TabsContent value="leaderboard" className="flex-1 px-6 pb-6 overflow-auto">
          <Card className="p-6 bg-secondary/30 border-border">
            <h3 className="text-2xl font-semibold mb-6 flex items-center gap-2">
              <Trophy size={24} weight="duotone" className="text-accent" />
              Leaderboard
            </h3>

            <div className="space-y-3">
              {getBotStats().length === 0 ? (
                <div className="text-center py-16">
                  <Trophy size={64} className="text-muted-foreground/50 mb-4 mx-auto" weight="duotone" />
                  <p className="text-lg text-muted-foreground">No debate data yet</p>
                </div>
              ) : (
                getBotStats().map((bot, index) => (
                  <Card key={bot.id} className={`p-4 ${index === 0 ? 'border-accent bg-accent/10' : ''}`}>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-12 h-12 rounded-full bg-background/50 font-bold text-lg">
                        {index === 0 ? <Crown size={24} weight="fill" className="text-accent" /> : index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-lg">{bot.name}</div>
                        <div className="text-sm text-muted-foreground">{bot.role}</div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-2 text-primary">
                          <ThumbsUp size={18} weight="fill" />
                          <span className="font-bold text-2xl font-mono">{bot.votes}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">{bot.messages} arguments</div>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="flex-1 px-6 pb-6 overflow-auto">
          <Card className="p-6 bg-secondary/30 border-border">
            <h3 className="text-2xl font-semibold mb-6 flex items-center gap-2">
              <Gear size={24} weight="duotone" />
              Settings
            </h3>

            <div className="space-y-6 max-w-2xl">
              <div>
                <h4 className="text-lg font-semibold mb-4">Select AI Experts</h4>
                <div className="grid grid-cols-2 gap-3">
                  {AI_BOTS.map(bot => (
                    <Card 
                      key={bot.id}
                      className={`p-4 cursor-pointer ${selectedBots.includes(bot.id) ? 'border-primary bg-primary/10' : ''}`}
                      onClick={() => setSelectedBots(prev => prev.includes(bot.id) ? prev.filter(id => id !== bot.id) : [...prev, bot.id])}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div style={{ color: bot.color }}>{bot.icon}</div>
                        <div>
                          <div className="font-semibold">{bot.name}</div>
                          <div className="text-xs text-muted-foreground">{bot.role}</div>
                        </div>
                      </div>
                      <p className="text-xs text-foreground/70">{bot.expertise}</p>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
