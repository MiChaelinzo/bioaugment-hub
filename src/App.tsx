import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Toaster, toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { AugmentationCard } from '@/components/AugmentationCard'
import { AugmentationIcon } from '@/components/AugmentationIcon'
import { FloatingChat } from '@/components/FloatingChat'
import { InteractionAnalysis } from '@/components/InteractionAnalysis'
import { CyberShop } from '@/components/CyberShop'
import { InstallationSimulator } from '@/components/InstallationSimulator'
import { CyberWallet } from '@/components/CyberWallet'
import { PaymentDialog } from '@/components/PaymentDialog'
import { CompatibilityChecker } from '@/components/CompatibilityChecker'
import { DynamicBackground } from '@/components/DynamicBackground'
import { GoalsPanel } from '@/components/GoalsPanel'
import { ExportPanel } from '@/components/ExportPanel'
import { ScheduleCalendar } from '@/components/ScheduleCalendar'
import { WelcomePage } from '@/components/WelcomePage'
import { OnboardingFlow } from '@/components/OnboardingFlow'
import { SettingsPanel } from '@/components/SettingsPanel'
import { ConflictsDashboard } from '@/components/ConflictsDashboard'
import { VRVisualization } from '@/components/VRVisualization'
import { AnalyticsDashboard } from '@/components/AnalyticsDashboard'
import { QuickActionsMenu } from '@/components/QuickActionsMenu'
import { ShareCard } from '@/components/ShareCard'
import { CommunityFeed } from '@/components/CommunityFeed'
import { BiometricsDashboard } from '@/components/BiometricsDashboard'
import { AIDebateTab } from '@/components/AIDebateTab'
import { Plus, Sparkle, ChatCircle, Books, MagnifyingGlass, Storefront, Wallet, Target, Download, CalendarBlank, Gear, SignOut, User as UserIcon, ShieldWarning, CubeFocus, ChartBar, Users, Heartbeat, UsersThree } from '@phosphor-icons/react'
import { Augmentation, AugmentationType, LibraryItem, CyberShopItem, WalletData, UserProfile } from '@/lib/types'
import { motion } from 'framer-motion'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { authService } from '@/lib/auth'

function App() {
  const [userProfile, setUserProfile] = useKV<UserProfile | null>('user-profile', null)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)

  useEffect(() => {
    const checkExistingAuth = async () => {
      try {
        const githubUser = await authService.tryGitHubAuth()
        if (githubUser && !userProfile) {
          const profile: Partial<UserProfile> = {
            id: githubUser.id,
            username: githubUser.username,
            email: githubUser.email,
            createdAt: new Date().toISOString(),
            onboardingCompleted: false,
            twoFactorAuth: {
              enabled: false,
              method: 'none',
            },
          }
          setUserProfile(profile as UserProfile)
          setShowOnboarding(true)
          toast.success(`Welcome back, ${githubUser.username}!`)
        }
      } catch (error) {
        console.log('No GitHub auth available')
      } finally {
        setIsCheckingAuth(false)
      }
    }

    checkExistingAuth()
  }, [])

  const handleWelcomeComplete = (username: string, email: string) => {
    const profile: Partial<UserProfile> = {
      id: Date.now().toString(),
      username,
      email,
      createdAt: new Date().toISOString(),
      onboardingCompleted: false,
      twoFactorAuth: {
        enabled: false,
        method: 'none',
      },
    }
    setUserProfile(profile as UserProfile)
    setShowOnboarding(true)
  }

  const handleOnboardingComplete = (completedProfile: UserProfile) => {
    setUserProfile(completedProfile)
    setShowOnboarding(false)
    toast.success('Welcome to BioAugment AI!')
  }

  const handleLogout = () => {
    authService.logout()
    setUserProfile(null)
    toast.success('Logged out successfully')
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Sparkle size={64} className="mx-auto text-primary mb-4 animate-pulse" weight="duotone" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!userProfile) {
    return <WelcomePage onComplete={handleWelcomeComplete} />
  }

  if (!userProfile.onboardingCompleted || showOnboarding) {
    return (
      <OnboardingFlow
        userProfile={userProfile}
        onComplete={handleOnboardingComplete}
      />
    )
  }

  return <MainApp userProfile={userProfile} onLogout={handleLogout} onUpdateProfile={setUserProfile} />
}

