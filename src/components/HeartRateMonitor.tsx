import { useState, useEffect, useRef } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Heart, Heartbeat, Lightning, TrendUp, TrendDown, Play, Pause, WifiHigh, WifiX, Warning } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface HeartRateReading {
  id: string
  bpm: number
  timestamp: string
  zone: 'resting' | 'light' | 'moderate' | 'vigorous' | 'maximum'
  quality: 'excellent' | 'good' | 'fair' | 'poor'
  context?: string
}

interface HeartRateStats {
  current: number
  resting: number
  average: number
  min: number
  max: number
  hrv: number
  trend: 'improving' | 'stable' | 'declining'
}

const HR_ZONES = {
  resting: { min: 0, max: 60, color: 'text-blue-400', bg: 'bg-blue-400/10', label: 'Resting' },
  light: { min: 60, max: 100, color: 'text-green-400', bg: 'bg-green-400/10', label: 'Light' },
  moderate: { min: 100, max: 140, color: 'text-yellow-400', bg: 'bg-yellow-400/10', label: 'Moderate' },
  vigorous: { min: 140, max: 170, color: 'text-orange-400', bg: 'bg-orange-400/10', label: 'Vigorous' },
  maximum: { min: 170, max: 220, color: 'text-red-400', bg: 'bg-red-400/10', label: 'Maximum' },
}

