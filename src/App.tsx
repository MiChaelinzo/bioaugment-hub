import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Toaster, toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AugmentationCard } from '@/components/AugmentationCard'
import { AIAssistant } from '@/components/AIAssistant'
import { Plus, Sparkle, ChatCircle, Books } from '@phosphor-icons/react'
import { Augmentation, AugmentationType, LibraryItem } from '@/lib/types'
import { motion } from 'framer-motion'

function App() {
  const [augmentations, setAugmentations] = useKV<Augmentation[]>('augmentations', [])
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showChatDialog, setShowChatDialog] = useState(false)
  const [selectedAugmentation, setSelectedAugmentation] = useState<Augmentation | null>(null)

  const [newAug, setNewAug] = useState({
    name: '',
    type: 'cognitive' as AugmentationType,
    description: '',
    effectiveness: 50,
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
    }
  }

  const handleLogProgress = (id: string) => {
    toast.info('Progress logging feature - Coming soon!')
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
  ]

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,oklch(0.25_0.08_265),transparent_60%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,oklch(0.30_0.04_265_/_0.1)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0.30_0.04_265_/_0.1)_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      
      <div className="relative z-10">
        <header className="border-b border-border bg-card/50 backdrop-blur-xl">
          <div className="container mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-bold text-gradient tracking-tight">BioAugment AI</h1>
                <p className="text-muted-foreground mt-1">Transhumanist Enhancement Platform</p>
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={() => setShowChatDialog(true)}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground glow-effect"
                >
                  <Sparkle size={20} weight="duotone" className="mr-2" />
                  AI Assistant
                </Button>
                <Button
                  onClick={() => setShowAddDialog(true)}
                  className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
                >
                  <Plus size={20} weight="bold" className="mr-2" />
                  Add Augmentation
                </Button>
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
              <TabsTrigger value="library" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Books size={18} className="mr-2" />
                Library
              </TabsTrigger>
              <TabsTrigger value="planned" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                Planned
              </TabsTrigger>
              <TabsTrigger value="archived" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                Archived
              </TabsTrigger>
            </TabsList>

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
                        onView={handleViewAugmentation}
                        onLog={handleLogProgress}
                      />
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="library" className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">Augmentation Library</h2>
                <p className="text-muted-foreground mb-6">Explore and discover enhancement protocols</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {library.map((item) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-6 border border-border bg-card rounded-xl hover:border-primary/50 transition-all duration-300"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-xl font-semibold text-foreground">{item.name}</h3>
                          <p className="text-sm text-muted-foreground capitalize">{item.type}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-primary font-mono">{item.rating}</div>
                          <div className="text-xs text-muted-foreground">{item.userCount} users</div>
                        </div>
                      </div>
                      
                      <p className="text-foreground/80 mb-4 text-sm">{item.description}</p>
                      
                      <div className="space-y-3">
                        <div>
                          <h4 className="text-sm font-semibold text-accent mb-1">Benefits</h4>
                          <ul className="text-xs text-muted-foreground space-y-1">
                            {item.benefits.map((benefit, i) => (
                              <li key={i}>• {benefit}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-destructive mb-1">Risks</h4>
                          <ul className="text-xs text-muted-foreground space-y-1">
                            {item.risks.map((risk, i) => (
                              <li key={i}>• {risk}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      
                      <Button className="w-full mt-4 border-accent/30 hover:bg-accent/10 hover:border-accent" variant="outline">
                        Add to My Augmentations
                      </Button>
                    </motion.div>
                  ))}
                </div>
              </div>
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
                        onView={handleViewAugmentation}
                        onLog={handleLogProgress}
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
                        onView={handleViewAugmentation}
                        onLog={handleLogProgress}
                      />
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </main>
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

      <Dialog open={showChatDialog} onOpenChange={setShowChatDialog}>
        <DialogContent className="max-w-3xl h-[80vh] p-0 bg-transparent border-none">
          <AIAssistant />
        </DialogContent>
      </Dialog>

      <Toaster position="bottom-right" theme="dark" />
    </div>
  )
}

export default App