import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Moon, Bed, Sun, CloudMoon, Lightning, Sparkle, Plus, TrendUp, TrendDown, Clock } from '@phosphor-icons/react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface SleepSession {
  id: string
  date: string
  bedtime: string
  wakeTime: string
  totalSleep: number
  deepSleep: number
  lightSleep: number
  remSleep: number
  awakeTime: number
  quality: 'excellent' | 'good' | 'fair' | 'poor'
  efficiency: number
  sleepScore: number
  notes?: string
  interruptions: number
  restfulness: number
}

interface SleepStats {
  averageSleep: number
  averageQuality: number
  averageScore: number
  averageEfficiency: number
  totalSessions: number
  trend: 'improving' | 'stable' | 'declining'
  bestNight: SleepSession | null
  worstNight: SleepSession | null
}

const SLEEP_STAGES = {
  deep: { color: 'text-purple-400', bg: 'bg-purple-400/20', label: 'Deep Sleep' },
  light: { color: 'text-blue-400', bg: 'bg-blue-400/20', label: 'Light Sleep' },
  rem: { color: 'text-cyan-400', bg: 'bg-cyan-400/20', label: 'REM Sleep' },
  awake: { color: 'text-orange-400', bg: 'bg-orange-400/20', label: 'Awake' },
}

