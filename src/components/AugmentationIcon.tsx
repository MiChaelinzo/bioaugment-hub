import { Brain, Lightning, Eye, Heart, Atom, Robot, Cpu, Broadcast, Sword, Ghost, Users } from '@phosphor-icons/react'
import { AugmentationType } from '@/lib/types'

interface AugmentationIconProps {
  type: AugmentationType
  size?: number
  className?: string
}

export function AugmentationIcon({ type, size = 24, className }: AugmentationIconProps) {
  const iconProps = { size, className, weight: 'duotone' as const }
  
  switch (type) {
    case 'cognitive':
      return <Brain {...iconProps} />
    case 'physical':
      return <Lightning {...iconProps} />
    case 'sensory':
      return <Eye {...iconProps} />
    case 'genetic':
      return <Atom {...iconProps} />
    case 'bionic':
      return <Robot {...iconProps} />
    case 'pharmaceutical':
      return <Heart {...iconProps} />
    case 'cybernetic':
      return <Broadcast {...iconProps} />
    case 'neural':
      return <Cpu {...iconProps} />
    case 'combat':
      return <Sword {...iconProps} />
    case 'stealth':
      return <Ghost {...iconProps} />
    case 'social':
      return <Users {...iconProps} />
    default:
      return <Brain {...iconProps} />
  }
}
