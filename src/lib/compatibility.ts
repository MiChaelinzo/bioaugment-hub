import { Augmentation, CompatibilityIssue } from './types'

const conflictRules: Record<string, { conflicts: string[], type: CompatibilityIssue['issueType'], severity: CompatibilityIssue['severity'] }[]> = {
  'combat': [
    { conflicts: ['neural', 'sensory'], type: 'neural-overload', severity: 'warning' },
    { conflicts: ['stealth'], type: 'hardware-conflict', severity: 'critical' }
  ],
  'neural': [
    { conflicts: ['combat', 'cybernetic'], type: 'neural-overload', severity: 'warning' },
    { conflicts: ['pharmaceutical'], type: 'chemical-interaction', severity: 'warning' }
  ],
  'stealth': [
    { conflicts: ['combat', 'physical'], type: 'power-conflict', severity: 'warning' }
  ],
  'physical': [
    { conflicts: ['stealth', 'cybernetic'], type: 'structural-conflict', severity: 'warning' }
  ],
  'cybernetic': [
    { conflicts: ['neural', 'physical', 'bionic'], type: 'hardware-conflict', severity: 'warning' }
  ],
  'pharmaceutical': [
    { conflicts: ['neural', 'genetic'], type: 'chemical-interaction', severity: 'warning' }
  ],
  'genetic': [
    { conflicts: ['pharmaceutical', 'bionic'], type: 'biological-rejection', severity: 'critical' }
  ],
  'bionic': [
    { conflicts: ['genetic', 'cybernetic'], type: 'hardware-conflict', severity: 'warning' }
  ],
  'sensory': [
    { conflicts: ['combat'], type: 'neural-overload', severity: 'warning' }
  ]
}

export interface CompatibilityStatus {
  hasConflicts: boolean
  conflictCount: number
  highestSeverity: 'none' | 'info' | 'warning' | 'critical'
  conflictingAugmentations: Array<{
    id: string
    name: string
    severity: CompatibilityIssue['severity']
  }>
}

export function checkAugmentationCompatibility(
  augmentation: Augmentation,
  allAugmentations: Augmentation[]
): CompatibilityStatus {
  const activeAugmentations = allAugmentations.filter(
    aug => aug.id !== augmentation.id && (aug.status === 'active' || aug.status === 'monitoring')
  )

  const conflictingAugmentations: Array<{
    id: string
    name: string
    severity: CompatibilityIssue['severity']
  }> = []

  let highestSeverity: 'none' | 'info' | 'warning' | 'critical' = 'none'

  const rules = conflictRules[augmentation.type] || []

  for (const activeAug of activeAugmentations) {
    for (const rule of rules) {
      if (rule.conflicts.includes(activeAug.type)) {
        conflictingAugmentations.push({
          id: activeAug.id,
          name: activeAug.name,
          severity: rule.severity
        })

        if (rule.severity === 'critical') {
          highestSeverity = 'critical'
        } else if (rule.severity === 'warning' && highestSeverity !== 'critical') {
          highestSeverity = 'warning'
        } else if (rule.severity === 'info' && highestSeverity === 'none') {
          highestSeverity = 'info'
        }
      }
    }
  }

  return {
    hasConflicts: conflictingAugmentations.length > 0,
    conflictCount: conflictingAugmentations.length,
    highestSeverity,
    conflictingAugmentations
  }
}

export function getCompatibilityColor(severity: 'none' | 'info' | 'warning' | 'critical'): string {
  switch (severity) {
    case 'critical':
      return 'text-destructive'
    case 'warning':
      return 'text-yellow-500'
    case 'info':
      return 'text-blue-500'
    default:
      return 'text-accent'
  }
}

export function getCompatibilityBgColor(severity: 'none' | 'info' | 'warning' | 'critical'): string {
  switch (severity) {
    case 'critical':
      return 'bg-destructive/10 border-destructive/30'
    case 'warning':
      return 'bg-yellow-500/10 border-yellow-500/30'
    case 'info':
      return 'bg-blue-500/10 border-blue-500/30'
    default:
      return 'bg-accent/10 border-accent/30'
  }
}

export function getCompatibilityLabel(severity: 'none' | 'info' | 'warning' | 'critical'): string {
  switch (severity) {
    case 'critical':
      return 'Critical Conflict'
    case 'warning':
      return 'Warning'
    case 'info':
      return 'Info'
    default:
      return 'Compatible'
  }
}