export function SleepQualityTracker() {
  const [sessions, setSessions] = useKV<SleepSession[]>('sleep-sessions', [])
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showDetailDialog, setShowDetailDialog] = useState(false)
  const [selectedSession, setSelectedSession] = useState<SleepSession | null>(null)

  const [newSession, setNewSession] = useState({
    date: new Date().toISOString().split('T')[0],
    bedtime: '22:00',
    wakeTime: '07:00',
    quality: 'good' as SleepSession['quality'],
    interruptions: '0',
    restfulness: '7',
    notes: '',
  })

  const calculateSleepMetrics = (bedtime: string, wakeTime: string, date: string): Partial<SleepSession> => {
    const bedDateTime = new Date(`${date}T${bedtime}`)
    let wakeDateTime = new Date(`${date}T${wakeTime}`)
    
    if (wakeDateTime < bedDateTime) {
      wakeDateTime.setDate(wakeDateTime.getDate() + 1)
    }
    
    const totalMinutes = (wakeDateTime.getTime() - bedDateTime.getTime()) / (1000 * 60)
    const totalSleep = totalMinutes / 60
    
    const deepSleep = totalSleep * (0.15 + Math.random() * 0.1)
    const remSleep = totalSleep * (0.20 + Math.random() * 0.1)
    const lightSleep = totalSleep * 0.50
    const awakeTime = totalSleep - deepSleep - remSleep - lightSleep
    
    const efficiency = Math.min(((deepSleep + remSleep + lightSleep) / totalSleep) * 100, 100)
    
    const sleepScore = Math.round(
      (totalSleep / 8) * 40 +
      (deepSleep / totalSleep) * 30 +
      (efficiency / 100) * 30
    )
    
    return {
      totalSleep,
      deepSleep,
      lightSleep,
      remSleep,
      awakeTime,
      efficiency,
      sleepScore: Math.min(sleepScore, 100),
    }
  }

  const handleAddSession = () => {
    if (!newSession.bedtime || !newSession.wakeTime) {
      toast.error('Please enter bedtime and wake time')
      return
    }

    const metrics = calculateSleepMetrics(newSession.bedtime, newSession.wakeTime, newSession.date)
    
    const session: SleepSession = {
      ...metrics as Required<typeof metrics>,
      id: Date.now().toString(),
      date: newSession.date,
      bedtime: newSession.bedtime,
      wakeTime: newSession.wakeTime,
      quality: newSession.quality,
      interruptions: parseInt(newSession.interruptions),
      restfulness: parseInt(newSession.restfulness),
      notes: newSession.notes || undefined,
    }

    setSessions(current => [...(current || []), session].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    ))
    
    toast.success('Sleep session logged successfully!')
    setShowAddDialog(false)
    setNewSession({
      date: new Date().toISOString().split('T')[0],
      bedtime: '22:00',
      wakeTime: '07:00',
      quality: 'good',
      interruptions: '0',
      restfulness: '7',
      notes: '',
    })
  }

  const generateSampleData = () => {
    const sampleSessions: SleepSession[] = []
    const now = new Date()

    for (let i = 0; i < 7; i++) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const dateStr = date.toISOString().split('T')[0]
      
      const bedtime = `${22 + Math.floor(Math.random() * 2)}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}`
      const wakeTime = `${6 + Math.floor(Math.random() * 2)}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}`
      
      const metrics = calculateSleepMetrics(bedtime, wakeTime, dateStr)
      
      const qualities: SleepSession['quality'][] = ['excellent', 'good', 'fair', 'poor']
      const quality = qualities[Math.floor(Math.random() * qualities.length)]
      
      sampleSessions.push({
        ...metrics as Required<typeof metrics>,
        id: `sample-${i}`,
        date: dateStr,
        bedtime,
        wakeTime,
        quality,
        interruptions: Math.floor(Math.random() * 3),
        restfulness: 5 + Math.floor(Math.random() * 5),
      })
    }

    setSessions(current => [...(current || []), ...sampleSessions].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    ))
    toast.success('Generated 7 days of sample sleep data')
  }

  const calculateStats = (): SleepStats | null => {
    if (!sessions || sessions.length === 0) return null

    const recentSessions = sessions.slice(0, 30)
    
    const averageSleep = recentSessions.reduce((sum, s) => sum + s.totalSleep, 0) / recentSessions.length
    const averageScore = recentSessions.reduce((sum, s) => sum + s.sleepScore, 0) / recentSessions.length
    const averageEfficiency = recentSessions.reduce((sum, s) => sum + s.efficiency, 0) / recentSessions.length
    
    const qualityScores = { excellent: 4, good: 3, fair: 2, poor: 1 }
    const averageQuality = recentSessions.reduce((sum, s) => sum + qualityScores[s.quality], 0) / recentSessions.length
    
    let trend: 'improving' | 'stable' | 'declining' = 'stable'
    if (recentSessions.length > 6) {
      const firstHalf = recentSessions.slice(Math.floor(recentSessions.length / 2))
      const secondHalf = recentSessions.slice(0, Math.floor(recentSessions.length / 2))
      const avgFirst = firstHalf.reduce((sum, s) => sum + s.sleepScore, 0) / firstHalf.length
      const avgSecond = secondHalf.reduce((sum, s) => sum + s.sleepScore, 0) / secondHalf.length
      
      if (avgSecond > avgFirst + 5) trend = 'improving'
      else if (avgSecond < avgFirst - 5) trend = 'declining'
    }
    
    const bestNight = [...recentSessions].sort((a, b) => b.sleepScore - a.sleepScore)[0]
    const worstNight = [...recentSessions].sort((a, b) => a.sleepScore - b.sleepScore)[0]
    
    return {
      averageSleep,
      averageQuality,
      averageScore,
      averageEfficiency,
      totalSessions: sessions.length,
      trend,
      bestNight,
      worstNight,
    }
  }

  const stats = calculateStats()

  const getQualityColor = (quality: SleepSession['quality']) => {
    switch (quality) {
      case 'excellent': return 'text-accent'
      case 'good': return 'text-green-400'
      case 'fair': return 'text-yellow-400'
      case 'poor': return 'text-destructive'
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-accent'
    if (score >= 60) return 'text-green-400'
    if (score >= 40) return 'text-yellow-400'
    return 'text-destructive'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Sleep Quality Tracker</h2>
          <p className="text-muted-foreground">Monitor and optimize your sleep patterns</p>
        </div>
        <div className="flex gap-2">
          {(!sessions || sessions.length === 0) && (
            <Button onClick={generateSampleData} variant="outline" className="border-accent/50 hover:bg-accent/10">
              <Sparkle size={18} className="mr-2" />
              Generate Sample Data
            </Button>
          )}
          <Button onClick={() => setShowAddDialog(true)} className="bg-accent hover:bg-accent/90 glow-accent">
            <Plus size={18} weight="bold" className="mr-2" />
            Log Sleep
          </Button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-border bg-card/50 backdrop-blur">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Bed size={18} />
                Average Sleep
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-primary">
                {stats.averageSleep.toFixed(1)}
                <span className="text-lg text-muted-foreground ml-1">hrs</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {stats.averageSleep >= 7.5 ? 'Optimal' : stats.averageSleep >= 6.5 ? 'Good' : 'Insufficient'}
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card/50 backdrop-blur">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Sparkle size={18} />
                Sleep Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={cn("text-3xl font-bold font-mono", getScoreColor(stats.averageScore))}>
                {stats.averageScore.toFixed(0)}
                <span className="text-lg text-muted-foreground ml-1">/100</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                {stats.trend === 'improving' && (
                  <>
                    <TrendUp size={14} className="text-accent" weight="bold" />
                    <span className="text-xs text-accent">Improving</span>
                  </>
                )}
                {stats.trend === 'declining' && (
                  <>
                    <TrendDown size={14} className="text-destructive" weight="bold" />
                    <span className="text-xs text-destructive">Declining</span>
                  </>
                )}
                {stats.trend === 'stable' && (
                  <span className="text-xs text-muted-foreground">Stable</span>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card/50 backdrop-blur">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Lightning size={18} />
                Efficiency
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-primary">
                {stats.averageEfficiency.toFixed(0)}
                <span className="text-lg text-muted-foreground ml-1">%</span>
              </div>
              <Progress value={stats.averageEfficiency} className="mt-3 h-2" />
            </CardContent>
          </Card>

          <Card className="border-border bg-card/50 backdrop-blur">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Moon size={18} />
                Sessions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-foreground">
                {stats.totalSessions}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Total tracked nights
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-border bg-card/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sun size={24} className="text-accent" weight="fill" />
                Best Night
              </CardTitle>
              <CardDescription>Your highest quality sleep session</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.bestNight && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Date</span>
                    <span className="font-semibold text-foreground">
                      {new Date(stats.bestNight.date).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Sleep Score</span>
                    <span className={cn("font-bold font-mono text-2xl", getScoreColor(stats.bestNight.sleepScore))}>
                      {stats.bestNight.sleepScore}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Duration</span>
                    <span className="font-semibold text-foreground">
                      {stats.bestNight.totalSleep.toFixed(1)} hours
                    </span>
                  </div>
                  <Button 
                    variant="outline" 
                    className="w-full mt-2"
                    onClick={() => {
                      setSelectedSession(stats.bestNight)
                      setShowDetailDialog(true)
                    }}
                  >
                    View Details
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CloudMoon size={24} className="text-muted-foreground" weight="fill" />
                Sleep Stage Breakdown
              </CardTitle>
              <CardDescription>Average time in each stage</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.bestNight && (
                <div className="space-y-4">
                  {[
                    { stage: 'Deep Sleep', hours: stats.averageSleep * 0.2, color: SLEEP_STAGES.deep },
                    { stage: 'REM Sleep', hours: stats.averageSleep * 0.25, color: SLEEP_STAGES.rem },
                    { stage: 'Light Sleep', hours: stats.averageSleep * 0.50, color: SLEEP_STAGES.light },
                    { stage: 'Awake', hours: stats.averageSleep * 0.05, color: SLEEP_STAGES.awake },
                  ].map(({ stage, hours, color }) => (
                    <div key={stage}>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className={color.color}>{stage}</span>
                        <span className="font-mono text-foreground">{hours.toFixed(1)}h</span>
                      </div>
                      <Progress 
                        value={(hours / stats.averageSleep) * 100} 
                        className="h-2"
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="border-border bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>Recent Sleep Sessions</CardTitle>
          <CardDescription>Your latest tracked nights</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(!sessions || sessions.length === 0) ? (
              <div className="text-center py-12 text-muted-foreground">
                <Moon size={64} className="mx-auto mb-4 opacity-50" weight="duotone" />
                <p className="mb-4">No sleep data yet. Start tracking your sleep!</p>
                <div className="flex gap-2 justify-center">
                  <Button onClick={() => setShowAddDialog(true)} className="bg-accent hover:bg-accent/90">
                    <Plus size={18} weight="bold" className="mr-2" />
                    Log First Session
                  </Button>
                  <Button onClick={generateSampleData} variant="outline">
                    <Sparkle size={18} className="mr-2" />
                    Generate Sample Data
                  </Button>
                </div>
              </div>
            ) : (
              sessions.slice(0, 7).map((session) => (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ scale: 1.01 }}
                  onClick={() => {
                    setSelectedSession(session)
                    setShowDetailDialog(true)
                  }}
                  className="flex items-center justify-between p-4 bg-secondary/20 rounded-lg border border-border cursor-pointer hover:border-primary/50 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-primary/10">
                      <Moon size={24} weight="fill" className="text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold text-foreground">
                        {new Date(session.date).toLocaleDateString('en-US', { 
                          weekday: 'short', 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center gap-2">
                        <Clock size={14} />
                        {session.bedtime} - {session.wakeTime}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={cn("text-2xl font-bold font-mono", getScoreColor(session.sleepScore))}>
                      {session.sleepScore}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {session.totalSleep.toFixed(1)}h sleep
                    </div>
                    <Badge 
                      variant="outline" 
                      className={cn("mt-2", getQualityColor(session.quality))}
                    >
                      {session.quality}
                    </Badge>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="bg-card border-primary/30 max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Moon size={24} className="text-primary" weight="fill" />
              Log Sleep Session
            </DialogTitle>
            <DialogDescription>Record your night's sleep data</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={newSession.date}
                onChange={(e) => setNewSession(prev => ({ ...prev, date: e.target.value }))}
                className="bg-background"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Bedtime</Label>
                <Input
                  type="time"
                  value={newSession.bedtime}
                  onChange={(e) => setNewSession(prev => ({ ...prev, bedtime: e.target.value }))}
                  className="bg-background"
                />
              </div>
              <div>
                <Label>Wake Time</Label>
                <Input
                  type="time"
                  value={newSession.wakeTime}
                  onChange={(e) => setNewSession(prev => ({ ...prev, wakeTime: e.target.value }))}
                  className="bg-background"
                />
              </div>
            </div>
            <div>
              <Label>Sleep Quality</Label>
              <Select value={newSession.quality} onValueChange={(value) => setNewSession(prev => ({ ...prev, quality: value as SleepSession['quality'] }))}>
                <SelectTrigger className="bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="excellent">Excellent</SelectItem>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                  <SelectItem value="poor">Poor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Interruptions</Label>
              <Input
                type="number"
                min="0"
                value={newSession.interruptions}
                onChange={(e) => setNewSession(prev => ({ ...prev, interruptions: e.target.value }))}
                placeholder="Number of times woke up"
                className="bg-background"
              />
            </div>
            <div>
              <Label>Restfulness (1-10): {newSession.restfulness}</Label>
              <input
                type="range"
                min="1"
                max="10"
                value={newSession.restfulness}
                onChange={(e) => setNewSession(prev => ({ ...prev, restfulness: e.target.value }))}
                className="w-full mt-2"
              />
            </div>
            <div>
              <Label>Notes (Optional)</Label>
              <Textarea
                value={newSession.notes}
                onChange={(e) => setNewSession(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Dreams, wake up feeling, sleep aids used..."
                className="bg-background"
              />
            </div>
            <Button onClick={handleAddSession} className="w-full bg-accent hover:bg-accent/90">
              Log Sleep Session
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="bg-card border-primary/30 max-w-2xl">
          {selectedSession && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Moon size={24} className="text-primary" weight="fill" />
                  Sleep Session Details
                </DialogTitle>
                <DialogDescription>
                  {new Date(selectedSession.date).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric',
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-secondary/30 rounded-lg border border-border">
                    <div className="text-sm text-muted-foreground mb-1">Sleep Score</div>
                    <div className={cn("text-3xl font-bold font-mono", getScoreColor(selectedSession.sleepScore))}>
                      {selectedSession.sleepScore}
                      <span className="text-base text-muted-foreground ml-1">/100</span>
                    </div>
                  </div>
                  <div className="p-4 bg-secondary/30 rounded-lg border border-border">
                    <div className="text-sm text-muted-foreground mb-1">Total Sleep</div>
                    <div className="text-3xl font-bold font-mono text-primary">
                      {selectedSession.totalSleep.toFixed(1)}
                      <span className="text-base text-muted-foreground ml-1">hrs</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-foreground mb-3">Sleep Stages</h4>
                  <div className="space-y-3">
                    {[
                      { label: 'Deep Sleep', value: selectedSession.deepSleep, config: SLEEP_STAGES.deep },
                      { label: 'REM Sleep', value: selectedSession.remSleep, config: SLEEP_STAGES.rem },
                      { label: 'Light Sleep', value: selectedSession.lightSleep, config: SLEEP_STAGES.light },
                      { label: 'Awake', value: selectedSession.awakeTime, config: SLEEP_STAGES.awake },
                    ].map(({ label, value, config }) => (
                      <div key={label}>
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className={config.color}>{label}</span>
                          <span className="font-mono text-foreground">
                            {value.toFixed(1)}h ({((value / selectedSession.totalSleep) * 100).toFixed(0)}%)
                          </span>
                        </div>
                        <Progress value={(value / selectedSession.totalSleep) * 100} className="h-2" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-secondary/20 rounded-lg border border-border text-center">
                    <div className="text-xs text-muted-foreground mb-1">Efficiency</div>
                    <div className="text-lg font-bold text-primary font-mono">
                      {selectedSession.efficiency.toFixed(0)}%
                    </div>
                  </div>
                  <div className="p-3 bg-secondary/20 rounded-lg border border-border text-center">
                    <div className="text-xs text-muted-foreground mb-1">Interruptions</div>
                    <div className="text-lg font-bold text-foreground font-mono">
                      {selectedSession.interruptions}
                    </div>
                  </div>
                  <div className="p-3 bg-secondary/20 rounded-lg border border-border text-center">
                    <div className="text-xs text-muted-foreground mb-1">Restfulness</div>
                    <div className="text-lg font-bold text-accent font-mono">
                      {selectedSession.restfulness}/10
                    </div>
                  </div>
                </div>

                {selectedSession.notes && (
                  <div className="p-4 bg-secondary/20 rounded-lg border border-border">
                    <h4 className="font-semibold text-foreground mb-2">Notes</h4>
                    <p className="text-sm text-muted-foreground">{selectedSession.notes}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
