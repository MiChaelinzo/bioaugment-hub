import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useKV } from '@github/spark/hooks'
import {
  Play,
  Pause,
  Trophy,
  ChatsCircle,
  Brain,
  Flask,
  ShieldChevron,
  Robot,
  Gear
} from '@phosphor-icons/react'
import { Augmentation } from '@/lib/types'
import { toast } from 'sonner'

declare const spark: {
  llmPrompt: (strings: TemplateStringsArray, ...values: any[]) => string
  llm: (prompt: string, model?: string, jsonMode?: boolean) => Promise<string>
}

interface AIDebateTabProps {
  augmentations: Augmentation[]
}

interface DebateMessage {
  id: string
  botId: string
  botName: string
  content: string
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
  voiceSettings: { pitch: number; rate: number; voiceIndex: number }
}

const AI_BOTS: AIBot[] = [
  {
    id: 'scientist',
    name: 'Atlas',
    role: 'Neuroscientist',
    expertise: 'Neural augmentation, cognitive enhancement',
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

    const prompt = spark.llmPrompt`You are ${bot.name}, a ${bot.role}. ${bot.personality}.

Debate Topic: ${topic}

Context - Round ${round + 1} of ${maxRounds}:
${context}

Provide a focused 2-3 sentence response from your expert perspective.`

    try {
      const response = await spark.llm(prompt)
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
    toast.success('Debate starting...')

    const topic = debateTopic === 'custom' ? customTopic : debateTopic

    const newMessages: DebateMessage[] = [{
      id: 'intro',
      botId: 'system',
      botName: 'Moderator',
      content: `Topic: "${topic}". ${selectedBots.length} experts will discuss over ${maxRounds} rounds.`,
      color: 'oklch(0.75 0.15 195)',
      icon: <ChatsCircle size={20} weight="duotone" />,
      votes: 0
    }]
    
    setMessages(newMessages)

    for (let round = 0; round < maxRounds; round++) {
      setDebateRound(round)
      const activeBots = AI_BOTS.filter(bot => selectedBots.includes(bot.id))
      
      for (const bot of activeBots) {
        setThinkingBot(bot.id)
        await new Promise(resolve => setTimeout(resolve, 800))
        
        setThinkingBot(null)
        setTypingBot(bot.id)
        
        const response = await generateBotResponse(bot, topic, newMessages, round)
        await new Promise(resolve => setTimeout(resolve, 1200))
        
        setTypingBot(null)
        
        const newMessage: DebateMessage = {
          id: `${bot.id}-${Date.now()}-${Math.random()}`,
          botId: bot.id,
          botName: bot.name,
          content: response,
          color: bot.color,
          icon: bot.icon,
          votes: 0
        }

        newMessages.push(newMessage)
        setMessages([...newMessages])
      }
    }

    const conclusionMessage: DebateMessage = {
      id: 'conclusion',
      botId: 'system',
      botName: 'Moderator',
      content: `Debate concluded. Vote for the best arguments!`,
      color: 'oklch(0.75 0.15 195)',
      icon: <ChatsCircle size={20} weight="duotone" />,
      votes: 0
    }
    
    newMessages.push(conclusionMessage)
    setMessages([...newMessages])

    setIsDebating(false)
    toast.success('Debate completed!')
  }

  const handleVote = (messageId: string) => {
    if (votedMessages?.includes(messageId)) {
      toast.error('You already voted for this message')
      return
    }

    setMessages(prev => prev.map(msg => 
      msg.id === messageId ? { ...msg, votes: msg.votes + 1 } : msg
    ))

    setVotedMessages(current => [...(current || []), messageId])
    toast.success('Vote recorded!')
  }

  const getBotStats = () => {
    const stats = new Map<string, { bot: AIBot; messages: number; votes: number }>()
    
    messages.forEach(msg => {
      if (msg.botId !== 'system') {
        const bot = AI_BOTS.find(b => b.id === msg.botId)
        if (bot) {
          const current = stats.get(msg.botId) || { bot, messages: 0, votes: 0 }
          stats.set(msg.botId, {
            bot,
            messages: current.messages + 1,
            votes: current.votes + msg.votes
          })
        }
      }
    })
    
    return Array.from(stats.entries()).map(([id, data]) => ({
      botId: id,
      ...data
    })).sort((a, b) => b.votes - a.votes)
  }

  const botStats = getBotStats()

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-card border border-border">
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
        </TabsList>

        <TabsContent value="debate" className="space-y-4">
          <Card className="p-6 bg-card border-primary/30">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-foreground mb-2 block">Select Debate Topic</label>
                <Select value={debateTopic} onValueChange={setDebateTopic}>
                  <SelectTrigger className="bg-background border-input">
                    <SelectValue placeholder="Choose a topic..." />
                  </SelectTrigger>
                  <SelectContent>
                    {getDebateTopics().map((topic, i) => (
                      <SelectItem key={i} value={topic}>{topic}</SelectItem>
                    ))}
                    <SelectItem value="custom">Custom Topic</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {debateTopic === 'custom' && (
                <div>
                  <label className="text-sm font-semibold text-foreground mb-2 block">Custom Topic</label>
                  <Textarea
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="Enter your debate topic..."
                    className="bg-background border-input"
                  />
                </div>
              )}

              <div className="flex gap-2">
                {!isDebating ? (
                  <Button
                    onClick={startDebate}
                    disabled={!debateTopic || (debateTopic === 'custom' && !customTopic.trim())}
                    className="flex-1 bg-primary hover:bg-primary/90 glow-effect"
                  >
                    <Play size={18} weight="fill" className="mr-2" />
                    Start Debate
                  </Button>
                ) : (
                  <Button disabled className="flex-1 bg-muted text-muted-foreground">
                    <Pause size={18} weight="fill" className="mr-2" />
                    Debating... (Round {debateRound + 1}/{maxRounds})
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-card border-primary/30">
            <ScrollArea className="h-[500px] pr-4" ref={scrollRef}>
              <div className="space-y-4">
                {messages.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground">
                    <ChatsCircle size={64} className="mx-auto mb-4 opacity-50" weight="duotone" />
                    <p>Select a topic and start the debate</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-4 rounded-lg border border-border bg-card/50 hover:border-primary/30 transition-all"
                      style={{ borderLeftColor: msg.color, borderLeftWidth: '4px' }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div style={{ color: msg.color }}>
                            {msg.icon}
                          </div>
                          <span className="font-semibold text-foreground">{msg.botName}</span>
                          {thinkingBot === msg.botId && (
                            <span className="text-xs text-muted-foreground animate-pulse">thinking...</span>
                          )}
                          {typingBot === msg.botId && (
                            <span className="text-xs text-muted-foreground animate-pulse">typing...</span>
                          )}
                        </div>
                        {msg.botId !== 'system' && !isDebating && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleVote(msg.id)}
                            disabled={votedMessages?.includes(msg.id)}
                            className="border-primary/30 hover:bg-primary/10"
                          >
                            <Trophy size={14} className="mr-1" weight={votedMessages?.includes(msg.id) ? 'fill' : 'regular'} />
                            {msg.votes}
                          </Button>
                        )}
                      </div>
                      <p className="text-foreground/80 text-sm">{msg.content}</p>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </Card>
        </TabsContent>

        <TabsContent value="leaderboard" className="space-y-4">
          <Card className="p-6 bg-card border-primary/30">
            <h3 className="text-xl font-bold text-foreground mb-4">Debate Leaderboard</h3>
            {botStats.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Trophy size={64} className="mx-auto mb-4 opacity-50" weight="duotone" />
                <p>No debate results yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {botStats.map((stat, index) => (
                  <div
                    key={stat.botId}
                    className="p-4 rounded-lg border border-border bg-card/50 flex items-center gap-4"
                    style={{ borderLeftColor: stat.bot.color, borderLeftWidth: '4px' }}
                  >
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                      {index + 1}
                    </div>
                    <div style={{ color: stat.bot.color }}>
                      {stat.bot.icon}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-foreground">{stat.bot.name}</div>
                      <div className="text-sm text-muted-foreground">{stat.bot.role}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-primary font-mono">{stat.votes} votes</div>
                      <div className="text-xs text-muted-foreground">{stat.messages} messages</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card className="p-6 bg-card border-primary/30">
            <h3 className="text-xl font-bold text-foreground mb-4">Debate Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-foreground mb-3 block">Select AI Participants</label>
                <div className="space-y-2">
                  {AI_BOTS.map(bot => (
                    <div key={bot.id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card/50">
                      <input
                        type="checkbox"
                        id={bot.id}
                        checked={selectedBots.includes(bot.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedBots([...selectedBots, bot.id])
                          } else {
                            setSelectedBots(selectedBots.filter(id => id !== bot.id))
                          }
                        }}
                        className="w-4 h-4"
                      />
                      <label htmlFor={bot.id} className="flex items-center gap-3 flex-1 cursor-pointer">
                        <div style={{ color: bot.color }}>
                          {bot.icon}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{bot.name}</div>
                          <div className="text-sm text-muted-foreground">{bot.role} - {bot.expertise}</div>
                        </div>
                      </label>
                    </div>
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










































































































































































































































