import { useState } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Sparkle, Brain, Lightning, Eye, Robot, GithubLogo, GoogleLogo, ArrowLeft } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { authService } from '@/lib/auth'

interface WelcomePageProps {
  onComplete: (username: string, email: string) => void
}

export function WelcomePage({ onComplete }: WelcomePageProps) {
  const [step, setStep] = useState<'welcome' | 'auth'>('welcome')
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleGetStarted = () => {
    setStep('auth')
  }

  const handleAuth = async () => {
    setIsLoading(true)
    try {
      if (authMode === 'signup') {
        const result = await authService.loginWithEmail(username, email, password)
        if (result.success && result.user) {
          toast.success('Account created successfully!')
          onComplete(result.user.username, result.user.email)
        } else {
          toast.error(result.error || 'Failed to create account')
        }
      } else {
        const result = await authService.validateLogin(email, password)
        if (result.success && result.user) {
          toast.success('Welcome back!')
          onComplete(result.user.username, result.user.email)
        } else {
          toast.error(result.error || 'Login failed')
        }
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleGitHubAuth = async () => {
    setIsLoading(true)
    try {
      const result = await authService.loginWithGitHub()
      if (result.success && result.user) {
        toast.success(`Welcome, ${result.user.username}!`)
        onComplete(result.user.username, result.user.email)
      } else {
        toast.error(result.error || 'GitHub authentication failed')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleAuth = async () => {
    setIsLoading(true)
    try {
      const result = await authService.loginWithGoogle()
      if (result.success && result.user) {
        toast.success(`Welcome, ${result.user.username}!`)
        onComplete(result.user.username, result.user.email)
      } else {
        toast.error(result.error || 'Google authentication failed')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const toggleAuthMode = () => {
    setAuthMode(authMode === 'signup' ? 'login' : 'signup')
  }

  const handleBackToWelcome = () => {
    setStep('welcome')
  }

  if (step === 'auth') {
    return (
      <div className="min-h-screen bg-background relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.15_0.02_265)] via-[oklch(0.12_0.03_280)] to-[oklch(0.10_0.04_250)]" />
        
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,oklch(0.75_0.15_195_/_0.2),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_60%,oklch(0.80_0.20_150_/_0.15),transparent_50%)]" />

        <Button
          onClick={handleBackToWelcome}
          variant="ghost"
          className="absolute top-6 left-6 z-20 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={20} className="mr-2" />
          Back
        </Button>
        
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
              <h2 className="text-3xl font-bold text-gradient mb-2">
                {authMode === 'signup' ? 'Create Account' : 'Welcome Back'}
              </h2>
              <p className="text-muted-foreground">
                {authMode === 'signup' 
                  ? 'Begin your enhancement journey' 
                  : 'Continue your augmentation protocol'}
              </p>
            </div>

            <div className="space-y-4">
              {authMode === 'signup' && (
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
              )}
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="bg-background border-input"
                  autoFocus={authMode === 'login'}
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authMode === 'signup' ? 'Create a password (min 8 characters)' : 'Enter your password'}
                  className="bg-background border-input"
                />
              </div>

              {authMode === 'login' && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Checkbox 
                      id="remember" 
                      checked={rememberMe}
                      onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                    />
                    <Label htmlFor="remember" className="text-sm cursor-pointer">
                      Remember me
                    </Label>
                  </div>
                  <Button variant="link" className="text-sm text-primary p-0 h-auto">
                    Forgot password?
                  </Button>
                </div>
              )}

              <Button
                onClick={handleAuth}
                disabled={isLoading || (authMode === 'signup' 
                  ? !username.trim() || !email.trim() || !password.trim()
                  : !email.trim() || !password.trim())}
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
              >
                {isLoading ? 'Please wait...' : authMode === 'signup' ? 'Create Account' : 'Sign In'}
              </Button>

              <div className="relative">
                <Separator className="my-4" />
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-2 text-xs text-muted-foreground">
                  Or continue with
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={handleGitHubAuth}
                  disabled={isLoading}
                  variant="outline"
                  className="border-border hover:bg-secondary/50"
                >
                  <GithubLogo size={20} className="mr-2" weight="fill" />
                  GitHub
                </Button>
                <Button
                  onClick={handleGoogleAuth}
                  disabled={isLoading}
                  variant="outline"
                  className="border-border hover:bg-secondary/50"
                >
                  <GoogleLogo size={20} className="mr-2" weight="bold" />
                  Google
                </Button>
              </div>

              <div className="text-center mt-6">
                <p className="text-sm text-muted-foreground">
                  {authMode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
                  <Button
                    onClick={toggleAuthMode}
                    variant="link"
                    className="text-primary p-0 h-auto font-semibold"
                  >
                    {authMode === 'signup' ? 'Sign in' : 'Sign up'}
                  </Button>
                </p>
              </div>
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
            className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12"
          >
            <motion.div 
              whileHover={{ scale: 1.05, y: -5 }}
              className="flex flex-col items-center gap-3 p-6 rounded-xl bg-card/40 backdrop-blur-sm border border-border hover:border-primary/60 hover:bg-card/60 transition-all cursor-pointer"
            >
              <div className="p-3 rounded-full bg-primary/10 glow-effect">
                <Brain size={32} className="text-primary" weight="duotone" />
              </div>
              <div className="text-center">
                <span className="block text-sm text-foreground font-semibold">Neural Enhancement</span>
                <span className="text-xs text-muted-foreground">AI-Powered Analysis</span>
              </div>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.05, y: -5 }}
              transition={{ delay: 0.05 }}
              className="flex flex-col items-center gap-3 p-6 rounded-xl bg-card/40 backdrop-blur-sm border border-border hover:border-accent/60 hover:bg-card/60 transition-all cursor-pointer"
            >
              <div className="p-3 rounded-full bg-accent/10 glow-accent">
                <Lightning size={32} className="text-accent" weight="duotone" />
              </div>
              <div className="text-center">
                <span className="block text-sm text-foreground font-semibold">Real-Time Tracking</span>
                <span className="text-xs text-muted-foreground">Monitor Progress</span>
              </div>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.05, y: -5 }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center gap-3 p-6 rounded-xl bg-card/40 backdrop-blur-sm border border-border hover:border-primary/60 hover:bg-card/60 transition-all cursor-pointer"
            >
              <div className="p-3 rounded-full bg-primary/10 glow-effect">
                <Eye size={32} className="text-primary" weight="duotone" />
              </div>
              <div className="text-center">
                <span className="block text-sm text-foreground font-semibold">Conflict Detection</span>
                <span className="text-xs text-muted-foreground">Auto Safety Checks</span>
              </div>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.05, y: -5 }}
              transition={{ delay: 0.15 }}
              className="flex flex-col items-center gap-3 p-6 rounded-xl bg-card/40 backdrop-blur-sm border border-border hover:border-accent/60 hover:bg-card/60 transition-all cursor-pointer"
            >
              <div className="p-3 rounded-full bg-accent/10 glow-accent">
                <Robot size={32} className="text-accent" weight="duotone" />
              </div>
              <div className="text-center">
                <span className="block text-sm text-foreground font-semibold">Smart Protocols</span>
                <span className="text-xs text-muted-foreground">Custom Plans</span>
              </div>
            </motion.div>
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