function MainApp({ 
  userProfile, 
  onLogout, 
  onUpdateProfile 
}: { 
  userProfile: UserProfile
  onLogout: () => void
  onUpdateProfile: (profile: UserProfile) => void
}) {
  const [augmentations, setAugmentations] = useKV<Augmentation[]>('augmentations', [
    {
      id: 'demo-1',
      name: 'Morning Nootropic Stack',
      type: 'pharmaceutical',
      status: 'active',
      description: 'Daily cognitive enhancement protocol combining L-Theanine (200mg), Caffeine (100mg), and Bacopa Monnieri (300mg) for improved focus, reduced anxiety, and enhanced memory consolidation. Taken with breakfast.',
      startDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
      lastUpdated: new Date().toISOString(),
      effectiveness: 78,
      notes: 'Week 2: Noticing significant improvements in morning focus and sustained attention during deep work sessions. Sleep quality remains stable.',
      timing: '8:00 AM with breakfast',
      compounds: [
        { id: 'c1', name: 'L-Theanine', dosage: '200', unit: 'mg', halfLife: '3-4 hours', mechanism: 'Increases GABA, dopamine, and serotonin levels' },
        { id: 'c2', name: 'Caffeine', dosage: '100', unit: 'mg', halfLife: '5-6 hours', mechanism: 'Adenosine receptor antagonist' },
        { id: 'c3', name: 'Bacopa Monnieri', dosage: '300', unit: 'mg', halfLife: '6-8 hours', mechanism: 'Modulates acetylcholine and serotonin' }
      ],
      metrics: [
        {
          id: 'm1',
          augmentationId: 'demo-1',
          date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          value: 65,
          notes: 'Week 1: Initial adaptation period, mild headaches resolved after day 3'
        },
        {
          id: 'm2',
          augmentationId: 'demo-1',
          date: new Date().toISOString(),
          value: 78,
          notes: 'Week 2: Focus significantly improved, no side effects'
        }
      ]
    }
  ])
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showDetailDialog, setShowDetailDialog] = useState(false)
  const [showLogDialog, setShowLogDialog] = useState(false)
  const [selectedAugmentation, setSelectedAugmentation] = useState<Augmentation | null>(null)
  const [libraryFilter, setLibraryFilter] = useState<AugmentationType | 'all'>('all')
  const [showInstallationSimulator, setShowInstallationSimulator] = useState(false)
  const [selectedShopItem, setSelectedShopItem] = useState<CyberShopItem | null>(null)
  const [showWallet, setShowWallet] = useState(false)
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [showCompatibilityChecker, setShowCompatibilityChecker] = useState(false)
  const [showVRVisualization, setShowVRVisualization] = useState(false)
  const [showShareCard, setShowShareCard] = useState(false)
  const [augmentationToShare, setAugmentationToShare] = useState<Augmentation | null>(null)
  
  const [wallet] = useKV<WalletData>('cyber-wallet', {
    balance: 150000,
    currency: 'credits',
    transactions: [],
    lastUpdated: new Date().toISOString()
  })

  const [newAug, setNewAug] = useState({
    name: '',
    type: 'cognitive' as AugmentationType,
    description: '',
    effectiveness: 50,
  })

  const [logData, setLogData] = useState({
    effectiveness: 50,
    notes: '',
  })

  const handleAddAugmentation = () => {
    if (!newAug.name.trim() || !newAug.description.trim()) {
      toast.error('Please fill in all required fields')
      return
    }

    const augmentation: Augmentation = {
      id: Date.now().toString(),
      name: newAug.name,
      type: newAug.type,
      status: 'active',
      description: newAug.description,
      startDate: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      effectiveness: newAug.effectiveness,
      metrics: [],
    }

    setAugmentations(prev => [...(prev || []), augmentation])
    toast.success('Augmentation added successfully!')
    setShowAddDialog(false)
    setNewAug({ name: '', type: 'cognitive', description: '', effectiveness: 50 })
  }

  const handleViewAugmentation = (id: string) => {
    const aug = (augmentations || []).find(a => a.id === id)
    if (aug) {
      setSelectedAugmentation(aug)
      setShowDetailDialog(true)
    }
  }

  const handleLogProgress = (id: string) => {
    const aug = (augmentations || []).find(a => a.id === id)
    if (aug) {
      setSelectedAugmentation(aug)
      setLogData({ effectiveness: aug.effectiveness, notes: '' })
      setShowLogDialog(true)
    }
  }

  const handleSubmitLog = () => {
    if (!selectedAugmentation) return

    const newMetric = {
      id: Date.now().toString(),
      augmentationId: selectedAugmentation.id,
      date: new Date().toISOString(),
      value: logData.effectiveness,
      notes: logData.notes,
    }

    setAugmentations(current => 
      (current || []).map(aug => 
        aug.id === selectedAugmentation.id
          ? {
              ...aug,
              effectiveness: logData.effectiveness,
              lastUpdated: new Date().toISOString(),
              metrics: [...(aug.metrics || []), newMetric],
              notes: logData.notes || aug.notes,
            }
          : aug
      )
    )

    toast.success('Progress logged successfully!')
    setShowLogDialog(false)
    setLogData({ effectiveness: 50, notes: '' })
  }

  const filteredAugmentations = (augmentations || []).filter(aug => {
    if (activeTab === 'dashboard') return aug.status === 'active' || aug.status === 'monitoring'
    if (activeTab === 'planned') return aug.status === 'planned'
    if (activeTab === 'archived') return aug.status === 'archived'
    return true
  })

  const library: LibraryItem[] = [
    {
      id: '1',
      name: 'Nootropic Stack Alpha',
      type: 'pharmaceutical',
      description: 'Advanced cognitive enhancement stack combining racetams, cholinergics, and adaptogens for improved focus, memory, and neuroplasticity.',
      benefits: ['Enhanced focus', 'Improved memory', 'Increased neuroplasticity'],
      risks: ['Headaches', 'Sleep disturbance', 'Tolerance buildup'],
      rating: 4.5,
      userCount: 2847,
    },
    {
      id: '2',
      name: 'Neural Interface v2',
      type: 'bionic',
      description: 'Brain-computer interface allowing direct neural control of digital devices and enhanced information processing.',
      benefits: ['Direct device control', 'Faster information access', 'Enhanced multitasking'],
      risks: ['Surgical complications', 'Infection risk', 'Neural adaptation period'],
      rating: 4.8,
      userCount: 1243,
    },
    {
      id: '3',
      name: 'CRISPR Vision Enhancement',
      type: 'genetic',
      description: 'Gene therapy targeting photoreceptor density and spectral sensitivity for enhanced visual acuity and expanded color perception.',
      benefits: ['Improved visual acuity', 'Enhanced night vision', 'Expanded color spectrum'],
      risks: ['Irreversible changes', 'Unknown long-term effects', 'Ethical concerns'],
      rating: 4.2,
      userCount: 567,
    },
    {
      id: '4',
      name: 'Myostatin Inhibitor Protocol',
      type: 'genetic',
      description: 'Targeted gene therapy to inhibit myostatin production, dramatically increasing muscle growth potential and strength.',
      benefits: ['Accelerated muscle growth', 'Enhanced strength', 'Improved recovery'],
      risks: ['Joint stress', 'Metabolic changes', 'Long-term unknowns'],
      rating: 4.6,
      userCount: 3421,
    },
    {
      id: '5',
      name: 'Mantis Blades System',
      type: 'combat',
      description: 'Retractable blade implants integrated into forearm cyberware. Military-grade monofilament edges with thermal coating. Inspired by Cyberpunk 2077 mantis blade technology.',
      benefits: ['Devastating melee combat capability', 'Instant deployment', 'Self-sharpening edges', 'Integrated neural targeting'],
      risks: ['Invasive surgery required', 'Regular maintenance needed', 'Potential rejection', 'Legal restrictions in most jurisdictions'],
      rating: 4.9,
      userCount: 8956,
    },
    {
      id: '6',
      name: 'Kiroshi Optics Mk.4',
      type: 'sensory',
      description: 'Advanced ocular cyberware providing AR overlay, telescopic zoom, thermal/night vision, and threat analysis. Based on Cyberpunk 2077 Kiroshi technology.',
      benefits: ['Real-time AR information overlay', '12x optical zoom', 'Multiple vision modes', 'Threat detection and analysis', 'Facial recognition'],
      risks: ['Eye socket modification required', 'Potential visual glitches', 'Battery dependency', 'Hacking vulnerability'],
      rating: 4.7,
      userCount: 15432,
    },
    {
      id: '7',
      name: 'Sarif Industries Typhoon System',
      type: 'combat',
      description: 'Explosive projectile launcher embedded in torso cyberware. Deploys ball bearings in 360-degree pattern. From Deus Ex series.',
      benefits: ['360-degree defensive capability', 'Instant crowd control', 'Non-lethal mode available', 'Multiple ammo types'],
      risks: ['Extensive torso modification', 'High energy consumption', 'Collateral damage risk', 'Strictly regulated'],
      rating: 4.4,
      userCount: 3287,
    },
    {
      id: '8',
      name: 'Smart Link Targeting Suite',
      type: 'neural',
      description: 'Neural processor linking visual cortex to weapon systems for enhanced accuracy. Calculates trajectory, wind, and target movement in real-time.',
      benefits: ['Perfect weapon-to-eye coordination', 'Predictive targeting', 'No training required', 'Works with all smart weapons'],
      risks: ['Neural pathway modification', 'Sensory overload', 'Dependence on compatible weapons', 'Military-only in some regions'],
      rating: 4.8,
      userCount: 12654,
    },
    {
      id: '9',
      name: 'Optical Camo System',
      type: 'stealth',
      description: 'Full-body active camouflage using photoreactive panels and thermal masking. Advanced stealth technology from Deus Ex.',
      benefits: ['Near-total invisibility', 'Thermal signature masking', 'Silent operation', 'Quick activation'],
      risks: ['Extreme power draw', 'Disrupted by EMP', 'Expensive maintenance', 'Illegal in civilian use'],
      rating: 4.6,
      userCount: 4521,
    },
    {
      id: '10',
      name: 'Gorilla Arms v3.0',
      type: 'physical',
      description: 'Pneumatic-enhanced arm cyberware providing superhuman strength. Can punch through walls and lift vehicles. Cyberpunk 2077 classic.',
      benefits: ['10x normal human strength', 'Enhanced grip force', 'Shock absorption', 'Force multiplier for melee'],
      risks: ['Full arm replacement needed', 'High power consumption', 'Structural stress on skeleton', 'Social stigma'],
      rating: 4.7,
      userCount: 11234,
    },
    {
      id: '11',
      name: 'Sandevistan Reflex Booster',
      type: 'neural',
      description: 'Neural augmentation providing bullet-time perception and enhanced reaction speed. Slows perceived time during combat. Iconic Sandevistan from Cyberpunk 2077.',
      benefits: ['Extreme reaction time', 'Slow-motion perception', 'Combat advantage', 'Enhanced reflexes'],
      risks: ['Neural strain', 'Temporal disorientation', 'Cyberpsychosis risk', 'Addiction potential'],
      rating: 4.9,
      userCount: 9876,
    },
    {
      id: '12',
      name: 'Social Enhancer Implant',
      type: 'social',
      description: 'Pheromone dispenser and micro-expression analyzer for enhanced social manipulation and persuasion. Deus Ex CASIE augmentation.',
      benefits: ['Read micro-expressions', 'Enhanced persuasion', 'Pheromone control', 'Stress level detection'],
      risks: ['Ethical concerns', 'Detection by scanners', 'Social dependency', 'Trust issues'],
      rating: 4.3,
      userCount: 6543,
    },
    {
      id: '13',
      name: 'Reinforced Exoskeleton',
      type: 'cybernetic',
      description: 'Subdermal armor plating and reinforced skeleton providing extreme durability. Military-grade protection system.',
      benefits: ['Bulletproof skin', 'Enhanced bone density', 'Impact resistance', 'Toxin filtration'],
      risks: ['Loss of natural sensation', 'Weight increase', 'MRI incompatibility', 'Expensive upkeep'],
      rating: 4.6,
      userCount: 7890,
    },
    {
      id: '14',
      name: 'Icarus Landing System',
      type: 'cybernetic',
      description: 'Leg cyberware enabling superhuman jumping and safe falling from any height. Absorbs impact through pneumatic dampeners. Deus Ex augmentation.',
      benefits: ['Jump 3x normal height', 'Survive any fall', 'Enhanced mobility', 'Silent landing'],
      risks: ['Leg replacement required', 'Calibration needed', 'Power management', 'Balance adjustment period'],
      rating: 4.5,
      userCount: 5678,
    },
    {
      id: '15',
      name: 'Monowire Whip System',
      type: 'combat',
      description: 'Retractable monofilament wire weapon with neural control. Can slice through nearly anything. Cyberpunk 2077 weapon system.',
      benefits: ['Extreme cutting power', 'Variable length', 'Neural targeting', 'Quickhack delivery'],
      risks: ['Self-injury risk', 'Complex neural link', 'Illegal in many areas', 'High skill requirement'],
      rating: 4.8,
      userCount: 6789,
    },
    {
      id: '16',
      name: 'Cyberdeck Netrunner Suite',
      type: 'neural',
      description: 'Advanced hacking neural processor with direct interface to networks. Breach ICE, quickhack enemies, and control systems remotely. Core Cyberpunk 2077 netrunner tech.',
      benefits: ['Remote system breaching', 'Quickhack deployment', 'Neural hacking interface', 'Multi-device control', 'ICE breaking algorithms'],
      risks: ['Black ICE counterhacks', 'Neural feedback damage', 'Trace vulnerability', 'Cyberpsychosis from deep dives', 'Requires constant software updates'],
      rating: 4.9,
      userCount: 13245,
    },
    {
      id: '17',
      name: 'Kerenzikov Boost System',
      type: 'neural',
      description: 'Reflex booster that activates during evasive maneuvers, slowing time when dodging or sliding. Cyberpunk 2077 alternative to Sandevistan.',
      benefits: ['Dodge-triggered time dilation', 'Enhanced evasion reflexes', 'No cooldown period', 'Situational awareness boost'],
      risks: ['Disorientation during activation', 'Neural adaptation required', 'Motion sickness', 'Requires movement to trigger'],
      rating: 4.7,
      userCount: 8234,
    },
    {
      id: '18',
      name: 'Infovisor Data Analysis Suite',
      type: 'neural',
      description: 'Cranial implant providing real-time data analysis, facial recognition, and augmented reality overlays. Deus Ex hacking and analysis augmentation.',
      benefits: ['Instant data processing', 'Facial recognition database access', 'Security analysis', 'Network node detection', 'Environmental scanning'],
      risks: ['Information overload', 'Database dependency', 'Privacy concerns', 'Hacking vulnerability'],
      rating: 4.6,
      userCount: 10567,
    },
    {
      id: '19',
      name: 'Berserk Operating System',
      type: 'neural',
      description: 'Combat operating system that suppresses pain, increases damage output, and boosts physical capabilities. Cyberpunk 2077 berserker tech.',
      benefits: ['Pain suppression', 'Strength amplification', 'Damage resistance', 'Adrenaline surge control', 'Melee weapon integration'],
      risks: ['Loss of ranged weapon function', 'Aggression increase', 'Post-activation exhaustion', 'Cyberpsychosis risk'],
      rating: 4.8,
      userCount: 7654,
    },
    {
      id: '20',
      name: 'Projectile Launch System',
      type: 'combat',
      description: 'Forearm-mounted launcher for various projectile types including tranquilizer darts, explosives, and EMP rounds. Deus Ex Jensen signature aug.',
      benefits: ['Multiple ammo types', 'Silent operation mode', 'Remote detonation', 'Armor piercing rounds', 'Non-lethal options'],
      risks: ['Arm modification required', 'Limited ammo capacity', 'Explosive backfire risk', 'Maintenance intensive'],
      rating: 4.5,
      userCount: 5432,
    },
    {
      id: '21',
      name: 'Quickhack Memory Array',
      type: 'neural',
      description: 'Neural RAM expansion for storing and executing multiple quickhacks simultaneously. Essential netrunner upgrade from Cyberpunk 2077.',
      benefits: ['Increased quickhack capacity', 'Faster hack execution', 'Multi-target hacking', 'Daemon program storage'],
      risks: ['Neural buffer overflow', 'Memory corruption', 'Requires cyberdeck', 'Vulnerable to counter-hacking'],
      rating: 4.8,
      userCount: 11890,
    },
    {
      id: '22',
      name: 'Ballistic Coprocessor',
      type: 'neural',
      description: 'Combat processor that increases damage and handling for all ranged weapons. Cyberpunk 2077 frontal cortex implant.',
      benefits: ['Universal weapon damage boost', 'Improved weapon handling', 'Recoil compensation', 'Faster reload processing'],
      risks: ['Neural combat dependency', 'Aggression increase', 'Requires weapon compatibility'],
      rating: 4.6,
      userCount: 9234,
    },
    {
      id: '23',
      name: 'Hacking Stealth Protocol',
      type: 'stealth',
      description: 'Software suite that masks your digital signature while hacking, reducing detection by security systems. Deus Ex stealth hacking aug.',
      benefits: ['Reduced detection radius', 'Silent breach capability', 'Trace time increase', 'Alarm delay'],
      risks: ['Not foolproof against advanced ICE', 'Software updates required', 'Power intensive'],
      rating: 4.4,
      userCount: 6789,
    },
    {
      id: '24',
      name: 'Fortified Ankles',
      type: 'cybernetic',
      description: 'Reinforced ankle cyberware allowing extreme jumps, double jumps, and hover capabilities. Cyberpunk 2077 leg modification.',
      benefits: ['Double jump ability', 'Hover function', 'Enhanced jump height', 'Fall damage reduction'],
      risks: ['Leg modification required', 'Balance adjustment period', 'Power consumption'],
      rating: 4.7,
      userCount: 12456,
    },
    {
      id: '25',
      name: 'Projectile Launcher Defense',
      type: 'combat',
      description: 'Shoulder-mounted defensive system that shoots down incoming projectiles and grenades. Deus Ex defensive augmentation.',
      benefits: ['Automatic projectile interception', '360-degree coverage', 'Grenade destruction', 'Minimal user input required'],
      risks: ['False positive activations', 'Limited ammo', 'Shoulder modification', 'Friendly fire risk'],
      rating: 4.5,
      userCount: 4567,
    },
    {
      id: '26',
      name: 'Chromed Skin Plating',
      type: 'cybernetic',
      description: 'Full-body chrome plating providing armor, heat resistance, and distinctive appearance. Iconic Cyberpunk 2077 body modification.',
      benefits: ['Significant armor rating', 'Heat and cold resistance', 'Intimidation factor', 'Chemical protection'],
      risks: ['Loss of human appearance', 'Social stigma', 'Magnetic vulnerability', 'Cybersecurity issues'],
      rating: 4.6,
      userCount: 5890,
    },
    {
      id: '27',
      name: 'Tranquilizer Dart System',
      type: 'stealth',
      description: 'Wrist-mounted silent dart launcher with various chemical payloads for non-lethal takedowns. Deus Ex non-lethal aug.',
      benefits: ['Silent operation', 'Non-lethal takedowns', 'Multiple chemical options', 'Fast-acting compounds'],
      risks: ['Limited range', 'Requires precise aim', 'Chemical storage concerns', 'Legal restrictions'],
      rating: 4.3,
      userCount: 7123,
    },
    {
      id: '28',
      name: 'Electromagnetic Pulse Generator',
      type: 'combat',
      description: 'Built-in EMP generator that disables electronic devices and enemy cyberware. Deus Ex crowd control augmentation.',
      benefits: ['Disables electronics', 'Disrupts enemy cyberware', 'Area of effect', 'Stun capability'],
      risks: ['Affects own electronics', 'High energy drain', 'Allied disruption', 'Requires shielding'],
      rating: 4.7,
      userCount: 6234,
    },
    {
      id: '29',
      name: 'Nano-Blade Launcher',
      type: 'combat',
      description: 'Launches superheated nano-blades that penetrate armor and detonate on impact. Cyberpunk 2077 rare arm weapon.',
      benefits: ['Armor penetration', 'Explosive damage', 'Remote detonation', 'Multiple projectiles'],
      risks: ['Arm replacement required', 'Overheat risk', 'Expensive ammunition', 'Maintenance heavy'],
      rating: 4.8,
      userCount: 3456,
    },
    {
      id: '30',
      name: 'Memory Wipe Countermeasure',
      type: 'neural',
      description: 'Neural protection against memory extraction and mind-reading attempts. Deus Ex counter-intelligence augmentation.',
      benefits: ['Memory extraction protection', 'Interrogation resistance', 'Mental fortress', 'Thought encryption'],
      risks: ['Own memory issues', 'Neural fog', 'Requires calibration', 'Expensive maintenance'],
      rating: 4.4,
      userCount: 4123,
    },
  ]

  const cyberShopItems: CyberShopItem[] = [
    {
      id: 'shop-1',
      name: 'Mantis Blades Mk.III',
      type: 'combat',
      description: 'Military-grade retractable blade system with mono-wire edges and neural targeting. Enhanced durability and lightning-fast deployment.',
      price: 45000,
      rating: 4.9,
      purchaseCount: 1245,
      inStock: true,
      specs: ['Titanium-carbide blades', 'Neural response: 0.03s', 'Self-sharpening', 'EMP resistant'],
      installationTime: '4-6 hours',
      riskLevel: 'high',
      manufacturer: 'Arasaka Technologies',
      warranty: '5 years limited'
    },
    {
      id: 'shop-2',
      name: 'Kiroshi Optics Mk.4',
      type: 'sensory',
      description: 'Advanced ocular cyberware with AR overlay, thermal/night vision, and threat detection. Includes facial recognition and trajectory analysis.',
      price: 38000,
      rating: 4.8,
      purchaseCount: 2134,
      inStock: true,
      specs: ['12x optical zoom', '4K resolution', 'Thermal imaging', 'Smart weapon integration'],
      installationTime: '3-4 hours',
      riskLevel: 'medium',
      manufacturer: 'Kiroshi Corporation',
      warranty: '3 years full coverage'
    },
    {
      id: 'shop-3',
      name: 'Sandevistan Reflex Booster',
      type: 'neural',
      description: 'Neural augmentation providing bullet-time perception and extreme reaction speed. Military-grade reflexes for combat advantage.',
      price: 67000,
      rating: 4.9,
      purchaseCount: 856,
      inStock: true,
      specs: ['70% reaction improvement', 'Neural dampening', 'Combat mode', 'Adaptive learning'],
      installationTime: '8-10 hours',
      riskLevel: 'extreme',
      manufacturer: 'Militech Systems',
      warranty: '2 years with psych evaluation'
    },
    {
      id: 'shop-4',
      name: 'Gorilla Arms v3.0',
      type: 'physical',
      description: 'Hydraulic-enhanced arm cyberware providing superhuman strength. Punch through walls and lift vehicles with ease.',
      price: 42000,
      rating: 4.7,
      purchaseCount: 1567,
      inStock: true,
      specs: ['10x strength multiplier', 'Shock absorption', 'Force feedback', 'Quick-mount compatible'],
      installationTime: '6-8 hours',
      riskLevel: 'high',
      manufacturer: 'Deus Industries',
      warranty: '4 years mechanical'
    },
    {
      id: 'shop-5',
      name: 'Optical Camo System',
      type: 'stealth',
      description: 'Full-body active camouflage with thermal masking. Near-total invisibility for covert operations.',
      price: 89000,
      rating: 4.6,
      purchaseCount: 423,
      inStock: false,
      specs: ['98% light refraction', 'Thermal masking', 'Silent operation', '45min battery'],
      installationTime: '12-15 hours',
      riskLevel: 'extreme',
      manufacturer: 'Ghost Protocol Inc.',
      warranty: '1 year specialist support'
    },
    {
      id: 'shop-6',
      name: 'Smart Link Targeting Suite',
      type: 'neural',
      description: 'Neural processor linking visual cortex to weapon systems for perfect accuracy. Real-time ballistics calculation.',
      price: 28000,
      rating: 4.8,
      purchaseCount: 1876,
      inStock: true,
      specs: ['Predictive targeting', 'Wind compensation', 'Multi-target tracking', 'Compatible with all smart weapons'],
      installationTime: '4-5 hours',
      riskLevel: 'medium',
      manufacturer: 'Militech Systems',
      warranty: '3 years full'
    },
    {
      id: 'shop-7',
      name: 'Reinforced Exoskeleton',
      type: 'cybernetic',
      description: 'Subdermal armor plating and reinforced skeleton. Military-grade protection from kinetic and energy weapons.',
      price: 54000,
      rating: 4.6,
      purchaseCount: 934,
      inStock: true,
      specs: ['Ballistic resistance IV', 'Enhanced bone density', 'Impact dampening', 'Bio-compatible titanium'],
      installationTime: '10-12 hours',
      riskLevel: 'high',
      manufacturer: 'Arasaka Defense',
      warranty: '5 years structural'
    },
    {
      id: 'shop-8',
      name: 'Icarus Landing System',
      type: 'cybernetic',
      description: 'Leg cyberware enabling superhuman jumping and safe falling from any height. Pneumatic dampeners absorb all impact.',
      price: 36000,
      rating: 4.5,
      purchaseCount: 1123,
      inStock: true,
      specs: ['3x jump height', 'No fall damage', 'Silent landing', 'Enhanced sprint speed'],
      installationTime: '7-9 hours',
      riskLevel: 'medium',
      manufacturer: 'Sarif Industries',
      warranty: '4 years limited'
    },
    {
      id: 'shop-9',
      name: 'Cyberdeck Netrunner Pro',
      type: 'neural',
      description: 'Advanced hacking neural processor with direct network interface. Breach ICE, deploy quickhacks, and control systems remotely.',
      price: 72000,
      rating: 4.9,
      purchaseCount: 1654,
      inStock: true,
      specs: ['16 RAM slots', 'ICE breaker suite', 'Quickhack library', 'Neural firewall', 'Deep dive capability'],
      installationTime: '9-11 hours',
      riskLevel: 'extreme',
      manufacturer: 'Netwatch Systems',
      warranty: '3 years cyber security'
    },
    {
      id: 'shop-10',
      name: 'Kerenzikov Boost System',
      type: 'neural',
      description: 'Reflex booster that activates during evasive maneuvers. Time dilation when dodging or sliding for superior combat mobility.',
      price: 52000,
      rating: 4.7,
      purchaseCount: 1089,
      inStock: true,
      specs: ['Dodge-triggered activation', 'No cooldown', '60% time dilation', 'Enhanced evasion'],
      installationTime: '6-8 hours',
      riskLevel: 'high',
      manufacturer: 'Militech Systems',
      warranty: '3 years limited'
    },
    {
      id: 'shop-11',
      name: 'Monowire Whip v2.0',
      type: 'combat',
      description: 'Retractable monofilament wire weapon with neural control. Slices through armor and delivers quickhacks to targets.',
      price: 48000,
      rating: 4.8,
      purchaseCount: 987,
      inStock: true,
      specs: ['20m max length', 'Neural targeting', 'Quickhack delivery', 'Self-tensioning'],
      installationTime: '5-7 hours',
      riskLevel: 'high',
      manufacturer: 'Arasaka Technologies',
      warranty: '4 years limited'
    },
    {
      id: 'shop-12',
      name: 'Projectile Launch System',
      type: 'combat',
      description: 'Forearm-mounted launcher for multiple projectile types. Includes tranquilizer darts, explosives, and EMP rounds.',
      price: 41000,
      rating: 4.5,
      purchaseCount: 765,
      inStock: true,
      specs: ['6 ammo types', 'Silent fire mode', 'Remote detonation', 'Armor piercing'],
      installationTime: '5-6 hours',
      riskLevel: 'medium',
      manufacturer: 'Sarif Industries',
      warranty: '3 years mechanical'
    },
    {
      id: 'shop-13',
      name: 'Berserk Operating System',
      type: 'neural',
      description: 'Combat OS that suppresses pain, increases damage output, and boosts physical capabilities during combat.',
      price: 59000,
      rating: 4.8,
      purchaseCount: 892,
      inStock: true,
      specs: ['Pain suppression', '50% damage boost', 'Resistance increase', 'Melee integration'],
      installationTime: '8-10 hours',
      riskLevel: 'extreme',
      manufacturer: 'Arasaka Combat Division',
      warranty: '2 years with monitoring'
    },
    {
      id: 'shop-14',
      name: 'Ballistic Coprocessor',
      type: 'neural',
      description: 'Frontal cortex combat processor that increases damage and handling for all ranged weapons.',
      price: 34000,
      rating: 4.6,
      purchaseCount: 1432,
      inStock: true,
      specs: ['Universal damage boost', 'Recoil compensation', 'Faster reload', 'Weapon syncing'],
      installationTime: '4-5 hours',
      riskLevel: 'medium',
      manufacturer: 'Militech Systems',
      warranty: '3 years full'
    },
    {
      id: 'shop-15',
      name: 'Fortified Ankles Mk.II',
      type: 'cybernetic',
      description: 'Reinforced ankle cyberware with double jump, hover, and enhanced mobility capabilities.',
      price: 39000,
      rating: 4.7,
      purchaseCount: 1567,
      inStock: true,
      specs: ['Double jump', 'Hover mode', 'Enhanced mobility', 'Fall dampening'],
      installationTime: '6-7 hours',
      riskLevel: 'medium',
      manufacturer: 'Kiroshi Corporation',
      warranty: '4 years mechanical'
    },
    {
      id: 'shop-16',
      name: 'Typhoon Explosive System',
      type: 'combat',
      description: 'Torso-embedded explosive launcher that deploys ball bearings in 360-degree pattern for crowd control.',
      price: 56000,
      rating: 4.4,
      purchaseCount: 543,
      inStock: true,
      specs: ['360-degree coverage', 'Non-lethal mode', 'Multiple payloads', 'Instant deployment'],
      installationTime: '9-11 hours',
      riskLevel: 'extreme',
      manufacturer: 'Sarif Industries',
      warranty: '3 years limited'
    },
    {
      id: 'shop-17',
      name: 'EMP Generator Implant',
      type: 'combat',
      description: 'Built-in electromagnetic pulse generator that disables electronics and enemy cyberware in area of effect.',
      price: 47000,
      rating: 4.7,
      purchaseCount: 876,
      inStock: true,
      specs: ['15m radius', 'Cyberware disruption', 'Electronics disable', 'Self-shielding'],
      installationTime: '7-8 hours',
      riskLevel: 'high',
      manufacturer: 'Militech Systems',
      warranty: '3 years full'
    },
    {
      id: 'shop-18',
      name: 'Quickhack Memory Array',
      type: 'neural',
      description: 'Neural RAM expansion for storing and executing multiple quickhacks simultaneously. Essential for netrunners.',
      price: 44000,
      rating: 4.8,
      purchaseCount: 1234,
      inStock: true,
      specs: ['32 RAM capacity', 'Fast execution', 'Multi-target support', 'Daemon storage'],
      installationTime: '5-6 hours',
      riskLevel: 'medium',
      manufacturer: 'Netwatch Systems',
      warranty: '3 years cyber security'
    }
  ]

  const handlePurchaseItem = (item: CyberShopItem) => {
    setSelectedShopItem(item)
    setShowCompatibilityChecker(true)
  }

  const handleCompatibilityProceed = () => {
    setShowCompatibilityChecker(false)
    setShowPaymentDialog(true)
  }

  const handlePaymentSuccess = (item: CyberShopItem) => {
    setShowPaymentDialog(false)
    setShowInstallationSimulator(true)
  }

  const handleInstallationComplete = (item: CyberShopItem) => {
    const newAugmentation: Augmentation = {
      id: Date.now().toString(),
      name: item.name,
      type: item.type,
      status: 'active',
      description: item.description,
      startDate: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      effectiveness: 85,
      metrics: [],
    }
    setAugmentations(prev => [...(prev || []), newAugmentation])
    setShowInstallationSimulator(false)
    setSelectedShopItem(null)
    toast.success(`${item.name} has been added to your augmentations!`)
  }

  const handleShareAugmentation = (id: string) => {
    const aug = (augmentations || []).find(a => a.id === id)
    if (aug) {
      setAugmentationToShare(aug)
      setShowShareCard(true)
    }
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.15_0.02_265)] via-[oklch(0.12_0.03_280)] to-[oklch(0.10_0.04_250)]" />
      
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,oklch(0.75_0.15_195_/_0.15),transparent_40%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_70%,oklch(0.80_0.20_150_/_0.12),transparent_45%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,oklch(0.65_0.18_285_/_0.08),transparent_50%)]" />
      
      <div className="absolute inset-0 bg-[linear-gradient(to_right,oklch(0.30_0.04_265_/_0.08)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0.30_0.04_265_/_0.08)_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] animate-pulse-glow" style={{ animationDuration: '4s' }} />
        <div className="absolute bottom-1/3 right-1/4 w-[30rem] h-[30rem] bg-accent/10 rounded-full blur-[100px] animate-pulse-glow" style={{ animationDuration: '6s', animationDelay: '1s' }} />
        <div className="absolute top-1/2 right-1/3 w-80 h-80 bg-[oklch(0.65_0.18_285)]/10 rounded-full blur-[90px] animate-pulse-glow" style={{ animationDuration: '5s', animationDelay: '2s' }} />
      </div>
      
      <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,oklch(0.75_0.15_195_/_0.03)_2px,oklch(0.75_0.15_195_/_0.03)_4px)] animate-scan" />
      
      <DynamicBackground />
      
      <div className="relative z-10">
        <header className="border-b border-border bg-card/50 backdrop-blur-xl">
          <div className="container mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-bold text-gradient tracking-tight">BioAugment AI</h1>
                <p className="text-muted-foreground mt-1">Transhumanist Enhancement Platform</p>
                <p className="text-xs text-primary/80 mt-0.5 font-medium">Powered by Amazon Nova AI</p>
              </div>
              <div className="flex gap-3 items-center">
                <Button
                  onClick={() => setActiveTab('ai-debate')}
                  variant="outline"
                  className="border-primary/50 hover:bg-primary/10 hover:border-primary glow-effect"
                >
                  <UsersThree size={20} weight="duotone" className="mr-2 text-primary" />
                  AI Debate
                </Button>
                <Button
                  onClick={() => setShowVRVisualization(true)}
                  variant="outline"
                  className="border-accent/50 hover:bg-accent/10 hover:border-accent glow-accent"
                >
                  <CubeFocus size={20} weight="duotone" className="mr-2 text-accent" />
                  VR View
                </Button>
                <Button
                  onClick={() => setShowWallet(true)}
                  variant="outline"
                  className="border-primary/30 hover:bg-primary/10"
                >
                  <Wallet size={20} weight="fill" className="mr-2" />
                  <div className="text-left">
                    <div className="text-xs text-muted-foreground">Balance</div>
                    <div className="font-mono font-bold text-primary">
                      ₵{(wallet?.balance || 0).toLocaleString()}
                    </div>
                  </div>
                </Button>
                <Button
                  onClick={() => setShowAddDialog(true)}
                  className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
                >
                  <Plus size={20} weight="bold" className="mr-2" />
                  Add Augmentation
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="outline" 
                      className="border-primary/30 hover:bg-primary/10 w-10 h-10 p-0 rounded-full"
                    >
                      <UserIcon size={20} weight="fill" className="text-primary" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 bg-card border-primary/30">
                    <div className="px-2 py-1.5">
                      <p className="text-sm font-semibold text-foreground">{userProfile.username}</p>
                      <p className="text-xs text-muted-foreground">{userProfile.email}</p>
                    </div>
                    <DropdownMenuSeparator className="bg-border" />
                    <DropdownMenuItem
                      onClick={() => setActiveTab('settings')}
                      className="cursor-pointer"
                    >
                      <Gear size={16} className="mr-2" />
                      Settings
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={onLogout}
                      className="cursor-pointer text-destructive focus:text-destructive"
                    >
                      <SignOut size={16} className="mr-2" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-6 py-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="bg-card border border-border">
              <TabsTrigger value="dashboard" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <ChatCircle size={18} className="mr-2" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="ai-debate" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <UsersThree size={18} className="mr-2" />
                AI Debate
              </TabsTrigger>
              <TabsTrigger value="conflicts" className="data-[state=active]:bg-destructive data-[state=active]:text-destructive-foreground">
                <ShieldWarning size={18} className="mr-2" />
                Conflicts
              </TabsTrigger>
              <TabsTrigger value="goals" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Target size={18} className="mr-2" />
                Goals
              </TabsTrigger>
              <TabsTrigger value="schedule" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <CalendarBlank size={18} className="mr-2" />
                Schedule
              </TabsTrigger>
              <TabsTrigger value="analytics" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <ChartBar size={18} className="mr-2" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="biometrics" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Heartbeat size={18} className="mr-2" />
                Biometrics
              </TabsTrigger>
              <TabsTrigger value="interactions" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <MagnifyingGlass size={18} className="mr-2" />
                Analysis
              </TabsTrigger>
              <TabsTrigger value="library" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Books size={18} className="mr-2" />
                Library
              </TabsTrigger>
              <TabsTrigger value="community" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Users size={18} className="mr-2" />
                Community
              </TabsTrigger>
              <TabsTrigger value="shop" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Storefront size={18} className="mr-2" />
                Cyber Shop
              </TabsTrigger>
              <TabsTrigger value="export" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Download size={18} className="mr-2" />
                Export
              </TabsTrigger>
              <TabsTrigger value="settings" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Gear size={18} className="mr-2" />
                Settings
              </TabsTrigger>
              <TabsTrigger value="planned" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                Planned
              </TabsTrigger>
              <TabsTrigger value="archived" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                Archived
              </TabsTrigger>
            </TabsList>

            <TabsContent value="ai-debate" className="h-[calc(100vh-20rem)]">
              <AIDebateTab augmentations={augmentations || []} />
            </TabsContent>

            <TabsContent value="dashboard" className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">Active Augmentations</h2>
                <p className="text-muted-foreground mb-6">Track and optimize your enhancement protocols</p>
                
                {filteredAugmentations.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center py-16 px-6 border-2 border-dashed border-border rounded-xl bg-card/30"
                  >
                    <Sparkle size={64} className="mx-auto text-primary mb-4" weight="duotone" />
                    <h3 className="text-xl font-semibold text-foreground mb-2">Begin Your Enhancement Journey</h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                      Add your first augmentation to start tracking your path to transcendence
                    </p>
                    <Button onClick={() => setShowAddDialog(true)} className="bg-primary hover:bg-primary/90 glow-effect">
                      <Plus size={20} weight="bold" className="mr-2" />
                      Add Your First Augmentation
                    </Button>
                  </motion.div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredAugmentations.map((aug) => (
                      <AugmentationCard
                        key={aug.id}
                        augmentation={aug}
                        allAugmentations={augmentations || []}
                        onView={handleViewAugmentation}
                        onLog={handleLogProgress}
                        onShare={handleShareAugmentation}
                      />
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="conflicts" className="space-y-6">
              <ConflictsDashboard augmentations={augmentations || []} />
            </TabsContent>

            <TabsContent value="goals" className="space-y-6">
              <GoalsPanel />
            </TabsContent>

            <TabsContent value="analytics" className="space-y-6">
              <AnalyticsDashboard augmentations={augmentations || []} />
            </TabsContent>

            <TabsContent value="biometrics" className="space-y-6">
              <BiometricsDashboard augmentations={augmentations || []} />
            </TabsContent>

            <TabsContent value="schedule" className="space-y-6">
              <ScheduleCalendar augmentations={augmentations || []} />
            </TabsContent>

            <TabsContent value="interactions" className="space-y-6">
              <InteractionAnalysis augmentations={augmentations || []} />
            </TabsContent>

            <TabsContent value="export" className="space-y-6">
              <ExportPanel augmentations={augmentations || []} />
            </TabsContent>

            <TabsContent value="library" className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">Augmentation Library</h2>
                    <p className="text-muted-foreground">Explore cutting-edge enhancement technologies</p>
                  </div>
                  <Select value={libraryFilter} onValueChange={(value) => setLibraryFilter(value as AugmentationType | 'all')}>
                    <SelectTrigger className="w-[200px] bg-card border-primary/30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="combat">Combat</SelectItem>
                      <SelectItem value="cybernetic">Cybernetic</SelectItem>
                      <SelectItem value="neural">Neural</SelectItem>
                      <SelectItem value="sensory">Sensory</SelectItem>
                      <SelectItem value="physical">Physical</SelectItem>
                      <SelectItem value="stealth">Stealth</SelectItem>
                      <SelectItem value="social">Social</SelectItem>
                      <SelectItem value="genetic">Genetic</SelectItem>
                      <SelectItem value="pharmaceutical">Pharmaceutical</SelectItem>
                      <SelectItem value="bionic">Bionic</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {library
                    .filter(item => libraryFilter === 'all' || item.type === libraryFilter)
                    .map((item) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="relative p-6 border border-border bg-card rounded-xl hover:border-primary/50 transition-all duration-300 overflow-hidden group"
                    >
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -translate-y-16 translate-x-16 group-hover:bg-accent/10 transition-colors duration-500" />
                      
                      <div className="relative z-10">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:glow-effect transition-all duration-300">
                              <AugmentationIcon type={item.type} size={28} />
                            </div>
                            <div>
                              <h3 className="text-xl font-semibold text-foreground group-hover:text-primary transition-colors">{item.name}</h3>
                              <p className="text-sm text-muted-foreground capitalize">{item.type}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-primary font-mono">{item.rating}</div>
                            <div className="text-xs text-muted-foreground">{item.userCount.toLocaleString()} users</div>
                          </div>
                        </div>
                        
                        <p className="text-foreground/80 mb-4 text-sm">{item.description}</p>
                        
                        <div className="space-y-3">
                          <div>
                            <h4 className="text-sm font-semibold text-accent mb-2 flex items-center gap-2">
                              <Plus size={14} weight="bold" />
                              Benefits
                            </h4>
                            <ul className="text-xs text-foreground/70 space-y-1">
                              {item.benefits.map((benefit, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-accent mt-0.5">▸</span>
                                  {benefit}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-destructive mb-2 flex items-center gap-2">
                              <span className="text-destructive">⚠</span>
                              Risks
                            </h4>
                            <ul className="text-xs text-muted-foreground space-y-1">
                              {item.risks.map((risk, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-destructive/70 mt-0.5">▸</span>
                                  {risk}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        
                        <Button className="w-full mt-4 border-accent/30 hover:bg-accent/10 hover:border-accent glow-accent" variant="outline">
                          <Plus size={16} weight="bold" className="mr-2" />
                          Add to My Augmentations
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="community" className="space-y-6">
              <CommunityFeed currentUsername={userProfile.username} userAugmentations={augmentations || []} />
            </TabsContent>

            <TabsContent value="shop" className="space-y-6">
              <div>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-foreground mb-2">Cybernetics Shop</h2>
                  <p className="text-muted-foreground">Purchase and install cutting-edge cyberware with simulated installation</p>
                </div>
                <CyberShop items={cyberShopItems} onPurchase={handlePurchaseItem} />
              </div>
            </TabsContent>

            <TabsContent value="settings" className="space-y-6">
              <SettingsPanel userProfile={userProfile} onUpdate={onUpdateProfile} />
            </TabsContent>

            <TabsContent value="planned">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-6">Planned Augmentations</h2>
                {filteredAugmentations.length === 0 ? (
                  <p className="text-center text-muted-foreground py-16">No planned augmentations yet</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredAugmentations.map((aug) => (
                      <AugmentationCard
                        key={aug.id}
                        augmentation={aug}
                        allAugmentations={augmentations || []}
                        onView={handleViewAugmentation}
                        onLog={handleLogProgress}
                        onShare={handleShareAugmentation}
                      />
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="archived">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-6">Archived Augmentations</h2>
                {filteredAugmentations.length === 0 ? (
                  <p className="text-center text-muted-foreground py-16">No archived augmentations</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredAugmentations.map((aug) => (
                      <AugmentationCard
                        key={aug.id}
                        augmentation={aug}
                        allAugmentations={augmentations || []}
                        onView={handleViewAugmentation}
                        onLog={handleLogProgress}
                        onShare={handleShareAugmentation}
                      />
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </main>

        <footer className="border-t border-border bg-card/30 backdrop-blur-xl mt-16">
          <div className="container mx-auto px-6 py-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                © 2026 BioAugment AI - Transhumanist Enhancement Platform
              </p>
              <div className="flex items-center gap-2">
                <Sparkle size={18} className="text-primary" weight="duotone" />
                <p className="text-sm font-medium text-foreground">
                  Powered by <span className="text-primary font-semibold">Amazon Nova AI</span> on AWS
                </p>
              </div>
            </div>
          </div>
        </footer>
      </div>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle className="text-2xl">Add New Augmentation</DialogTitle>
            <DialogDescription>Track a new enhancement protocol</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="aug-name">Name</Label>
              <Input
                id="aug-name"
                value={newAug.name}
                onChange={(e) => setNewAug(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Nootropic Stack, Neural Implant"
                className="bg-background border-input"
              />
            </div>
            <div>
              <Label htmlFor="aug-type">Type</Label>
              <Select value={newAug.type} onValueChange={(value) => setNewAug(prev => ({ ...prev, type: value as AugmentationType }))}>
                <SelectTrigger id="aug-type" className="bg-background border-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cognitive">Cognitive</SelectItem>
                  <SelectItem value="physical">Physical</SelectItem>
                  <SelectItem value="sensory">Sensory</SelectItem>
                  <SelectItem value="genetic">Genetic</SelectItem>
                  <SelectItem value="bionic">Bionic</SelectItem>
                  <SelectItem value="pharmaceutical">Pharmaceutical</SelectItem>
                  <SelectItem value="cybernetic">Cybernetic</SelectItem>
                  <SelectItem value="neural">Neural</SelectItem>
                  <SelectItem value="combat">Combat</SelectItem>
                  <SelectItem value="stealth">Stealth</SelectItem>
                  <SelectItem value="social">Social</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="aug-desc">Description</Label>
              <Textarea
                id="aug-desc"
                value={newAug.description}
                onChange={(e) => setNewAug(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe the augmentation, its purpose, and expected benefits..."
                className="bg-background border-input min-h-[100px]"
              />
            </div>
            <div>
              <Label htmlFor="aug-effectiveness">Initial Effectiveness: {newAug.effectiveness}%</Label>
              <input
                id="aug-effectiveness"
                type="range"
                min="0"
                max="100"
                value={newAug.effectiveness}
                onChange={(e) => setNewAug(prev => ({ ...prev, effectiveness: parseInt(e.target.value) }))}
                className="w-full"
              />
            </div>
            <Button onClick={handleAddAugmentation} className="w-full bg-primary hover:bg-primary/90 glow-effect">
              Add Augmentation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl bg-card border-primary/30">
          {selectedAugmentation && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary">
                    <AugmentationIcon type={selectedAugmentation.type} size={32} />
                  </div>
                  {selectedAugmentation.name}
                </DialogTitle>
                <DialogDescription className="capitalize">
                  {selectedAugmentation.type} Enhancement
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6">
                <div>
                  <h4 className="font-semibold mb-2 text-foreground">Description</h4>
                  <p className="text-foreground/80">{selectedAugmentation.description}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-secondary/50 rounded-lg border border-border">
                    <div className="text-sm text-muted-foreground mb-1">Status</div>
                    <div className="text-lg font-semibold capitalize text-foreground">{selectedAugmentation.status}</div>
                  </div>
                  <div className="p-4 bg-secondary/50 rounded-lg border border-border">
                    <div className="text-sm text-muted-foreground mb-1">Effectiveness</div>
                    <div className="text-lg font-semibold font-mono text-primary">{selectedAugmentation.effectiveness}%</div>
                  </div>
                  <div className="p-4 bg-secondary/50 rounded-lg border border-border">
                    <div className="text-sm text-muted-foreground mb-1">Start Date</div>
                    <div className="text-sm font-medium text-foreground">{new Date(selectedAugmentation.startDate).toLocaleDateString()}</div>
                  </div>
                  <div className="p-4 bg-secondary/50 rounded-lg border border-border">
                    <div className="text-sm text-muted-foreground mb-1">Last Updated</div>
                    <div className="text-sm font-medium text-foreground">{new Date(selectedAugmentation.lastUpdated).toLocaleDateString()}</div>
                  </div>
                </div>

                {selectedAugmentation.notes && (
                  <div>
                    <h4 className="font-semibold mb-2 text-foreground">Latest Notes</h4>
                    <p className="text-foreground/80 text-sm p-3 bg-secondary/30 rounded-lg border border-border">
                      {selectedAugmentation.notes}
                    </p>
                  </div>
                )}

                {selectedAugmentation.metrics && selectedAugmentation.metrics.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2 text-foreground">Progress History</h4>
                    <div className="space-y-2">
                      {selectedAugmentation.metrics.map((metric) => (
                        <div key={metric.id} className="p-3 bg-secondary/30 rounded-lg border border-border">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm text-muted-foreground">{new Date(metric.date).toLocaleDateString()}</span>
                            <span className="font-mono font-semibold text-primary">{metric.value}%</span>
                          </div>
                          {metric.notes && <p className="text-sm text-foreground/80">{metric.notes}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showLogDialog} onOpenChange={setShowLogDialog}>
        <DialogContent className="bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle className="text-2xl">Log Progress</DialogTitle>
            <DialogDescription>Track effectiveness and add notes</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="log-effectiveness">Current Effectiveness: {logData.effectiveness}%</Label>
              <input
                id="log-effectiveness"
                type="range"
                min="0"
                max="100"
                value={logData.effectiveness}
                onChange={(e) => setLogData(prev => ({ ...prev, effectiveness: parseInt(e.target.value) }))}
                className="w-full mt-2"
              />
            </div>
            <div>
              <Label htmlFor="log-notes">Progress Notes</Label>
              <Textarea
                id="log-notes"
                value={logData.notes}
                onChange={(e) => setLogData(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="How are you feeling? Any observations or side effects?"
                className="bg-background border-input min-h-[120px]"
              />
            </div>
            <Button onClick={handleSubmitLog} className="w-full bg-primary hover:bg-primary/90 glow-effect">
              Save Progress
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <InstallationSimulator
        item={selectedShopItem}
        isOpen={showInstallationSimulator}
        onClose={() => {
          setShowInstallationSimulator(false)
          setSelectedShopItem(null)
        }}
        onComplete={handleInstallationComplete}
      />

      <CyberWallet
        isOpen={showWallet}
        onClose={() => setShowWallet(false)}
      />

      <CompatibilityChecker
        isOpen={showCompatibilityChecker}
        onClose={() => {
          setShowCompatibilityChecker(false)
          setSelectedShopItem(null)
        }}
        newItem={selectedShopItem}
        existingAugmentations={augmentations || []}
        onProceed={handleCompatibilityProceed}
      />

      <PaymentDialog
        item={selectedShopItem}
        isOpen={showPaymentDialog}
        onClose={() => {
          setShowPaymentDialog(false)
          setSelectedShopItem(null)
        }}
        onSuccess={handlePaymentSuccess}
      />

      <FloatingChat augmentations={augmentations || []} />

      <VRVisualization
        augmentations={augmentations || []}
        isOpen={showVRVisualization}
        onClose={() => setShowVRVisualization(false)}
      />

      {augmentationToShare && (
        <ShareCard
          augmentation={augmentationToShare}
          isOpen={showShareCard}
          onClose={() => {
            setShowShareCard(false)
            setAugmentationToShare(null)
          }}
          username={userProfile.username}
        />
      )}

      <QuickActionsMenu
        onAddAugmentation={() => setShowAddDialog(true)}
        onViewAnalytics={() => setActiveTab('analytics')}
        onViewBiometrics={() => setActiveTab('biometrics')}
        onViewGoals={() => setActiveTab('goals')}
        onViewSchedule={() => setActiveTab('schedule')}
        onExport={() => setActiveTab('export')}
        onAIChat={() => {}}
        onAIDebate={() => setActiveTab('ai-debate')}
      />

      <Toaster position="bottom-right" theme="dark" />
    </div>
  )
}

export default App