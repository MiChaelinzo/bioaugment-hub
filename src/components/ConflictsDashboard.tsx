import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Warning, XCircle, Info, Sparkle, ShieldWarning, CheckCircle, ArrowsClockwise, Graph, Cube } from '@phosphor-icons/react'
import { Augmentation, CompatibilityIssue } from '@/lib/types'
import { analyzeAugmentationConflicts, getConflictSummary } from '@/lib/conflictAnalysis'
import { motion, AnimatePresence } from 'framer-motion'
import { NetworkGraph } from '@/components/NetworkGraph'
import { NetworkGraph3D } from '@/components/NetworkGraph3D'

interface ConflictsDashboardProps {
  augmentations: Augmentation[]
}

export function ConflictsDashboard({ augmentations }: ConflictsDashboardProps) {
  const [analyzing, setAnalyzing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [conflictMap, setConflictMap] = useState<Map<string, CompatibilityIssue[]>>(new Map())
  const [lastAnalysis, setLastAnalysis] = useState<string | null>(null)
  const [selectedSeverity, setSelectedSeverity] = useState<'all' | 'critical' | 'warning' | 'info'>('all')
  const [visualizationMode, setVisualizationMode] = useState<'2d' | '3d'>('2d')

  useEffect(() => {
    if (augmentations.length >= 2) {
      analyzeConflicts()
    }
  }, [augmentations.length])

  const analyzeConflicts = async () => {
    setAnalyzing(true)
    setProgress(0)

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) {
          clearInterval(interval)
          return 90
        }
        return prev + 10
      })
    }, 200)

    try {
      const activeAugmentations = augmentations.filter(aug => aug.status === 'active' || aug.status === 'monitoring')
      const conflicts = await analyzeAugmentationConflicts(activeAugmentations)
      setConflictMap(conflicts)
      setLastAnalysis(new Date().toISOString())
    } catch (error) {
      console.error('Failed to analyze conflicts:', error)
    } finally {
      clearInterval(interval)
      setProgress(100)
      setTimeout(() => setAnalyzing(false), 500)
    }
  }

  const getAllConflicts = (): Array<{ aug: Augmentation; conflicts: CompatibilityIssue[] }> => {
    return augmentations
      .map(aug => ({
        aug,
        conflicts: conflictMap.get(aug.id) || []
      }))
      .filter(item => item.conflicts.length > 0)
      .sort((a, b) => {
        const aCritical = a.conflicts.filter(c => c.severity === 'critical').length
        const bCritical = b.conflicts.filter(c => c.severity === 'critical').length
        return bCritical - aCritical
      })
  }

  const getFilteredConflicts = () => {
    const allConflicts = getAllConflicts()
    if (selectedSeverity === 'all') return allConflicts
    
    return allConflicts.map(item => ({
      ...item,
      conflicts: item.conflicts.filter(c => c.severity === selectedSeverity)
    })).filter(item => item.conflicts.length > 0)
  }

  const getSeverityIcon = (severity: 'critical' | 'warning' | 'info') => {
    switch (severity) {
      case 'critical':
        return <XCircle size={20} weight="fill" className="text-destructive" />
      case 'warning':
        return <Warning size={20} weight="fill" className="text-yellow-500" />
      case 'info':
        return <Info size={20} weight="fill" className="text-primary" />
    }
  }

  const getSeverityColor = (severity: 'critical' | 'warning' | 'info') => {
    switch (severity) {
      case 'critical':
        return 'bg-destructive/10 border-destructive text-destructive'
      case 'warning':
        return 'bg-yellow-500/10 border-yellow-500 text-yellow-500'
      case 'info':
        return 'bg-primary/10 border-primary text-primary'
    }
  }

  const totalConflicts = Array.from(conflictMap.values()).reduce((sum, conflicts) => sum + conflicts.length, 0) / 2
  const allConflictsFlat = Array.from(conflictMap.values()).flat()
  const summary = getConflictSummary(allConflictsFlat)

  if (augmentations.length < 2) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Conflict Analysis</h2>
          <p className="text-muted-foreground">AI-powered compatibility monitoring</p>
        </div>
        
        <Card className="p-12 text-center border-primary/30 bg-card/50">
          <ShieldWarning size={64} className="mx-auto mb-4 text-muted-foreground" weight="duotone" />
          <h3 className="text-xl font-semibold text-foreground mb-2">Insufficient Data</h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Add at least 2 active augmentations to enable conflict analysis and compatibility monitoring.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Conflict Analysis</h2>
          <p className="text-muted-foreground">AI-powered compatibility monitoring</p>
        </div>
        <Button
          onClick={analyzeConflicts}
          disabled={analyzing}
          className="bg-primary hover:bg-primary/90 glow-effect"
        >
          <ArrowsClockwise size={20} weight="bold" className={`mr-2 ${analyzing ? 'animate-spin' : ''}`} />
          {analyzing ? 'Analyzing...' : 'Refresh Analysis'}
        </Button>
      </div>
      
      {!analyzing && augmentations.length >= 2 && (
        <Card className="p-6 border-primary/30 bg-card/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {visualizationMode === '2d' ? (
                <Graph size={24} className="text-primary" weight="duotone" />
              ) : (
                <Cube size={24} className="text-primary" weight="duotone" />
              )}
              <div>
                <h3 className="text-lg font-semibold text-foreground">Network Visualization</h3>
                <p className="text-sm text-muted-foreground">
                  {visualizationMode === '2d' 
                    ? 'Interactive 2D graph showing augmentation relationships' 
                    : 'Immersive 3D visualization with physics simulation'}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => setVisualizationMode('2d')}
                variant={visualizationMode === '2d' ? 'default' : 'outline'}
                size="sm"
                className={visualizationMode === '2d' ? 'bg-primary hover:bg-primary/90' : 'border-primary/30 hover:bg-primary/10'}
              >
                <Graph size={16} weight="bold" className="mr-2" />
                2D
              </Button>
              <Button
                onClick={() => setVisualizationMode('3d')}
                variant={visualizationMode === '3d' ? 'default' : 'outline'}
                size="sm"
                className={visualizationMode === '3d' ? 'bg-primary hover:bg-primary/90' : 'border-primary/30 hover:bg-primary/10'}
              >
                <Cube size={16} weight="bold" className="mr-2" />
                3D
              </Button>
            </div>
          </div>
          {visualizationMode === '2d' ? (
            <NetworkGraph 
              augmentations={augmentations}
              conflictMap={conflictMap}
            />
          ) : (
            <NetworkGraph3D 
              augmentations={augmentations}
              conflictMap={conflictMap}
            />
          )}
        </Card>
      )}

      {analyzing && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <Card className="p-6 border-primary/30 bg-card/50">
            <div className="flex items-center gap-3 mb-4">
              <Sparkle size={24} className="text-primary animate-pulse" weight="fill" />
              <div>
                <h3 className="font-semibold text-foreground">Analyzing Augmentation Matrix</h3>
                <p className="text-sm text-muted-foreground">Powered by Amazon Nova AI</p>
              </div>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-sm text-muted-foreground mt-2 text-right font-mono">{progress}%</p>
          </Card>
        </motion.div>
      )}

      {!analyzing && (
        <AnimatePresence mode="wait">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="p-6 border-border bg-card/50">
                <div className="text-sm text-muted-foreground mb-2">Total Conflicts</div>
                <div className="text-3xl font-bold font-mono text-foreground">{Math.floor(totalConflicts)}</div>
              </Card>
              <Card className="p-6 border-destructive/30 bg-destructive/5">
                <div className="text-sm text-destructive/80 mb-2 flex items-center gap-2">
                  <XCircle size={16} weight="fill" />
                  Critical
                </div>
                <div className="text-3xl font-bold font-mono text-destructive">{summary.critical}</div>
              </Card>
              <Card className="p-6 border-yellow-500/30 bg-yellow-500/5">
                <div className="text-sm text-yellow-600 mb-2 flex items-center gap-2">
                  <Warning size={16} weight="fill" />
                  Warnings
                </div>
                <div className="text-3xl font-bold font-mono text-yellow-500">{summary.warning}</div>
              </Card>
              <Card className="p-6 border-primary/30 bg-primary/5">
                <div className="text-sm text-primary/80 mb-2 flex items-center gap-2">
                  <Info size={16} weight="fill" />
                  Info
                </div>
                <div className="text-3xl font-bold font-mono text-primary">{summary.info}</div>
              </Card>
            </div>

            {totalConflicts === 0 ? (
              <Alert className="bg-accent/10 border-accent">
                <CheckCircle size={20} weight="fill" className="text-accent" />
                <AlertDescription className="text-accent-foreground">
                  <span className="font-semibold">All Clear!</span> No compatibility conflicts detected between your active augmentations.
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <Tabs value={selectedSeverity} onValueChange={(v) => setSelectedSeverity(v as typeof selectedSeverity)}>
                  <TabsList className="bg-card border border-border">
                    <TabsTrigger value="all">
                      All ({Math.floor(totalConflicts)})
                    </TabsTrigger>
                    <TabsTrigger value="critical" className="data-[state=active]:bg-destructive data-[state=active]:text-destructive-foreground">
                      Critical ({summary.critical})
                    </TabsTrigger>
                    <TabsTrigger value="warning" className="data-[state=active]:bg-yellow-500 data-[state=active]:text-white">
                      Warnings ({summary.warning})
                    </TabsTrigger>
                    <TabsTrigger value="info" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                      Info ({summary.info})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value={selectedSeverity} className="mt-6">
                    <ScrollArea className="h-[600px] pr-4">
                      <div className="space-y-6">
                        {getFilteredConflicts().map(({ aug, conflicts }) => (
                          <motion.div
                            key={aug.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                          >
                            <Card className="p-6 border-border bg-card/50">
                              <div className="mb-4">
                                <div className="flex items-start justify-between mb-2">
                                  <div>
                                    <h3 className="text-lg font-semibold text-foreground">{aug.name}</h3>
                                    <p className="text-sm text-muted-foreground capitalize">{aug.type} Enhancement</p>
                                  </div>
                                  <Badge className="bg-destructive/20 text-destructive border-destructive">
                                    {conflicts.length} conflict{conflicts.length !== 1 ? 's' : ''}
                                  </Badge>
                                </div>
                              </div>

                              <div className="space-y-3">
                                {conflicts.map((conflict) => (
                                  <motion.div
                                    key={conflict.id}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className={`p-4 rounded-lg border ${getSeverityColor(conflict.severity)}`}
                                  >
                                    <div className="flex items-start gap-3">
                                      {getSeverityIcon(conflict.severity)}
                                      <div className="flex-1 space-y-2">
                                        <div className="flex items-center justify-between">
                                          <h4 className="font-semibold text-sm">
                                            {conflict.issueType.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                                          </h4>
                                          <Badge variant="outline" className="capitalize text-xs">
                                            {conflict.severity}
                                          </Badge>
                                        </div>
                                        <p className="text-xs opacity-90">
                                          <span className="font-semibold">Conflicts with:</span> {conflict.conflictingAugmentation}
                                        </p>
                                        <p className="text-xs opacity-80">{conflict.description}</p>
                                        <div className="pt-2 border-t border-current/20">
                                          <p className="text-xs font-medium mb-1">💡 Recommendation:</p>
                                          <p className="text-xs opacity-80">{conflict.recommendation}</p>
                                        </div>
                                      </div>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            </Card>
                          </motion.div>
                        ))}
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </Tabs>
              </>
            )}

            {lastAnalysis && (
              <Alert className="bg-primary/10 border-primary">
                <Sparkle size={18} weight="fill" className="text-primary" />
                <AlertDescription className="text-sm">
                  <span className="font-semibold">Last Analysis:</span> {new Date(lastAnalysis).toLocaleString()} · 
                  Powered by Amazon Nova AI
                </AlertDescription>
              </Alert>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}
