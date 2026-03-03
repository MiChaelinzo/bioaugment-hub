import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Target, Plus, TrendUp, Trophy, CheckCircle, Calendar, Trash, Sparkle } from '@phosphor-icons/react'
import { invokeNova } from '@/lib/nova-client'
import { motion } from 'framer-motion'
import { toast } from 'sonner'

export interface Goal {
  id: string
  title: string
  description: string
  category: 'cognitive' | 'physical' | 'sensory' | 'general'
  targetMetric: string
  currentValue: number
  targetValue: number
  unit: string
  deadline: string
  createdDate: string
  status: 'active' | 'completed' | 'failed'
  milestones: Milestone[]
}

export interface Milestone {
  id: string
  title: string
  value: number
  achieved: boolean
  achievedDate?: string
}

export function GoalsPanel() {
  const [goals, setGoals] = useKV<Goal[]>('enhancement-goals', [])
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [isGeneratingMilestones, setIsGeneratingMilestones] = useState(false)
  
  const [newGoal, setNewGoal] = useState({
    title: '',
    description: '',
    category: 'cognitive' as Goal['category'],
    targetMetric: '',
    currentValue: 0,
    targetValue: 100,
    unit: '%',
    deadline: '',
  })

  const handleGenerateMilestones = async (goal: Omit<Goal, 'id' | 'createdDate' | 'status' | 'milestones'>) => {
    setIsGeneratingMilestones(true)
    try {
      const timeToDeadline = Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      
      const promptText = `You are an expert in human enhancement, biohacking, and progressive goal achievement. Analyze the following enhancement goal and generate 4-6 intelligent, progressive milestones.

GOAL DETAILS:
Title: ${goal.title}
Description: ${goal.description}
Category: ${goal.category}
Current Performance: ${goal.currentValue} ${goal.unit}
Target Performance: ${goal.targetValue} ${goal.unit}
Timeline: ${timeToDeadline} days
Deadline: ${goal.deadline}

REQUIREMENTS:
1. Create milestones that progressively bridge from current to target value
2. Milestone values should increase realistically based on the category type:
   - Cognitive: gradual increments accounting for neuroplasticity
   - Physical: progressive overload principles
   - Sensory: adaptation curve considerations
   - General: balanced, sustainable progression
3. Each milestone should have a clear, actionable title (not just "Milestone 1")
4. Values should be evenly distributed but can be weighted toward early achievements for motivation
5. Consider the deadline when spacing milestones

Return ONLY valid JSON in this exact format:
{
  "milestones": [
    {
      "title": "specific actionable milestone name",
      "value": numeric_value_between_current_and_target
    }
  ]
}

Example format:
{
  "milestones": [
    {"title": "Initial adaptation phase", "value": 30},
    {"title": "Establish consistent baseline", "value": 50},
    {"title": "Break through plateau", "value": 70},
    {"title": "Approach peak performance", "value": 90}
  ]
}`

      const response = await invokeNova(promptText, true)
      const data = JSON.parse(response)
      
      if (!data.milestones || !Array.isArray(data.milestones)) {
        throw new Error('Invalid milestone format')
      }

      const milestones = data.milestones
        .filter((m: { title: string; value: number }) => m.title && typeof m.value === 'number')
        .map((m: { title: string; value: number }, i: number) => ({
          id: `milestone-${Date.now()}-${i}`,
          title: m.title,
          value: Math.round(m.value),
          achieved: m.value <= goal.currentValue,
        }))
        .sort((a: Milestone, b: Milestone) => a.value - b.value)

      if (milestones.length === 0) {
        throw new Error('No valid milestones generated')
      }

      toast.success('AI-generated milestones created!', {
        description: `${milestones.length} progressive milestones designed for your goal`,
      })

      return milestones
    } catch (error) {
      console.error('Error generating milestones:', error)
      toast.warning('Using default milestone structure', {
        description: 'AI generation failed, created basic milestones instead',
      })
      
      const range = goal.targetValue - goal.currentValue
      const step = range / 5
      return Array.from({ length: 5 }, (_, i) => ({
        id: `milestone-${Date.now()}-${i}`,
        title: `Milestone ${i + 1}: ${Math.round(goal.currentValue + step * (i + 1))}${goal.unit}`,
        value: Math.round(goal.currentValue + step * (i + 1)),
        achieved: false,
      }))
    } finally {
      setIsGeneratingMilestones(false)
    }
  }

  const handleAddGoal = async () => {
    if (!newGoal.title.trim() || !newGoal.deadline) {
      toast.error('Please fill in all required fields')
      return
    }

    const milestones = await handleGenerateMilestones(newGoal)

    const goal: Goal = {
      id: Date.now().toString(),
      ...newGoal,
      createdDate: new Date().toISOString(),
      status: 'active',
      milestones,
    }

    setGoals((current) => [...(current || []), goal])
    toast.success('Goal created successfully!')
    setShowAddDialog(false)
    setNewGoal({
      title: '',
      description: '',
      category: 'cognitive',
      targetMetric: '',
      currentValue: 0,
      targetValue: 100,
      unit: '%',
      deadline: '',
    })
  }

  const handleUpdateProgress = (goalId: string, newValue: number) => {
    setGoals((current) =>
      (current || []).map((goal) => {
        if (goal.id !== goalId) return goal

        const updatedMilestones = goal.milestones.map((milestone) => ({
          ...milestone,
          achieved: newValue >= milestone.value,
          achievedDate:
            newValue >= milestone.value && !milestone.achieved
              ? new Date().toISOString()
              : milestone.achievedDate,
        }))

        const isCompleted = newValue >= goal.targetValue
        if (isCompleted && goal.status !== 'completed') {
          toast.success(`🎉 Goal "${goal.title}" completed!`, {
            description: 'Congratulations on your achievement!',
          })
        }

        return {
          ...goal,
          currentValue: newValue,
          status: isCompleted ? 'completed' : goal.status,
          milestones: updatedMilestones,
        }
      })
    )
  }

  const handleDeleteGoal = (goalId: string) => {
    setGoals((current) => (current || []).filter((g) => g.id !== goalId))
    toast.success('Goal deleted')
  }

  const activeGoals = (goals || []).filter((g) => g.status === 'active')
  const completedGoals = (goals || []).filter((g) => g.status === 'completed')

  const getCategoryIcon = (category: Goal['category']) => {
    switch (category) {
      case 'cognitive':
        return '🧠'
      case 'physical':
        return '💪'
      case 'sensory':
        return '👁️'
      default:
        return '🎯'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Enhancement Goals</h2>
          <p className="text-muted-foreground">Track your progress toward transcendence</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)} className="bg-accent hover:bg-accent/90 glow-accent">
          <Plus size={20} weight="bold" className="mr-2" />
          New Goal
        </Button>
      </div>

      {activeGoals.length === 0 && completedGoals.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-16 px-6 border-2 border-dashed border-border rounded-xl bg-card/30"
        >
          <Target size={64} className="mx-auto text-primary mb-4" weight="duotone" />
          <h3 className="text-xl font-semibold text-foreground mb-2">Set Your First Goal</h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Define clear enhancement objectives and track your progress with AI-powered milestone generation
          </p>
          <Button onClick={() => setShowAddDialog(true)} className="bg-primary hover:bg-primary/90 glow-effect">
            <Plus size={20} weight="bold" className="mr-2" />
            Create Your First Goal
          </Button>
        </motion.div>
      ) : (
        <div className="space-y-6">
          {activeGoals.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <TrendUp size={20} className="text-primary" />
                Active Goals
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {activeGoals.map((goal) => {
                  const progress = (goal.currentValue / goal.targetValue) * 100
                  const daysLeft = Math.ceil(
                    (new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                  )
                  const achievedMilestones = goal.milestones.filter((m) => m.achieved).length

                  return (
                    <motion.div
                      key={goal.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                    >
                      <Card className="p-6 bg-card border-border hover:border-primary/50 transition-all duration-300 relative overflow-hidden group">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        
                        <div className="relative z-10">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-start gap-3 flex-1">
                              <span className="text-3xl">{getCategoryIcon(goal.category)}</span>
                              <div className="flex-1">
                                <h4 className="text-lg font-semibold text-foreground mb-1">{goal.title}</h4>
                                <p className="text-sm text-muted-foreground">{goal.description}</p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteGoal(goal.id)}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash size={18} />
                            </Button>
                          </div>

                          <div className="mb-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-2xl font-bold font-mono text-primary">
                                {goal.currentValue}
                                <span className="text-sm text-muted-foreground ml-1">{goal.unit}</span>
                              </span>
                              <span className="text-sm text-muted-foreground">
                                Target: {goal.targetValue}
                                {goal.unit}
                              </span>
                            </div>
                            <Progress value={progress} className="h-2 bg-secondary" />
                            <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                              <span>{progress.toFixed(0)}% complete</span>
                              <span className="flex items-center gap-1">
                                <Calendar size={14} />
                                {daysLeft > 0 ? `${daysLeft} days left` : 'Overdue'}
                              </span>
                            </div>
                          </div>

                          <div className="mb-4">
                            <div className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                              <Trophy size={16} className="text-accent" />
                              Milestones ({achievedMilestones}/{goal.milestones.length})
                            </div>
                            <div className="space-y-2">
                              {goal.milestones.map((milestone) => (
                                <div
                                  key={milestone.id}
                                  className={`flex items-center gap-2 text-sm ${
                                    milestone.achieved ? 'text-accent' : 'text-muted-foreground'
                                  }`}
                                >
                                  <CheckCircle
                                    size={16}
                                    weight={milestone.achieved ? 'fill' : 'regular'}
                                    className={milestone.achieved ? 'text-accent' : 'text-border'}
                                  />
                                  <span>{milestone.title}</span>
                                  <span className="ml-auto font-mono text-xs">
                                    {milestone.value}
                                    {goal.unit}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              placeholder="Update progress"
                              className="flex-1 bg-background"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  const value = parseFloat((e.target as HTMLInputElement).value)
                                  if (!isNaN(value)) {
                                    handleUpdateProgress(goal.id, value)
                                    ;(e.target as HTMLInputElement).value = ''
                                  }
                                }
                              }}
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-accent/30 hover:bg-accent/10"
                              onClick={(e) => {
                                const input = e.currentTarget.previousSibling as HTMLInputElement
                                const value = parseFloat(input.value)
                                if (!isNaN(value)) {
                                  handleUpdateProgress(goal.id, value)
                                  input.value = ''
                                }
                              }}
                            >
                              Update
                            </Button>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  )
                })}
              </div>
            </div>
          )}

          {completedGoals.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Trophy size={20} className="text-accent" weight="fill" />
                Completed Goals
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {completedGoals.map((goal) => (
                  <Card key={goal.id} className="p-4 bg-card/50 border-accent/30">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2 flex-1">
                        <span className="text-2xl">{getCategoryIcon(goal.category)}</span>
                        <div>
                          <h4 className="font-semibold text-foreground">{goal.title}</h4>
                          <Badge variant="outline" className="mt-1 border-accent text-accent">
                            <CheckCircle size={12} weight="fill" className="mr-1" />
                            Completed
                          </Badge>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash size={16} />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="bg-card border-primary/30 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Target size={28} className="text-primary" weight="duotone" />
              Create Enhancement Goal
            </DialogTitle>
            <DialogDescription>Define your target and let AI generate progressive milestones</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="goal-title">Goal Title *</Label>
              <Input
                id="goal-title"
                value={newGoal.title}
                onChange={(e) => setNewGoal((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="e.g., Improve Focus and Concentration"
                className="bg-background border-input"
              />
            </div>
            <div>
              <Label htmlFor="goal-desc">Description</Label>
              <Textarea
                id="goal-desc"
                value={newGoal.description}
                onChange={(e) => setNewGoal((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe what you want to achieve and why..."
                className="bg-background border-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="goal-category">Category</Label>
                <Select
                  value={newGoal.category}
                  onValueChange={(value) =>
                    setNewGoal((prev) => ({ ...prev, category: value as Goal['category'] }))
                  }
                >
                  <SelectTrigger id="goal-category" className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cognitive">🧠 Cognitive</SelectItem>
                    <SelectItem value="physical">💪 Physical</SelectItem>
                    <SelectItem value="sensory">👁️ Sensory</SelectItem>
                    <SelectItem value="general">🎯 General</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="goal-deadline">Deadline *</Label>
                <Input
                  id="goal-deadline"
                  type="date"
                  value={newGoal.deadline}
                  onChange={(e) => setNewGoal((prev) => ({ ...prev, deadline: e.target.value }))}
                  className="bg-background border-input"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="goal-current">Current Value</Label>
                <Input
                  id="goal-current"
                  type="number"
                  value={newGoal.currentValue}
                  onChange={(e) => setNewGoal((prev) => ({ ...prev, currentValue: parseFloat(e.target.value) || 0 }))}
                  className="bg-background border-input"
                />
              </div>
              <div>
                <Label htmlFor="goal-target">Target Value *</Label>
                <Input
                  id="goal-target"
                  type="number"
                  value={newGoal.targetValue}
                  onChange={(e) => setNewGoal((prev) => ({ ...prev, targetValue: parseFloat(e.target.value) || 100 }))}
                  className="bg-background border-input"
                />
              </div>
              <div>
                <Label htmlFor="goal-unit">Unit</Label>
                <Input
                  id="goal-unit"
                  value={newGoal.unit}
                  onChange={(e) => setNewGoal((prev) => ({ ...prev, unit: e.target.value }))}
                  placeholder="%"
                  className="bg-background border-input"
                />
              </div>
            </div>
            <div className="space-y-3">
              {isGeneratingMilestones && (
                <div className="p-4 border border-primary/30 bg-primary/5 rounded-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <Sparkle size={20} className="text-primary animate-pulse" weight="fill" />
                    <span className="text-sm font-medium text-foreground">AI is analyzing your goal...</span>
                  </div>
                  <p className="text-xs text-muted-foreground ml-8">
                    Creating personalized milestones based on {newGoal.category} enhancement principles
                  </p>
                </div>
              )}
              <Button
                onClick={handleAddGoal}
                disabled={isGeneratingMilestones}
                className="w-full bg-primary hover:bg-primary/90 glow-effect"
              >
                {isGeneratingMilestones ? (
                  <>
                    <Sparkle size={20} className="mr-2 animate-spin" />
                    Generating Milestones...
                  </>
                ) : (
                  <>
                    <Plus size={20} weight="bold" className="mr-2" />
                    Create Goal with AI Milestones
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
