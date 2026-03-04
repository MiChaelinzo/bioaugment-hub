import { useState, useRef, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { Augmentation, ShareableCard, ShareSettings } from '@/lib/types'
import { AugmentationIcon } from '@/components/AugmentationIcon'
import { Share, Copy, Download, TwitterLogo, LinkedinLogo, DiscordLogo, TrendUp, TrendDown, Minus, Sparkle, Calendar, Target, CheckCircle } from '@phosphor-icons/react'
import { motion } from 'framer-motion'
import html2canvas from 'html2canvas'

interface ShareCardProps {
  augmentation: Augmentation
  isOpen: boolean
  onClose: () => void
  username: string
}

export function ShareCard({ augmentation, isOpen, onClose, username }: ShareCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [shareSettings, setShareSettings] = useState<ShareSettings>({
    allowPublicSharing: true,
    showUsername: true,
    showEffectiveness: true,
    showMetrics: true,
    watermark: true,
    defaultPrivacy: 'public'
  })
  const [shareUrl, setShareUrl] = useState('')
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)

  const calculateDuration = () => {
    const start = new Date(augmentation.startDate)
    const now = new Date()
    const days = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    
    if (days < 30) return `${days} days`
    if (days < 365) return `${Math.floor(days / 30)} months`
    return `${Math.floor(days / 365)} years`
  }

  const calculateImprovement = () => {
    if (!augmentation.metrics || augmentation.metrics.length < 2) return 0
    const firstMetric = augmentation.metrics[0].value
    const lastMetric = augmentation.metrics[augmentation.metrics.length - 1].value
    return lastMetric - firstMetric
  }

  const getTrend = (): 'up' | 'down' | 'stable' => {
    const improvement = calculateImprovement()
    if (improvement > 5) return 'up'
    if (improvement < -5) return 'down'
    return 'stable'
  }

  const getAchievements = (): string[] => {
    const achievements: string[] = []
    const duration = calculateDuration()
    
    if (augmentation.effectiveness >= 90) achievements.push('Peak Performance')
    if (augmentation.effectiveness >= 75) achievements.push('High Effectiveness')
    if (duration.includes('year')) achievements.push('Long-term Commitment')
    if (augmentation.metrics && augmentation.metrics.length >= 10) achievements.push('Consistent Tracking')
    if (calculateImprovement() >= 30) achievements.push('Significant Progress')
    
    return achievements.length > 0 ? achievements : ['Getting Started']
  }

  const generateShareableCard = (): ShareableCard => {
    return {
      id: `share-${Date.now()}`,
      augmentationId: augmentation.id,
      augmentationName: augmentation.name,
      type: augmentation.type,
      effectiveness: augmentation.effectiveness,
      startDate: augmentation.startDate,
      duration: calculateDuration(),
      achievements: getAchievements(),
      metrics: {
        currentValue: augmentation.effectiveness,
        improvement: calculateImprovement(),
        trend: getTrend()
      },
      shareDate: new Date().toISOString(),
      username: shareSettings.showUsername ? username : 'Anonymous',
      isPublic: shareSettings.defaultPrivacy === 'public'
    }
  }

  const handleCopyLink = () => {
    const card = generateShareableCard()
    const encodedData = btoa(JSON.stringify(card))
    const url = `${window.location.origin}/shared/${encodedData}`
    setShareUrl(url)
    navigator.clipboard.writeText(url)
    toast.success('Share link copied to clipboard!')
  }

  const handleDownloadImage = async () => {
    if (!cardRef.current) return
    
    setIsGeneratingImage(true)
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#0f0f1a',
        scale: 2,
        logging: false
      })
      
      const link = document.createElement('a')
      link.download = `${augmentation.name.replace(/\s+/g, '-')}-progress.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      
      toast.success('Image downloaded successfully!')
    } catch (error) {
      toast.error('Failed to generate image')
      console.error(error)
    } finally {
      setIsGeneratingImage(false)
    }
  }

  const handleShareTwitter = () => {
    const card = generateShareableCard()
    const text = `Just reached ${card.effectiveness}% effectiveness with my ${card.augmentationName}! 🚀 ${card.achievements.join(' · ')} #BioAugmentAI #Transhumanism`
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`
    window.open(url, '_blank')
    toast.success('Opening Twitter...')
  }

  const handleShareLinkedIn = () => {
    const card = generateShareableCard()
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.origin)}`
    window.open(url, '_blank')
    toast.success('Opening LinkedIn...')
  }

  const handleShareDiscord = () => {
    handleCopyLink()
    toast.success('Link copied! Paste it in Discord to share your progress.')
  }

  const TrendIcon = getTrend() === 'up' ? TrendUp : getTrend() === 'down' ? TrendDown : Minus

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl bg-card border-primary/30 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            <Share size={28} weight="duotone" className="text-primary" />
            Share Your Progress
          </DialogTitle>
          <DialogDescription>
            Share your augmentation journey with the community
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="preview" className="space-y-4">
          <TabsList className="bg-secondary border border-border">
            <TabsTrigger value="preview">Preview</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="platforms">Share</TabsTrigger>
          </TabsList>

          <TabsContent value="preview" className="space-y-4">
            <div className="flex justify-center p-4">
              <motion.div
                ref={cardRef}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-2xl relative overflow-hidden rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-card via-card/95 to-card/90 p-8 shadow-2xl"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-accent/5 to-transparent" />
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[100px]" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-accent/10 rounded-full blur-[80px]" />
                
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 glow-effect">
                        <AugmentationIcon type={augmentation.type} size={40} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-foreground mb-1">{augmentation.name}</h3>
                        <p className="text-sm text-muted-foreground capitalize">{augmentation.type} Enhancement</p>
                      </div>
                    </div>
                    {shareSettings.showUsername && (
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Tracked by</p>
                        <p className="text-lg font-semibold text-primary">@{username}</p>
                      </div>
                    )}
                  </div>

                  {shareSettings.showEffectiveness && (
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-foreground">Current Effectiveness</span>
                        <div className="flex items-center gap-2">
                          <TrendIcon size={20} weight="bold" className={
                            getTrend() === 'up' ? 'text-accent' : 
                            getTrend() === 'down' ? 'text-destructive' : 
                            'text-muted-foreground'
                          } />
                          <span className="text-3xl font-bold font-mono text-primary">{augmentation.effectiveness}%</span>
                        </div>
                      </div>
                      <div className="w-full h-3 bg-secondary/50 rounded-full overflow-hidden border border-border">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${augmentation.effectiveness}%` }}
                          transition={{ duration: 1, ease: 'easeOut' }}
                          className="h-full bg-gradient-to-r from-primary to-accent glow-effect"
                        />
                      </div>
                    </div>
                  )}

                  {shareSettings.showMetrics && (
                    <div className="grid grid-cols-3 gap-4 mb-6">
                      <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                        <div className="flex items-center gap-2 mb-1">
                          <Calendar size={16} className="text-primary" />
                          <span className="text-xs text-muted-foreground">Duration</span>
                        </div>
                        <p className="text-lg font-bold text-foreground">{calculateDuration()}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                        <div className="flex items-center gap-2 mb-1">
                          <Target size={16} className="text-accent" />
                          <span className="text-xs text-muted-foreground">Improvement</span>
                        </div>
                        <p className="text-lg font-bold text-accent">+{calculateImprovement()}%</p>
                      </div>
                      <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                        <div className="flex items-center gap-2 mb-1">
                          <CheckCircle size={16} className="text-primary" />
                          <span className="text-xs text-muted-foreground">Logs</span>
                        </div>
                        <p className="text-lg font-bold text-foreground">{augmentation.metrics?.length || 0}</p>
                      </div>
                    </div>
                  )}

                  <div className="mb-6">
                    <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                      <Sparkle size={16} weight="fill" className="text-accent" />
                      Achievements
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {getAchievements().map((achievement, index) => (
                        <Badge 
                          key={index} 
                          variant="outline"
                          className="bg-accent/10 border-accent/30 text-accent font-medium px-3 py-1"
                        >
                          {achievement}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {shareSettings.watermark && (
                    <div className="pt-4 border-t border-border/50 flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">
                        Shared from BioAugment AI
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date().toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <div className="space-y-6 p-4 border border-border rounded-lg bg-secondary/20">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-username" className="text-base">Show Username</Label>
                  <p className="text-sm text-muted-foreground">Display your username on the shared card</p>
                </div>
                <Switch
                  id="show-username"
                  checked={shareSettings.showUsername}
                  onCheckedChange={(checked) => 
                    setShareSettings(prev => ({ ...prev, showUsername: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-effectiveness" className="text-base">Show Effectiveness Score</Label>
                  <p className="text-sm text-muted-foreground">Include your effectiveness percentage</p>
                </div>
                <Switch
                  id="show-effectiveness"
                  checked={shareSettings.showEffectiveness}
                  onCheckedChange={(checked) => 
                    setShareSettings(prev => ({ ...prev, showEffectiveness: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-metrics" className="text-base">Show Metrics</Label>
                  <p className="text-sm text-muted-foreground">Display duration, improvement, and log count</p>
                </div>
                <Switch
                  id="show-metrics"
                  checked={shareSettings.showMetrics}
                  onCheckedChange={(checked) => 
                    setShareSettings(prev => ({ ...prev, showMetrics: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="watermark" className="text-base">Add Watermark</Label>
                  <p className="text-sm text-muted-foreground">Include BioAugment AI branding</p>
                </div>
                <Switch
                  id="watermark"
                  checked={shareSettings.watermark}
                  onCheckedChange={(checked) => 
                    setShareSettings(prev => ({ ...prev, watermark: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="public-sharing" className="text-base">Allow Public Sharing</Label>
                  <p className="text-sm text-muted-foreground">Make your progress visible to everyone</p>
                </div>
                <Switch
                  id="public-sharing"
                  checked={shareSettings.allowPublicSharing}
                  onCheckedChange={(checked) => 
                    setShareSettings(prev => ({ ...prev, allowPublicSharing: checked }))
                  }
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="platforms" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button
                onClick={handleShareTwitter}
                className="h-auto p-6 bg-gradient-to-br from-[#1DA1F2]/20 to-[#1DA1F2]/10 border-2 border-[#1DA1F2]/30 hover:border-[#1DA1F2]/50 hover:bg-[#1DA1F2]/20 transition-all"
                variant="outline"
              >
                <div className="flex flex-col items-center gap-2 w-full">
                  <TwitterLogo size={32} weight="fill" className="text-[#1DA1F2]" />
                  <span className="font-semibold text-foreground">Share on Twitter</span>
                  <span className="text-xs text-muted-foreground">Post your progress update</span>
                </div>
              </Button>

              <Button
                onClick={handleShareLinkedIn}
                className="h-auto p-6 bg-gradient-to-br from-[#0A66C2]/20 to-[#0A66C2]/10 border-2 border-[#0A66C2]/30 hover:border-[#0A66C2]/50 hover:bg-[#0A66C2]/20 transition-all"
                variant="outline"
              >
                <div className="flex flex-col items-center gap-2 w-full">
                  <LinkedinLogo size={32} weight="fill" className="text-[#0A66C2]" />
                  <span className="font-semibold text-foreground">Share on LinkedIn</span>
                  <span className="text-xs text-muted-foreground">Share with professionals</span>
                </div>
              </Button>

              <Button
                onClick={handleShareDiscord}
                className="h-auto p-6 bg-gradient-to-br from-[#5865F2]/20 to-[#5865F2]/10 border-2 border-[#5865F2]/30 hover:border-[#5865F2]/50 hover:bg-[#5865F2]/20 transition-all"
                variant="outline"
              >
                <div className="flex flex-col items-center gap-2 w-full">
                  <DiscordLogo size={32} weight="fill" className="text-[#5865F2]" />
                  <span className="font-semibold text-foreground">Share on Discord</span>
                  <span className="text-xs text-muted-foreground">Copy link for Discord</span>
                </div>
              </Button>

              <Button
                onClick={handleDownloadImage}
                disabled={isGeneratingImage}
                className="h-auto p-6 bg-gradient-to-br from-accent/20 to-accent/10 border-2 border-accent/30 hover:border-accent/50 hover:bg-accent/20 transition-all"
                variant="outline"
              >
                <div className="flex flex-col items-center gap-2 w-full">
                  <Download size={32} weight="duotone" className="text-accent" />
                  <span className="font-semibold text-foreground">
                    {isGeneratingImage ? 'Generating...' : 'Download Image'}
                  </span>
                  <span className="text-xs text-muted-foreground">Save as PNG</span>
                </div>
              </Button>
            </div>

            <div className="p-4 border border-border rounded-lg bg-secondary/20">
              <Label className="text-sm font-semibold mb-2 block">Direct Share Link</Label>
              <div className="flex gap-2">
                <Input
                  value={shareUrl || 'Click "Copy Link" to generate...'}
                  readOnly
                  className="bg-background border-input font-mono text-sm"
                />
                <Button onClick={handleCopyLink} variant="outline" className="border-primary/30">
                  <Copy size={18} className="mr-2" />
                  Copy Link
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
