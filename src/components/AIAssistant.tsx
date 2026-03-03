import { useState, useEffect, useRef } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sparkle, PaperPlaneRight, Brain, Flask, Clock, Lightning } from '@phosphor-icons/react'
import { ChatMessage, Augmentation } from '@/lib/types'
import { invokeNova } from '@/lib/nova-client'
import { motion, AnimatePresence } from 'framer-motion'

interface AIAssistantProps {
  onClose?: () => void
  augmentations?: Augmentation[]
}

const SUGGESTION_PROMPTS = [
  {
    icon: Brain,
    label: 'Analyze my stack',
    prompt: 'Analyze my current nootropic stack and provide optimization recommendations with specific timing suggestions.',
  },
  {
    icon: Flask,
    label: 'Check interactions',
    prompt: 'Check for interactions and synergies between my current compounds and suggest optimal combinations.',
  },
  {
    icon: Clock,
    label: 'Timing strategy',
    prompt: 'Create a detailed timing strategy for my augmentations considering half-lives and compound interactions.',
  },
  {
    icon: Lightning,
    label: 'Boost effectiveness',
    prompt: 'What can I do to boost the effectiveness of my current augmentation protocol?',
  },
]

export function AIAssistant({ onClose, augmentations = [] }: AIAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Welcome to BioAugment AI! I\'m your transhumanist enhancement assistant powered by Amazon Nova AI. I can help you analyze augmentations, optimize nootropic stacks, track progress, create protocols, and answer questions about human enhancement. How can I assist your journey toward transcendence?',
      timestamp: new Date().toISOString(),
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(true)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async (messageText: string) => {
    if (!messageText.trim() || isLoading) return

    setShowSuggestions(false)

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date().toISOString(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const augmentationsContext = augmentations.length > 0
        ? `\n\nThe user currently has the following augmentations:\n${augmentations.map(aug => 
            `- ${aug.name} (${aug.type}): ${aug.description}. Current effectiveness: ${aug.effectiveness}%. Status: ${aug.status}.${aug.notes ? ` Latest notes: ${aug.notes}` : ''}${aug.compounds ? `\n  Compounds: ${aug.compounds.map(c => `${c.name} ${c.dosage}${c.unit}${c.halfLife ? ` (half-life: ${c.halfLife})` : ''}`).join(', ')}` : ''}`
          ).join('\n')}`
        : '\n\nThe user has not added any augmentations yet.'

      const promptText = `You are an expert transhumanist and bio-augmentation advisor powered by Amazon Nova AI with deep knowledge of nootropics, cognitive enhancement, biohacking, and human performance optimization. 

The user has asked: ${messageText}${augmentationsContext}

Provide a detailed, scientifically-grounded response about human enhancement, augmentation technologies, or transhumanism. When relevant, reference their current augmentations and provide personalized, actionable insights. 

For nootropic stack questions (especially important):
- Analyze their current compounds and dosages in detail
- Suggest evidence-based optimizations for synergy and effectiveness
- Consider synergies and contraindications between compounds
- Recommend optimal timing adjustments (morning, afternoon, evening, with/without food)
- Note potential side effects to monitor
- Suggest complementary lifestyle factors (sleep, exercise, diet)
- Provide specific dosage recommendations when appropriate
- Explain the mechanisms of action

Be informative, cite potential benefits and risks, and maintain an optimistic yet realistic tone about the future of human enhancement. Keep your response concise but comprehensive (2-4 paragraphs).`

      const response = await invokeNova(promptText)

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date().toISOString(),
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'I apologize, but I\'m having trouble connecting to my neural network right now. Please try again in a moment.',
        timestamp: new Date().toISOString(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSend = () => {
    handleSendMessage(input)
  }

  const handleSuggestionClick = (prompt: string) => {
    handleSendMessage(prompt)
  }

  return (
    <Card className="flex flex-col h-full bg-card border-primary/30">
      <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10 text-primary pulse-glow">
            <Sparkle size={24} weight="duotone" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">AI Assistant</h3>
            <p className="text-xs text-muted-foreground">Powered by Amazon Nova AI</p>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4 pb-4">
          <AnimatePresence>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg p-3 ${
                    message.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground border border-border'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  <p className="text-xs opacity-60 mt-1">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="bg-secondary border border-border rounded-lg p-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-75" />
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-150" />
                </div>
              </div>
            </motion.div>
          )}

          {showSuggestions && messages.length === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-3"
            >
              <p className="text-xs text-muted-foreground text-center">Suggested prompts:</p>
              <div className="grid grid-cols-2 gap-2">
                {SUGGESTION_PROMPTS.map((suggestion) => {
                  const Icon = suggestion.icon
                  return (
                    <Button
                      key={suggestion.label}
                      variant="outline"
                      onClick={() => handleSuggestionClick(suggestion.prompt)}
                      disabled={isLoading}
                      className="h-auto flex flex-col items-start p-3 text-left border-primary/20 hover:border-primary/50 hover:bg-primary/5 transition-all"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon size={16} className="text-primary" weight="duotone" />
                        <span className="text-xs font-semibold text-foreground">{suggestion.label}</span>
                      </div>
                      <span className="text-xs text-muted-foreground line-clamp-2">
                        {suggestion.prompt}
                      </span>
                    </Button>
                  )
                })}
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-border bg-secondary/20">
        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="Ask about augmentations, protocols, or transhumanism..."
            className="min-h-[60px] max-h-[120px] resize-none bg-background border-input focus:border-primary"
            disabled={isLoading}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="bg-primary hover:bg-primary/90 text-primary-foreground glow-effect shrink-0"
          >
            <PaperPlaneRight size={20} weight="fill" />
          </Button>
        </div>
      </div>
    </Card>
  )
}
