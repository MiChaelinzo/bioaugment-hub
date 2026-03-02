import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Warning, XCircle, Info, Sparkle, ShieldWarning } from '@phosphor-icons/react'
import { Augmentation, CompatibilityIssue } from '@/lib/types'
import { motion } from 'framer-motion'

interface ConflictWarningProps {
  augmentation: Augmentation
  conflicts: CompatibilityIssue[]
  compact?: boolean
}

export function ConflictWarning({ augmentation, conflicts, compact = false }: ConflictWarningProps) {
  const [showDetails, setShowDetails] = useState(false)

  if (conflicts.length === 0) return null

  const criticalCount = conflicts.filter(c => c.severity === 'critical').length
  const warningCount = conflicts.filter(c => c.severity === 'warning').length
  const infoCount = conflicts.filter(c => c.severity === 'info').length

  const highestSeverity = criticalCount > 0 ? 'critical' : warningCount > 0 ? 'warning' : 'info'

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'border-destructive bg-destructive/10 text-destructive'
      case 'warning':
        return 'border-yellow-500 bg-yellow-500/10 text-yellow-500'
      case 'info':
        return 'border-primary bg-primary/10 text-primary'
      default:
        return 'border-muted bg-muted/10 text-muted-foreground'
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <XCircle size={18} weight="fill" />
      case 'warning':
        return <Warning size={18} weight="fill" />
      case 'info':
        return <Info size={18} weight="fill" />
      default:
        return <Info size={18} weight="fill" />
    }
  }

  if (compact) {
    return (
      <>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${getSeverityColor(highestSeverity)}`}
        >
          <div className="flex items-center gap-2">
            {getSeverityIcon(highestSeverity)}
            <span className="text-xs font-medium">
              {conflicts.length} conflict{conflicts.length !== 1 ? 's' : ''} detected
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDetails(true)}
            className="h-6 text-xs hover:bg-current/10"
          >
            Details
          </Button>
        </motion.div>

        <Dialog open={showDetails} onOpenChange={setShowDetails}>
          <DialogContent className="max-w-2xl bg-card border-primary/30">
            <DialogHeader>
              <DialogTitle className="text-2xl flex items-center gap-3">
                <div className="p-2 rounded-lg bg-destructive/10 text-destructive">
                  <ShieldWarning size={28} weight="duotone" />
                </div>
                Augmentation Conflicts
              </DialogTitle>
              <DialogDescription>
                Detected compatibility issues with {augmentation.name}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="flex gap-2">
                {criticalCount > 0 && (
                  <Badge variant="destructive" className="gap-1">
                    <XCircle size={14} weight="fill" />
                    {criticalCount} Critical
                  </Badge>
                )}
                {warningCount > 0 && (
                  <Badge className="bg-yellow-500 text-white gap-1">
                    <Warning size={14} weight="fill" />
                    {warningCount} Warning{warningCount !== 1 ? 's' : ''}
                  </Badge>
                )}
                {infoCount > 0 && (
                  <Badge variant="outline" className="border-primary text-primary gap-1">
                    <Info size={14} weight="fill" />
                    {infoCount} Info
                  </Badge>
                )}
              </div>

              <ScrollArea className="h-[400px] pr-4">
                <div className="space-y-3">
                  {conflicts.map((conflict) => (
                    <motion.div
                      key={conflict.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-4 rounded-lg border ${getSeverityColor(conflict.severity)}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          {getSeverityIcon(conflict.severity)}
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold">
                              {conflict.issueType.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                            </h4>
                            <Badge variant="outline" className="capitalize text-xs">
                              {conflict.severity}
                            </Badge>
                          </div>
                          <p className="text-sm opacity-90">
                            <span className="font-semibold">Conflicts with:</span> {conflict.conflictingAugmentation}
                          </p>
                          <p className="text-sm opacity-80">{conflict.description}</p>
                          <div className="pt-2 border-t border-current/20">
                            <p className="text-xs font-medium mb-1">💡 Recommendation:</p>
                            <p className="text-xs opacity-80">{conflict.recommendation}</p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>

              <Alert className="bg-primary/10 border-primary">
                <Sparkle size={18} weight="fill" className="text-primary" />
                <AlertDescription className="text-sm text-foreground">
                  <span className="font-semibold">AI Analysis:</span> These conflicts were detected using Amazon Nova AI's advanced compatibility analysis.
                  Always consult with a certified ripperdoc before making changes.
                </AlertDescription>
              </Alert>
            </div>
          </DialogContent>
        </Dialog>
      </>
    )
  }

  return (
    <Alert className={`${getSeverityColor(highestSeverity)}`}>
      <div className="flex items-start gap-3">
        {getSeverityIcon(highestSeverity)}
        <div className="flex-1">
          <AlertDescription className="font-medium mb-2">
            {conflicts.length} compatibility {conflicts.length === 1 ? 'issue' : 'issues'} detected with existing augmentations
          </AlertDescription>
          <div className="flex gap-2 mb-3">
            {criticalCount > 0 && (
              <Badge variant="outline" className="text-xs">
                {criticalCount} Critical
              </Badge>
            )}
            {warningCount > 0 && (
              <Badge variant="outline" className="text-xs">
                {warningCount} Warning
              </Badge>
            )}
            {infoCount > 0 && (
              <Badge variant="outline" className="text-xs">
                {infoCount} Info
              </Badge>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDetails(true)}
            className="text-xs"
          >
            View Details
          </Button>
        </div>
      </div>
    </Alert>
  )
}
