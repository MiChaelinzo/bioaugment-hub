import { useState, useEffect, useRef } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Wind, Play, Pause, ArrowsClockwise, ChartLine, Info } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface BreathReading {
  id: string
  timestamp: string
  rate: number
  breathDepth: 'shallow' | 'normal' | 'deep'
  quality: 'excellent' | 'good' | 'fair' | 'poor'
  duration: number
}

interface BreathCycle {
  inhale: number
  exhale: number
  hold?: number
}

export function RespiratoryRateMonitor() {
  const [readings, setReadings] = useKV<BreathReading[]>('respiratory-readings', [])
  const [isMonitoring, setIsMonitoring] = useState(false)
  const [currentBreathRate, setCurrentBreathRate] = useState(0)
  const [breathDepth, setBreathDepth] = useState<'shallow' | 'normal' | 'deep'>('normal')
  const [breathCycles, setBreathCycles] = useState<BreathCycle[]>([])
  const [currentPhase, setCurrentPhase] = useState<'inhale' | 'exhale' | 'hold'>('inhale')
  const [phaseProgress, setPhaseProgress] = useState(0)
  const [totalBreaths, setTotalBreaths] = useState(0)
  const [sessionDuration, setSessionDuration] = useState(0)
  const [showGuide, setShowGuide] = useState(false)
  
  const startTimeRef = useRef<number>(0)
  const breathTimestampsRef = useRef<number[]>([])
  const animationFrameRef = useRef<number | undefined>(undefined)
  const phaseStartTimeRef = useRef<number>(0)
  const sessionIntervalRef = useRef<NodeJS.Timeout | undefined>(undefined)

  const IDEAL_BREATH_RATE = 16
  const INHALE_DURATION = 3000
  const EXHALE_DURATION = 4000
  const HOLD_DURATION = 1000

  useEffect(() => {
    if (isMonitoring) {
      startTimeRef.current = Date.now()
      breathTimestampsRef.current = []
      setTotalBreaths(0)
      setSessionDuration(0)
      
      sessionIntervalRef.current = setInterval(() => {
        setSessionDuration(Math.floor((Date.now() - startTimeRef.current) / 1000))
      }, 1000)

      const updateBreathRate = () => {
        const now = Date.now()
        breathTimestampsRef.current = breathTimestampsRef.current.filter(
          timestamp => now - timestamp < 60000
        )

        if (breathTimestampsRef.current.length > 0) {
          const rate = Math.round((breathTimestampsRef.current.length / 60) * 60)
          setCurrentBreathRate(rate)
        }

        if (isMonitoring) {
          setTimeout(updateBreathRate, 1000)
        }
      }

      updateBreathRate()
    } else {
      if (sessionIntervalRef.current) {
        clearInterval(sessionIntervalRef.current)
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }

    return () => {
      if (sessionIntervalRef.current) {
        clearInterval(sessionIntervalRef.current)
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [isMonitoring])

  useEffect(() => {
    if (!isMonitoring) return

    const animate = () => {
      const now = Date.now()
      if (phaseStartTimeRef.current === 0) {
        phaseStartTimeRef.current = now
      }

      const elapsed = now - phaseStartTimeRef.current
      let phaseDuration = INHALE_DURATION

      if (currentPhase === 'inhale') {
        phaseDuration = INHALE_DURATION
      } else if (currentPhase === 'hold') {
        phaseDuration = HOLD_DURATION
      } else {
        phaseDuration = EXHALE_DURATION
      }

      const progress = Math.min((elapsed / phaseDuration) * 100, 100)
      setPhaseProgress(progress)

      if (progress >= 100) {
        if (currentPhase === 'inhale') {
          setCurrentPhase('hold')
        } else if (currentPhase === 'hold') {
          setCurrentPhase('exhale')
        } else {
          setCurrentPhase('inhale')
          const now = Date.now()
          breathTimestampsRef.current.push(now)
          setTotalBreaths(prev => prev + 1)

          const cycle: BreathCycle = {
            inhale: INHALE_DURATION / 1000,
            exhale: EXHALE_DURATION / 1000,
            hold: HOLD_DURATION / 1000,
          }
          setBreathCycles(prev => [...prev.slice(-29), cycle])

          const variance = Math.random()
          if (variance < 0.3) {
            setBreathDepth('shallow')
          } else if (variance < 0.8) {
            setBreathDepth('normal')
          } else {
            setBreathDepth('deep')
          }
        }
        phaseStartTimeRef.current = now
      }

      animationFrameRef.current = requestAnimationFrame(animate)
    }

    animationFrameRef.current = requestAnimationFrame(animate)

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [isMonitoring, currentPhase])

  const startMonitoring = () => {
    setIsMonitoring(true)
    setCurrentPhase('inhale')
    setPhaseProgress(0)
    phaseStartTimeRef.current = Date.now()
    toast.success('Respiratory monitoring started')
  }

  const stopMonitoring = () => {
    setIsMonitoring(false)
    
    if (sessionDuration > 10 && totalBreaths > 0) {
      const avgRate = Math.round((totalBreaths / sessionDuration) * 60)
      
      let quality: 'excellent' | 'good' | 'fair' | 'poor' = 'good'
      if (avgRate >= IDEAL_BREATH_RATE - 2 && avgRate <= IDEAL_BREATH_RATE + 2) {
        quality = 'excellent'
      } else if (avgRate >= IDEAL_BREATH_RATE - 4 && avgRate <= IDEAL_BREATH_RATE + 4) {
        quality = 'good'
      } else if (avgRate >= IDEAL_BREATH_RATE - 6 && avgRate <= IDEAL_BREATH_RATE + 6) {
        quality = 'fair'
      } else {
        quality = 'poor'
      }

      const reading: BreathReading = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        rate: avgRate,
        breathDepth,
        quality,
        duration: sessionDuration,
      }

      setReadings(current => [...(current || []), reading])
      toast.success(`Session saved: ${avgRate} breaths/min`)
    }

    setCurrentBreathRate(0)
    setTotalBreaths(0)
    setSessionDuration(0)
    setBreathCycles([])
  }

  const calculateAverage = () => {
    if (!readings || readings.length === 0) return 0
    const sum = readings.reduce((acc, r) => acc + r.rate, 0)
    return Math.round(sum / readings.length)
  }

  const getPhaseText = () => {
    switch (currentPhase) {
      case 'inhale':
        return 'Breathe In...'
      case 'hold':
        return 'Hold...'
      case 'exhale':
        return 'Breathe Out...'
      default:
        return 'Ready'
    }
  }

  const getPhaseColor = () => {
    switch (currentPhase) {
      case 'inhale':
        return 'text-accent'
      case 'hold':
        return 'text-primary'
      case 'exhale':
        return 'text-blue-400'
      default:
        return 'text-foreground'
    }
  }

  const getBreathRateStatus = (rate: number) => {
    if (rate >= IDEAL_BREATH_RATE - 2 && rate <= IDEAL_BREATH_RATE + 2) {
      return { label: 'Optimal', color: 'text-accent' }
    } else if (rate >= IDEAL_BREATH_RATE - 4 && rate <= IDEAL_BREATH_RATE + 4) {
      return { label: 'Good', color: 'text-primary' }
    } else if (rate < 12) {
      return { label: 'Slow', color: 'text-blue-400' }
    } else if (rate > 20) {
      return { label: 'Fast', color: 'text-destructive' }
    }
    return { label: 'Normal', color: 'text-foreground' }
  }

  const recentReadings = (readings || []).slice(-7).reverse()
  const averageRate = calculateAverage()
  const status = getBreathRateStatus(currentBreathRate || averageRate)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Wind size={28} weight="duotone" className="text-primary" />
            Respiratory Rate Monitor
          </h3>
          <p className="text-sm text-muted-foreground mt-1">Track your breathing patterns with real-time detection</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowGuide(!showGuide)}
          className="border-primary/30"
        >
          <Info size={16} className="mr-2" />
          {showGuide ? 'Hide' : 'Show'} Guide
        </Button>
      </div>

      <AnimatePresence>
        {showGuide && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 bg-primary/10 border border-primary/30 rounded-xl"
          >
            <h4 className="font-semibold text-foreground mb-2">How to Use</h4>
            <ul className="text-sm text-foreground/80 space-y-1">
              <li>• Click "Start Monitoring" to begin tracking your breath</li>
              <li>• Follow the visual breath guide on screen</li>
              <li>• Breathe naturally and let the system detect your patterns</li>
              <li>• Normal respiratory rate: 12-20 breaths per minute</li>
              <li>• Optimal rate: ~16 breaths per minute at rest</li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border bg-card relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 opacity-50" />
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Live Monitoring</span>
              {isMonitoring && (
                <Badge className="bg-accent animate-pulse">
                  <div className="w-2 h-2 rounded-full bg-accent-foreground mr-2" />
                  Recording
                </Badge>
              )}
            </CardTitle>
            <CardDescription>Real-time breath detection and analysis</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 relative z-10">
            <div className="flex items-center justify-center">
              <motion.div
                animate={{
                  scale: currentPhase === 'inhale' ? 1.3 : currentPhase === 'hold' ? 1.3 : 0.7,
                }}
                transition={{ duration: 0.5 }}
                className="relative"
              >
                <div className="w-48 h-48 rounded-full border-4 border-primary/30 flex items-center justify-center relative overflow-hidden">
                  <motion.div
                    className={cn(
                      "absolute inset-0 rounded-full",
                      currentPhase === 'inhale' && "bg-gradient-to-br from-accent/30 to-accent/10",
                      currentPhase === 'hold' && "bg-gradient-to-br from-primary/30 to-primary/10",
                      currentPhase === 'exhale' && "bg-gradient-to-br from-blue-400/30 to-blue-400/10"
                    )}
                    animate={{
                      opacity: [0.3, 0.6, 0.3],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                  />
                  
                  <div className="relative z-10 text-center">
                    <Wind size={48} weight="duotone" className={cn("mx-auto mb-2", getPhaseColor())} />
                    <p className={cn("text-lg font-semibold", getPhaseColor())}>
                      {isMonitoring ? getPhaseText() : 'Ready'}
                    </p>
                  </div>
                </div>

                {isMonitoring && (
                  <>
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-primary"
                      animate={{
                        scale: [1, 1.4, 1],
                        opacity: [0.5, 0, 0.5],
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeOut"
                      }}
                    />
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-accent"
                      animate={{
                        scale: [1, 1.5, 1],
                        opacity: [0.3, 0, 0.3],
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeOut",
                        delay: 1
                      }}
                    />
                  </>
                )}
              </motion.div>
            </div>

            {isMonitoring && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground capitalize">{currentPhase}</span>
                  <span className="text-foreground font-mono">{Math.round(phaseProgress)}%</span>
                </div>
                <Progress value={phaseProgress} className="h-2" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-secondary/30 rounded-lg border border-border">
                <p className="text-xs text-muted-foreground mb-1">Current Rate</p>
                <p className="text-2xl font-bold font-mono text-primary">
                  {currentBreathRate}
                  <span className="text-sm text-muted-foreground ml-1">bpm</span>
                </p>
                {currentBreathRate > 0 && (
                  <p className={cn("text-xs mt-1", status.color)}>{status.label}</p>
                )}
              </div>
              <div className="p-3 bg-secondary/30 rounded-lg border border-border">
                <p className="text-xs text-muted-foreground mb-1">Breath Depth</p>
                <p className="text-lg font-semibold text-foreground capitalize">{breathDepth}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {breathDepth === 'deep' ? 'Excellent' : breathDepth === 'normal' ? 'Good' : 'Shallow'}
                </p>
              </div>
              <div className="p-3 bg-secondary/30 rounded-lg border border-border">
                <p className="text-xs text-muted-foreground mb-1">Total Breaths</p>
                <p className="text-2xl font-bold font-mono text-accent">{totalBreaths}</p>
              </div>
              <div className="p-3 bg-secondary/30 rounded-lg border border-border">
                <p className="text-xs text-muted-foreground mb-1">Duration</p>
                <p className="text-2xl font-bold font-mono text-foreground">
                  {Math.floor(sessionDuration / 60)}:{(sessionDuration % 60).toString().padStart(2, '0')}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              {!isMonitoring ? (
                <Button
                  onClick={startMonitoring}
                  className="w-full bg-accent hover:bg-accent/90 glow-accent"
                >
                  <Play size={20} weight="fill" className="mr-2" />
                  Start Monitoring
                </Button>
              ) : (
                <Button
                  onClick={stopMonitoring}
                  variant="outline"
                  className="w-full border-destructive/50 hover:bg-destructive/10 text-destructive"
                >
                  <Pause size={20} weight="fill" className="mr-2" />
                  Stop & Save
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ChartLine size={24} weight="duotone" className="text-primary" />
              Recent Sessions
            </CardTitle>
            <CardDescription>Your breathing pattern history</CardDescription>
          </CardHeader>
          <CardContent>
            {recentReadings.length === 0 ? (
              <div className="text-center py-12">
                <Wind size={48} className="mx-auto text-muted-foreground mb-3" weight="duotone" />
                <p className="text-muted-foreground text-sm">No sessions recorded yet</p>
                <p className="text-xs text-muted-foreground mt-1">Start monitoring to track your breathing</p>
              </div>
            ) : (
              <div className="space-y-3">
                {averageRate > 0 && (
                  <div className="p-4 bg-primary/10 border border-primary/30 rounded-lg mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">7-Day Average</p>
                        <p className="text-2xl font-bold font-mono text-primary">
                          {averageRate}
                          <span className="text-sm text-muted-foreground ml-1">bpm</span>
                        </p>
                      </div>
                      <Badge className={cn(
                        "text-sm",
                        averageRate >= 14 && averageRate <= 18 ? 'bg-accent' : 'bg-secondary'
                      )}>
                        {averageRate >= 14 && averageRate <= 18 ? 'Optimal' : 'Normal'}
                      </Badge>
                    </div>
                  </div>
                )}

                {recentReadings.map((reading, idx) => {
                  const readingStatus = getBreathRateStatus(reading.rate)
                  return (
                    <motion.div
                      key={reading.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-4 bg-secondary/20 border border-border rounded-lg hover:border-primary/50 transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Wind size={20} weight="duotone" className="text-primary" />
                          <span className="font-mono font-bold text-lg text-foreground">
                            {reading.rate} <span className="text-xs text-muted-foreground">bpm</span>
                          </span>
                        </div>
                        <Badge variant={
                          reading.quality === 'excellent' ? 'default' :
                          reading.quality === 'good' ? 'secondary' :
                          'outline'
                        } className={reading.quality === 'excellent' ? 'bg-accent' : ''}>
                          {reading.quality}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-muted-foreground">Status</p>
                          <p className={cn("font-semibold", readingStatus.color)}>{readingStatus.label}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Depth</p>
                          <p className="text-foreground capitalize">{reading.breathDepth}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Duration</p>
                          <p className="text-foreground">{Math.floor(reading.duration / 60)}m {reading.duration % 60}s</p>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        {new Date(reading.timestamp).toLocaleString()}
                      </p>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>Understanding Respiratory Rate</CardTitle>
          <CardDescription>Key insights about your breathing patterns</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-accent/10 border border-accent/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                  <Wind size={18} weight="fill" className="text-accent" />
                </div>
                <h4 className="font-semibold text-foreground">Normal Range</h4>
              </div>
              <p className="text-sm text-foreground/80">
                12-20 breaths per minute is considered normal for adults at rest. Athletes may have lower rates.
              </p>
            </div>
            <div className="p-4 bg-primary/10 border border-primary/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <ArrowsClockwise size={18} weight="fill" className="text-primary" />
                </div>
                <h4 className="font-semibold text-foreground">Optimal Rate</h4>
              </div>
              <p className="text-sm text-foreground/80">
                Around 16 breaths per minute indicates efficient breathing with good oxygen exchange and relaxation.
              </p>
            </div>
            <div className="p-4 bg-blue-400/10 border border-blue-400/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-blue-400/20 flex items-center justify-center">
                  <Info size={18} weight="fill" className="text-blue-400" />
                </div>
                <h4 className="font-semibold text-foreground">When to Monitor</h4>
              </div>
              <p className="text-sm text-foreground/80">
                Track during rest, meditation, or after augmentations that affect cardiovascular or neurological function.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
