import { useState, useEffect, useRef } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Heart, Heartbeat, Lightning, Play, Pause, Download, ArrowClockwise, Warning, CheckCircle, Info } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface ECGReading {
  id: string
  timestamp: string
  duration: number
  heartRate: number
  rhythm: 'sinus' | 'irregular' | 'afib' | 'vtach' | 'normal'
  qrsWidth: number
  prInterval: number
  qtInterval: number
  rrInterval: number[]
  quality: 'excellent' | 'good' | 'fair' | 'poor'
  abnormalities: string[]
  waveformData: number[]
}

interface ECGMetrics {
  averageHeartRate: number
  hrvScore: number
  rhythmVariability: number
  qrsComplexes: number
  ectopicBeats: number
  signalQuality: number
}

const RHYTHM_DESCRIPTIONS: Record<string, { label: string; severity: 'normal' | 'warning' | 'critical'; description: string }> = {
  'normal': {
    label: 'Normal Sinus Rhythm',
    severity: 'normal',
    description: 'Regular heart rhythm originating from the SA node'
  },
  'sinus': {
    label: 'Sinus Rhythm',
    severity: 'normal',
    description: 'Normal heart rhythm with minor variations'
  },
  'irregular': {
    label: 'Irregular Rhythm',
    severity: 'warning',
    description: 'Irregular heart rhythm detected, may require monitoring'
  },
  'afib': {
    label: 'Atrial Fibrillation',
    severity: 'critical',
    description: 'Irregular, often rapid heart rate. Seek medical attention'
  },
  'vtach': {
    label: 'Ventricular Tachycardia',
    severity: 'critical',
    description: 'Dangerous fast heart rhythm. Seek immediate medical attention'
  }
}

