import { useState, useEffect, useRef } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { 
  Sparkle, 
  PaperPlaneRight, 
  Brain, 
  Flask, 
  Clock, 
  Lightning,
  X,
  Minus,
  PaperclipHorizontal,
  Image as ImageIcon,
  FileVideo,
  Microphone,
  Stop
} from '@phosphor-icons/react'
import { ChatMessage, Augmentation } from '@/lib/types'
import { invokeNova } from '@/lib/nova-client'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'

interface FloatingChatProps {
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

interface UploadedFile {
  id: string
  name: string
  type: 'image' | 'video' | 'file'
  url: string
  size: number
}

export function FloatingChat({ augmentations = [] }: FloatingChatProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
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
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current)
      }
    }
  }, [])

  const handleSendMessage = async (messageText: string, files?: UploadedFile[]) => {
    if ((!messageText.trim() && (!files || files.length === 0)) || isLoading) return

    setShowSuggestions(false)

    let contentWithFiles = messageText
    if (files && files.length > 0) {
      const fileDescriptions = files.map(f => `[${f.type.toUpperCase()}: ${f.name}]`).join(' ')
      contentWithFiles = `${messageText}\n\n${fileDescriptions}`
    }

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: contentWithFiles,
      timestamp: new Date().toISOString(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setUploadedFiles([])
    setIsLoading(true)

    try {
      const augmentationsContext = augmentations.length > 0
        ? `\n\nThe user currently has the following augmentations:\n${augmentations.map(aug => 
            `- ${aug.name} (${aug.type}): ${aug.description}. Current effectiveness: ${aug.effectiveness}%. Status: ${aug.status}.${aug.notes ? ` Latest notes: ${aug.notes}` : ''}${aug.compounds ? `\n  Compounds: ${aug.compounds.map(c => `${c.name} ${c.dosage}${c.unit}${c.halfLife ? ` (half-life: ${c.halfLife})` : ''}`).join(', ')}` : ''}`
          ).join('\n')}`
        : '\n\nThe user has not added any augmentations yet.'

      const filesContext = files && files.length > 0 
        ? `\n\nThe user has uploaded ${files.length} file(s): ${files.map(f => `${f.name} (${f.type})`).join(', ')}. Please acknowledge these files in your response and offer to help analyze them if relevant to biohacking or augmentation.`
        : ''

      const promptText = `You are an expert transhumanist and bio-augmentation advisor powered by Amazon Nova AI with deep knowledge of nootropics, cognitive enhancement, biohacking, and human performance optimization. 

The user has asked: ${messageText}${augmentationsContext}${filesContext}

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
    handleSendMessage(input, uploadedFiles.length > 0 ? uploadedFiles : undefined)
  }

  const handleSuggestionClick = (prompt: string) => {
    handleSendMessage(prompt)
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files) return

    const newFiles: UploadedFile[] = []
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const url = URL.createObjectURL(file)
      
      let type: 'image' | 'video' | 'file' = 'file'
      if (file.type.startsWith('image/')) type = 'image'
      else if (file.type.startsWith('video/')) type = 'video'

      newFiles.push({
        id: Date.now().toString() + i,
        name: file.name,
        type,
        url,
        size: file.size,
      })
    }

    setUploadedFiles(prev => [...prev, ...newFiles])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeFile = (id: string) => {
    setUploadedFiles(prev => {
      const file = prev.find(f => f.id === id)
      if (file) URL.revokeObjectURL(file.url)
      return prev.filter(f => f.id !== id)
    })
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data)
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        
        const audioFile: UploadedFile = {
          id: Date.now().toString(),
          name: `voice-recording-${Date.now()}.webm`,
          type: 'file',
          url: URL.createObjectURL(audioBlob),
          size: audioBlob.size,
        }
        
        setUploadedFiles(prev => [...prev, audioFile])
        setInput(prev => prev + ' [Voice message recorded]')
        
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)
      
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
    } catch (error) {
      console.error('Error accessing microphone:', error)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current)
      }
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ 
              opacity: 1, 
              y: 0, 
              scale: 1,
              height: isMinimized ? 'auto' : '600px'
            }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-6 z-50 w-[420px] shadow-2xl"
          >
            <Card className={cn(
              "flex flex-col bg-card border-primary/30 overflow-hidden",
              isMinimized ? "h-auto" : "h-[600px]"
            )}>
              <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary pulse-glow">
                    <Sparkle size={20} weight="duotone" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm">AI Assistant</h3>
                    <p className="text-xs text-muted-foreground">Powered by Amazon Nova AI</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => setIsMinimized(!isMinimized)}
                  >
                    <Minus size={16} />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => setIsOpen(false)}
                  >
                    <X size={16} />
                  </Button>
                </div>
              </div>

              {!isMinimized && (
                <>
                  <div className="flex-1 overflow-hidden">
                    <ScrollArea className="h-full">
                      <div className="p-4 space-y-3">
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
                                <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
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
                                <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-75" style={{ animationDelay: '0.15s' }} />
                                <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-150" style={{ animationDelay: '0.3s' }} />
                              </div>
                            </div>
                          </motion.div>
                        )}

                        {showSuggestions && messages.length === 1 && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="space-y-2"
                          >
                            <p className="text-xs text-muted-foreground text-center">Quick actions:</p>
                            <div className="grid grid-cols-1 gap-2">
                              {SUGGESTION_PROMPTS.map((suggestion) => {
                                const Icon = suggestion.icon
                                return (
                                  <Button
                                    key={suggestion.label}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleSuggestionClick(suggestion.prompt)}
                                    disabled={isLoading}
                                    className="h-auto flex items-start justify-start p-2 text-left border-primary/20 hover:border-primary/50 hover:bg-primary/5 transition-all"
                                  >
                                    <Icon size={14} className="text-primary mt-0.5 mr-2 shrink-0" weight="duotone" />
                                    <span className="text-xs text-foreground">{suggestion.label}</span>
                                  </Button>
                                )
                              })}
                            </div>
                          </motion.div>
                        )}

                        <div ref={messagesEndRef} />
                      </div>
                    </ScrollArea>
                  </div>

                  <div className="p-3 border-t border-border bg-secondary/20">
                    {uploadedFiles.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-2">
                        {uploadedFiles.map((file) => (
                          <Badge
                            key={file.id}
                            variant="secondary"
                            className="flex items-center gap-1 pr-1"
                          >
                            {file.type === 'image' && <ImageIcon size={12} />}
                            {file.type === 'video' && <FileVideo size={12} />}
                            <span className="text-xs truncate max-w-[100px]">{file.name}</span>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-4 w-4 ml-1"
                              onClick={() => removeFile(file.id)}
                            >
                              <X size={10} />
                            </Button>
                          </Badge>
                        ))}
                      </div>
                    )}

                    {isRecording && (
                      <div className="mb-2 p-2 bg-destructive/10 border border-destructive/30 rounded flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-destructive rounded-full animate-pulse" />
                          <span className="text-xs text-foreground">Recording: {formatTime(recordingTime)}</span>
                        </div>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={stopRecording}
                        >
                          <Stop size={14} weight="fill" />
                        </Button>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <div className="flex gap-1">
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          accept="image/*,video/*,.pdf,.doc,.docx"
                          className="hidden"
                          onChange={handleFileSelect}
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-9 w-9 shrink-0"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isLoading || isRecording}
                        >
                          <PaperclipHorizontal size={18} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className={cn(
                            "h-9 w-9 shrink-0",
                            isRecording && "bg-destructive/20 text-destructive"
                          )}
                          onClick={isRecording ? stopRecording : startRecording}
                          disabled={isLoading}
                        >
                          {isRecording ? <Stop size={18} weight="fill" /> : <Microphone size={18} />}
                        </Button>
                      </div>
                      <Textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            handleSend()
                          }
                        }}
                        placeholder="Ask about augmentations..."
                        className="min-h-[36px] max-h-[80px] resize-none bg-background border-input focus:border-primary text-sm py-2"
                        disabled={isLoading || isRecording}
                        rows={1}
                      />
                      <Button
                        size="icon"
                        onClick={handleSend}
                        disabled={(!input.trim() && uploadedFiles.length === 0) || isLoading || isRecording}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground glow-effect shrink-0 h-9 w-9"
                      >
                        <PaperPlaneRight size={16} weight="fill" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="fixed bottom-6 right-6 z-50"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <Button
          size="lg"
          onClick={() => setIsOpen(!isOpen)}
          className="h-14 w-14 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-2xl glow-effect"
        >
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.div
                key="close"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <X size={24} weight="bold" />
              </motion.div>
            ) : (
              <motion.div
                key="open"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Sparkle size={24} weight="duotone" />
              </motion.div>
            )}
          </AnimatePresence>
        </Button>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full border-2 border-background"
          />
        )}
      </motion.div>
    </>
  )
}