export function HeartRateMonitor() {
  const [readings, setReadings] = useKV<HeartRateReading[]>('heart-rate-readings', [])
  const [isMonitoring, setIsMonitoring] = useState(false)
  const [currentBPM, setCurrentBPM] = useState(72)
  const [isConnected, setIsConnected] = useState(true)
  const [waveformData, setWaveformData] = useState<number[]>(Array(50).fill(72))
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationFrameRef = useRef<number | undefined>(undefined)

  const getHRZone = (bpm: number): keyof typeof HR_ZONES => {
    if (bpm < 60) return 'resting'
    if (bpm < 100) return 'light'
    if (bpm < 140) return 'moderate'
    if (bpm < 170) return 'vigorous'
    return 'maximum'
  }

  const getQuality = (bpm: number, zone: keyof typeof HR_ZONES): HeartRateReading['quality'] => {
    if (zone === 'resting' && bpm < 60) return 'excellent'
    if (zone === 'resting' || zone === 'light') return 'good'
    if (zone === 'moderate') return 'fair'
    return 'poor'
  }

  const drawWaveform = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height
    ctx.clearRect(0, 0, width, height)

    ctx.strokeStyle = 'oklch(0.75 0.15 195)'
    ctx.lineWidth = 2
    ctx.shadowBlur = 10
    ctx.shadowColor = 'oklch(0.75 0.15 195 / 0.5)'

    ctx.beginPath()
    waveformData.forEach((bpm, index) => {
      const x = (index / waveformData.length) * width
      const y = height - ((bpm - 40) / 140) * height
      
      if (index === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    })
    ctx.stroke()

    ctx.fillStyle = 'oklch(0.75 0.15 195 / 0.1)'
    ctx.lineTo(width, height)
    ctx.lineTo(0, height)
    ctx.closePath()
    ctx.fill()

    if (isMonitoring) {
      animationFrameRef.current = requestAnimationFrame(drawWaveform)
    }
  }

  useEffect(() => {
    if (isMonitoring) {
      drawWaveform()
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [waveformData, isMonitoring])

  useEffect(() => {
    let interval: NodeJS.Timeout

    if (isMonitoring) {
      interval = setInterval(() => {
        const variation = (Math.random() - 0.5) * 10
        const newBPM = Math.max(50, Math.min(180, currentBPM + variation))
        setCurrentBPM(Math.round(newBPM))

        setWaveformData(prev => [...prev.slice(1), Math.round(newBPM)])

        const zone = getHRZone(newBPM)
        const reading: HeartRateReading = {
          id: Date.now().toString(),
          bpm: Math.round(newBPM),
          timestamp: new Date().toISOString(),
          zone,
          quality: getQuality(Math.round(newBPM), zone),
        }

        setReadings(current => {
          const updated = [...(current || []), reading]
          return updated.slice(-100)
        })

        if (Math.round(newBPM) > 170) {
          toast.warning('High heart rate detected!', {
            description: 'Your heart rate is in the maximum zone. Consider slowing down.',
          })
        }
      }, 1000)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isMonitoring, currentBPM])

  const calculateStats = (): HeartRateStats | null => {
    if (!readings || readings.length === 0) return null

    const last24h = readings.filter(r => {
      const time = new Date(r.timestamp).getTime()
      const now = Date.now()
      return now - time < 24 * 60 * 60 * 1000
    })

    if (last24h.length === 0) return null

    const bpms = last24h.map(r => r.bpm)
    const current = bpms[bpms.length - 1]
    const average = bpms.reduce((a, b) => a + b, 0) / bpms.length
    const min = Math.min(...bpms)
    const max = Math.max(...bpms)
    const restingReadings = last24h.filter(r => r.zone === 'resting')
    const resting = restingReadings.length > 0 
      ? restingReadings.reduce((a, b) => a + b.bpm, 0) / restingReadings.length 
      : min

    const hrv = 40 + Math.random() * 30

    let trend: 'improving' | 'stable' | 'declining' = 'stable'
    if (last24h.length > 10) {
      const firstHalf = last24h.slice(0, Math.floor(last24h.length / 2))
      const secondHalf = last24h.slice(Math.floor(last24h.length / 2))
      const avgFirst = firstHalf.reduce((a, b) => a + b.bpm, 0) / firstHalf.length
      const avgSecond = secondHalf.reduce((a, b) => a + b.bpm, 0) / secondHalf.length
      
      if (avgSecond < avgFirst - 2) trend = 'improving'
      else if (avgSecond > avgFirst + 2) trend = 'declining'
    }

    return { current, resting, average, min, max, hrv, trend }
  }

  const stats = calculateStats()
  const currentZone = getHRZone(currentBPM)
  const zoneConfig = HR_ZONES[currentZone]

  const toggleMonitoring = () => {
    if (!isMonitoring) {
      toast.success('Heart rate monitoring started')
    } else {
      toast.info('Heart rate monitoring paused')
    }
    setIsMonitoring(!isMonitoring)
  }

  const generateSampleData = () => {
    const sampleReadings: HeartRateReading[] = []
    const now = Date.now()

    for (let i = 0; i < 24; i++) {
      const timestamp = new Date(now - (24 - i) * 60 * 60 * 1000)
      const baseHR = 60 + Math.random() * 20
      const bpm = Math.round(baseHR)
      const zone = getHRZone(bpm)

      sampleReadings.push({
        id: `sample-${i}`,
        bpm,
        timestamp: timestamp.toISOString(),
        zone,
        quality: getQuality(bpm, zone),
      })
    }

    setReadings(current => [...(current || []), ...sampleReadings])
    toast.success('Generated 24 hours of sample heart rate data')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Heart Rate Monitor</h2>
          <p className="text-muted-foreground">Real-time cardiovascular tracking</p>
        </div>
        <div className="flex gap-2">
          {(!readings || readings.length === 0) && (
            <Button onClick={generateSampleData} variant="outline" className="border-accent/50 hover:bg-accent/10">
              Generate Sample Data
            </Button>
          )}
          <Button 
            onClick={toggleMonitoring}
            className={cn(
              "min-w-[140px]",
              isMonitoring ? "bg-destructive hover:bg-destructive/90" : "bg-accent hover:bg-accent/90"
            )}
          >
            {isMonitoring ? (
              <>
                <Pause size={20} weight="fill" className="mr-2" />
                Stop Monitor
              </>
            ) : (
              <>
                <Play size={20} weight="fill" className="mr-2" />
                Start Monitor
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border bg-card/50 backdrop-blur">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Heart size={24} weight="fill" className="text-red-400" />
                Live Heart Rate
              </CardTitle>
              <Badge variant="outline" className={isConnected ? 'border-accent text-accent' : 'border-muted'}>
                {isConnected ? (
                  <>
                    <WifiHigh size={14} className="mr-1" weight="bold" />
                    Connected
                  </>
                ) : (
                  <>
                    <WifiX size={14} className="mr-1" />
                    Disconnected
                  </>
                )}
              </Badge>
            </div>
            <CardDescription>Current cardiovascular activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="relative flex flex-col items-center">
                <div className="relative mb-8">
                  {isMonitoring && (
                    <>
                      <motion.div
                        className="absolute inset-0 rounded-full bg-red-400/20"
                        animate={{
                          scale: [1, 1.5, 1],
                          opacity: [0.3, 0, 0.3],
                        }}
                        transition={{
                          duration: 60 / currentBPM,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      />
                      <motion.div
                        className="absolute inset-0 rounded-full bg-red-400/30"
                        animate={{
                          scale: [1, 1.3, 1],
                          opacity: [0.5, 0, 0.5],
                        }}
                        transition={{
                          duration: 60 / currentBPM,
                          repeat: Infinity,
                          ease: "easeInOut",
                          delay: 0.1
                        }}
                      />
                    </>
                  )}
                  <motion.div
                    animate={isMonitoring ? {
                      scale: [1, 1.05, 1],
                    } : {}}
                    transition={{
                      duration: 60 / currentBPM,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                  >
                    <Heart 
                      size={80} 
                      weight="fill" 
                      className={cn(
                        "text-red-400 drop-shadow-lg",
                        isMonitoring && "animate-pulse"
                      )} 
                    />
                  </motion.div>
                </div>

                <div className="flex items-baseline justify-center">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentBPM}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 1.2, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="text-7xl font-bold font-mono text-primary"
                    >
                      {currentBPM}
                    </motion.div>
                  </AnimatePresence>
                  <span className="text-2xl text-muted-foreground ml-2">bpm</span>
                </div>

                {currentBPM > 170 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 flex items-center gap-2 text-destructive"
                  >
                    <Warning size={18} weight="fill" />
                    <span className="text-sm font-semibold">High Heart Rate</span>
                  </motion.div>
                )}
              </div>

              <div className="space-y-3">
                <canvas
                  ref={canvasRef}
                  width={600}
                  height={120}
                  className="w-full h-30 bg-secondary/20 rounded-lg border border-border"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Heart Rate Zone</span>
                  <Badge className={cn(zoneConfig.bg, zoneConfig.color, "border-0")}>
                    {zoneConfig.label}
                  </Badge>
                </div>
                
                <div className="relative h-2 bg-secondary rounded-full overflow-hidden">
                  <div className="absolute inset-0 flex">
                    {Object.entries(HR_ZONES).map(([key, zone]) => (
                      <div
                        key={key}
                        className={cn(zone.bg, "flex-1 border-r border-background last:border-r-0")}
                      />
                    ))}
                  </div>
                  <motion.div
                    className="absolute top-0 w-1 h-full bg-foreground shadow-lg"
                    animate={{ left: `${(currentBPM / 220) * 100}%` }}
                    transition={{ type: "spring", stiffness: 100, damping: 20 }}
                  />
                </div>

                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>0</span>
                  <span>60</span>
                  <span>100</span>
                  <span>140</span>
                  <span>170</span>
                  <span>220</span>
                </div>
              </div>

              {isMonitoring && (
                <div className="pt-4 border-t border-border">
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      <Heartbeat size={16} className="text-accent" weight="bold" />
                    </motion.div>
                    Monitoring in progress... ({readings?.length || 0} readings)
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {stats && (
          <Card className="border-border bg-card/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightning size={24} weight="fill" className="text-accent" />
                24-Hour Statistics
              </CardTitle>
              <CardDescription>Daily cardiovascular metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-secondary/30 rounded-lg border border-border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Resting HR</span>
                    {stats.trend === 'improving' && (
                      <TrendDown size={16} className="text-accent" weight="bold" />
                    )}
                    {stats.trend === 'declining' && (
                      <TrendUp size={16} className="text-destructive" weight="bold" />
                    )}
                  </div>
                  <div className="text-2xl font-bold font-mono text-primary">
                    {stats.resting.toFixed(0)}
                    <span className="text-sm text-muted-foreground ml-1">bpm</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.resting < 60 ? 'Excellent' : stats.resting < 70 ? 'Good' : 'Average'}
                  </p>
                </div>

                <div className="p-4 bg-secondary/30 rounded-lg border border-border">
                  <span className="text-sm text-muted-foreground block mb-2">Average HR</span>
                  <div className="text-2xl font-bold font-mono text-foreground">
                    {stats.average.toFixed(0)}
                    <span className="text-sm text-muted-foreground ml-1">bpm</span>
                  </div>
                </div>

                <div className="p-4 bg-secondary/30 rounded-lg border border-border">
                  <span className="text-sm text-muted-foreground block mb-2">Min / Max</span>
                  <div className="text-xl font-bold font-mono text-foreground">
                    {stats.min} / {stats.max}
                    <span className="text-sm text-muted-foreground ml-1">bpm</span>
                  </div>
                </div>

                <div className="p-4 bg-secondary/30 rounded-lg border border-border">
                  <span className="text-sm text-muted-foreground block mb-2">HRV</span>
                  <div className="text-2xl font-bold font-mono text-accent">
                    {stats.hrv.toFixed(0)}
                    <span className="text-sm text-muted-foreground ml-1">ms</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.hrv > 60 ? 'Excellent' : stats.hrv > 40 ? 'Good' : 'Fair'}
                  </p>
                </div>
              </div>

              <div className="mt-4 p-3 bg-accent/10 border border-accent/30 rounded-lg">
                <div className="flex items-start gap-2">
                  <Lightning size={18} className="text-accent mt-0.5" weight="fill" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-foreground">Trend Analysis</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.trend === 'improving' && 'Your resting heart rate is improving, indicating better cardiovascular fitness.'}
                      {stats.trend === 'stable' && 'Your heart rate patterns are stable and within normal range.'}
                      {stats.trend === 'declining' && 'Your resting heart rate has increased. Consider rest and recovery.'}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="border-border bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>Recent Readings</CardTitle>
          <CardDescription>Last 10 heart rate measurements</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {(!readings || readings.length === 0) ? (
              <div className="text-center py-8 text-muted-foreground">
                <Heart size={48} className="mx-auto mb-3 opacity-50" weight="duotone" />
                <p>No readings yet. Start monitoring to see data.</p>
              </div>
            ) : (
              readings.slice(-10).reverse().map(reading => {
                const zone = HR_ZONES[reading.zone]
                return (
                  <motion.div
                    key={reading.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between p-3 bg-secondary/20 rounded-lg border border-border"
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn("p-2 rounded", zone.bg)}>
                        <Heart size={18} weight="fill" className={zone.color} />
                      </div>
                      <div>
                        <div className="font-semibold font-mono text-foreground">
                          {reading.bpm} <span className="text-xs text-muted-foreground">bpm</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(reading.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className={cn(zone.color, "text-xs")}>
                        {zone.label}
                      </Badge>
                      <div className="text-xs text-muted-foreground mt-1 capitalize">
                        {reading.quality}
                      </div>
                    </div>
                  </motion.div>
                )
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
