import { useState, useEffect, useRef } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Drop, Play, Pause, ArrowsClockwise, Pulse, Warning } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { BiometricReading } from '@/lib/types'

interface SpO2Reading {
  timestamp: number
  spo2: number
  pulseRate: number
  perfusionIndex: number
}

interface SpO2History {
  time: string
  spo2: number
  status: 'normal' | 'low' | 'critical'
}

export function SpO2Monitor() {
  const [readings, setReadings] = useKV<BiometricReading[]>('biometric-readings', [])
  const [isMonitoring, setIsMonitoring] = useState(false)
  const [currentReading, setCurrentReading] = useState<SpO2Reading | null>(null)
  const [history, setHistory] = useState<SpO2History[]>([])
  const [waveformData, setWaveformData] = useState<number[]>(new Array(100).fill(0))
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationFrameRef = useRef<number | undefined>(undefined)
  const waveformIndexRef = useRef(0)

  const getSpO2Status = (spo2: number): 'normal' | 'low' | 'critical' => {
    if (spo2 >= 95) return 'normal'
    if (spo2 >= 90) return 'low'
    return 'critical'
  }

  const getPerfusionStatus = (pi: number): string => {
    if (pi >= 4) return 'Excellent'
    if (pi >= 1) return 'Good'
    if (pi >= 0.3) return 'Acceptable'
    return 'Poor'
  }

  const generateRealisticSpO2 = (previousValue: number = 97): number => {
    const baseSpO2 = 97
    const targetSpO2 = previousValue || baseSpO2
    const variation = (Math.random() - 0.5) * 0.5
    const newValue = targetSpO2 + variation
    return Math.max(88, Math.min(100, newValue))
  }

  const generatePulseRate = (previousValue?: number): number => {
    const basePulse = 72
    const targetPulse = previousValue || basePulse
    const variation = (Math.random() - 0.5) * 2
    const newValue = targetPulse + variation
    return Math.max(50, Math.min(120, newValue))
  }

  const generatePerfusionIndex = (): number => {
    return 2 + Math.random() * 6
  }

  const generateWaveformPoint = (phase: number): number => {
    const baseValue = 50
    const amplitude = 40
    const pulsePhase = (phase % 100) / 100
    
    if (pulsePhase < 0.15) {
      return baseValue + amplitude * Math.sin(pulsePhase * Math.PI / 0.15)
    } else if (pulsePhase < 0.3) {
      return baseValue + amplitude * 0.3 * Math.sin((pulsePhase - 0.15) * Math.PI / 0.15)
    } else {
      return baseValue + amplitude * 0.1 * Math.sin((pulsePhase - 0.3) * Math.PI / 0.7)
    }
  }

  const drawWaveform = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height

    ctx.fillStyle = 'oklch(0.18 0.03 265)'
    ctx.fillRect(0, 0, width, height)

    ctx.strokeStyle = 'oklch(0.30 0.04 265 / 0.3)'
    ctx.lineWidth = 1
    for (let i = 0; i < width; i += 20) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, height)
      ctx.stroke()
    }
    for (let i = 0; i < height; i += 20) {
      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(width, i)
      ctx.stroke()
    }

    const gradient = ctx.createLinearGradient(0, 0, width, 0)
    gradient.addColorStop(0, 'oklch(0.80 0.20 150 / 0.2)')
    gradient.addColorStop(0.5, 'oklch(0.80 0.20 150 / 0.8)')
    gradient.addColorStop(1, 'oklch(0.80 0.20 150)')

    ctx.strokeStyle = gradient
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    ctx.beginPath()
    waveformData.forEach((value, index) => {
      const x = (index / waveformData.length) * width
      const y = height - (value / 100) * height
      if (index === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    })
    ctx.stroke()

    ctx.shadowColor = 'oklch(0.80 0.20 150)'
    ctx.shadowBlur = 15
    ctx.stroke()
    ctx.shadowBlur = 0
  }

  useEffect(() => {
    if (isMonitoring) {
      const monitoringInterval = setInterval(() => {
        const newReading: SpO2Reading = {
          timestamp: Date.now(),
          spo2: generateRealisticSpO2(currentReading?.spo2),
          pulseRate: generatePulseRate(currentReading?.pulseRate),
          perfusionIndex: generatePerfusionIndex(),
        }
        setCurrentReading(newReading)

        const historyEntry: SpO2History = {
          time: new Date().toLocaleTimeString(),
          spo2: newReading.spo2,
          status: getSpO2Status(newReading.spo2),
        }
        setHistory(prev => [...prev.slice(-19), historyEntry])
      }, 2000)

      const animate = () => {
        waveformIndexRef.current += 2
        const newPoint = generateWaveformPoint(waveformIndexRef.current)
        
        setWaveformData(prev => {
          const newData = [...prev.slice(1), newPoint]
          return newData
        })
        
        animationFrameRef.current = requestAnimationFrame(animate)
      }
      animate()

      return () => {
        clearInterval(monitoringInterval)
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
        }
      }
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [isMonitoring, currentReading])

  useEffect(() => {
    drawWaveform()
  }, [waveformData])

  const handleStartMonitoring = () => {
    setIsMonitoring(true)
    setHistory([])
    toast.success('SpO2 monitoring started')
  }

  const handleStopMonitoring = () => {
    setIsMonitoring(false)
    
    if (currentReading) {
      const reading: BiometricReading = {
        id: Date.now().toString(),
        type: 'blood-oxygen',
        value: currentReading.spo2,
        unit: '%',
        timestamp: new Date().toISOString(),
        source: 'device',
        deviceName: 'SpO2 Monitor',
        quality: 'good',
        notes: `Pulse Rate: ${currentReading.pulseRate.toFixed(0)} bpm, PI: ${currentReading.perfusionIndex.toFixed(1)}%`,
      }
      
      setReadings(current => [...(current || []), reading])
      toast.success('Reading saved to biometric history')
    }
  }

  const handleReset = () => {
    setCurrentReading(null)
    setHistory([])
    setWaveformData(new Array(100).fill(0))
    waveformIndexRef.current = 0
  }

  const status = currentReading ? getSpO2Status(currentReading.spo2) : null
  const perfusionStatus = currentReading ? getPerfusionStatus(currentReading.perfusionIndex) : null

  return (
    <div className="space-y-4">
      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-accent/20 text-accent">
                <Drop size={28} weight="fill" />
              </div>
              <div>
                <CardTitle className="text-2xl">Blood Oxygen Monitor (SpO2)</CardTitle>
                <CardDescription>Real-time pulse oximetry with waveform visualization</CardDescription>
              </div>
            </div>
            <div className="flex gap-2">
              {!isMonitoring ? (
                <Button 
                  onClick={handleStartMonitoring}
                  className="bg-accent hover:bg-accent/90 glow-accent"
                >
                  <Play size={18} weight="fill" className="mr-2" />
                  Start Monitoring
                </Button>
              ) : (
                <>
                  <Button 
                    onClick={handleStopMonitoring}
                    variant="outline"
                    className="border-destructive/50 hover:bg-destructive/10"
                  >
                    <Pause size={18} weight="fill" className="mr-2" />
                    Stop & Save
                  </Button>
                  <Button 
                    onClick={handleReset}
                    variant="outline"
                    className="border-primary/50 hover:bg-primary/10"
                  >
                    <ArrowsClockwise size={18} weight="bold" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className={cn(
              "border-2 transition-all duration-300",
              status === 'normal' && "border-accent bg-accent/5",
              status === 'low' && "border-yellow-500 bg-yellow-500/5",
              status === 'critical' && "border-destructive bg-destructive/5"
            )}>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Drop size={24} weight="fill" className={cn(
                      status === 'normal' && "text-accent",
                      status === 'low' && "text-yellow-500",
                      status === 'critical' && "text-destructive"
                    )} />
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                      SpO2 Level
                    </h3>
                  </div>
                  <AnimatePresence mode="wait">
                    {currentReading && (
                      <motion.div
                        key={currentReading.timestamp}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="text-6xl font-bold font-mono text-foreground mb-2">
                          {currentReading.spo2.toFixed(1)}
                          <span className="text-2xl text-muted-foreground ml-1">%</span>
                        </div>
                        {status && (
                          <Badge 
                            variant="outline"
                            className={cn(
                              "text-sm px-3 py-1",
                              status === 'normal' && "border-accent text-accent",
                              status === 'low' && "border-yellow-500 text-yellow-500",
                              status === 'critical' && "border-destructive text-destructive"
                            )}
                          >
                            {status === 'normal' && '✓ Normal'}
                            {status === 'low' && '⚠ Low'}
                            {status === 'critical' && '⚠ Critical'}
                          </Badge>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {!currentReading && (
                    <div className="text-4xl font-bold font-mono text-muted-foreground mb-2">
                      --
                      <span className="text-xl text-muted-foreground ml-1">%</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Pulse size={24} weight="fill" className="text-primary" />
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                      Pulse Rate
                    </h3>
                  </div>
                  <AnimatePresence mode="wait">
                    {currentReading && (
                      <motion.div
                        key={`pulse-${currentReading.timestamp}`}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="text-6xl font-bold font-mono text-foreground mb-2">
                          {currentReading.pulseRate.toFixed(0)}
                          <span className="text-2xl text-muted-foreground ml-1">bpm</span>
                        </div>
                        <Badge variant="outline" className="text-sm border-primary text-primary px-3 py-1">
                          {currentReading.pulseRate < 60 ? 'Low' : 
                           currentReading.pulseRate > 100 ? 'High' : 'Normal'}
                        </Badge>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {!currentReading && (
                    <div className="text-4xl font-bold font-mono text-muted-foreground mb-2">
                      --
                      <span className="text-xl text-muted-foreground ml-1">bpm</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Drop size={24} weight="duotone" className="text-primary" />
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                      Perfusion Index
                    </h3>
                  </div>
                  <AnimatePresence mode="wait">
                    {currentReading && (
                      <motion.div
                        key={`pi-${currentReading.timestamp}`}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="text-6xl font-bold font-mono text-foreground mb-2">
                          {currentReading.perfusionIndex.toFixed(1)}
                          <span className="text-2xl text-muted-foreground ml-1">%</span>
                        </div>
                        {perfusionStatus && (
                          <Badge variant="outline" className="text-sm border-primary text-primary px-3 py-1">
                            {perfusionStatus}
                          </Badge>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {!currentReading && (
                    <div className="text-4xl font-bold font-mono text-muted-foreground mb-2">
                      --
                      <span className="text-xl text-muted-foreground ml-1">%</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-border bg-gradient-to-br from-card via-card to-card/50 overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Plethysmograph Waveform</CardTitle>
                {isMonitoring && (
                  <motion.div
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="flex items-center gap-2"
                  >
                    <div className="w-2 h-2 rounded-full bg-accent"></div>
                    <span className="text-xs text-accent font-semibold">LIVE</span>
                  </motion.div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative rounded-lg overflow-hidden border border-border bg-[oklch(0.15_0.02_265)]">
                <canvas
                  ref={canvasRef}
                  width={800}
                  height={200}
                  className="w-full h-[200px]"
                />
                {!isMonitoring && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm">
                    <div className="text-center">
                      <Drop size={48} className="mx-auto mb-3 text-muted-foreground" weight="duotone" />
                      <p className="text-muted-foreground">Start monitoring to see waveform</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-accent"></div>
                  <span>Systolic Peak</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-accent/50"></div>
                  <span>Dicrotic Notch</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-accent/30"></div>
                  <span>Diastolic Phase</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {history.length > 0 && (
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-lg">Reading History</CardTitle>
                <CardDescription>Last 20 measurements from current session</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                  {[...history].reverse().map((entry, index) => (
                    <motion.div
                      key={`${entry.time}-${index}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border"
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "p-2 rounded-lg",
                          entry.status === 'normal' && "bg-accent/20 text-accent",
                          entry.status === 'low' && "bg-yellow-500/20 text-yellow-500",
                          entry.status === 'critical' && "bg-destructive/20 text-destructive"
                        )}>
                          <Drop size={20} weight="fill" />
                        </div>
                        <div>
                          <div className="font-semibold text-foreground font-mono">
                            {entry.spo2.toFixed(1)}%
                          </div>
                          <div className="text-xs text-muted-foreground">{entry.time}</div>
                        </div>
                      </div>
                      <Badge 
                        variant="outline"
                        className={cn(
                          entry.status === 'normal' && "border-accent text-accent",
                          entry.status === 'low' && "border-yellow-500 text-yellow-500",
                          entry.status === 'critical' && "border-destructive text-destructive"
                        )}
                      >
                        {entry.status}
                      </Badge>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {status === 'critical' && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 border-2 border-destructive bg-destructive/10 rounded-xl"
            >
              <div className="flex items-start gap-3">
                <Warning size={24} className="text-destructive mt-1" weight="fill" />
                <div>
                  <h3 className="font-semibold text-destructive mb-1">Critical SpO2 Level</h3>
                  <p className="text-sm text-foreground/80">
                    Blood oxygen saturation below 90% requires immediate medical attention. 
                    If this is a real reading, contact emergency services.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          <div className="p-4 border border-border rounded-xl bg-secondary/20">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <Drop size={20} weight="fill" className="text-primary" />
              Understanding SpO2 Readings
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full bg-accent"></div>
                  <span className="font-semibold text-accent">Normal (95-100%)</span>
                </div>
                <p className="text-muted-foreground text-xs">
                  Healthy oxygen saturation range for most individuals
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span className="font-semibold text-yellow-500">Low (90-94%)</span>
                </div>
                <p className="text-muted-foreground text-xs">
                  May indicate hypoxemia, consult healthcare provider
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full bg-destructive"></div>
                  <span className="font-semibold text-destructive">Critical (&lt;90%)</span>
                </div>
                <p className="text-muted-foreground text-xs">
                  Severe hypoxemia, seek immediate medical attention
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
