import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Sparkle, Clock, Warning, CheckCircle, Info } from '@phosphor-icons/react'
import { Augmentation, InteractionAnalysis as IInteractionAnalysis, TimingRecommendation } from '@/lib/types'
import { invokeNova } from '@/lib/nova-client'
import { motion } from 'framer-motion'

interface InteractionAnalysisProps {
  augmentations: Augmentation[]
}

export function InteractionAnalysis({ augmentations }: InteractionAnalysisProps) {
  const [interactions, setInteractions] = useState<IInteractionAnalysis[]>([])
  const [timingRecs, setTimingRecs] = useState<TimingRecommendation[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const pharmaceuticalAugs = augmentations.filter(
    aug => aug.type === 'pharmaceutical' || aug.type === 'cognitive'
  )

  const handleAnalyze = async () => {
    if (pharmaceuticalAugs.length < 1) return

    setIsLoading(true)
    try {
      const compoundsData = pharmaceuticalAugs.map(aug => ({
        id: aug.id,
        name: aug.name,
        description: aug.description,
        compounds: aug.compounds || [],
        timing: aug.timing,
      }))

      const compoundsJson = JSON.stringify(compoundsData, null, 2)

      const prompt = `You are an expert pharmacologist and nootropics researcher powered by Amazon Nova AI. Analyze the following augmentation compounds for interactions and provide optimal timing recommendations.

Augmentations:
${compoundsJson}

Please provide:
1. Compound-to-compound interaction analysis
2. Specific timing recommendations for each augmentation to maximize synergy and minimize conflicts
3. Consider half-lives, absorption rates, and mechanisms of action

Return ONLY a valid JSON object with this exact structure:
{
  "interactions": [
    {
      "compound1": "name",
      "compound2": "name", 
      "interactionType": "synergistic|neutral|antagonistic|caution",
      "description": "brief explanation",
      "recommendation": "specific advice"
    }
  ],
  "timingRecommendations": [
    {
      "augmentationId": "id",
      "augmentationName": "name",
      "recommendedTime": "specific time like '8:00 AM with breakfast'",
      "reasoning": "explanation",
      "conflicts": ["optional array of conflicting augmentations"]
    }
  ]
}`

      const response = await invokeNova(prompt, true)
      const data = JSON.parse(response)

      setInteractions(data.interactions || [])
      setTimingRecs(data.timingRecommendations || [])
    } catch (error) {
      console.error('Analysis error:', error)
      setInteractions([])
      setTimingRecs([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (pharmaceuticalAugs.length >= 1 && interactions.length === 0) {
      handleAnalyze()
    }
  }, [])

  const getInteractionIcon = (type: string) => {
    switch (type) {
      case 'synergistic':
        return <CheckCircle size={20} weight="fill" className="text-accent" />
      case 'neutral':
        return <Info size={20} weight="fill" className="text-primary" />
      case 'antagonistic':
        return <Warning size={20} weight="fill" className="text-destructive" />
      case 'caution':
        return <Warning size={20} weight="fill" className="text-yellow-500" />
      default:
        return <Info size={20} weight="fill" className="text-muted-foreground" />
    }
  }

  const getInteractionBadge = (type: string) => {
    const config = {
      synergistic: 'bg-accent/20 text-accent border-accent',
      neutral: 'bg-primary/20 text-primary border-primary',
      antagonistic: 'bg-destructive/20 text-destructive border-destructive',
      caution: 'bg-yellow-500/20 text-yellow-500 border-yellow-500',
    }
    return config[type as keyof typeof config] || 'bg-muted text-muted-foreground'
  }

  if (pharmaceuticalAugs.length === 0) {
    return (
      <Card className="p-8 bg-card border-border text-center">
        <Sparkle size={48} className="mx-auto text-muted-foreground mb-3" weight="duotone" />
        <h3 className="text-lg font-semibold text-foreground mb-2">No Pharmaceutical Augmentations</h3>
        <p className="text-sm text-muted-foreground">
          Add pharmaceutical or cognitive augmentations to analyze compound interactions and timing
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 bg-card border-primary/30">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary pulse-glow">
              <Sparkle size={28} weight="duotone" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground">Compound Interaction Analysis</h2>
              <p className="text-sm text-muted-foreground">Powered by Amazon Nova AI</p>
            </div>
          </div>
          <Button
            onClick={handleAnalyze}
            disabled={isLoading}
            className="bg-primary hover:bg-primary/90 text-primary-foreground glow-effect"
          >
            <Sparkle size={18} weight="fill" className="mr-2" />
            {isLoading ? 'Analyzing...' : 'Re-analyze'}
          </Button>
        </div>

        <p className="text-foreground/80 text-sm">
          AI-powered analysis of {pharmaceuticalAugs.length} augmentation{pharmaceuticalAugs.length !== 1 ? 's' : ''} for compound interactions and optimal timing
        </p>
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full bg-secondary" />
          <Skeleton className="h-32 w-full bg-secondary" />
          <Skeleton className="h-32 w-full bg-secondary" />
        </div>
      ) : (
        <>
          {timingRecs.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="p-6 bg-card border-border">
                <div className="flex items-center gap-2 mb-4">
                  <Clock size={24} className="text-primary" weight="duotone" />
                  <h3 className="text-xl font-semibold text-foreground">Timing Recommendations</h3>
                </div>

                <ScrollArea className="max-h-[400px]">
                  <div className="space-y-4">
                    {timingRecs.map((rec, index) => (
                      <motion.div
                        key={rec.augmentationId}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="p-4 bg-secondary/30 rounded-lg border border-border"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-semibold text-foreground">{rec.augmentationName}</h4>
                            <div className="flex items-center gap-2 mt-1">
                              <Clock size={16} className="text-primary" weight="fill" />
                              <span className="text-sm font-mono text-primary">{rec.recommendedTime}</span>
                            </div>
                          </div>
                        </div>
                        <p className="text-sm text-foreground/80 mt-2">{rec.reasoning}</p>
                        {rec.conflicts && rec.conflicts.length > 0 && (
                          <div className="mt-3 flex items-start gap-2">
                            <Warning size={16} className="text-yellow-500 mt-0.5" weight="fill" />
                            <div>
                              <p className="text-xs font-semibold text-yellow-500 mb-1">Timing Conflicts:</p>
                              <p className="text-xs text-muted-foreground">{rec.conflicts.join(', ')}</p>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
              </Card>
            </motion.div>
          )}

          {interactions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
            >
              <Card className="p-6 bg-card border-border">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkle size={24} className="text-accent" weight="duotone" />
                  <h3 className="text-xl font-semibold text-foreground">Compound Interactions</h3>
                </div>

                <ScrollArea className="max-h-[400px]">
                  <div className="space-y-4">
                    {interactions.map((interaction, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="p-4 bg-secondary/30 rounded-lg border border-border hover:border-primary/30 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-1">
                            {getInteractionIcon(interaction.interactionType)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="font-semibold text-foreground">{interaction.compound1}</span>
                              <span className="text-muted-foreground">+</span>
                              <span className="font-semibold text-foreground">{interaction.compound2}</span>
                              <Badge className={`${getInteractionBadge(interaction.interactionType)} border`}>
                                {interaction.interactionType}
                              </Badge>
                            </div>
                            <p className="text-sm text-foreground/80 mb-2">{interaction.description}</p>
                            <div className="p-3 bg-background/50 rounded border border-border/50">
                              <p className="text-xs font-semibold text-primary mb-1">Recommendation:</p>
                              <p className="text-xs text-foreground/80">{interaction.recommendation}</p>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
              </Card>
            </motion.div>
          )}

          {!isLoading && interactions.length === 0 && timingRecs.length === 0 && (
            <Card className="p-8 bg-card border-border text-center">
              <Info size={48} className="mx-auto text-muted-foreground mb-3" weight="duotone" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Analysis Available</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Click "Re-analyze" to generate interaction analysis and timing recommendations
              </p>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
