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

export interface CyberShopItem {
  id: string
  name: string
  type: AugmentationType
  description: string
  price: number
  rating: number
  purchaseCount: number
  inStock: boolean
  specs: string[]
  installationTime: string
  riskLevel: 'low' | 'medium' | 'high' | 'extreme'
  manufacturer: string
  warranty: string
  prerequisites?: string[]
}

export interface InstallationStep {
  id: string
  title: string
  description: string
  duration: number
  riskLevel: 'low' | 'medium' | 'high' | 'extreme'
  status: 'pending' | 'in-progress' | 'complete' | 'failed'
  warnings?: string[]
}

export interface InstallationSession {
  id: string
  item: CyberShopItem
  status: 'preparing' | 'in-progress' | 'complete' | 'failed'
  progress: number
  currentStep: number
  steps: InstallationStep[]
  startTime: string
  estimatedCompletion: string
  complications?: string[]
}

export interface WalletData {
  balance: number
  currency: 'credits'
  transactions: Transaction[]
  lastUpdated: string
}

export interface Transaction {
  id: string
  type: 'purchase' | 'deposit' | 'refund' | 'reward'
  amount: number
  description: string
  timestamp: string
  itemId?: string
  itemName?: string
  balanceAfter: number
}

export interface PaymentMethod {
  id: string
  type: 'credit-chip' | 'neural-link' | 'crypto-wallet' | 'corp-account'
  name: string
  lastFour: string
  verified: boolean
  isDefault: boolean
}

export interface CompatibilityIssue {
  id: string
  severity: 'critical' | 'warning' | 'info'
  conflictingAugmentation: string
  conflictingAugmentationId: string
  issueType: 'hardware-conflict' | 'neural-overload' | 'biological-rejection' | 'power-conflict' | 'structural-conflict' | 'chemical-interaction'
  description: string
  recommendation: string
  canProceed: boolean
}

export interface CompatibilityReport {
  compatible: boolean
  overallRisk: 'low' | 'medium' | 'high' | 'critical'
  issues: CompatibilityIssue[]
  recommendations: string[]
  requiredPrerequisites: string[]
  missingPrerequisites: string[]
  timestamp: string
}

export interface UserProfile {
  id: string
  username: string
  email: string
  createdAt: string
  onboardingCompleted: boolean
  apiKeys: {
    novaAI?: string
  }
  preferences: {
    notifications: boolean
    privacyMode: boolean
    dataSharing: boolean
  }
  bio?: string
  goals?: string[]
  twoFactorAuth?: {
    enabled: boolean
    secret?: string
    backupCodes?: string[]
    lastVerified?: string
    method: '2fa-app' | 'none'
  }
}

export interface OnboardingStep {
  id: string
  title: string
  description: string
  completed: boolean
}

export interface ShareableCard {
  id: string
  augmentationId: string
  augmentationName: string
  type: AugmentationType
  effectiveness: number
  startDate: string
  duration: string
  achievements: string[]
  metrics: {
    currentValue: number
    improvement: number
    trend: 'up' | 'down' | 'stable'
  }
  shareDate: string
  username: string
  isPublic: boolean
}

export interface SocialShare {
  id: string
  userId: string
  username: string
  shareType: 'progress' | 'milestone' | 'achievement' | 'stack'
  content: ShareableCard
  platform?: 'twitter' | 'linkedin' | 'discord' | 'direct-link'
  shareUrl?: string
  createdAt: string
  views: number
  reactions: {
    likes: number
    inspiring: number
    support: number
  }
}

export interface ShareSettings {
  allowPublicSharing: boolean
  showUsername: boolean
  showEffectiveness: boolean
  showMetrics: boolean
  watermark: boolean
  defaultPrivacy: 'public' | 'private' | 'friends-only'
}

export interface CommunityPost {
  id: string
  userId: string
  username: string
  userAvatar?: string
  augmentationName: string
  augmentationType: AugmentationType
  effectiveness: number
  progressUpdate: string
  achievements?: string[]
  metrics?: {
    currentValue: number
    previousValue: number
    improvement: number
    duration: string
  }
  images?: string[]
  timestamp: string
  likes: number
  comments: CommunityComment[]
  shares: number
  tags?: string[]
  isVerified?: boolean
  likedByUser?: boolean
}

export interface CommunityComment {
  id: string
  userId: string
  username: string
  userAvatar?: string
  content: string
  timestamp: string
  likes: number
  likedByUser?: boolean
}

export interface CommunityUser {
  id: string
  username: string
  avatar?: string
  bio?: string
  augmentationCount: number
  followers: number
  following: number
  totalEffectiveness: number
  achievements: string[]
  verified: boolean
  joinDate: string
}

export type BiometricType = 
  | 'heart-rate' 
  | 'sleep' 
  | 'activity' 
  | 'hrv' 
  | 'temperature' 
  | 'blood-oxygen' 
  | 'blood-pressure' 
  | 'glucose' 
  | 'stress' 
  | 'recovery'
  | 'respiration-rate'
  | 'vo2-max'
  | 'skin-temperature'
  | 'hydration'
  | 'calories'
  | 'weight'
  | 'body-fat'
  | 'ecg'
  | 'steps'
  | 'sleep-stages'

export interface BiometricReading {
  id: string
  type: BiometricType
  value: number
  unit: string
  timestamp: string
  source: 'manual' | 'device' | 'simulated'
  deviceName?: string
  notes?: string
  quality?: 'excellent' | 'good' | 'fair' | 'poor'
}

export interface BiometricDevice {
  id: string
  name: string
  type: 'smartwatch' | 'fitness-tracker' | 'smart-ring' | 'medical-monitor' | 'manual-input' | 'smart-scale' | 'ecg-monitor' | 'pulse-oximeter' | 'thermometer' | 'sleep-tracker'
  manufacturer: string
  connected: boolean
  lastSync: string
  supportedMetrics: BiometricType[]
  batteryLevel?: number
  connectionType?: 'bluetooth' | 'wifi' | 'usb' | 'api'
  apiKey?: string
  firmwareVersion?: string
  serialNumber?: string
}

export interface BiometricGoal {
  id: string
  type: BiometricType
  targetValue: number
  currentValue: number
  unit: string
  timeframe: string
  progress: number
  status: 'on-track' | 'behind' | 'achieved' | 'failed'
  createdAt: string
}

export interface BiometricCorrelation {
  biometricType: BiometricType
  augmentationId: string
  augmentationName: string
  correlationScore: number
  trend: 'improving' | 'declining' | 'stable'
  insight: string
  dataPoints: number
  lastUpdated: string
}

export interface BiometricSummary {
  type: BiometricType
  current: number
  average: number
  min: number
  max: number
  unit: string
  trend: 'up' | 'down' | 'stable'
  changePercentage: number
  lastReading: string
  readingsCount: number
}

export interface BiometricAlert {
  id: string
  type: BiometricType
  severity: 'info' | 'warning' | 'critical'
  message: string
  value: number
  threshold: number
  timestamp: string
  acknowledged: boolean
  recommendedAction?: string
}
