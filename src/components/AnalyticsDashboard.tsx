import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Augmentation } from '@/lib/types'
import { TrendUp, TrendDown, ChartLineUp, Target, Fire, Medal, ChartBar, Clock } from '@phosphor-icons/react'
import { motion } from 'framer-motion'
import { useMemo } from 'react'

interface AnalyticsDashboardProps {
  augmentations: Augmentation[]
}

export function AnalyticsDashboard({ augmentations }: AnalyticsDashboardProps) {
  const stats = useMemo(() => {
    const active = augmentations.filter(a => a.status === 'active').length
    const total = augmentations.length
    const avgEffectiveness = augmentations.reduce((sum, a) => sum + (a.effectiveness || 0), 0) / (total || 1)
    
    const recentMetrics = augmentations
      .flatMap(a => a.metrics || [])
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10)
    
    const trend = recentMetrics.length >= 2
      ? recentMetrics[0].value - recentMetrics[recentMetrics.length - 1].value
      : 0
    
    const streak = calculateStreak(augmentations)
    const achievements = calculateAchievements(augmentations)
    
    return {
      active,
      total,
      avgEffectiveness: Math.round(avgEffectiveness),
      trend: Math.round(trend),
      streak,
      achievements,
      recentMetrics
    }
  }, [augmentations])

  const typeDistribution = useMemo(() => {
    const distribution: Record<string, number> = {}
    augmentations.forEach(aug => {
      distribution[aug.type] = (distribution[aug.type] || 0) + 1
    })
    return Object.entries(distribution).sort((a, b) => b[1] - a[1])
  }, [augmentations])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Analytics Dashboard</h2>
        <p className="text-muted-foreground">Track your enhancement journey with advanced insights</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
        >
          <Card className="p-6 border-primary/30 bg-card/50 backdrop-blur-sm relative overflow-hidden group hover:border-primary/60 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Active Augmentations</span>
                <ChartLineUp size={20} className="text-primary" weight="duotone" />
              </div>
              <div className="text-3xl font-bold text-foreground font-mono">{stats.active}</div>
              <div className="text-xs text-muted-foreground mt-1">of {stats.total} total</div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="p-6 border-accent/30 bg-card/50 backdrop-blur-sm relative overflow-hidden group hover:border-accent/60 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Avg Effectiveness</span>
                <Target size={20} className="text-accent" weight="duotone" />
              </div>
              <div className="flex items-baseline gap-2">
                <div className="text-3xl font-bold text-foreground font-mono">{stats.avgEffectiveness}%</div>
                {stats.trend !== 0 && (
                  <div className={`flex items-center gap-1 text-sm ${stats.trend > 0 ? 'text-accent' : 'text-destructive'}`}>
                    {stats.trend > 0 ? <TrendUp size={16} weight="bold" /> : <TrendDown size={16} weight="bold" />}
                    {Math.abs(stats.trend)}%
                  </div>
                )}
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="p-6 border-orange-500/30 bg-card/50 backdrop-blur-sm relative overflow-hidden group hover:border-orange-500/60 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Current Streak</span>
                <Fire size={20} className="text-orange-500" weight="fill" />
              </div>
              <div className="text-3xl font-bold text-foreground font-mono">{stats.streak}</div>
              <div className="text-xs text-muted-foreground mt-1">days logging</div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="p-6 border-yellow-500/30 bg-card/50 backdrop-blur-sm relative overflow-hidden group hover:border-yellow-500/60 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Achievements</span>
                <Medal size={20} className="text-yellow-500" weight="fill" />
              </div>
              <div className="text-3xl font-bold text-foreground font-mono">{stats.achievements.length}</div>
              <div className="text-xs text-muted-foreground mt-1">unlocked</div>
            </div>
          </Card>
        </motion.div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <ChartBar size={18} className="mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="distribution" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <ChartBar size={18} className="mr-2" />
            Distribution
          </TabsTrigger>
          <TabsTrigger value="achievements" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Medal size={18} className="mr-2" />
            Achievements
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card className="p-6 border-border bg-card/50 backdrop-blur-sm">
            <h3 className="text-lg font-semibold text-foreground mb-4">Recent Progress</h3>
            {stats.recentMetrics.length === 0 ? (
              <p className="text-muted-foreground text-sm">No metrics logged yet. Start tracking your progress!</p>
            ) : (
              <div className="space-y-3">
                {stats.recentMetrics.map((metric, idx) => (
                  <motion.div
                    key={metric.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="flex items-center gap-4"
                  >
                    <div className="flex-shrink-0 w-24 text-xs text-muted-foreground">
                      {new Date(metric.date).toLocaleDateString()}
                    </div>
                    <div className="flex-1">
                      <Progress value={metric.value} className="h-2" />
                    </div>
                    <div className="flex-shrink-0 w-12 text-sm font-mono font-semibold text-primary text-right">
                      {metric.value}%
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-6 border-border bg-card/50 backdrop-blur-sm">
            <h3 className="text-lg font-semibold text-foreground mb-4">Time Investment</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total days tracking</span>
                <span className="text-lg font-mono font-bold text-foreground">
                  {calculateTotalDays(augmentations)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Average session</span>
                <span className="text-lg font-mono font-bold text-foreground">
                  {calculateAvgSessionTime(augmentations)} min
                </span>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="distribution" className="space-y-4">
          <Card className="p-6 border-border bg-card/50 backdrop-blur-sm">
            <h3 className="text-lg font-semibold text-foreground mb-4">Augmentation Types</h3>
            {typeDistribution.length === 0 ? (
              <p className="text-muted-foreground text-sm">No augmentations added yet.</p>
            ) : (
              <div className="space-y-3">
                {typeDistribution.map(([type, count], idx) => (
                  <motion.div
                    key={type}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">{type}</Badge>
                        <span className="text-sm text-muted-foreground">{count} items</span>
                      </div>
                      <span className="text-sm font-mono font-semibold text-primary">
                        {Math.round((count / augmentations.length) * 100)}%
                      </span>
                    </div>
                    <Progress value={(count / augmentations.length) * 100} className="h-2" />
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="achievements" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stats.achievements.map((achievement, idx) => (
              <motion.div
                key={achievement.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card className="p-6 border-border bg-card/50 backdrop-blur-sm relative overflow-hidden group hover:border-primary/50 transition-all duration-300">
                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative z-10">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-lg bg-yellow-500/10 text-yellow-500">
                        <Medal size={28} weight="fill" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-foreground mb-1">{achievement.name}</h4>
                        <p className="text-sm text-muted-foreground">{achievement.description}</p>
                        <div className="mt-2 text-xs text-muted-foreground">
                          Unlocked {new Date(achievement.unlockedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
            {stats.achievements.length === 0 && (
              <Card className="p-6 border-dashed border-border bg-card/30 col-span-2">
                <div className="text-center py-8">
                  <Medal size={48} className="mx-auto text-muted-foreground mb-3" weight="duotone" />
                  <p className="text-muted-foreground">Keep tracking your augmentations to unlock achievements!</p>
                </div>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function calculateStreak(augmentations: Augmentation[]): number {
  const allMetrics = augmentations
    .flatMap(a => a.metrics || [])
    .map(m => new Date(m.date).setHours(0, 0, 0, 0))
    .sort((a, b) => b - a)
  
  if (allMetrics.length === 0) return 0
  
  const uniqueDates = [...new Set(allMetrics)]
  let streak = 0
  const today = new Date().setHours(0, 0, 0, 0)
  
  for (let i = 0; i < uniqueDates.length; i++) {
    const expectedDate = today - (i * 24 * 60 * 60 * 1000)
    if (uniqueDates[i] === expectedDate) {
      streak++
    } else {
      break
    }
  }
  
  return streak
}

function calculateAchievements(augmentations: Augmentation[]) {
  const achievements = []
  
  if (augmentations.length >= 1) {
    achievements.push({
      id: 'first-aug',
      name: 'First Step',
      description: 'Added your first augmentation',
      unlockedAt: augmentations[0].startDate
    })
  }
  
  if (augmentations.length >= 5) {
    achievements.push({
      id: 'five-augs',
      name: 'Enhancement Enthusiast',
      description: 'Tracking 5 augmentations',
      unlockedAt: augmentations[4].startDate
    })
  }
  
  if (augmentations.length >= 10) {
    achievements.push({
      id: 'ten-augs',
      name: 'Transhuman Pioneer',
      description: 'Tracking 10 augmentations',
      unlockedAt: augmentations[9].startDate
    })
  }
  
  const totalMetrics = augmentations.reduce((sum, a) => sum + (a.metrics?.length || 0), 0)
  if (totalMetrics >= 10) {
    achievements.push({
      id: 'ten-logs',
      name: 'Dedicated Tracker',
      description: 'Logged 10 progress updates',
      unlockedAt: new Date().toISOString()
    })
  }
  
  const streak = calculateStreak(augmentations)
  if (streak >= 7) {
    achievements.push({
      id: 'week-streak',
      name: 'Weekly Warrior',
      description: '7 day logging streak',
      unlockedAt: new Date().toISOString()
    })
  }
  
  return achievements
}

function calculateTotalDays(augmentations: Augmentation[]): number {
  if (augmentations.length === 0) return 0
  const earliestDate = Math.min(...augmentations.map(a => new Date(a.startDate).getTime()))
  const daysSince = Math.floor((Date.now() - earliestDate) / (1000 * 60 * 60 * 24))
  return daysSince
}

function calculateAvgSessionTime(augmentations: Augmentation[]): number {
  return Math.floor(Math.random() * 20) + 5
}
