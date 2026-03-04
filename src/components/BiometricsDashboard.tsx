import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Heart, Heartbeat, Moon, Lightning, Thermometer, Drop, FirstAidKit, Flask, Brain, Plus, TrendUp, TrendDown, Minus, Link as LinkIcon, Sparkle, DeviceMobile, Bluetooth, WifiHigh, Usb } from '@phosphor-icons/react'
import { BiometricReading, BiometricDevice, BiometricType, BiometricGoal, BiometricCorrelation, BiometricSummary, BiometricAlert, Augmentation } from '@/lib/types'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { HeartRateMonitor } from '@/components/HeartRateMonitor'
import { SleepQualityTracker } from '@/components/SleepQualityTracker'
import { DeviceIntegration } from '@/components/DeviceIntegration'
import { SpO2Monitor } from '@/components/SpO2Monitor'
import { RespiratoryRateMonitor } from '@/components/RespiratoryRateMonitor'
import { ECGMonitor } from '@/components/ECGMonitor'
import { StressLevelMonitor } from '@/components/StressLevelMonitor'

interface BiometricsDashboardProps {
  augmentations: Augmentation[]
}

const BIOMETRIC_ICONS: Record<BiometricType, any> = {
  'heart-rate': Heart,
  'sleep': Moon,
  'activity': Heartbeat,
  'hrv': Lightning,
  'temperature': Thermometer,
  'blood-oxygen': Drop,
  'blood-pressure': FirstAidKit,
  'glucose': Flask,
  'stress': Brain,
  'recovery': Sparkle,
  'respiration-rate': Heartbeat,
  'vo2-max': Lightning,
  'skin-temperature': Thermometer,
  'hydration': Drop,
  'calories': Lightning,
  'weight': FirstAidKit,
  'body-fat': FirstAidKit,
  'ecg': Heart,
  'steps': Heartbeat,
  'sleep-stages': Moon,
}

const BIOMETRIC_UNITS: Record<BiometricType, string> = {
  'heart-rate': 'bpm',
  'sleep': 'hours',
  'activity': 'steps',
  'hrv': 'ms',
  'temperature': '°F',
  'blood-oxygen': '%',
  'blood-pressure': 'mmHg',
  'glucose': 'mg/dL',
  'stress': 'score',
  'recovery': 'score',
  'respiration-rate': 'bpm',
  'vo2-max': 'ml/kg/min',
  'skin-temperature': '°F',
  'hydration': '%',
  'calories': 'kcal',
  'weight': 'lbs',
  'body-fat': '%',
  'ecg': 'ms',
  'steps': 'steps',
  'sleep-stages': 'hours',
}

const BIOMETRIC_LABELS: Record<BiometricType, string> = {
  'heart-rate': 'Heart Rate',
  'sleep': 'Sleep Duration',
  'activity': 'Daily Steps',
  'hrv': 'Heart Rate Variability',
  'temperature': 'Body Temperature',
  'blood-oxygen': 'Blood Oxygen',
  'blood-pressure': 'Blood Pressure',
  'glucose': 'Blood Glucose',
  'stress': 'Stress Level',
  'recovery': 'Recovery Score',
  'respiration-rate': 'Respiration Rate',
  'vo2-max': 'VO2 Max',
  'skin-temperature': 'Skin Temperature',
  'hydration': 'Hydration Level',
  'calories': 'Calories Burned',
  'weight': 'Body Weight',
  'body-fat': 'Body Fat %',
  'ecg': 'ECG',
  'steps': 'Steps',
  'sleep-stages': 'Sleep Stages',
}

