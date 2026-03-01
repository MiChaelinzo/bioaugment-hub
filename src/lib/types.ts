export type AugmentationType = 'cognitive' | 'physical' | 'sensory' | 'genetic' | 'bionic' | 'pharmaceutical' | 'cybernetic' | 'neural' | 'combat' | 'stealth' | 'social'

export type AugmentationStatus = 'active' | 'monitoring' | 'planned' | 'archived'

export interface Augmentation {
  id: string
  name: string
  type: AugmentationType
  status: AugmentationStatus
  description: string
  startDate: string
  lastUpdated: string
  effectiveness: number
  notes?: string
  metrics?: AugmentationMetric[]
  compounds?: NootropicCompound[]
  timing?: string
}

export interface AugmentationMetric {
  id: string
  augmentationId: string
  date: string
  value: number
  notes?: string
}

export interface Protocol {
  id: string
  name: string
  goal: string
  steps: ProtocolStep[]
  duration: string
  createdDate: string
}

export interface ProtocolStep {
  id: string
  title: string
  description: string
  timing: string
  completed: boolean
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export interface LibraryItem {
  id: string
  name: string
  type: AugmentationType
  description: string
  benefits: string[]
  risks: string[]
  rating: number
  userCount: number
}

export interface NootropicCompound {
  id: string
  name: string
  dosage: string
  unit: string
  halfLife?: string
  mechanism?: string
}

export interface InteractionAnalysis {
  compound1: string
  compound2: string
  interactionType: 'synergistic' | 'neutral' | 'antagonistic' | 'caution'
  description: string
  recommendation: string
}

export interface TimingRecommendation {
  augmentationId: string
  augmentationName: string
  recommendedTime: string
  reasoning: string
  conflicts?: string[]
}
