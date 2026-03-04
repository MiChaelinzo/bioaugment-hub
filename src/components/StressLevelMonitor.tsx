import { useState, useEffect, useRef } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Brain, Lightning, Drop, TrendUp, TrendDown, Minus, Moon, Sun, Coffee, Heart, Sparkle, Play, Pause, Bell, BellSlash, Warning } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface CortisolReading {
  id: string
  level: number
  timestamp: string
  source: 'measured' | 'estimated' | 'simulated'
  stressScore: number
  factors?: string[]
  notes?: string
}

interface StressTrigger {
  id: string
  name: string
  intensity: number
  timestamp: string
}

interface StressSession {
  id: string
  startTime: string
  endTime?: string
  peakCortisol: number
  averageCortisol: number
  stressScore: number
  triggers: StressTrigger[]
  recovery: boolean
  notes?: string
}

interface StressAlert {
  id: string
  timestamp: string
  cortisolLevel: number
  threshold: number
  severity: 'elevated' | 'high' | 'critical'
  message: string
  acknowledged: boolean
}

interface AlertSettings {
  enabled: boolean
  elevatedThreshold: number
  highThreshold: number
  criticalThreshold: number
  soundEnabled: boolean
  persistentNotifications: boolean
}

const CORTISOL_RANGES = {
  optimal: { min: 6, max: 23, label: 'Optimal', color: 'text-accent' },
  elevated: { min: 23, max: 40, label: 'Elevated', color: 'text-yellow-500' },
  high: { min: 40, max: 60, label: 'High', color: 'text-orange-500' },
  critical: { min: 60, max: 100, label: 'Critical', color: 'text-destructive' },
}

const STRESS_FACTORS = [
  { id: 'work', label: 'Work Pressure', icon: Coffee },
  { id: 'sleep', label: 'Sleep Deprivation', icon: Moon },
  { id: 'exercise', label: 'Physical Exercise', icon: Lightning },
  { id: 'social', label: 'Social Anxiety', icon: Heart },
  { id: 'nutrition', label: 'Poor Nutrition', icon: Drop },
  { id: 'environmental', label: 'Environmental', icon: Sun },
]

