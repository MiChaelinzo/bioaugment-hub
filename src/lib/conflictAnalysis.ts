import { Augmentation, CompatibilityIssue } from '@/lib/types'
import { invokeNova } from '@/lib/nova-client'

export async function analyzeAugmentationConflicts(
  augmentations: Augmentation[]
): Promise<Map<string, CompatibilityIssue[]>> {
  if (augmentations.length < 2) {
    return new Map()
  }

  const conflictMap = new Map<string, CompatibilityIssue[]>()

  try {
    const augListFormatted = augmentations.map((aug, idx) => 
      `${idx + 1}. ${aug.name} (ID: ${aug.id}, Type: ${aug.type}, Status: ${aug.status})\n   Description: ${aug.description}\n   Effectiveness: ${aug.effectiveness}%`
    ).join('\n\n')

    const promptText = `You are an expert cybernetics compatibility analyzer for a transhumanist augmentation platform.

Analyze all potential conflicts between these existing augmentations:

ACTIVE AUGMENTATIONS:
${augListFormatted}

Analyze ALL pairwise interactions and conflicts between these augmentations. Consider:
1. Hardware Conflict: Physical space conflicts (e.g., two arm implants, competing organ modifications)
2. Neural Overload: Too many neural/cognitive augmentations causing strain
3. Biological Rejection: Incompatible materials or biological processes
4. Power Conflict: Combined power draw exceeding safe metabolic limits
5. Structural Conflict: Skeletal or muscular system overload
6. Chemical Interaction: Pharmaceutical/biochemical incompatibilities (especially for nootropics and pharmaceutical augmentations)

Return a JSON object with this structure:
{
  "conflicts": [
    {
      "augmentation1Id": "the ID of first augmentation",
      "augmentation1Name": "name of first augmentation",
      "augmentation2Id": "the ID of second augmentation",
      "augmentation2Name": "name of second augmentation",
      "severity": "critical" | "warning" | "info",
      "issueType": "hardware-conflict" | "neural-overload" | "biological-rejection" | "power-conflict" | "structural-conflict" | "chemical-interaction",
      "description": "detailed description of how these two augmentations conflict",
      "recommendation": "what should be done to mitigate this conflict",
      "canProceed": boolean (false only if critical and life-threatening)
    }
  ],
  "globalWarnings": [
    "any warnings about the overall system load, too many augmentations, etc."
  ]
}`

    const response = await invokeNova(promptText, true)
    const result = JSON.parse(response) as {
      conflicts: Array<{
        augmentation1Id: string
        augmentation1Name: string
        augmentation2Id: string
        augmentation2Name: string
        severity: 'critical' | 'warning' | 'info'
        issueType: 'hardware-conflict' | 'neural-overload' | 'biological-rejection' | 'power-conflict' | 'structural-conflict' | 'chemical-interaction'
        description: string
        recommendation: string
        canProceed: boolean
      }>
      globalWarnings: string[]
    }

    result.conflicts.forEach((conflict) => {
      const issue1: CompatibilityIssue = {
        id: `conflict-${Date.now()}-${Math.random()}`,
        severity: conflict.severity,
        conflictingAugmentation: conflict.augmentation2Name,
        conflictingAugmentationId: conflict.augmentation2Id,
        issueType: conflict.issueType,
        description: conflict.description,
        recommendation: conflict.recommendation,
        canProceed: conflict.canProceed
      }

      const issue2: CompatibilityIssue = {
        id: `conflict-${Date.now()}-${Math.random()}`,
        severity: conflict.severity,
        conflictingAugmentation: conflict.augmentation1Name,
        conflictingAugmentationId: conflict.augmentation1Id,
        issueType: conflict.issueType,
        description: conflict.description,
        recommendation: conflict.recommendation,
        canProceed: conflict.canProceed
      }

      const existing1 = conflictMap.get(conflict.augmentation1Id) || []
      conflictMap.set(conflict.augmentation1Id, [...existing1, issue1])

      const existing2 = conflictMap.get(conflict.augmentation2Id) || []
      conflictMap.set(conflict.augmentation2Id, [...existing2, issue2])
    })

    if (result.globalWarnings.length > 0) {
      augmentations.forEach(aug => {
        result.globalWarnings.forEach(warning => {
          const globalIssue: CompatibilityIssue = {
            id: `global-${Date.now()}-${Math.random()}`,
            severity: 'warning',
            conflictingAugmentation: 'System',
            conflictingAugmentationId: 'system',
            issueType: 'neural-overload',
            description: warning,
            recommendation: 'Monitor overall system load and consider deactivating non-essential augmentations.',
            canProceed: true
          }
          const existing = conflictMap.get(aug.id) || []
          conflictMap.set(aug.id, [...existing, globalIssue])
        })
      })
    }

  } catch (error) {
    console.error('Failed to analyze conflicts:', error)
  }

  return conflictMap
}

export function getConflictSummary(conflicts: CompatibilityIssue[]) {
  const critical = conflicts.filter(c => c.severity === 'critical').length
  const warning = conflicts.filter(c => c.severity === 'warning').length
  const info = conflicts.filter(c => c.severity === 'info').length

  return { critical, warning, info, total: conflicts.length }
}

export function hasBlockingConflict(conflicts: CompatibilityIssue[]): boolean {
  return conflicts.some(c => c.severity === 'critical' && !c.canProceed)
}
