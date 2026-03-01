import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sparkle, PaperPlaneRight } from '@phosphor-icons/react'
import { ChatMessage, Augmentation } from '@/lib/types'
import { motion, AnimatePresence } from 'framer-motion'

interface AIAssistantProps {
  onClose?: () => void
  augmentations?: Augmentation[]
}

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

  const handleSend = async () => {
    if (!input.trim() || isLoading) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const augmentationsContext = augmentations.length > 0
        ? `\n\nThe user currently has the following augmentations:\n${augmentations.map(aug => 
            `- ${aug.name} (${aug.type}): ${aug.description}. Current effectiveness: ${aug.effectiveness}%. Status: ${aug.status}.${aug.notes ? ` Latest notes: ${aug.notes}` : ''}`
          ).join('\n')}`
        : '\n\nThe user has not added any augmentations yet.'

      const promptText = `You are an expert transhumanist and bio-augmentation advisor powered by Amazon Nova AI with deep knowledge of nootropics, cognitive enhancement, biohacking, and human performance optimization. 

The user has asked: ${input}${augmentationsContext}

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

      const response = await window.spark.llm(promptText, 'gpt-4o')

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

  return (
    <Card className="flex flex-col h-[600px] bg-card border-primary/30">
      <div className="flex items-center justify-between p-4 border-b border-border">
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
        <div className="space-y-4">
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
                  className={`max-w-[80%] rounded-lg p-3 ${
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
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-border">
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
            className="min-h-[60px] resize-none bg-background border-input focus:border-primary"
            disabled={isLoading}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="bg-primary hover:bg-primary/90 text-primary-foreground glow-effect"
          >
            <PaperPlaneRight size={20} weight="fill" />
          </Button>
        </div>
      </div>
    </Card>
  )
}
