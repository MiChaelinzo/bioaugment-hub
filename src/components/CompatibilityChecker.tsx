import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Warning, CheckCircle, XCircle, Info, Sparkle, ShieldWarning } from '@phosphor-icons/react'
import { Augmentation, CyberShopItem, CompatibilityReport, CompatibilityIssue } from '@/lib/types'
import { invokeNova } from '@/lib/nova-client'
import { motion, AnimatePresence } from 'framer-motion'

interface CompatibilityCheckerProps {
  isOpen: boolean
  onClose: () => void
  newItem: CyberShopItem | null
  existingAugmentations: Augmentation[]
  onProceed: () => void
}

export function CompatibilityChecker({
  isOpen,
  onClose,
  newItem,
  existingAugmentations,
  onProceed
}: CompatibilityCheckerProps) {
  const [analyzing, setAnalyzing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [report, setReport] = useState<CompatibilityReport | null>(null)

  useEffect(() => {
    if (isOpen && newItem) {
      analyzeCompatibility()
    }
  }, [isOpen, newItem])

  const analyzeCompatibility = async () => {
    if (!newItem) return

    setAnalyzing(true)
    setProgress(0)
    setReport(null)

    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + 10
      })
    }, 200)

    try {
      const augList = existingAugmentations.map(aug => `- ${aug.name} (${aug.type}): ${aug.description}`).join('\n')
      
      const promptText = `You are an expert cybernetics compatibility analyzer for a transhumanist augmentation platform.

NEW AUGMENTATION TO INSTALL:
Name: ${newItem.name}
Type: ${newItem.type}
Description: ${newItem.description}
Specs: ${newItem.specs.join(', ')}
Risk Level: ${newItem.riskLevel}

EXISTING AUGMENTATIONS:
${augList || 'None'}

Analyze potential conflicts, incompatibilities, and risks of installing this new augmentation alongside the existing ones.

Consider these conflict types:
1. Hardware Conflict: Physical space conflicts (e.g., two arm implants competing for the same socket)
2. Neural Overload: Too many neural augmentations causing cognitive strain
3. Biological Rejection: Incompatible materials or biological conflicts
4. Power Conflict: Power draw exceeding safe limits
5. Structural Conflict: Skeletal or muscular system overload
6. Chemical Interaction: Pharmaceutical/biochemical incompatibilities

Return a JSON object with this structure:
{
  "compatible": boolean (true if can proceed with warnings, false if critical conflicts),
  "overallRisk": "low" | "medium" | "high" | "critical",
  "issues": [
    {
      "severity": "critical" | "warning" | "info",
      "conflictingAugmentation": "name of conflicting augmentation",
      "issueType": "one of the types above",
      "description": "detailed description of the conflict",
      "recommendation": "what to do about it",
      "canProceed": boolean
    }
  ],
  "recommendations": ["general recommendations for safe installation"],
  "requiredPrerequisites": ["any required augmentations or conditions"],
  "missingPrerequisites": ["prerequisites that are not met"]
}`

      const response = await invokeNova(promptText, true)
      const analysisResult = JSON.parse(response) as CompatibilityReport

      analysisResult.issues = analysisResult.issues.map((issue, index) => ({
        ...issue,
        id: `issue-${Date.now()}-${index}`,
        conflictingAugmentationId: existingAugmentations.find(
          aug => aug.name === issue.conflictingAugmentation
        )?.id || 'unknown'
      }))

      analysisResult.timestamp = new Date().toISOString()

      setReport(analysisResult)
    } catch (error) {
      console.error('Compatibility analysis failed:', error)
      setReport({
        compatible: true,
        overallRisk: 'medium',
        issues: [{
          id: 'fallback-1',
          severity: 'info',
          conflictingAugmentation: 'System',
          conflictingAugmentationId: 'system',
          issueType: 'hardware-conflict',
          description: 'Unable to complete full compatibility analysis. Proceeding with standard safety protocols.',
          recommendation: 'Proceed with caution and monitor for adverse effects during installation.',
          canProceed: true
        }],
        recommendations: ['Monitor vitals during installation', 'Schedule follow-up diagnostics'],
        requiredPrerequisites: [],
        missingPrerequisites: [],
        timestamp: new Date().toISOString()
      })
    } finally {
      clearInterval(progressInterval)
      setProgress(100)
      setAnalyzing(false)
    }
  }

  const getSeverityIcon = (severity: 'critical' | 'warning' | 'info') => {
    switch (severity) {
      case 'critical':
        return <XCircle size={24} weight="fill" className="text-destructive" />
      case 'warning':
        return <Warning size={24} weight="fill" className="text-yellow-500" />
      case 'info':
        return <Info size={24} weight="fill" className="text-primary" />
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

  const getRiskColor = (risk: 'low' | 'medium' | 'high' | 'critical') => {
    switch (risk) {
      case 'low':
        return 'bg-accent text-accent-foreground'
      case 'medium':
        return 'bg-yellow-500 text-white'
      case 'high':
        return 'bg-orange-500 text-white'
      case 'critical':
        return 'bg-destructive text-destructive-foreground'
    }
  }

  const canProceed = report?.compatible && !report.issues.some(issue => issue.severity === 'critical' && !issue.canProceed)

  const handleProceed = () => {
    onProceed()
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl bg-card border-primary/30 max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <ShieldWarning size={32} weight="duotone" />
            </div>
            Compatibility Analysis
          </DialogTitle>
          <DialogDescription>
            Analyzing potential conflicts with existing augmentations
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {analyzing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Analyzing compatibility matrix...</span>
                <span className="text-primary font-mono font-semibold">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Sparkle size={16} className="text-primary animate-pulse" weight="fill" />
                <span>AI-powered analysis using Amazon Nova</span>
              </div>
            </motion.div>
          )}

          {!analyzing && report && (
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg border border-border bg-secondary/30">
                    <div className="text-sm text-muted-foreground mb-1">Overall Risk</div>
                    <Badge className={`${getRiskColor(report.overallRisk)} text-base px-3 py-1`}>
                      {report.overallRisk.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="p-4 rounded-lg border border-border bg-secondary/30">
                    <div className="text-sm text-muted-foreground mb-1">Issues Found</div>
                    <div className="text-2xl font-bold font-mono text-foreground">
                      {report.issues.length}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg border border-border bg-secondary/30">
                    <div className="text-sm text-muted-foreground mb-1">Status</div>
                    <div className="flex items-center gap-2">
                      {canProceed ? (
                        <>
                          <CheckCircle size={20} weight="fill" className="text-accent" />
                          <span className="text-accent font-semibold">Can Proceed</span>
                        </>
                      ) : (
                        <>
                          <XCircle size={20} weight="fill" className="text-destructive" />
                          <span className="text-destructive font-semibold">Blocked</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <Tabs defaultValue="issues" className="w-full">
                  <TabsList className="grid w-full grid-cols-3 bg-secondary/50">
                    <TabsTrigger value="issues">Issues ({report.issues.length})</TabsTrigger>
                    <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
                    <TabsTrigger value="prerequisites">Prerequisites</TabsTrigger>
                  </TabsList>

                  <TabsContent value="issues" className="space-y-4 mt-4">
                    <ScrollArea className="h-[300px] pr-4">
                      {report.issues.length === 0 ? (
                        <Alert className="bg-accent/10 border-accent">
                          <CheckCircle size={20} weight="fill" className="text-accent" />
                          <AlertDescription className="text-accent-foreground">
                            No compatibility issues detected. Installation can proceed safely.
                          </AlertDescription>
                        </Alert>
                      ) : (
                        <div className="space-y-3">
                          {report.issues.map((issue) => (
                            <motion.div
                              key={issue.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              className={`p-4 rounded-lg border ${getSeverityColor(issue.severity)}`}
                            >
                              <div className="flex items-start gap-3">
                                {getSeverityIcon(issue.severity)}
                                <div className="flex-1 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-semibold text-base">
                                      {issue.issueType.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                                    </h4>
                                    <Badge variant="outline" className="capitalize">
                                      {issue.severity}
                                    </Badge>
                                  </div>
                                  <p className="text-sm opacity-90">
                                    <span className="font-semibold">Conflict with:</span> {issue.conflictingAugmentation}
                                  </p>
                                  <p className="text-sm opacity-80">{issue.description}</p>
                                  <div className="pt-2 border-t border-current/20">
                                    <p className="text-xs font-medium mb-1">Recommendation:</p>
                                    <p className="text-xs opacity-80">{issue.recommendation}</p>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="recommendations" className="space-y-4 mt-4">
                    <ScrollArea className="h-[300px] pr-4">
                      {report.recommendations.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">
                          No specific recommendations at this time.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {report.recommendations.map((rec, index) => (
                            <motion.div
                              key={index}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1 }}
                              className="p-4 rounded-lg border border-primary/30 bg-primary/5"
                            >
                              <div className="flex items-start gap-3">
                                <CheckCircle size={20} weight="fill" className="text-primary mt-0.5" />
                                <p className="text-sm text-foreground">{rec}</p>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="prerequisites" className="space-y-4 mt-4">
                    <ScrollArea className="h-[300px] pr-4">
                      <div className="space-y-4">
                        {report.requiredPrerequisites.length > 0 && (
                          <div>
                            <h4 className="font-semibold mb-3 flex items-center gap-2">
                              <Info size={18} weight="fill" className="text-primary" />
                              Required Prerequisites
                            </h4>
                            <div className="space-y-2">
                              {report.requiredPrerequisites.map((prereq, index) => (
                                <div
                                  key={index}
                                  className="p-3 rounded-lg border border-border bg-secondary/30 text-sm"
                                >
                                  {prereq}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {report.missingPrerequisites.length > 0 && (
                          <div>
                            <h4 className="font-semibold mb-3 flex items-center gap-2 text-destructive">
                              <Warning size={18} weight="fill" />
                              Missing Prerequisites
                            </h4>
                            <div className="space-y-2">
                              {report.missingPrerequisites.map((prereq, index) => (
                                <div
                                  key={index}
                                  className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-sm text-destructive"
                                >
                                  {prereq}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {report.requiredPrerequisites.length === 0 && report.missingPrerequisites.length === 0 && (
                          <p className="text-center text-muted-foreground py-8">
                            No prerequisites required for this augmentation.
                          </p>
                        )}
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </Tabs>

                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <Button variant="outline" onClick={onClose}>
                    Cancel Installation
                  </Button>
                  <Button
                    onClick={handleProceed}
                    disabled={!canProceed}
                    className={canProceed ? 'bg-accent hover:bg-accent/90 text-accent-foreground glow-accent' : ''}
                  >
                    {canProceed ? (
                      <>
                        <CheckCircle size={20} weight="fill" className="mr-2" />
                        Proceed with Installation
                      </>
                    ) : (
                      <>
                        <XCircle size={20} weight="fill" className="mr-2" />
                        Cannot Proceed
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