export function ECGMonitor() {
  const [readings, setReadings] = useKV<ECGReading[]>('ecg-readings', [])
  const [isMonitoring, setIsMonitoring] = useState(false)
  const [currentWaveform, setCurrentWaveform] = useState<number[]>([])
  const [currentMetrics, setCurrentMetrics] = useState<ECGMetrics>({
    averageHeartRate: 72,
    hrvScore: 65,
    rhythmVariability: 8,
    qrsComplexes: 0,
    ectopicBeats: 0,
    signalQuality: 95
  })
  const [selectedView, setSelectedView] = useState<'live' | 'history'>('live')
  const [selectedReading, setSelectedReading] = useState<ECGReading | null>(null)
  const [leadType, setLeadType] = useState<'Lead I' | 'Lead II' | 'Lead III'>('Lead II')
  
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number | undefined>(undefined)
  const waveformPositionRef = useRef(0)
  const timeRef = useRef(0)

  const generateECGWaveform = (heartRate: number, rhythm: string): number[] => {
    const sampleRate = 500
    const duration = 2
    const samples = sampleRate * duration
    const waveform: number[] = []
    
    const beatsPerSecond = heartRate / 60
    const samplesPerBeat = sampleRate / beatsPerSecond
    
    for (let i = 0; i < samples; i++) {
      const beatPhase = (i % samplesPerBeat) / samplesPerBeat
      
      let value = 0
      
      if (rhythm === 'afib') {
        value += Math.random() * 0.1 - 0.05
      }
      
      if (beatPhase < 0.1) {
        value += Math.sin(beatPhase * 20 * Math.PI) * 0.15
      }
      
      if (beatPhase >= 0.1 && beatPhase < 0.2) {
        const qrsPhase = (beatPhase - 0.1) / 0.1
        if (qrsPhase < 0.2) {
          value -= Math.sin(qrsPhase * 5 * Math.PI) * 0.3
        } else if (qrsPhase < 0.5) {
          value += Math.sin((qrsPhase - 0.2) * Math.PI / 0.3) * 1.5
        } else if (qrsPhase < 0.8) {
          value -= Math.sin((qrsPhase - 0.5) * Math.PI / 0.3) * 0.6
        }
      }
      
      if (beatPhase >= 0.3 && beatPhase < 0.5) {
        const tPhase = (beatPhase - 0.3) / 0.2
        value += Math.sin(tPhase * Math.PI) * 0.25
      }
      
      if (rhythm === 'irregular') {
        value += Math.sin(i * 0.02) * 0.05
      }
      
      if (rhythm === 'vtach' && beatPhase < 0.3) {
        value += Math.sin(beatPhase * 10 * Math.PI) * 0.5
      }
      
      waveform.push(value)
    }
    
    return waveform
  }

  const drawECGWaveform = (waveform: number[], position: number) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height
    const centerY = height / 2

    ctx.fillStyle = 'oklch(0.15 0.02 265)'
    ctx.fillRect(0, 0, width, height)

    ctx.strokeStyle = 'oklch(0.30 0.04 265 / 0.3)'
    ctx.lineWidth = 1
    for (let x = 0; x < width; x += 20) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    for (let y = 0; y < height; y += 20) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }

    ctx.strokeStyle = 'oklch(0.30 0.04 265 / 0.6)'
    ctx.lineWidth = 2
    for (let x = 0; x < width; x += 100) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    for (let y = 0; y < height; y += 100) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }

    ctx.strokeStyle = 'oklch(0.75 0.15 195)'
    ctx.lineWidth = 2
    ctx.shadowColor = 'oklch(0.75 0.15 195 / 0.5)'
    ctx.shadowBlur = 8
    ctx.beginPath()
    
    const samplesPerPixel = waveform.length / width
    const scale = height * 0.35

    for (let x = 0; x < width; x++) {
      const sampleIndex = Math.floor(((position + x) % waveform.length))
      const value = waveform[sampleIndex]
      const y = centerY - (value * scale)
      
      if (x === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
    
    ctx.stroke()
    ctx.shadowBlur = 0

    ctx.strokeStyle = 'oklch(0.80 0.20 150 / 0.4)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(position % width, 0)
    ctx.lineTo(position % width, height)
    ctx.stroke()
  }

  const animate = () => {
    if (!isMonitoring) return

    waveformPositionRef.current += 2
    if (waveformPositionRef.current >= currentWaveform.length) {
      waveformPositionRef.current = 0
    }

    drawECGWaveform(currentWaveform, waveformPositionRef.current)

    timeRef.current += 0.016
    if (timeRef.current >= 1) {
      timeRef.current = 0
      setCurrentMetrics(prev => ({
        ...prev,
        qrsComplexes: prev.qrsComplexes + 1,
        ectopicBeats: Math.random() < 0.05 ? prev.ectopicBeats + 1 : prev.ectopicBeats
      }))
    }

    animationRef.current = requestAnimationFrame(animate)
  }

  useEffect(() => {
    if (isMonitoring) {
      const rhythm = Math.random() < 0.9 ? 'normal' : Math.random() < 0.5 ? 'sinus' : 'irregular'
      const heartRate = 60 + Math.floor(Math.random() * 30)
      const waveform = generateECGWaveform(heartRate, rhythm)
      setCurrentWaveform(waveform)
      
      setCurrentMetrics({
        averageHeartRate: heartRate,
        hrvScore: 50 + Math.floor(Math.random() * 40),
        rhythmVariability: 5 + Math.floor(Math.random() * 10),
        qrsComplexes: 0,
        ectopicBeats: 0,
        signalQuality: 85 + Math.floor(Math.random() * 15)
      })

      animationRef.current = requestAnimationFrame(animate)
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isMonitoring])

  useEffect(() => {
    if (currentWaveform.length > 0 && isMonitoring) {
      animate()
    }
  }, [currentWaveform])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resizeCanvas = () => {
      const parent = canvas.parentElement
      if (parent) {
        canvas.width = parent.clientWidth
        canvas.height = 300
        if (currentWaveform.length > 0) {
          drawECGWaveform(currentWaveform, waveformPositionRef.current)
        }
      }
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    return () => window.removeEventListener('resize', resizeCanvas)
  }, [currentWaveform])

  const handleStartMonitoring = () => {
    setIsMonitoring(true)
    toast.success('ECG monitoring started')
  }

  const handleStopMonitoring = () => {
    setIsMonitoring(false)
    
    const rhythm = Math.random() < 0.85 ? 'normal' : 
                   Math.random() < 0.7 ? 'sinus' : 
                   Math.random() < 0.5 ? 'irregular' : 'afib'
    
    const abnormalities: string[] = []
    if (currentMetrics.averageHeartRate > 100) abnormalities.push('Tachycardia (elevated heart rate)')
    if (currentMetrics.averageHeartRate < 60) abnormalities.push('Bradycardia (low heart rate)')
    if (currentMetrics.ectopicBeats > 5) abnormalities.push('Frequent ectopic beats')
    if (rhythm === 'afib') abnormalities.push('Atrial fibrillation detected')
    if (rhythm === 'irregular') abnormalities.push('Irregular rhythm pattern')
    
    const reading: ECGReading = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      duration: 30,
      heartRate: currentMetrics.averageHeartRate,
      rhythm,
      qrsWidth: 80 + Math.floor(Math.random() * 40),
      prInterval: 120 + Math.floor(Math.random() * 80),
      qtInterval: 350 + Math.floor(Math.random() * 100),
      rrInterval: Array(10).fill(0).map(() => 800 + Math.floor(Math.random() * 200)),
      quality: currentMetrics.signalQuality > 90 ? 'excellent' : 
               currentMetrics.signalQuality > 75 ? 'good' : 
               currentMetrics.signalQuality > 60 ? 'fair' : 'poor',
      abnormalities,
      waveformData: currentWaveform
    }
    
    setReadings(current => [reading, ...(current || [])].slice(0, 50))
    toast.success('ECG reading saved')
    
    setCurrentMetrics({
      averageHeartRate: 72,
      hrvScore: 65,
      rhythmVariability: 8,
      qrsComplexes: 0,
      ectopicBeats: 0,
      signalQuality: 95
    })
  }

  const handleExportReading = (reading: ECGReading) => {
    const dataStr = JSON.stringify(reading, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ecg-reading-${reading.id}.json`
    link.click()
    URL.revokeObjectURL(url)
    toast.success('ECG reading exported')
  }

  const generateSampleReadings = () => {
    const sampleReadings: ECGReading[] = []
    const now = Date.now()
    
    for (let i = 0; i < 5; i++) {
      const rhythm = Math.random() < 0.8 ? 'normal' : Math.random() < 0.6 ? 'sinus' : 'irregular'
      const heartRate = 65 + Math.floor(Math.random() * 25)
      const waveform = generateECGWaveform(heartRate, rhythm)
      
      const abnormalities: string[] = []
      if (heartRate > 95) abnormalities.push('Tachycardia')
      if (rhythm === 'irregular') abnormalities.push('Irregular rhythm pattern')
      
      sampleReadings.push({
        id: `sample-${i}`,
        timestamp: new Date(now - i * 24 * 60 * 60 * 1000).toISOString(),
        duration: 30,
        heartRate,
        rhythm,
        qrsWidth: 85 + Math.floor(Math.random() * 30),
        prInterval: 130 + Math.floor(Math.random() * 70),
        qtInterval: 370 + Math.floor(Math.random() * 80),
        rrInterval: Array(10).fill(0).map(() => 820 + Math.floor(Math.random() * 150)),
        quality: Math.random() < 0.7 ? 'excellent' : 'good',
        abnormalities,
        waveformData: waveform
      })
    }
    
    setReadings(current => [...sampleReadings, ...(current || [])])
    toast.success('Generated 5 sample ECG readings')
  }

  const getRhythmBadgeVariant = (severity: string) => {
    switch (severity) {
      case 'normal': return 'default'
      case 'warning': return 'secondary'
      case 'critical': return 'destructive'
      default: return 'outline'
    }
  }

  const latestReading = readings?.[0]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
            <Heartbeat size={32} weight="duotone" className="text-primary" />
            ECG/EKG Monitor
          </h2>
          <p className="text-muted-foreground">Real-time electrocardiogram monitoring and heart rhythm analysis</p>
        </div>
        <div className="flex gap-2">
          {!readings?.length && (
            <Button
              onClick={generateSampleReadings}
              variant="outline"
              className="border-accent/50 hover:bg-accent/10"
            >
              <Lightning size={18} className="mr-2" />
              Generate Samples
            </Button>
          )}
        </div>
      </div>

      <Tabs value={selectedView} onValueChange={(v) => setSelectedView(v as 'live' | 'history')} className="space-y-4">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="live">
            <Heartbeat size={16} className="mr-2" weight="duotone" />
            Live Monitor
          </TabsTrigger>
          <TabsTrigger value="history">
            <Heart size={16} className="mr-2" weight="fill" />
            Reading History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="live" className="space-y-4">
          <Card className="border-border bg-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <div className={cn(
                      "w-3 h-3 rounded-full animate-pulse",
                      isMonitoring ? "bg-accent" : "bg-muted-foreground"
                    )} />
                    Live ECG Waveform
                  </CardTitle>
                  <CardDescription>
                    {leadType} - {isMonitoring ? 'Recording in progress' : 'Monitoring paused'}
                  </CardDescription>
                </div>
                <div className="flex gap-2 items-center">
                  <Select value={leadType} onValueChange={(v) => setLeadType(v as typeof leadType)}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Lead I">Lead I</SelectItem>
                      <SelectItem value="Lead II">Lead II</SelectItem>
                      <SelectItem value="Lead III">Lead III</SelectItem>
                    </SelectContent>
                  </Select>
                  {!isMonitoring ? (
                    <Button onClick={handleStartMonitoring} className="bg-accent hover:bg-accent/90 glow-accent">
                      <Play size={18} weight="fill" className="mr-2" />
                      Start
                    </Button>
                  ) : (
                    <Button onClick={handleStopMonitoring} variant="destructive">
                      <Pause size={18} weight="fill" className="mr-2" />
                      Stop & Save
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative rounded-lg overflow-hidden border-2 border-border bg-[oklch(0.15_0.02_265)]">
                <canvas
                  ref={canvasRef}
                  className="w-full"
                  style={{ height: '300px', display: 'block' }}
                />
                {!isMonitoring && !currentWaveform.length && (
                  <div className="absolute inset-0 flex items-center justify-center bg-card/80 backdrop-blur-sm">
                    <div className="text-center">
                      <Heartbeat size={64} className="mx-auto text-muted-foreground mb-4" weight="duotone" />
                      <p className="text-muted-foreground mb-4">Click Start to begin ECG monitoring</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mt-4">
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-1">Heart Rate</div>
                  <div className="text-2xl font-bold text-primary font-mono">
                    {currentMetrics.averageHeartRate}
                    <span className="text-xs text-muted-foreground ml-1">bpm</span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-1">HRV Score</div>
                  <div className="text-2xl font-bold text-accent font-mono">
                    {currentMetrics.hrvScore}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-1">Variability</div>
                  <div className="text-2xl font-bold text-foreground font-mono">
                    {currentMetrics.rhythmVariability}
                    <span className="text-xs text-muted-foreground ml-1">ms</span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-1">QRS Count</div>
                  <div className="text-2xl font-bold text-foreground font-mono">
                    {currentMetrics.qrsComplexes}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-1">Ectopic</div>
                  <div className="text-2xl font-bold text-foreground font-mono">
                    {currentMetrics.ectopicBeats}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-1 flex items-center justify-between">
                    Signal Quality
                  </div>
                  <div className="space-y-1">
                    <div className="text-lg font-bold text-foreground font-mono">
                      {currentMetrics.signalQuality}%
                    </div>
                    <Progress value={currentMetrics.signalQuality} className="h-1" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {latestReading && (
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-lg">Latest Reading Analysis</CardTitle>
                <CardDescription>{new Date(latestReading.timestamp).toLocaleString()}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 border border-border">
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Heart Rhythm</div>
                      <div className="text-xl font-semibold text-foreground">
                        {RHYTHM_DESCRIPTIONS[latestReading.rhythm].label}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {RHYTHM_DESCRIPTIONS[latestReading.rhythm].description}
                      </div>
                    </div>
                    <Badge variant={getRhythmBadgeVariant(RHYTHM_DESCRIPTIONS[latestReading.rhythm].severity)} className="text-sm">
                      {RHYTHM_DESCRIPTIONS[latestReading.rhythm].severity === 'normal' && <CheckCircle size={16} className="mr-1" weight="fill" />}
                      {RHYTHM_DESCRIPTIONS[latestReading.rhythm].severity === 'warning' && <Warning size={16} className="mr-1" weight="fill" />}
                      {RHYTHM_DESCRIPTIONS[latestReading.rhythm].severity === 'critical' && <Warning size={16} className="mr-1" weight="fill" />}
                      {RHYTHM_DESCRIPTIONS[latestReading.rhythm].severity.toUpperCase()}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border">
                      <div className="text-xs text-muted-foreground mb-1">QRS Width</div>
                      <div className="text-lg font-bold text-foreground font-mono">
                        {latestReading.qrsWidth}
                        <span className="text-xs text-muted-foreground ml-1">ms</span>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border">
                      <div className="text-xs text-muted-foreground mb-1">PR Interval</div>
                      <div className="text-lg font-bold text-foreground font-mono">
                        {latestReading.prInterval}
                        <span className="text-xs text-muted-foreground ml-1">ms</span>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border">
                      <div className="text-xs text-muted-foreground mb-1">QT Interval</div>
                      <div className="text-lg font-bold text-foreground font-mono">
                        {latestReading.qtInterval}
                        <span className="text-xs text-muted-foreground ml-1">ms</span>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border">
                      <div className="text-xs text-muted-foreground mb-1">Avg RR</div>
                      <div className="text-lg font-bold text-foreground font-mono">
                        {Math.round(latestReading.rrInterval.reduce((a, b) => a + b, 0) / latestReading.rrInterval.length)}
                        <span className="text-xs text-muted-foreground ml-1">ms</span>
                      </div>
                    </div>
                  </div>

                  {latestReading.abnormalities.length > 0 && (
                    <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/50">
                      <div className="flex items-start gap-3">
                        <Info size={20} className="text-destructive mt-0.5" weight="fill" />
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-destructive mb-2">Detected Abnormalities</div>
                          <ul className="space-y-1">
                            {latestReading.abnormalities.map((abnormality, idx) => (
                              <li key={idx} className="text-sm text-foreground/80 flex items-start gap-2">
                                <span className="text-destructive mt-1">•</span>
                                {abnormality}
                              </li>
                            ))}
                          </ul>
                          {RHYTHM_DESCRIPTIONS[latestReading.rhythm].severity === 'critical' && (
                            <div className="mt-3 p-2 bg-destructive/20 rounded text-xs text-foreground font-semibold">
                              ⚠️ This rhythm requires immediate medical attention
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          {!readings || readings.length === 0 ? (
            <Card className="border-border bg-card/30">
              <CardContent className="pt-6 text-center py-16">
                <Heart size={64} className="mx-auto text-muted-foreground mb-4" weight="duotone" />
                <h3 className="text-xl font-semibold text-foreground mb-2">No ECG Readings Yet</h3>
                <p className="text-muted-foreground mb-6">Start monitoring to record your first ECG reading</p>
                <div className="flex gap-2 justify-center">
                  <Button onClick={() => setSelectedView('live')} className="bg-accent hover:bg-accent/90">
                    <Play size={18} weight="fill" className="mr-2" />
                    Start Monitoring
                  </Button>
                  <Button onClick={generateSampleReadings} variant="outline">
                    <Lightning size={18} className="mr-2" />
                    Generate Samples
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {readings.map((reading, idx) => {
                const rhythmInfo = RHYTHM_DESCRIPTIONS[reading.rhythm]
                return (
                  <motion.div
                    key={reading.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <Card className="border-border bg-card hover:border-primary/50 transition-all">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="text-lg flex items-center gap-2">
                              <Heartbeat size={24} weight="duotone" className="text-primary" />
                              ECG Reading #{reading.id}
                            </CardTitle>
                            <CardDescription>{new Date(reading.timestamp).toLocaleString()}</CardDescription>
                          </div>
                          <div className="flex gap-2 items-center">
                            <Badge variant={getRhythmBadgeVariant(rhythmInfo.severity)}>
                              {rhythmInfo.label}
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleExportReading(reading)}
                            >
                              <Download size={16} className="mr-1" />
                              Export
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                            <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                              <div className="text-xs text-muted-foreground mb-1">Heart Rate</div>
                              <div className="text-xl font-bold text-primary font-mono">
                                {reading.heartRate}
                                <span className="text-xs text-muted-foreground ml-1">bpm</span>
                              </div>
                            </div>
                            <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                              <div className="text-xs text-muted-foreground mb-1">Duration</div>
                              <div className="text-xl font-bold text-foreground font-mono">
                                {reading.duration}
                                <span className="text-xs text-muted-foreground ml-1">sec</span>
                              </div>
                            </div>
                            <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                              <div className="text-xs text-muted-foreground mb-1">QRS Width</div>
                              <div className="text-xl font-bold text-foreground font-mono">
                                {reading.qrsWidth}
                                <span className="text-xs text-muted-foreground ml-1">ms</span>
                              </div>
                            </div>
                            <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                              <div className="text-xs text-muted-foreground mb-1">PR Interval</div>
                              <div className="text-xl font-bold text-foreground font-mono">
                                {reading.prInterval}
                                <span className="text-xs text-muted-foreground ml-1">ms</span>
                              </div>
                            </div>
                            <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                              <div className="text-xs text-muted-foreground mb-1">Quality</div>
                              <Badge variant="outline" className="text-sm capitalize mt-1">
                                {reading.quality}
                              </Badge>
                            </div>
                          </div>

                          {reading.abnormalities.length > 0 && (
                            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/50">
                              <div className="flex items-start gap-2">
                                <Warning size={18} className="text-destructive mt-0.5" weight="fill" />
                                <div className="flex-1">
                                  <div className="text-sm font-semibold text-destructive mb-1">
                                    {reading.abnormalities.length} Abnormality(ies) Detected
                                  </div>
                                  <ul className="space-y-0.5">
                                    {reading.abnormalities.map((abnormality, idx) => (
                                      <li key={idx} className="text-xs text-foreground/80">
                                        • {abnormality}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