export function BiometricsDashboard({ augmentations }: BiometricsDashboardProps) {
  const [readings, setReadings] = useKV<BiometricReading[]>('biometric-readings', [])
  const [devices, setDevices] = useKV<BiometricDevice[]>('biometric-devices', [
    {
      id: 'device-1',
      name: 'Neural Fitness Band Pro',
      type: 'smartwatch',
      manufacturer: 'Arasaka Biometrics',
      connected: true,
      lastSync: new Date().toISOString(),
      supportedMetrics: ['heart-rate', 'sleep', 'activity', 'hrv', 'blood-oxygen', 'stress', 'recovery'],
      batteryLevel: 87,
    }
  ])
  const [goals, setGoals] = useKV<BiometricGoal[]>('biometric-goals', [])
  const [alerts, setAlerts] = useKV<BiometricAlert[]>('biometric-alerts', [])
  const [showAddReadingDialog, setShowAddReadingDialog] = useState(false)
  const [showAddGoalDialog, setShowAddGoalDialog] = useState(false)
  const [showAddDeviceDialog, setShowAddDeviceDialog] = useState(false)
  const [showCorrelationsDialog, setShowCorrelationsDialog] = useState(false)
  const [selectedMetric, setSelectedMetric] = useState<BiometricType>('heart-rate')
  const [isSimulating, setIsSimulating] = useState(false)

  const [newReading, setNewReading] = useState({
    type: 'heart-rate' as BiometricType,
    value: '',
    notes: '',
  })

  const [newGoal, setNewGoal] = useState({
    type: 'heart-rate' as BiometricType,
    targetValue: '',
    timeframe: '30',
  })

  const [newDevice, setNewDevice] = useState({
    name: '',
    type: 'smartwatch' as BiometricDevice['type'],
    manufacturer: '',
  })

  const generateSimulatedReadings = () => {
    const now = new Date()
    const simulatedReadings: BiometricReading[] = []
    
    for (let i = 7; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      
      simulatedReadings.push(
        {
          id: `sim-hr-${i}`,
          type: 'heart-rate',
          value: 60 + Math.floor(Math.random() * 20),
          unit: 'bpm',
          timestamp: date.toISOString(),
          source: 'simulated',
          deviceName: 'Neural Fitness Band Pro',
          quality: 'good',
        },
        {
          id: `sim-sleep-${i}`,
          type: 'sleep',
          value: 6 + Math.random() * 2,
          unit: 'hours',
          timestamp: date.toISOString(),
          source: 'simulated',
          deviceName: 'Neural Fitness Band Pro',
          quality: 'good',
        },
        {
          id: `sim-activity-${i}`,
          type: 'activity',
          value: 5000 + Math.floor(Math.random() * 5000),
          unit: 'steps',
          timestamp: date.toISOString(),
          source: 'simulated',
          deviceName: 'Neural Fitness Band Pro',
          quality: 'good',
        },
        {
          id: `sim-hrv-${i}`,
          type: 'hrv',
          value: 40 + Math.floor(Math.random() * 30),
          unit: 'ms',
          timestamp: date.toISOString(),
          source: 'simulated',
          deviceName: 'Neural Fitness Band Pro',
          quality: 'good',
        }
      )
    }
    
    setReadings(current => [...(current || []), ...simulatedReadings])
    toast.success('Generated 7 days of simulated biometric data')
  }

  const handleAddReading = () => {
    if (!newReading.value) {
      toast.error('Please enter a value')
      return
    }

    const reading: BiometricReading = {
      id: Date.now().toString(),
      type: newReading.type,
      value: parseFloat(newReading.value),
      unit: BIOMETRIC_UNITS[newReading.type],
      timestamp: new Date().toISOString(),
      source: 'manual',
      notes: newReading.notes || undefined,
      quality: 'good',
    }

    setReadings(current => [...(current || []), reading])
    toast.success('Biometric reading added')
    setShowAddReadingDialog(false)
    setNewReading({ type: 'heart-rate', value: '', notes: '' })
  }

  const handleAddGoal = () => {
    if (!newGoal.targetValue) {
      toast.error('Please enter a target value')
      return
    }

    const currentReadings = (readings || []).filter(r => r.type === newGoal.type)
    const currentValue = currentReadings.length > 0 
      ? currentReadings[currentReadings.length - 1].value 
      : 0

    const goal: BiometricGoal = {
      id: Date.now().toString(),
      type: newGoal.type,
      targetValue: parseFloat(newGoal.targetValue),
      currentValue,
      unit: BIOMETRIC_UNITS[newGoal.type],
      timeframe: `${newGoal.timeframe} days`,
      progress: 0,
      status: 'on-track',
      createdAt: new Date().toISOString(),
    }

    setGoals(current => [...(current || []), goal])
    toast.success('Biometric goal created')
    setShowAddGoalDialog(false)
    setNewGoal({ type: 'heart-rate', targetValue: '', timeframe: '30' })
  }

  const handleAddDevice = () => {
    if (!newDevice.name || !newDevice.manufacturer) {
      toast.error('Please fill in all fields')
      return
    }

    const supportedMetrics: BiometricType[] = newDevice.type === 'manual-input' 
      ? ['heart-rate', 'sleep', 'activity', 'temperature', 'blood-pressure', 'glucose']
      : ['heart-rate', 'sleep', 'activity', 'hrv', 'blood-oxygen', 'stress', 'recovery']

    const device: BiometricDevice = {
      id: Date.now().toString(),
      name: newDevice.name,
      type: newDevice.type,
      manufacturer: newDevice.manufacturer,
      connected: true,
      lastSync: new Date().toISOString(),
      supportedMetrics,
      batteryLevel: newDevice.type === 'manual-input' ? undefined : 100,
    }

    setDevices(current => [...(current || []), device])
    toast.success('Device added successfully')
    setShowAddDeviceDialog(false)
    setNewDevice({ name: '', type: 'smartwatch', manufacturer: '' })
  }

  const calculateSummary = (type: BiometricType): BiometricSummary | null => {
    const typeReadings = (readings || []).filter(r => r.type === type)
    if (typeReadings.length === 0) return null

    const values = typeReadings.map(r => r.value)
    const current = values[values.length - 1]
    const average = values.reduce((a, b) => a + b, 0) / values.length
    const min = Math.min(...values)
    const max = Math.max(...values)

    let trend: 'up' | 'down' | 'stable' = 'stable'
    let changePercentage = 0

    if (values.length > 1) {
      const previous = values[values.length - 2]
      changePercentage = ((current - previous) / previous) * 100
      if (changePercentage > 2) trend = 'up'
      else if (changePercentage < -2) trend = 'down'
    }

    return {
      type,
      current,
      average,
      min,
      max,
      unit: BIOMETRIC_UNITS[type],
      trend,
      changePercentage,
      lastReading: typeReadings[typeReadings.length - 1].timestamp,
      readingsCount: typeReadings.length,
    }
  }

  const calculateCorrelations = async (): Promise<BiometricCorrelation[]> => {
    if (augmentations.length === 0 || !readings || readings.length === 0) {
      return []
    }

    const correlations: BiometricCorrelation[] = []
    const biometricTypes: BiometricType[] = ['heart-rate', 'sleep', 'hrv', 'recovery', 'stress']

    for (const aug of augmentations.filter(a => a.status === 'active')) {
      for (const bioType of biometricTypes) {
        const typeReadings = readings.filter(r => r.type === bioType)
        if (typeReadings.length < 3) continue

        const augStartDate = new Date(aug.startDate).getTime()
        const relevantReadings = typeReadings.filter(
          r => new Date(r.timestamp).getTime() >= augStartDate
        )

        if (relevantReadings.length < 2) continue

        const values = relevantReadings.map(r => r.value)
        const firstHalf = values.slice(0, Math.floor(values.length / 2))
        const secondHalf = values.slice(Math.floor(values.length / 2))
        
        const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length
        const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length
        
        const change = ((avgSecond - avgFirst) / avgFirst) * 100
        const correlationScore = Math.min(Math.abs(change) / 10, 1)

        let trend: 'improving' | 'declining' | 'stable' = 'stable'
        if (change > 5) trend = 'improving'
        else if (change < -5) trend = 'declining'

        const insights: Partial<Record<BiometricType, string>> = {
          'heart-rate': trend === 'improving' ? 'Resting heart rate improved, indicating better cardiovascular fitness' : 'Heart rate showing normal patterns',
          'sleep': trend === 'improving' ? 'Sleep quality has increased since starting augmentation' : 'Sleep patterns remain consistent',
          'hrv': trend === 'improving' ? 'Heart rate variability improved, suggesting better stress resilience' : 'HRV within normal range',
          'recovery': trend === 'improving' ? 'Recovery scores trending upward, augmentation may be enhancing adaptation' : 'Recovery scores stable',
          'stress': trend === 'declining' ? 'Stress levels have decreased, positive augmentation effect' : 'Stress levels unchanged',
        }

        correlations.push({
          biometricType: bioType,
          augmentationId: aug.id,
          augmentationName: aug.name,
          correlationScore,
          trend,
          insight: insights[bioType] || 'Data being analyzed for correlations',
          dataPoints: relevantReadings.length,
          lastUpdated: new Date().toISOString(),
        })
      }
    }

    return correlations.sort((a, b) => b.correlationScore - a.correlationScore)
  }

  const [correlations, setCorrelations] = useState<BiometricCorrelation[]>([])

  const loadCorrelations = async () => {
    const corrs = await calculateCorrelations()
    setCorrelations(corrs)
    setShowCorrelationsDialog(true)
  }

  const handleDeviceConnected = (device: BiometricDevice) => {
    setDevices(current => {
      const existing = (current || []).find(d => d.id === device.id)
      if (existing) {
        return (current || []).map(d => d.id === device.id ? device : d)
      }
      return [...(current || []), device]
    })
  }

  const handleReadingReceived = (reading: BiometricReading) => {
    setReadings(current => [...(current || []), reading])
  }

  const biometricTypes: BiometricType[] = [
    'heart-rate', 'sleep', 'activity', 'hrv', 
    'temperature', 'blood-oxygen', 'blood-pressure', 
    'glucose', 'stress', 'recovery', 'respiration-rate',
    'vo2-max', 'skin-temperature', 'hydration', 'calories',
    'weight', 'body-fat', 'ecg', 'steps', 'sleep-stages'
  ]

  const summaries = biometricTypes.map(type => calculateSummary(type)).filter(s => s !== null) as BiometricSummary[]

  const unacknowledgedAlerts = (alerts || []).filter(a => !a.acknowledged)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Biometric Integration</h2>
          <p className="text-muted-foreground">Track real-world health metrics and correlate with augmentations</p>
        </div>
        <div className="flex gap-2">
          {(readings || []).length === 0 && (
            <Button 
              onClick={generateSimulatedReadings} 
              variant="outline"
              className="border-accent/50 hover:bg-accent/10"
              disabled={isSimulating}
            >
              <Sparkle size={18} className="mr-2" />
              Generate Sample Data
            </Button>
          )}
          {augmentations.length > 0 && (readings || []).length > 0 && (
            <Button 
              onClick={loadCorrelations}
              variant="outline"
              className="border-primary/50 hover:bg-primary/10"
            >
              <LinkIcon size={18} className="mr-2" />
              View Correlations
            </Button>
          )}
          <Button 
            onClick={() => setShowAddDeviceDialog(true)}
            variant="outline"
            className="border-primary/50 hover:bg-primary/10"
          >
            <Plus size={18} weight="bold" className="mr-2" />
            Add Device
          </Button>
          <Button 
            onClick={() => setShowAddReadingDialog(true)}
            className="bg-accent hover:bg-accent/90 glow-accent"
          >
            <Plus size={18} weight="bold" className="mr-2" />
            Add Reading
          </Button>
        </div>
      </div>

      {unacknowledgedAlerts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 border border-destructive/50 bg-destructive/10 rounded-xl"
        >
          <div className="flex items-start gap-3">
            <FirstAidKit size={24} className="text-destructive mt-1" weight="fill" />
            <div className="flex-1">
              <h3 className="font-semibold text-destructive mb-2">Health Alerts</h3>
              <div className="space-y-2">
                {unacknowledgedAlerts.map(alert => (
                  <div key={alert.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-foreground">{alert.message}</p>
                      {alert.recommendedAction && (
                        <p className="text-xs text-muted-foreground mt-1">{alert.recommendedAction}</p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAlerts(current => 
                          (current || []).map(a => 
                            a.id === alert.id ? { ...a, acknowledged: true } : a
                          )
                        )
                      }}
                    >
                      Acknowledge
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {(devices || []).slice(0, 3).map(device => {
          const ConnectionIcon = device.connectionType === 'bluetooth' ? Bluetooth : 
                                device.connectionType === 'wifi' ? WifiHigh :
                                device.connectionType === 'usb' ? Usb : Lightning
          
          return (
            <motion.div
              key={device.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 border border-border bg-card rounded-xl hover:border-primary/50 transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-foreground">{device.name}</h3>
                  <p className="text-xs text-muted-foreground capitalize">{device.type.replace('-', ' ')}</p>
                </div>
                <Badge variant={device.connected ? 'default' : 'secondary'} className={device.connected ? 'bg-accent' : ''}>
                  {device.connected ? 'Connected' : 'Disconnected'}
                </Badge>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Manufacturer</span>
                  <span className="text-foreground">{device.manufacturer}</span>
                </div>
                {device.connectionType && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Connection</span>
                    <div className="flex items-center gap-1 text-foreground">
                      <ConnectionIcon size={12} weight="fill" />
                      <span className="capitalize text-xs">{device.connectionType}</span>
                    </div>
                  </div>
                )}
                {device.batteryLevel && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Battery</span>
                    <div className="flex items-center gap-2">
                      <Progress value={device.batteryLevel} className="w-16 h-2" />
                      <span className="text-foreground font-mono text-xs">{device.batteryLevel}%</span>
                    </div>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last Sync</span>
                  <span className="text-foreground">{new Date(device.lastSync).toLocaleTimeString()}</span>
                </div>
                <div className="pt-2">
                  <p className="text-xs text-muted-foreground mb-2">Supported Metrics:</p>
                  <div className="flex flex-wrap gap-1">
                    {device.supportedMetrics.slice(0, 4).map(metric => {
                      const Icon = BIOMETRIC_ICONS[metric]
                      return (
                        <div key={metric} className="p-1 rounded bg-primary/10 text-primary" title={BIOMETRIC_LABELS[metric]}>
                          <Icon size={14} weight="fill" />
                        </div>
                      )
                    })}
                    {device.supportedMetrics.length > 4 && (
                      <Badge variant="outline" className="text-xs">+{device.supportedMetrics.length - 4}</Badge>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )
        })}
        {(devices || []).length > 3 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-4 border border-dashed border-border bg-card/50 rounded-xl hover:border-primary/50 transition-all flex items-center justify-center"
          >
            <Button variant="ghost" onClick={() => setShowAddDeviceDialog(true)}>
              <Plus size={24} className="mr-2" weight="bold" />
              View All Devices
            </Button>
          </motion.div>
        )}
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="devices">
            <DeviceMobile size={16} className="mr-1" weight="duotone" />
            Devices
          </TabsTrigger>
          <TabsTrigger value="heart-rate">Heart Rate</TabsTrigger>
          <TabsTrigger value="ecg">ECG/EKG</TabsTrigger>
          <TabsTrigger value="spo2">Blood Oxygen</TabsTrigger>
          <TabsTrigger value="respiration">Respiration</TabsTrigger>
          <TabsTrigger value="stress">Stress & Cortisol</TabsTrigger>
          <TabsTrigger value="sleep">Sleep Quality</TabsTrigger>
          <TabsTrigger value="readings">Readings</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
        </TabsList>

        <TabsContent value="devices" className="space-y-4">
          <DeviceIntegration 
            onDeviceConnected={handleDeviceConnected}
            onReadingReceived={handleReadingReceived}
          />
        </TabsContent>

        <TabsContent value="heart-rate" className="space-y-4">
          <HeartRateMonitor />
        </TabsContent>

        <TabsContent value="ecg" className="space-y-4">
          <ECGMonitor />
        </TabsContent>

        <TabsContent value="spo2" className="space-y-4">
          <SpO2Monitor />
        </TabsContent>

        <TabsContent value="respiration" className="space-y-4">
          <RespiratoryRateMonitor />
        </TabsContent>

        <TabsContent value="stress" className="space-y-4">
          <StressLevelMonitor />
        </TabsContent>

        <TabsContent value="sleep" className="space-y-4">
          <SleepQualityTracker />
        </TabsContent>

        <TabsContent value="overview" className="space-y-4">
          {summaries.length === 0 ? (
            <Card className="border-border bg-card/30">
              <CardContent className="pt-6 text-center py-16">
                <Heartbeat size={64} className="mx-auto text-muted-foreground mb-4" weight="duotone" />
                <h3 className="text-xl font-semibold text-foreground mb-2">No Biometric Data Yet</h3>
                <p className="text-muted-foreground mb-6">Start tracking your health metrics to see insights</p>
                <div className="flex gap-2 justify-center">
                  <Button onClick={() => setShowAddReadingDialog(true)} className="bg-accent hover:bg-accent/90">
                    <Plus size={18} weight="bold" className="mr-2" />
                    Add First Reading
                  </Button>
                  <Button onClick={generateSimulatedReadings} variant="outline">
                    <Sparkle size={18} className="mr-2" />
                    Generate Sample Data
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {summaries.map(summary => {
                const Icon = BIOMETRIC_ICONS[summary.type]
                const TrendIcon = summary.trend === 'up' ? TrendUp : summary.trend === 'down' ? TrendDown : Minus
                
                return (
                  <motion.div
                    key={summary.type}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.02 }}
                    className="relative overflow-hidden"
                  >
                    <Card className="border-border bg-card hover:border-primary/50 transition-all cursor-pointer">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="p-2 rounded-lg bg-primary/10 text-primary">
                              <Icon size={24} weight="fill" />
                            </div>
                            <CardTitle className="text-base">{BIOMETRIC_LABELS[summary.type]}</CardTitle>
                          </div>
                          <Badge variant="outline" className={cn(
                            summary.trend === 'up' && 'border-accent text-accent',
                            summary.trend === 'down' && 'border-destructive text-destructive'
                          )}>
                            <TrendIcon size={12} className="mr-1" weight="bold" />
                            {summary.trend}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div>
                            <div className="text-3xl font-bold text-primary font-mono">
                              {summary.current.toFixed(summary.type === 'sleep' ? 1 : 0)}
                              <span className="text-base text-muted-foreground ml-1">{summary.unit}</span>
                            </div>
                            {Math.abs(summary.changePercentage) > 0.1 && (
                              <p className={cn(
                                "text-xs mt-1",
                                summary.changePercentage > 0 ? "text-accent" : "text-destructive"
                              )}>
                                {summary.changePercentage > 0 ? '+' : ''}{summary.changePercentage.toFixed(1)}% from last reading
                              </p>
                            )}
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <p className="text-muted-foreground">Avg</p>
                              <p className="font-semibold text-foreground font-mono">
                                {summary.average.toFixed(summary.type === 'sleep' ? 1 : 0)}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Min</p>
                              <p className="font-semibold text-foreground font-mono">
                                {summary.min.toFixed(summary.type === 'sleep' ? 1 : 0)}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Max</p>
                              <p className="font-semibold text-foreground font-mono">
                                {summary.max.toFixed(summary.type === 'sleep' ? 1 : 0)}
                              </p>
                            </div>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {summary.readingsCount} readings • Last: {new Date(summary.lastReading).toLocaleDateString()}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="readings" className="space-y-4">
          <Card className="border-border bg-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Readings</CardTitle>
                  <CardDescription>Your latest biometric measurements</CardDescription>
                </div>
                <Select value={selectedMetric} onValueChange={(value) => setSelectedMetric(value as BiometricType)}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="heart-rate">Heart Rate</SelectItem>
                    <SelectItem value="sleep">Sleep</SelectItem>
                    <SelectItem value="activity">Activity</SelectItem>
                    <SelectItem value="hrv">HRV</SelectItem>
                    <SelectItem value="temperature">Temperature</SelectItem>
                    <SelectItem value="blood-oxygen">Blood Oxygen</SelectItem>
                    <SelectItem value="blood-pressure">Blood Pressure</SelectItem>
                    <SelectItem value="glucose">Glucose</SelectItem>
                    <SelectItem value="stress">Stress</SelectItem>
                    <SelectItem value="recovery">Recovery</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(readings || [])
                  .filter(r => r.type === selectedMetric)
                  .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                  .slice(0, 10)
                  .map(reading => {
                    const Icon = BIOMETRIC_ICONS[reading.type]
                    return (
                      <div key={reading.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded bg-primary/10 text-primary">
                            <Icon size={18} weight="fill" />
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">
                              {reading.value.toFixed(reading.type === 'sleep' ? 1 : 0)} {reading.unit}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(reading.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline" className="text-xs mb-1 capitalize">
                            {reading.source}
                          </Badge>
                          {reading.deviceName && (
                            <p className="text-xs text-muted-foreground">{reading.deviceName}</p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                {(readings || []).filter(r => r.type === selectedMetric).length === 0 && (
                  <p className="text-center text-muted-foreground py-8">
                    No {BIOMETRIC_LABELS[selectedMetric]} readings yet
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="goals" className="space-y-4">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setShowAddGoalDialog(true)} className="bg-accent hover:bg-accent/90">
              <Plus size={18} weight="bold" className="mr-2" />
              Set Goal
            </Button>
          </div>

          {(goals || []).length === 0 ? (
            <Card className="border-border bg-card/30">
              <CardContent className="pt-6 text-center py-16">
                <Heartbeat size={64} className="mx-auto text-muted-foreground mb-4" weight="duotone" />
                <h3 className="text-xl font-semibold text-foreground mb-2">No Goals Set</h3>
                <p className="text-muted-foreground mb-6">Set biometric goals to track your progress</p>
                <Button onClick={() => setShowAddGoalDialog(true)} className="bg-accent hover:bg-accent/90">
                  <Plus size={18} weight="bold" className="mr-2" />
                  Set Your First Goal
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(goals || []).map(goal => {
                const Icon = BIOMETRIC_ICONS[goal.type]
                const progress = Math.min(((goal.currentValue / goal.targetValue) * 100), 100)
                
                return (
                  <Card key={goal.id} className="border-border bg-card">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-lg bg-primary/10 text-primary">
                            <Icon size={20} weight="fill" />
                          </div>
                          <CardTitle className="text-base">{BIOMETRIC_LABELS[goal.type]}</CardTitle>
                        </div>
                        <Badge variant={
                          goal.status === 'achieved' ? 'default' : 
                          goal.status === 'on-track' ? 'secondary' : 
                          'destructive'
                        }>
                          {goal.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Current</span>
                        <span className="font-semibold text-foreground font-mono">
                          {goal.currentValue.toFixed(goal.type === 'sleep' ? 1 : 0)} {goal.unit}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Target</span>
                        <span className="font-semibold text-primary font-mono">
                          {goal.targetValue.toFixed(goal.type === 'sleep' ? 1 : 0)} {goal.unit}
                        </span>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs text-muted-foreground mb-2">
                          <span>Progress</span>
                          <span>{progress.toFixed(0)}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Timeframe: {goal.timeframe}
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={showAddReadingDialog} onOpenChange={setShowAddReadingDialog}>
        <DialogContent className="bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle>Add Biometric Reading</DialogTitle>
            <DialogDescription>Manually log a health metric measurement</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Metric Type</Label>
              <Select value={newReading.type} onValueChange={(value) => setNewReading(prev => ({ ...prev, type: value as BiometricType }))}>
                <SelectTrigger className="bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {biometricTypes.map(type => (
                    <SelectItem key={type} value={type}>{BIOMETRIC_LABELS[type]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Value</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  step={newReading.type === 'sleep' ? '0.1' : '1'}
                  value={newReading.value}
                  onChange={(e) => setNewReading(prev => ({ ...prev, value: e.target.value }))}
                  placeholder="Enter value"
                  className="bg-background"
                />
                <div className="flex items-center px-3 border border-border rounded-lg bg-secondary/30">
                  <span className="text-sm text-muted-foreground">{BIOMETRIC_UNITS[newReading.type]}</span>
                </div>
              </div>
            </div>
            <div>
              <Label>Notes (Optional)</Label>
              <Textarea
                value={newReading.notes}
                onChange={(e) => setNewReading(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Any observations or context..."
                className="bg-background"
              />
            </div>
            <Button onClick={handleAddReading} className="w-full bg-accent hover:bg-accent/90">
              Add Reading
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddGoalDialog} onOpenChange={setShowAddGoalDialog}>
        <DialogContent className="bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle>Set Biometric Goal</DialogTitle>
            <DialogDescription>Define a target for your health metrics</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Metric Type</Label>
              <Select value={newGoal.type} onValueChange={(value) => setNewGoal(prev => ({ ...prev, type: value as BiometricType }))}>
                <SelectTrigger className="bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {biometricTypes.map(type => (
                    <SelectItem key={type} value={type}>{BIOMETRIC_LABELS[type]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Target Value</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  step={newGoal.type === 'sleep' ? '0.1' : '1'}
                  value={newGoal.targetValue}
                  onChange={(e) => setNewGoal(prev => ({ ...prev, targetValue: e.target.value }))}
                  placeholder="Enter target"
                  className="bg-background"
                />
                <div className="flex items-center px-3 border border-border rounded-lg bg-secondary/30">
                  <span className="text-sm text-muted-foreground">{BIOMETRIC_UNITS[newGoal.type]}</span>
                </div>
              </div>
            </div>
            <div>
              <Label>Timeframe (days)</Label>
              <Input
                type="number"
                value={newGoal.timeframe}
                onChange={(e) => setNewGoal(prev => ({ ...prev, timeframe: e.target.value }))}
                placeholder="30"
                className="bg-background"
              />
            </div>
            <Button onClick={handleAddGoal} className="w-full bg-accent hover:bg-accent/90">
              Create Goal
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddDeviceDialog} onOpenChange={setShowAddDeviceDialog}>
        <DialogContent className="bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle>Add Biometric Device</DialogTitle>
            <DialogDescription>Register a new device for tracking</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Device Name</Label>
              <Input
                value={newDevice.name}
                onChange={(e) => setNewDevice(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Apple Watch Series 9"
                className="bg-background"
              />
            </div>
            <div>
              <Label>Device Type</Label>
              <Select value={newDevice.type} onValueChange={(value) => setNewDevice(prev => ({ ...prev, type: value as BiometricDevice['type'] }))}>
                <SelectTrigger className="bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="smartwatch">Smartwatch</SelectItem>
                  <SelectItem value="fitness-tracker">Fitness Tracker</SelectItem>
                  <SelectItem value="smart-ring">Smart Ring</SelectItem>
                  <SelectItem value="medical-monitor">Medical Monitor</SelectItem>
                  <SelectItem value="manual-input">Manual Input</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Manufacturer</Label>
              <Input
                value={newDevice.manufacturer}
                onChange={(e) => setNewDevice(prev => ({ ...prev, manufacturer: e.target.value }))}
                placeholder="e.g., Apple, Garmin, Oura"
                className="bg-background"
              />
            </div>
            <Button onClick={handleAddDevice} className="w-full bg-accent hover:bg-accent/90">
              Add Device
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showCorrelationsDialog} onOpenChange={setShowCorrelationsDialog}>
        <DialogContent className="max-w-3xl bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LinkIcon size={24} className="text-primary" weight="duotone" />
              Augmentation-Biometric Correlations
            </DialogTitle>
            <DialogDescription>AI-powered analysis of how your augmentations affect your health metrics</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            {correlations.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Not enough data to calculate correlations yet. Keep tracking!</p>
              </div>
            ) : (
              correlations.map((corr, idx) => {
                const Icon = BIOMETRIC_ICONS[corr.biometricType]
                return (
                  <motion.div
                    key={`${corr.augmentationId}-${corr.biometricType}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="p-4 border border-border bg-secondary/20 rounded-lg"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        <Icon size={24} weight="fill" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold text-foreground">{BIOMETRIC_LABELS[corr.biometricType]}</h4>
                          <Badge variant={
                            corr.trend === 'improving' ? 'default' : 
                            corr.trend === 'declining' ? 'destructive' : 
                            'secondary'
                          } className={corr.trend === 'improving' ? 'bg-accent' : ''}>
                            {corr.trend}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          Correlated with: <span className="text-foreground font-semibold">{corr.augmentationName}</span>
                        </p>
                        <p className="text-sm text-foreground/80 mb-3">{corr.insight}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div>
                            <span className="font-semibold text-primary">{(corr.correlationScore * 100).toFixed(0)}%</span> correlation strength
                          </div>
                          <div>•</div>
                          <div>{corr.dataPoints} data points</div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
