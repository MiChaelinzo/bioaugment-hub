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
import { AugmentationIcon } from '@/components/AugmentationIcon'
import { AIAssistant } from '@/components/AIAssistant'
import { InteractionAnalysis } from '@/components/InteractionAnalysis'
import { Plus, Sparkle, ChatCircle, Books, MagnifyingGlass } from '@phosphor-icons/react'
import { Augmentation, AugmentationType, LibraryItem } from '@/lib/types'
import { motion } from 'framer-motion'

function App() {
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
  const [showChatDialog, setShowChatDialog] = useState(false)
  const [showDetailDialog, setShowDetailDialog] = useState(false)
  const [showLogDialog, setShowLogDialog] = useState(false)
  const [selectedAugmentation, setSelectedAugmentation] = useState<Augmentation | null>(null)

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
                <p className="text-xs text-primary/80 mt-0.5 font-medium">Powered by Amazon Nova AI</p>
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
              <TabsTrigger value="interactions" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <MagnifyingGlass size={18} className="mr-2" />
                Analysis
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

            <TabsContent value="interactions" className="space-y-6">
              <InteractionAnalysis augmentations={augmentations || []} />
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

        <footer className="border-t border-border bg-card/30 backdrop-blur-xl mt-16">
          <div className="container mx-auto px-6 py-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                © 2024 BioAugment AI - Transhumanist Enhancement Platform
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
          <AIAssistant augmentations={augmentations || []} />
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

      <Toaster position="bottom-right" theme="dark" />
    </div>
  )
}

export default App