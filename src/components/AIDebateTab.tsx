import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import {
import { ScrollArea } from '@/components/ui/scroll-area'
  Play,
import {
  Trophy,
  ChatsCircle,
  Brain
  Pause,
  Robot,
  Trophy,
import { Au
  Crown,
interfac
  Flask,
  ShieldChevron,
  Robot,
  botI
} from '@phosphor-icons/react'
import { Augmentation } from '@/lib/types'
import { toast } from 'sonner'

interface AIDebateTabProps {
  augmentations: Augmentation[]
}

interface DebateMessage {
    personal
    icon: <Brai
  },
    id: 'biohacke
    role: 'Biohac
    personality: 'E
    icon: <Flas
  },
    id: 'ethici
 

    icon: <Shield
  },
    id: 'trans
    role: 'Tra
    personality: 'V
    icon: <Robot size
  }

  const [messages,
  const [debateTo
  const [selecte
  const [debateRound, 
  c
 

    if (scrollRef.current)
   

    const topics = [
      'Safety vs effectiven
      'Long-term implications of genetic modifications'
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
        
      topics.unshift(`Analysis of current augmentation stack`)
     
    return topics
   

  const generateBotResponse = async (bot: AIBot, topic: string, previousMessages: DebateMessage[], round: number): Promise<string> => {
    const context = previousMessages.length > 0 
      ? previousMessages.slice(-4).map(m => `${m.botName}: ${m.content}`).join('\n\n')
      : 'No previous messages'

    const prompt = spark.llmPrompt`You are ${bot.name}, a ${bot.role}. ${bot.personality}.

Debate Topic: ${topic}

Context - Round ${round + 1} of ${maxRounds}:
    const 

Provide a focused 2-3 sentence response from your expert perspective.`

      tim
      const response = await spark.llm(prompt)
      votes: 0
    } catch (error) {
      return `As a ${bot.role}, I believe this topic requires careful consideration.`
    }
   

  const startDebate = async () => {
    if (!debateTopic) {
      toast.error('Please select a debate topic')
      return


    setIsDebating(true)
    setMessages([])
    toast.success('Vo

    const topic = debateTopic === 'custom' ? customTopic : debateTopic

      if (msg.botId !== 'system') {
      id: 'intro',
        }
      botName: 'Moderator',
        botStats.message
      content: `Topic: "${topic}". ${selectedBots.length} experts will discuss over ${maxRounds} rounds.`,
    return Array.from(stats.entries()).map
      color: 'oklch(0.75 0.15 195)',
      icon: <ChatsCircle size={20} weight="duotone" />,
      votes: 0
    }]
    
    setMessages(newMessages)

    for (let round = 0; round < maxRounds; round++) {
      setDebateRound(round)
      const activeBots = AI_BOTS.filter(bot => selectedBots.includes(bot.id))
      
          </TabsTrigger>
        setThinkingBot(bot.id)
            Leaderboard
        
            <Gear size={18} 
        setTypingBot(bot.id)
        
        const response = await generateBotResponse(bot, topic, newMessages, round)
        await new Promise(resolve => setTimeout(resolve, 1200))
        
        setTypingBot(null)
        
        const newMessage: DebateMessage = {
          id: `${bot.id}-${Date.now()}-${Math.random()}`,
          botId: bot.id,
          botName: bot.name,
                </SelectCont
          content: response,
              {debateTopic === 'custom' && (
          color: bot.color,
                  onChang
          votes: 0
         


        setMessages([...newMessages])
                  <Button
      }
     

                    Start Debate
      id: 'conclusion',
      botId: 'system',
      botName: 'Moderator',
                    <Pau
      content: `Debate concluded. Vote for the best arguments!`,
                )}
      color: 'oklch(0.75 0.15 195)',
                  <Button
      votes: 0
     
    
    newMessages.push(conclusionMessage)
    setMessages([...newMessages])

    setIsDebating(false)
    toast.success('Debate completed!')
  }

  const handleVote = (messageId: string) => {
    if (votedMessages?.includes(messageId)) {
      toast.error('You already voted')
            
    }

    setMessages(prev => prev.map(msg => 
      msg.id === messageId ? { ...msg, votes: msg.votes + 1 } : msg
    ))

    setVotedMessages(current => [...(current || []), messageId])
                        <div classN
  }












































































































































































































































