import { useState } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Sparkle, Brain, Lightning, Eye, Robot } from '@phosphor-icons/react'

interface WelcomePageProps {
  onComplete: (username: string, email: string) => void
}

export function WelcomePage({ onComplete }: WelcomePageProps) {
  const [step, setStep] = useState<'welcome' | 'signup'>('welcome')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')

  const handleGetStarted = () => {
    setStep('signup')
  }

  const handleSignup = () => {
    if (username.trim() && email.trim()) {
      onComplete(username, email)
    }
  }

  if (step === 'signup') {
    return (
      <div className="min-h-screen bg-background relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.15_0.02_265)] via-[oklch(0.12_0.03_280)] to-[oklch(0.10_0.04_250)]" />
        
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,oklch(0.75_0.15_195_/_0.2),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_60%,oklch(0.80_0.20_150_/_0.15),transparent_50%)]" />
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 w-full max-w-md px-6"
        >
          <Card className="p-8 bg-card/80 backdrop-blur-xl border-primary/30">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                <Sparkle size={32} className="text-primary" weight="duotone" />
              </div>
              <h2 className="text-3xl font-bold text-gradient mb-2">Create Your Profile</h2>
              <p className="text-muted-foreground">Begin your enhancement journey</p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose your username"
                  className="bg-background border-input"
                  autoFocus
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="bg-background border-input"
                />
              </div>
              <Button
                onClick={handleSignup}
                disabled={!username.trim() || !email.trim()}
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
              >
                Continue to Onboarding
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.15_0.02_265)] via-[oklch(0.12_0.03_280)] to-[oklch(0.10_0.04_250)]" />
      
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,oklch(0.75_0.15_195_/_0.15),transparent_40%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_70%,oklch(0.80_0.20_150_/_0.12),transparent_45%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,oklch(0.65_0.18_285_/_0.08),transparent_50%)]" />
      
      <div className="absolute inset-0 bg-[linear-gradient(to_right,oklch(0.30_0.04_265_/_0.08)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0.30_0.04_265_/_0.08)_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] animate-pulse-glow" style={{ animationDuration: '4s' }} />
        <div className="absolute bottom-1/3 right-1/4 w-[30rem] h-[30rem] bg-accent/10 rounded-full blur-[100px] animate-pulse-glow" style={{ animationDuration: '6s', animationDelay: '1s' }} />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center max-w-4xl"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mb-8"
          >
            <Sparkle size={80} className="mx-auto text-primary mb-6 animate-pulse-glow" weight="duotone" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-6xl md:text-7xl font-bold text-gradient mb-6 tracking-tight"
          >
            BioAugment AI
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-xl md:text-2xl text-muted-foreground mb-4"
          >
            Transhumanist Enhancement Platform
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-sm text-primary/80 font-medium mb-12"
          >
            Powered by Amazon Nova AI
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12"
          >
            <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-card/30 backdrop-blur-sm border border-border hover:border-primary/50 transition-all">
              <Brain size={40} className="text-primary" weight="duotone" />
              <span className="text-sm text-foreground font-medium">Neural Enhancement</span>
            </div>
            <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-card/30 backdrop-blur-sm border border-border hover:border-primary/50 transition-all">
              <Lightning size={40} className="text-accent" weight="duotone" />
              <span className="text-sm text-foreground font-medium">Performance Tracking</span>
            </div>
            <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-card/30 backdrop-blur-sm border border-border hover:border-primary/50 transition-all">
              <Eye size={40} className="text-primary" weight="duotone" />
              <span className="text-sm text-foreground font-medium">AI Analysis</span>
            </div>
            <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-card/30 backdrop-blur-sm border border-border hover:border-primary/50 transition-all">
              <Robot size={40} className="text-accent" weight="duotone" />
              <span className="text-sm text-foreground font-medium">Smart Protocols</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.1 }}
          >
            <Button
              onClick={handleGetStarted}
              size="lg"
              className="bg-accent hover:bg-accent/90 text-accent-foreground text-lg px-12 py-6 glow-accent"
            >
              <Sparkle size={24} weight="bold" className="mr-2" />
              Get Started
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}
