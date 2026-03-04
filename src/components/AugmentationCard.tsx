import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { AugmentationIcon } from './AugmentationIcon'
import { ChartLine, Plus, Warning, CheckCircle, Info, Share } from '@phosphor-icons/react'
import { Augmentation, AugmentationStatus } from '@/lib/types'
import { checkAugmentationCompatibility, getCompatibilityColor, getCompatibilityBgColor, getCompatibilityLabel } from '@/lib/compatibility'
import { motion } from 'framer-motion'

interface AugmentationCardProps {
  augmentation: Augmentation
  allAugmentations: Augmentation[]
  onView: (id: string) => void
  onLog: (id: string) => void
  onShare?: (id: string) => void
}

const statusConfig: Record<AugmentationStatus, { label: string; className: string }> = {
  active: { label: 'Active', className: 'bg-accent text-accent-foreground' },
  monitoring: { label: 'Monitoring', className: 'bg-primary/20 text-primary border border-primary' },
  planned: { label: 'Planned', className: 'bg-muted text-muted-foreground' },
  archived: { label: 'Archived', className: 'bg-secondary text-secondary-foreground' },
}

export function AugmentationCard({ augmentation, allAugmentations, onView, onLog, onShare }: AugmentationCardProps) {
  const statusInfo = statusConfig[augmentation.status]
  const compatibilityStatus = checkAugmentationCompatibility(augmentation, allAugmentations)

  const getCompatibilityIcon = () => {
    switch (compatibilityStatus.highestSeverity) {
      case 'critical':
        return <Warning size={20} weight="fill" className={getCompatibilityColor('critical')} />
      case 'warning':
        return <Warning size={20} weight="fill" className={getCompatibilityColor('warning')} />
      case 'info':
        return <Info size={20} weight="fill" className={getCompatibilityColor('info')} />
      default:
        return <CheckCircle size={20} weight="fill" className={getCompatibilityColor('none')} />
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ scale: 1.02 }}
    >
      <Card 
        className="relative overflow-hidden border-border bg-card hover:border-primary/50 transition-all duration-300 cursor-pointer group"
        onClick={() => onView(augmentation.id)}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="relative p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:glow-effect transition-all duration-300">
                <AugmentationIcon type={augmentation.type} size={28} />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-foreground">{augmentation.name}</h3>
                <p className="text-sm text-muted-foreground capitalize">{augmentation.type}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2 items-end">
              <Badge className={statusInfo.className}>
                {statusInfo.label}
              </Badge>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md border ${getCompatibilityBgColor(compatibilityStatus.highestSeverity)}`}>
                      {getCompatibilityIcon()}
                      <span className={`text-xs font-medium ${getCompatibilityColor(compatibilityStatus.highestSeverity)}`}>
                        {compatibilityStatus.hasConflicts ? compatibilityStatus.conflictCount : '✓'}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left" className="max-w-xs bg-card border-border">
                    <div className="space-y-2">
                      <p className="font-semibold text-sm">
                        {getCompatibilityLabel(compatibilityStatus.highestSeverity)}
                      </p>
                      {compatibilityStatus.hasConflicts ? (
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">
                            Conflicts detected with:
                          </p>
                          <ul className="text-xs space-y-1">
                            {compatibilityStatus.conflictingAugmentations.map((conflict) => (
                              <li key={conflict.id} className="flex items-start gap-1">
                                <span className={getCompatibilityColor(conflict.severity)}>▸</span>
                                <span>{conflict.name}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          No compatibility issues detected with active augmentations
                        </p>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>

          <p className="text-foreground/80 mb-4 text-sm line-clamp-2">{augmentation.description}</p>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Effectiveness</span>
                <span className="font-mono font-medium text-foreground">{augmentation.effectiveness}%</span>
              </div>
              <Progress 
                value={augmentation.effectiveness} 
                className="h-2 bg-secondary"
              />
            </div>

            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Started: {new Date(augmentation.startDate).toLocaleDateString()}</span>
              <span>Updated: {new Date(augmentation.lastUpdated).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 border-primary/30 hover:bg-primary/10 hover:border-primary"
              onClick={(e) => {
                e.stopPropagation()
                onView(augmentation.id)
              }}
            >
              <ChartLine size={16} className="mr-1" />
              View Details
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-accent/30 hover:bg-accent/10 hover:border-accent"
              onClick={(e) => {
                e.stopPropagation()
                onLog(augmentation.id)
              }}
            >
              <Plus size={16} className="mr-1" />
              Log
            </Button>
            {onShare && (
              <Button
                variant="outline"
                size="sm"
                className="border-primary/30 hover:bg-primary/10 hover:border-primary"
                onClick={(e) => {
                  e.stopPropagation()
                  onShare(augmentation.id)
                }}
              >
                <Share size={16} weight="duotone" />
              </Button>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  )
}
