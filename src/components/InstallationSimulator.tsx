import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CyberShopItem, InstallationStep } from '@/lib/types'
import { 
  Check, 
  Warning, 
  X, 
  Heartbeat, 
  Pulse, 
  Drop,
  Lightning,
  Timer
} from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'

interface InstallationSimulatorProps {
  item: CyberShopItem | null
  isOpen: boolean
  onClose: () => void
  onComplete: (item: CyberShopItem) => void
}

export function InstallationSimulator({ item, isOpen, onClose, onComplete }: InstallationSimulatorProps) {
  const [status, setStatus] = useState<'preparing' | 'confirming' | 'installing' | 'complete' | 'failed'>('preparing')
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [vitalSigns, setVitalSigns] = useState({
    heartRate: 72,
    bloodPressure: '120/80',
    oxygenLevel: 98,
    temperature: 36.8
  })
  const [complications, setComplications] = useState<string[]>([])
  const [steps, setSteps] = useState<InstallationStep[]>([])

  const generateInstallationSteps = (item: CyberShopItem): InstallationStep[] => {
    const baseSteps: InstallationStep[] = [
      {
        id: '1',
        title: 'Pre-Operative Scan',
        description: 'Conducting full-body diagnostic scan and neural mapping',
        duration: 5000,
        riskLevel: 'low',
        status: 'pending',
      },
      {
        id: '2',
        title: 'Anesthetic Administration',
        description: 'Administering localized nano-anesthetic with neural dampening',
        duration: 3000,
        riskLevel: 'low',
        status: 'pending',
      },
      {
        id: '3',
        title: 'Incision & Access',
        description: 'Creating surgical access point with laser precision',
        duration: 4000,
        riskLevel: 'medium',
        status: 'pending',
        warnings: ['Maintain sterile field', 'Monitor bleeding']
      },
      {
        id: '4',
        title: 'Hardware Installation',
        description: `Installing ${item.name} components and integration modules`,
        duration: 8000,
        riskLevel: item.riskLevel,
        status: 'pending',
        warnings: item.riskLevel === 'extreme' ? ['Critical procedure', 'Continuous monitoring required'] : undefined
      },
      {
        id: '5',
        title: 'Neural Interface Calibration',
        description: 'Establishing neural pathways and testing synaptic responses',
        duration: 6000,
        riskLevel: 'medium',
        status: 'pending',
        warnings: ['Patient may experience sensory feedback']
      },
      {
        id: '6',
        title: 'System Integration Test',
        description: 'Running diagnostics and verifying all connections',
        duration: 5000,
        riskLevel: 'low',
        status: 'pending',
      },
      {
        id: '7',
        title: 'Tissue Regeneration',
        description: 'Applying bio-gel and initiating accelerated healing',
        duration: 4000,
        riskLevel: 'low',
        status: 'pending',
      },
      {
        id: '8',
        title: 'Post-Op Verification',
        description: 'Final systems check and vital signs monitoring',
        duration: 3000,
        riskLevel: 'low',
        status: 'pending',
      },
    ]

    return baseSteps
  }

  useEffect(() => {
    if (item && isOpen && status === 'preparing') {
      const newSteps = generateInstallationSteps(item)
      setSteps(newSteps)
      setStatus('confirming')
      setCurrentStepIndex(0)
      setProgress(0)
      setComplications([])
    }
  }, [item, isOpen, status])

  useEffect(() => {
    if (status === 'installing' && steps.length > 0 && currentStepIndex < steps.length) {
      const currentStep = steps[currentStepIndex]
      
      const updatedSteps = [...steps]
      updatedSteps[currentStepIndex] = { ...currentStep, status: 'in-progress' }
      setSteps(updatedSteps)

      simulateVitalChanges()

      const timer = setTimeout(() => {
        const completedSteps = [...steps]
        
        const failureChance = currentStep.riskLevel === 'extreme' ? 0.15 : 
                            currentStep.riskLevel === 'high' ? 0.08 : 
                            currentStep.riskLevel === 'medium' ? 0.03 : 0.01

        if (Math.random() < failureChance) {
          const complication = generateComplication(currentStep)
          setComplications(prev => [...prev, complication])
          toast.warning('Complication detected - adjusting procedure')
        }

        completedSteps[currentStepIndex] = { ...currentStep, status: 'complete' }
        setSteps(completedSteps)

        const newProgress = ((currentStepIndex + 1) / steps.length) * 100
        setProgress(newProgress)

        if (currentStepIndex + 1 >= steps.length) {
          setStatus('complete')
          setTimeout(() => {
            if (item) {
              onComplete(item)
              toast.success(`${item.name} successfully installed!`)
            }
          }, 2000)
        } else {
          setCurrentStepIndex(currentStepIndex + 1)
        }
      }, currentStep.duration)

      return () => clearTimeout(timer)
    }
  }, [status, currentStepIndex, steps, item, onComplete])

  const simulateVitalChanges = () => {
    setVitalSigns(prev => ({
      heartRate: Math.max(60, Math.min(100, prev.heartRate + (Math.random() * 10 - 5))),
      bloodPressure: prev.bloodPressure,
      oxygenLevel: Math.max(95, Math.min(100, prev.oxygenLevel + (Math.random() * 2 - 1))),
      temperature: Math.max(36.5, Math.min(37.5, prev.temperature + (Math.random() * 0.2 - 0.1)))
    }))
  }

  const generateComplication = (step: InstallationStep): string => {
    const complications = [
      'Minor tissue rejection detected - applying immunosuppressants',
      'Neural feedback spike - adjusting interface calibration',
      'Increased bleeding at incision site - cauterizing vessels',
      'Unexpected scar tissue - rerouting installation pathway',
      'Cyberware firmware mismatch - applying compatibility patch',
      'Biometric drift detected - recalibrating sensors'
    ]
    return complications[Math.floor(Math.random() * complications.length)]
  }

  const startInstallation = () => {
    setStatus('installing')
    setCurrentStepIndex(0)
  }

  const handleClose = () => {
    if (status === 'installing') {
      toast.error('Cannot abort installation in progress')
      return
    }
    setStatus('preparing')
    setCurrentStepIndex(0)
    setProgress(0)
    setSteps([])
    setComplications([])
    onClose()
  }

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'extreme': return 'text-destructive'
      case 'high': return 'text-orange-500'
      case 'medium': return 'text-yellow-500'
      case 'low': return 'text-accent'
      default: return 'text-foreground'
    }
  }

  const getRiskBadgeVariant = (risk: string): 'default' | 'destructive' | 'outline' | 'secondary' => {
    if (risk === 'extreme' || risk === 'high') return 'destructive'
    if (risk === 'medium') return 'outline'
    return 'secondary'
  }

  if (!item) return null

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] bg-card border-primary/30 overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            <Pulse size={28} className="text-primary" weight="bold" />
            Cyberware Installation Simulation
          </DialogTitle>
          <DialogDescription>
            {status === 'confirming' && 'Review procedure details and confirm installation'}
            {status === 'installing' && 'Installation in progress - do not abort'}
            {status === 'complete' && 'Installation complete successfully'}
            {status === 'failed' && 'Installation failed - emergency protocol activated'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col gap-6">
          <div className="grid grid-cols-4 gap-3">
            <Card className="p-3 bg-secondary/30 border-primary/20">
              <div className="flex items-center gap-2 mb-1">
                <Heartbeat size={16} className="text-accent" />
                <span className="text-xs text-muted-foreground">Heart Rate</span>
              </div>
              <div className="text-xl font-bold font-mono text-foreground">
                {Math.round(vitalSigns.heartRate)}
                <span className="text-xs text-muted-foreground ml-1">BPM</span>
              </div>
            </Card>

            <Card className="p-3 bg-secondary/30 border-primary/20">
              <div className="flex items-center gap-2 mb-1">
                <Pulse size={16} className="text-accent" />
                <span className="text-xs text-muted-foreground">Blood Pressure</span>
              </div>
              <div className="text-xl font-bold font-mono text-foreground">
                {vitalSigns.bloodPressure}
              </div>
            </Card>

            <Card className="p-3 bg-secondary/30 border-primary/20">
              <div className="flex items-center gap-2 mb-1">
                <Drop size={16} className="text-accent" />
                <span className="text-xs text-muted-foreground">O₂ Level</span>
              </div>
              <div className="text-xl font-bold font-mono text-foreground">
                {Math.round(vitalSigns.oxygenLevel)}
                <span className="text-xs text-muted-foreground ml-1">%</span>
              </div>
            </Card>

            <Card className="p-3 bg-secondary/30 border-primary/20">
              <div className="flex items-center gap-2 mb-1">
                <Lightning size={16} className="text-accent" />
                <span className="text-xs text-muted-foreground">Temp</span>
              </div>
              <div className="text-xl font-bold font-mono text-foreground">
                {vitalSigns.temperature.toFixed(1)}
                <span className="text-xs text-muted-foreground ml-1">°C</span>
              </div>
            </Card>
          </div>

          {status === 'confirming' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <Card className="p-4 bg-secondary/20 border-border">
                <h3 className="font-semibold text-lg mb-2 text-foreground">{item.name}</h3>
                <p className="text-sm text-muted-foreground mb-3">{item.description}</p>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Timer size={16} className="text-primary" />
                    <span className="text-foreground">Duration: {item.installationTime}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Warning size={16} className={getRiskColor(item.riskLevel)} />
                    <span className="text-foreground capitalize">Risk: {item.riskLevel}</span>
                  </div>
                </div>
              </Card>

              <Alert className="border-accent/50 bg-accent/10">
                <Warning size={20} className="text-accent" />
                <AlertDescription className="text-sm text-foreground/90">
                  This is a simulated installation procedure. By proceeding, you acknowledge the risks
                  associated with cyberware installation including potential complications, rejection,
                  and system integration issues.
                </AlertDescription>
              </Alert>

              <div className="flex gap-3">
                <Button
                  onClick={startInstallation}
                  className="flex-1 bg-primary hover:bg-primary/90 glow-effect"
                >
                  Begin Installation
                </Button>
                <Button
                  onClick={handleClose}
                  variant="outline"
                  className="border-border"
                >
                  Cancel
                </Button>
              </div>
            </motion.div>
          )}

          {(status === 'installing' || status === 'complete') && (
            <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Installation Progress</span>
                  <span className="font-mono font-semibold text-primary">{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>

              {complications.length > 0 && (
                <Alert className="border-orange-500/50 bg-orange-500/10">
                  <Warning size={20} className="text-orange-500" />
                  <AlertDescription className="text-sm">
                    <div className="font-semibold mb-1">Complications Detected:</div>
                    <ul className="space-y-1 text-xs">
                      {complications.map((comp, i) => (
                        <li key={i} className="text-foreground/80">• {comp}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              <ScrollArea className="flex-1 pr-4">
                <div className="space-y-3">
                  {steps.map((step, index) => (
                    <motion.div
                      key={step.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className={`p-4 ${
                        step.status === 'in-progress' ? 'border-primary bg-primary/5 glow-effect' :
                        step.status === 'complete' ? 'border-accent/50 bg-accent/5' :
                        step.status === 'failed' ? 'border-destructive bg-destructive/5' :
                        'border-border bg-card/50'
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className="mt-1">
                            {step.status === 'complete' && (
                              <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center">
                                <Check size={16} weight="bold" className="text-accent-foreground" />
                              </div>
                            )}
                            {step.status === 'in-progress' && (
                              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center animate-pulse">
                                <Pulse size={16} weight="bold" className="text-primary-foreground" />
                              </div>
                            )}
                            {step.status === 'failed' && (
                              <div className="w-6 h-6 rounded-full bg-destructive flex items-center justify-center">
                                <X size={16} weight="bold" className="text-destructive-foreground" />
                              </div>
                            )}
                            {step.status === 'pending' && (
                              <div className="w-6 h-6 rounded-full border-2 border-muted-foreground/30" />
                            )}
                          </div>

                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-foreground">{step.title}</h4>
                              <Badge variant={getRiskBadgeVariant(step.riskLevel)} className="text-xs capitalize">
                                {step.riskLevel}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">{step.description}</p>
                            
                            {step.warnings && step.warnings.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {step.warnings.map((warning, i) => (
                                  <Badge key={i} variant="outline" className="text-xs border-orange-500/50 text-orange-500">
                                    <Warning size={12} className="mr-1" />
                                    {warning}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>

              {status === 'complete' && (
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-4 bg-accent/10 border border-accent/50 rounded-lg"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center">
                        <Check size={24} weight="bold" className="text-accent-foreground" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">Installation Complete</h4>
                        <p className="text-sm text-muted-foreground">Cyberware is operational</p>
                      </div>
                    </div>
                    <Button
                      onClick={handleClose}
                      className="w-full bg-primary hover:bg-primary/90"
                    >
                      Finish
                    </Button>
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