export function StressLevelMonitor() {
  const [cortisolReadings, setCortisolReadings] = useKV<CortisolReading[]>('cortisol-readings', [])
  const [stressSessions, setStressSessions] = useKV<StressSession[]>('stress-sessions', [])
  const [stressAlerts, setStressAlerts] = useKV<StressAlert[]>('stress-alerts', [])
  const [alertSettings, setAlertSettings] = useKV<AlertSettings>('alert-settings', {
    enabled: true,
    elevatedThreshold: 23,
    highThreshold: 40,
    criticalThreshold: 60,
    soundEnabled: true,
    persistentNotifications: true,
  })
  const [isMonitoring, setIsMonitoring] = useState(false)
  const [currentCortisol, setCurrentCortisol] = useState(15)
  const [currentStressScore, setCurrentStressScore] = useState(30)
  const [selectedFactors, setSelectedFactors] = useState<string[]>([])
  const [sessionNotes, setSessionNotes] = useState('')
  const [activeSession, setActiveSession] = useState<StressSession | null>(null)
  const [showAlertSettings, setShowAlertSettings] = useState(false)
  const sessionStartRef = useRef<number>(0)
  const lastAlertLevelRef = useRef<string>('')

  const getCortisolRange = (level: number) => {
    if (level <= CORTISOL_RANGES.optimal.max) return CORTISOL_RANGES.optimal
    if (level <= CORTISOL_RANGES.elevated.max) return CORTISOL_RANGES.elevated
    if (level <= CORTISOL_RANGES.high.max) return CORTISOL_RANGES.high
    return CORTISOL_RANGES.critical
  }

  const simulateCortisolFluctuation = () => {
    const baseLevel = 15 + (currentStressScore / 100) * 50
    const timeOfDay = new Date().getHours()
    
    let circadianModifier = 0
    if (timeOfDay >= 6 && timeOfDay < 9) {
      circadianModifier = 10
    } else if (timeOfDay >= 12 && timeOfDay < 14) {
      circadianModifier = 5
    } else if (timeOfDay >= 22 || timeOfDay < 6) {
      circadianModifier = -8
    }

    const randomVariation = (Math.random() - 0.5) * 4
    const stressFactorModifier = selectedFactors.length * 3
    
    const newLevel = Math.max(5, Math.min(100, 
      baseLevel + circadianModifier + randomVariation + stressFactorModifier
    ))
    
    setCurrentCortisol(newLevel)
    
    const newStressScore = Math.max(0, Math.min(100,
      (newLevel / 100) * 100 + selectedFactors.length * 5
    ))
    setCurrentStressScore(newStressScore)

    if (alertSettings?.enabled) {
      checkAndTriggerAlerts(newLevel)
    }
  }

  const checkAndTriggerAlerts = (cortisolLevel: number) => {
    if (!alertSettings) return

    let severity: 'elevated' | 'high' | 'critical' | null = null
    let threshold = 0
    let message = ''
    let alertKey = ''

    if (cortisolLevel >= alertSettings.criticalThreshold) {
      severity = 'critical'
      threshold = alertSettings.criticalThreshold
      message = `⚠️ CRITICAL: Cortisol at ${cortisolLevel.toFixed(1)} μg/dL! Immediate stress reduction needed.`
      alertKey = 'critical'
    } else if (cortisolLevel >= alertSettings.highThreshold) {
      severity = 'high'
      threshold = alertSettings.highThreshold
      message = `⚠️ HIGH: Cortisol level is ${cortisolLevel.toFixed(1)} μg/dL. Take action to reduce stress.`
      alertKey = 'high'
    } else if (cortisolLevel >= alertSettings.elevatedThreshold) {
      severity = 'elevated'
      threshold = alertSettings.elevatedThreshold
      message = `⚡ ELEVATED: Cortisol at ${cortisolLevel.toFixed(1)} μg/dL. Consider stress management techniques.`
      alertKey = 'elevated'
    }

    if (severity && alertKey !== lastAlertLevelRef.current) {
      lastAlertLevelRef.current = alertKey

      const alert: StressAlert = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        cortisolLevel,
        threshold,
        severity,
        message,
        acknowledged: false,
      }

      setStressAlerts(current => [...(current || []), alert])

      if (severity === 'critical') {
        toast.error(message, {
          duration: alertSettings.persistentNotifications ? Infinity : 10000,
          description: 'Deep breathing, meditation, or take a break immediately.',
        })
        if (alertSettings.soundEnabled && typeof window !== 'undefined') {
          try {
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
            const oscillator = audioContext.createOscillator()
            const gainNode = audioContext.createGain()
            oscillator.connect(gainNode)
            gainNode.connect(audioContext.destination)
            oscillator.frequency.value = 800
            oscillator.type = 'sine'
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
            oscillator.start()
            oscillator.stop(audioContext.currentTime + 0.2)
          } catch (e) {
            console.log('Audio not available')
          }
        }
      } else if (severity === 'high') {
        toast.warning(message, {
          duration: alertSettings.persistentNotifications ? 30000 : 8000,
          description: 'Try stress reduction techniques or take a break.',
        })
      } else if (severity === 'elevated') {
        toast.info(message, {
          duration: 6000,
          description: 'Monitor your stress levels and practice relaxation.',
        })
      }
    } else if (!severity && lastAlertLevelRef.current) {
      lastAlertLevelRef.current = ''
      toast.success(`✓ Cortisol returned to optimal range (${cortisolLevel.toFixed(1)} μg/dL)`, {
        duration: 5000,
      })
    }
  }

  useEffect(() => {
    if (isMonitoring) {
      simulateCortisolFluctuation()
      
      const interval = setInterval(() => {
        simulateCortisolFluctuation()
        
        const reading: CortisolReading = {
          id: Date.now().toString(),
          level: currentCortisol,
          timestamp: new Date().toISOString(),
          source: 'simulated',
          stressScore: currentStressScore,
          factors: selectedFactors.length > 0 ? selectedFactors : undefined,
        }
        
        setCortisolReadings(current => {
          const updated = [...(current || []), reading]
          return updated.slice(-100)
        })

        if (activeSession) {
          setActiveSession(prev => prev ? {
            ...prev,
            peakCortisol: Math.max(prev.peakCortisol, currentCortisol),
            averageCortisol: (prev.averageCortisol + currentCortisol) / 2,
            stressScore: currentStressScore,
          } : null)
        }
      }, 2000)

      return () => clearInterval(interval)
    }
  }, [isMonitoring, currentCortisol, currentStressScore, selectedFactors])

  const startMonitoring = () => {
    setIsMonitoring(true)
    sessionStartRef.current = Date.now()
    
    const session: StressSession = {
      id: Date.now().toString(),
      startTime: new Date().toISOString(),
      peakCortisol: currentCortisol,
      averageCortisol: currentCortisol,
      stressScore: currentStressScore,
      triggers: selectedFactors.map(factor => ({
        id: `${Date.now()}-${factor}`,
        name: STRESS_FACTORS.find(f => f.id === factor)?.label || factor,
        intensity: 50,
        timestamp: new Date().toISOString(),
      })),
      recovery: false,
    }
    
    setActiveSession(session)
    toast.success('Stress monitoring started')
  }

  const stopMonitoring = () => {
    setIsMonitoring(false)
    
    if (activeSession) {
      const completedSession: StressSession = {
        ...activeSession,
        endTime: new Date().toISOString(),
        notes: sessionNotes || undefined,
      }
      
      setStressSessions(current => [...(current || []), completedSession])
      setActiveSession(null)
      setSessionNotes('')
      toast.success('Session saved successfully')
    }
  }

  const toggleFactor = (factorId: string) => {
    setSelectedFactors(prev => 
      prev.includes(factorId) 
        ? prev.filter(f => f !== factorId)
        : [...prev, factorId]
    )
  }

  const generateSampleData = () => {
    const sampleReadings: CortisolReading[] = []
    const now = Date.now()
    
    for (let i = 24; i >= 0; i--) {
      const timestamp = new Date(now - i * 60 * 60 * 1000)
      const hour = timestamp.getHours()
      
      let baseLevel = 15
      if (hour >= 6 && hour < 9) baseLevel = 35
      else if (hour >= 9 && hour < 12) baseLevel = 25
      else if (hour >= 12 && hour < 18) baseLevel = 20
      else if (hour >= 18 && hour < 22) baseLevel = 18
      else baseLevel = 12
      
      const variation = (Math.random() - 0.5) * 8
      const level = Math.max(5, Math.min(100, baseLevel + variation))
      
      sampleReadings.push({
        id: `sample-${i}`,
        level,
        timestamp: timestamp.toISOString(),
        source: 'simulated',
        stressScore: (level / 100) * 100,
      })
    }
    
    setCortisolReadings(sampleReadings)
    toast.success('Generated 24 hours of sample data')
  }

  const recentReadings = (cortisolReadings || []).slice(-20)
  const latestReading = recentReadings[recentReadings.length - 1]
  const currentRange = getCortisolRange(currentCortisol)
  
  const averageCortisol = recentReadings.length > 0
    ? recentReadings.reduce((sum, r) => sum + r.level, 0) / recentReadings.length
    : 0

  const peakCortisol = recentReadings.length > 0
    ? Math.max(...recentReadings.map(r => r.level))
    : 0

  const lowestCortisol = recentReadings.length > 0
    ? Math.min(...recentReadings.map(r => r.level))
    : 0

  let trend: 'up' | 'down' | 'stable' = 'stable'
  if (recentReadings.length >= 2) {
    const recent = recentReadings.slice(-5)
    const older = recentReadings.slice(-10, -5)
    if (older.length > 0 && recent.length > 0) {
      const recentAvg = recent.reduce((sum, r) => sum + r.level, 0) / recent.length
      const olderAvg = older.reduce((sum, r) => sum + r.level, 0) / older.length
      const change = ((recentAvg - olderAvg) / olderAvg) * 100
      if (change > 10) trend = 'up'
      else if (change < -10) trend = 'down'
    }
  }

  const TrendIcon = trend === 'up' ? TrendUp : trend === 'down' ? TrendDown : Minus

  const unacknowledgedAlerts = (stressAlerts || []).filter(a => !a.acknowledged).slice(-5)

  const acknowledgeAlert = (alertId: string) => {
    setStressAlerts(current =>
      (current || []).map(a =>
        a.id === alertId ? { ...a, acknowledged: true } : a
      )
    )
  }

  const clearAllAlerts = () => {
    setStressAlerts(current =>
      (current || []).map(a => ({ ...a, acknowledged: true }))
    )
    toast.success('All alerts cleared')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Stress Level Monitoring</h2>
          <p className="text-muted-foreground">Real-time cortisol tracking and stress analysis</p>
        </div>
        <div className="flex gap-2">
          {!isMonitoring && recentReadings.length === 0 && (
            <Button
              onClick={generateSampleData}
              variant="outline"
              className="border-accent/50 hover:bg-accent/10"
            >
              <Sparkle size={18} className="mr-2" />
              Generate Sample Data
            </Button>
          )}
          <Button
            onClick={() => setShowAlertSettings(!showAlertSettings)}
            variant="outline"
            className={cn(
              "border-primary/50 hover:bg-primary/10",
              alertSettings?.enabled && "bg-primary/10"
            )}
          >
            {alertSettings?.enabled ? (
              <Bell size={18} weight="fill" className="mr-2 text-primary" />
            ) : (
              <BellSlash size={18} className="mr-2" />
            )}
            Alert Settings
          </Button>
          <Button
            onClick={isMonitoring ? stopMonitoring : startMonitoring}
            className={cn(
              "glow-effect",
              isMonitoring ? "bg-destructive hover:bg-destructive/90" : "bg-accent hover:bg-accent/90"
            )}
          >
            {isMonitoring ? (
              <>
                <Pause size={18} weight="fill" className="mr-2" />
                Stop Monitoring
              </>
            ) : (
              <>
                <Play size={18} weight="fill" className="mr-2" />
                Start Monitoring
              </>
            )}
          </Button>
        </div>
      </div>

      {showAlertSettings && alertSettings && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
        >
          <Card className="border-primary/30 bg-card/80 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell size={24} className="text-primary" weight="duotone" />
                Alert Settings
              </CardTitle>
              <CardDescription>Configure stress alert thresholds and notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Enable Alerts</Label>
                  <p className="text-sm text-muted-foreground">Receive notifications when thresholds are exceeded</p>
                </div>
                <Switch
                  checked={alertSettings.enabled}
                  onCheckedChange={(checked) =>
                    setAlertSettings(current => ({ ...current!, enabled: checked }))
                  }
                />
              </div>

              {alertSettings.enabled && (
                <>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Elevated Threshold</Label>
                        <Badge variant="outline" className="border-yellow-500 text-yellow-500">
                          {alertSettings.elevatedThreshold} μg/dL
                        </Badge>
                      </div>
                      <Input
                        type="number"
                        min="10"
                        max="100"
                        value={alertSettings.elevatedThreshold}
                        onChange={(e) =>
                          setAlertSettings(current => ({
                            ...current!,
                            elevatedThreshold: parseFloat(e.target.value) || 23
                          }))
                        }
                        className="bg-background"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>High Threshold</Label>
                        <Badge variant="outline" className="border-orange-500 text-orange-500">
                          {alertSettings.highThreshold} μg/dL
                        </Badge>
                      </div>
                      <Input
                        type="number"
                        min="10"
                        max="100"
                        value={alertSettings.highThreshold}
                        onChange={(e) =>
                          setAlertSettings(current => ({
                            ...current!,
                            highThreshold: parseFloat(e.target.value) || 40
                          }))
                        }
                        className="bg-background"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Critical Threshold</Label>
                        <Badge variant="outline" className="border-destructive text-destructive">
                          {alertSettings.criticalThreshold} μg/dL
                        </Badge>
                      </div>
                      <Input
                        type="number"
                        min="10"
                        max="100"
                        value={alertSettings.criticalThreshold}
                        onChange={(e) =>
                          setAlertSettings(current => ({
                            ...current!,
                            criticalThreshold: parseFloat(e.target.value) || 60
                          }))
                        }
                        className="bg-background"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Sound Alerts</Label>
                      <p className="text-sm text-muted-foreground">Play sound for critical alerts</p>
                    </div>
                    <Switch
                      checked={alertSettings.soundEnabled}
                      onCheckedChange={(checked) =>
                        setAlertSettings(current => ({ ...current!, soundEnabled: checked }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Persistent Notifications</Label>
                      <p className="text-sm text-muted-foreground">Keep critical alerts visible until acknowledged</p>
                    </div>
                    <Switch
                      checked={alertSettings.persistentNotifications}
                      onCheckedChange={(checked) =>
                        setAlertSettings(current => ({ ...current!, persistentNotifications: checked }))
                      }
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {unacknowledgedAlerts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-destructive/50 bg-destructive/5 backdrop-blur-xl">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Warning size={24} className="text-destructive" weight="fill" />
                  <CardTitle className="text-destructive">Active Stress Alerts</CardTitle>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={clearAllAlerts}
                  className="border-destructive/30 hover:bg-destructive/10"
                >
                  Clear All
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <AnimatePresence>
                {unacknowledgedAlerts.map((alert, idx) => (
                  <motion.div
                    key={alert.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: idx * 0.05 }}
                    className={cn(
                      "p-4 rounded-lg border flex items-start justify-between gap-3",
                      alert.severity === 'critical' && "bg-destructive/10 border-destructive/30",
                      alert.severity === 'high' && "bg-orange-500/10 border-orange-500/30",
                      alert.severity === 'elevated' && "bg-yellow-500/10 border-yellow-500/30"
                    )}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={cn(
                          alert.severity === 'critical' && 'bg-destructive',
                          alert.severity === 'high' && 'bg-orange-500',
                          alert.severity === 'elevated' && 'bg-yellow-500'
                        )}>
                          {alert.severity.toUpperCase()}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(alert.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-foreground mb-1">
                        {alert.message}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Threshold: {alert.threshold} μg/dL exceeded
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => acknowledgeAlert(alert.id)}
                      className="shrink-0"
                    >
                      Acknowledge
                    </Button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-border bg-card/50 backdrop-blur-xl">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Brain size={24} className="text-primary" weight="duotone" />
                  Real-Time Cortisol Level
                </CardTitle>
                <CardDescription>Live stress hormone monitoring</CardDescription>
              </div>
              <Badge variant="outline" className={cn(trend === 'up' && 'border-destructive text-destructive', trend === 'down' && 'border-accent text-accent')}>
                <TrendIcon size={14} className="mr-1" weight="bold" />
                {trend}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="relative">
              <div className="text-center mb-6">
                <motion.div
                  animate={{
                    scale: isMonitoring ? [1, 1.05, 1] : 1,
                  }}
                  transition={{
                    duration: 2,
                    repeat: isMonitoring ? Infinity : 0,
                    ease: "easeInOut"
                  }}
                  className="inline-block"
                >
                  <div className={cn(
                    "text-7xl font-bold font-mono mb-2",
                    currentRange.color
                  )}>
                    {currentCortisol.toFixed(1)}
                  </div>
                </motion.div>
                <div className="text-sm text-muted-foreground mb-1">μg/dL (micrograms per deciliter)</div>
                <Badge className={cn(
                  "text-base px-4 py-1",
                  currentRange.label === 'Optimal' && 'bg-accent',
                  currentRange.label === 'Elevated' && 'bg-yellow-500',
                  currentRange.label === 'High' && 'bg-orange-500',
                  currentRange.label === 'Critical' && 'bg-destructive'
                )}>
                  {currentRange.label}
                </Badge>
              </div>

              <div className="relative h-4 bg-secondary/30 rounded-full overflow-hidden mb-2">
                <div className="absolute inset-y-0 left-0 right-0 flex">
                  <div className="w-[23%] bg-accent/30" />
                  <div className="w-[17%] bg-yellow-500/30" />
                  <div className="w-[20%] bg-orange-500/30" />
                  <div className="w-[40%] bg-destructive/30" />
                </div>
                <motion.div
                  className={cn(
                    "absolute inset-y-0 left-0 rounded-full",
                    currentRange.label === 'Optimal' && 'bg-accent',
                    currentRange.label === 'Elevated' && 'bg-yellow-500',
                    currentRange.label === 'High' && 'bg-orange-500',
                    currentRange.label === 'Critical' && 'bg-destructive'
                  )}
                  animate={{ width: `${currentCortisol}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>

              <div className="flex justify-between text-xs text-muted-foreground mb-6">
                <span>0</span>
                <span>23</span>
                <span>40</span>
                <span>60</span>
                <span>100</span>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-1">Average (20 readings)</div>
                  <div className="text-xl font-bold text-foreground font-mono">{averageCortisol.toFixed(1)}</div>
                </div>
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-1">Peak</div>
                  <div className="text-xl font-bold text-destructive font-mono">{peakCortisol.toFixed(1)}</div>
                </div>
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-1">Lowest</div>
                  <div className="text-xl font-bold text-accent font-mono">{lowestCortisol.toFixed(1)}</div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                  <Heart size={18} className="text-primary" weight="fill" />
                  Stress Score
                </h4>
                <div className="flex items-center gap-3 mb-2">
                  <Progress value={currentStressScore} className="flex-1 h-3" />
                  <span className="text-2xl font-bold text-primary font-mono w-16 text-right">
                    {currentStressScore.toFixed(0)}%
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {currentStressScore < 30 && "Low stress - You're in a calm state"}
                  {currentStressScore >= 30 && currentStressScore < 60 && "Moderate stress - Consider relaxation techniques"}
                  {currentStressScore >= 60 && currentStressScore < 80 && "High stress - Take action to reduce stress"}
                  {currentStressScore >= 80 && "Very high stress - Immediate intervention recommended"}
                </p>
              </div>
            </div>

            {isMonitoring && recentReadings.length > 1 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-32 relative"
              >
                <div className="absolute inset-0 flex items-end gap-1">
                  {recentReadings.slice(-30).map((reading, idx) => {
                    const height = (reading.level / 100) * 100
                    const range = getCortisolRange(reading.level)
                    return (
                      <motion.div
                        key={reading.id}
                        initial={{ height: 0 }}
                        animate={{ height: `${height}%` }}
                        className={cn(
                          "flex-1 rounded-t transition-colors",
                          range.label === 'Optimal' && 'bg-accent/60',
                          range.label === 'Elevated' && 'bg-yellow-500/60',
                          range.label === 'High' && 'bg-orange-500/60',
                          range.label === 'Critical' && 'bg-destructive/60'
                        )}
                        style={{ minHeight: '2px' }}
                      />
                    )
                  })}
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-border bg-card/50 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-base">Stress Factors</CardTitle>
              <CardDescription className="text-xs">Select active stressors</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {STRESS_FACTORS.map(factor => {
                const Icon = factor.icon
                const isSelected = selectedFactors.includes(factor.id)
                return (
                  <motion.button
                    key={factor.id}
                    onClick={() => toggleFactor(factor.id)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={cn(
                      "w-full p-3 rounded-lg border transition-all text-left",
                      isSelected 
                        ? "border-primary bg-primary/10 text-foreground" 
                        : "border-border bg-secondary/20 text-muted-foreground hover:border-primary/50"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Icon size={18} weight={isSelected ? "fill" : "regular"} className={isSelected ? "text-primary" : ""} />
                      <span className="text-sm font-medium">{factor.label}</span>
                    </div>
                  </motion.button>
                )
              })}
            </CardContent>
          </Card>

          {isMonitoring && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="border-border bg-card/50 backdrop-blur-xl">
                <CardHeader>
                  <CardTitle className="text-base">Session Notes</CardTitle>
                  <CardDescription className="text-xs">Document this stress session</CardDescription>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={sessionNotes}
                    onChange={(e) => setSessionNotes(e.target.value)}
                    placeholder="What triggered this stress? How are you feeling?"
                    className="bg-background border-input min-h-[100px] text-sm"
                  />
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>

      {(stressSessions || []).length > 0 && (
        <Card className="border-border bg-card/50 backdrop-blur-xl">
          <CardHeader>
            <CardTitle>Stress History</CardTitle>
            <CardDescription>Previous monitoring sessions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stressSessions || [])
                .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())
                .slice(0, 5)
                .map(session => {
                  const duration = session.endTime 
                    ? Math.round((new Date(session.endTime).getTime() - new Date(session.startTime).getTime()) / 60000)
                    : 0
                  const range = getCortisolRange(session.peakCortisol)
                  
                  return (
                    <div key={session.id} className="p-4 rounded-lg bg-secondary/20 border border-border">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="text-sm font-semibold text-foreground">
                            {new Date(session.startTime).toLocaleString()}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Duration: {duration} minutes
                          </div>
                        </div>
                        <Badge className={cn(
                          range.label === 'Optimal' && 'bg-accent',
                          range.label === 'Elevated' && 'bg-yellow-500',
                          range.label === 'High' && 'bg-orange-500',
                          range.label === 'Critical' && 'bg-destructive'
                        )}>
                          Peak: {session.peakCortisol.toFixed(1)}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 mb-3 text-xs">
                        <div>
                          <span className="text-muted-foreground">Avg: </span>
                          <span className="font-mono text-foreground">{session.averageCortisol.toFixed(1)}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Stress: </span>
                          <span className="font-mono text-foreground">{session.stressScore.toFixed(0)}%</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Triggers: </span>
                          <span className="font-mono text-foreground">{session.triggers.length}</span>
                        </div>
                      </div>

                      {session.triggers.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {session.triggers.map(trigger => (
                            <Badge key={trigger.id} variant="outline" className="text-xs">
                              {trigger.name}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {session.notes && (
                        <p className="text-xs text-muted-foreground italic mt-2">
                          {session.notes}
                        </p>
                      )}
                    </div>
                  )
                })}
            </div>
          </CardContent>
        </Card>
      )}

      {(stressAlerts || []).filter(a => a.acknowledged).length > 0 && (
        <Card className="border-border bg-card/50 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell size={24} className="text-primary" weight="duotone" />
              Alert History
            </CardTitle>
            <CardDescription>Previously acknowledged stress alerts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
              {(stressAlerts || [])
                .filter(a => a.acknowledged)
                .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                .slice(0, 20)
                .map((alert, idx) => (
                  <motion.div
                    key={alert.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.02 }}
                    className={cn(
                      "p-3 rounded-lg border text-sm",
                      alert.severity === 'critical' && "bg-destructive/5 border-destructive/20",
                      alert.severity === 'high' && "bg-orange-500/5 border-orange-500/20",
                      alert.severity === 'elevated' && "bg-yellow-500/5 border-yellow-500/20"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs",
                          alert.severity === 'critical' && 'border-destructive text-destructive',
                          alert.severity === 'high' && 'border-orange-500 text-orange-500',
                          alert.severity === 'elevated' && 'border-yellow-500 text-yellow-500'
                        )}
                      >
                        {alert.severity}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(alert.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-foreground/80 text-xs mb-1">
                      Cortisol: {alert.cortisolLevel.toFixed(1)} μg/dL (Threshold: {alert.threshold})
                    </p>
                  </motion.div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {recentReadings.length === 0 && !isMonitoring && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-16 px-6 border-2 border-dashed border-border rounded-xl bg-card/30"
        >
          <Brain size={64} className="mx-auto text-primary mb-4" weight="duotone" />
          <h3 className="text-xl font-semibold text-foreground mb-2">Start Stress Monitoring</h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Track your cortisol levels in real-time to understand and manage your stress response
          </p>
          <div className="flex gap-2 justify-center">
            <Button onClick={startMonitoring} className="bg-accent hover:bg-accent/90 glow-accent">
              <Play size={20} weight="fill" className="mr-2" />
              Begin Monitoring
            </Button>
            <Button onClick={generateSampleData} variant="outline">
              <Sparkle size={20} className="mr-2" />
              View Sample Data
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  )
}
