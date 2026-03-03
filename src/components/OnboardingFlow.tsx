import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { 
  Sparkle, 
  Brain, 
  Target, 
  Key, 
  ShieldCheck, 
  CheckCircle,
  ArrowRight,
  ArrowLeft 
} from '@phosphor-icons/react'
import { UserProfile } from '@/lib/types'

interface OnboardingFlowProps {
  userProfile: Partial<UserProfile>
  onComplete: (profile: UserProfile) => void
}

export function OnboardingFlow({ userProfile, onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(0)
  const [bio, setBio] = useState('')
  const [goals, setGoals] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [preferences, setPreferences] = useState({
    notifications: true,
    privacyMode: false,
    dataSharing: false,
  })

  const totalSteps = 4
  const progress = ((step + 1) / totalSteps) * 100

  const handleNext = () => {
    if (step < totalSteps - 1) {
      setStep(step + 1)
    }
  }

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1)
    }
  }

  const handleComplete = () => {
    const completeProfile: UserProfile = {
      id: userProfile.id || Date.now().toString(),
      username: userProfile.username || '',
      email: userProfile.email || '',
      createdAt: userProfile.createdAt || new Date().toISOString(),
      onboardingCompleted: true,
      apiKeys: {
        novaAI: apiKey || undefined,
      },
      preferences,
      bio: bio || undefined,
      goals: goals ? goals.split('\n').filter(g => g.trim()) : undefined,
    }
    onComplete(completeProfile)
  }

  const steps = [
    {
      title: 'Tell us about yourself',
      description: 'Help us personalize your enhancement journey',
      icon: Brain,
      content: (
        <div className="space-y-4">
          <div>
            <Label htmlFor="bio">Bio (Optional)</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us a bit about yourself and your interest in human enhancement..."
              className="bg-background border-input min-h-[120px]"
            />
          </div>
        </div>
      ),
    },
    {
      title: 'Set your goals',
      description: 'What do you want to achieve with BioAugment AI?',
      icon: Target,
      content: (
        <div className="space-y-4">
          <div>
            <Label htmlFor="goals">Enhancement Goals</Label>
            <Textarea
              id="goals"
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="Enter each goal on a new line, e.g.&#10;Improve cognitive performance&#10;Enhance physical endurance&#10;Optimize sleep quality"
              className="bg-background border-input min-h-[150px]"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Enter one goal per line. You can always update these later.
            </p>
          </div>
        </div>
      ),
    },
    {
      title: 'Configure Amazon Nova AI',
      description: 'Connect your Nova AI API key for enhanced analysis (Optional)',
      icon: Key,
      content: (
        <div className="space-y-4">
          <div className="p-5 bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10 border border-primary/30 rounded-xl">
            <div className="flex items-start gap-3 mb-4">
              <div className="p-2 rounded-lg bg-primary/20">
                <Sparkle size={24} className="text-primary" weight="duotone" />
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-1 text-lg">Amazon Nova AI Integration</h4>
                <p className="text-sm text-muted-foreground">
                  Add your Nova AI API key to unlock advanced augmentation analysis, protocol generation, and personalized recommendations powered by AWS.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="p-3 bg-background/50 rounded-lg border border-border/50">
                <div className="text-xs text-muted-foreground mb-1">AI Analysis</div>
                <div className="text-sm font-semibold text-primary">Enabled</div>
              </div>
              <div className="p-3 bg-background/50 rounded-lg border border-border/50">
                <div className="text-xs text-muted-foreground mb-1">Protocol Gen</div>
                <div className="text-sm font-semibold text-accent">Real-time</div>
              </div>
              <div className="p-3 bg-background/50 rounded-lg border border-border/50">
                <div className="text-xs text-muted-foreground mb-1">Conflicts</div>
                <div className="text-sm font-semibold text-primary">Auto-detect</div>
              </div>
            </div>
          </div>
          <div>
            <Label htmlFor="api-key" className="text-base">Nova AI API Key (Optional)</Label>
            <Input
              id="api-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-nova-••••••••••••••••••••"
              className="bg-background border-input font-mono text-sm mt-2"
            />
            <div className="flex items-start gap-2 mt-3 p-3 bg-secondary/30 rounded-lg border border-border/50">
              <ShieldCheck size={16} className="text-accent mt-0.5" weight="fill" />
              <p className="text-xs text-muted-foreground">
                Your API key is encrypted and stored securely locally. It's never transmitted except directly to AWS Nova AI services. You can update or remove it anytime in Settings.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Privacy & preferences',
      description: 'Customize your experience',
      icon: ShieldCheck,
      content: (
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg border border-border">
            <div className="flex-1">
              <Label htmlFor="notifications" className="text-base font-semibold">
                Enable Notifications
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                Get reminders for logging progress and dosing schedules
              </p>
            </div>
            <Switch
              id="notifications"
              checked={preferences.notifications}
              onCheckedChange={(checked) =>
                setPreferences((prev) => ({ ...prev, notifications: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg border border-border">
            <div className="flex-1">
              <Label htmlFor="privacy-mode" className="text-base font-semibold">
                Privacy Mode
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                Hide sensitive augmentation details in previews
              </p>
            </div>
            <Switch
              id="privacy-mode"
              checked={preferences.privacyMode}
              onCheckedChange={(checked) =>
                setPreferences((prev) => ({ ...prev, privacyMode: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg border border-border">
            <div className="flex-1">
              <Label htmlFor="data-sharing" className="text-base font-semibold">
                Anonymous Data Sharing
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                Help improve the platform by sharing anonymized data
              </p>
            </div>
            <Switch
              id="data-sharing"
              checked={preferences.dataSharing}
              onCheckedChange={(checked) =>
                setPreferences((prev) => ({ ...prev, dataSharing: checked }))
              }
            />
          </div>
        </div>
      ),
    },
  ]

  const currentStep = steps[step]
  const Icon = currentStep.icon

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex items-center justify-center">
      <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.15_0.02_265)] via-[oklch(0.12_0.03_280)] to-[oklch(0.10_0.04_250)]" />
      
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,oklch(0.75_0.15_195_/_0.2),transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_60%,oklch(0.80_0.20_150_/_0.15),transparent_50%)]" />

      <div className="relative z-10 w-full max-w-2xl px-6 py-12">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Sparkle size={32} className="text-primary" weight="duotone" />
              <h2 className="text-2xl font-bold text-gradient">Setup Your Profile</h2>
            </div>
            <div className="text-sm text-muted-foreground font-medium">
              Step {step + 1} of {totalSteps}
            </div>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <Card className="p-8 bg-card/80 backdrop-blur-xl border-primary/30">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-6">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 mb-4">
                  <Icon size={28} className="text-primary" weight="duotone" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2">
                  {currentStep.title}
                </h3>
                <p className="text-muted-foreground">{currentStep.description}</p>
              </div>

              {currentStep.content}
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
            <Button
              onClick={handleBack}
              disabled={step === 0}
              variant="outline"
              className="border-primary/30"
            >
              <ArrowLeft size={18} className="mr-2" />
              Back
            </Button>

            {step < totalSteps - 1 ? (
              <Button
                onClick={handleNext}
                className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
              >
                Next
                <ArrowRight size={18} className="ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleComplete}
                className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
              >
                <CheckCircle size={20} weight="fill" className="mr-2" />
                Complete Setup
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
