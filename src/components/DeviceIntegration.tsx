import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Bluetooth, 
  Usb, 
  WifiHigh, 
  CheckCircle, 
  XCircle, 
  Warning, 
  Lightning, 
  Plus, 
  ArrowsClockwise,
  DeviceMobile,
  Watch,
  HeartStraight,
  FirstAidKit,
  Pulse,
  CaretRight
} from '@phosphor-icons/react'
import { BiometricDevice, BiometricReading, BiometricType } from '@/lib/types'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface DeviceIntegrationProps {
  onDeviceConnected?: (device: BiometricDevice) => void
  onReadingReceived?: (reading: BiometricReading) => void
}

type DeviceBrand = 'apple' | 'fitbit' | 'garmin' | 'oura' | 'whoop' | 'polar' | 'samsung' | 'withings' | 'biostrap' | 'continuous-glucose' | 'blood-pressure' | 'smart-scale' | 'custom'

interface DeviceTemplate {
  brand: DeviceBrand
  name: string
  type: BiometricDevice['type']
  manufacturer: string
  supportedMetrics: BiometricType[]
  connectionTypes: ('bluetooth' | 'wifi' | 'usb' | 'api')[]
  icon: any
  color: string
}

const DEVICE_TEMPLATES: DeviceTemplate[] = [
  {
    brand: 'apple',
    name: 'Apple Watch',
    type: 'smartwatch',
    manufacturer: 'Apple',
    supportedMetrics: ['heart-rate', 'sleep', 'activity', 'hrv', 'blood-oxygen', 'stress', 'recovery', 'temperature'],
    connectionTypes: ['bluetooth', 'api'],
    icon: Watch,
    color: 'oklch(0.35 0 0)'
  },
  {
    brand: 'fitbit',
    name: 'Fitbit Device',
    type: 'fitness-tracker',
    manufacturer: 'Fitbit (Google)',
    supportedMetrics: ['heart-rate', 'sleep', 'activity', 'hrv', 'blood-oxygen', 'stress'],
    connectionTypes: ['bluetooth', 'api'],
    icon: Watch,
    color: 'oklch(0.60 0.15 180)'
  },
  {
    brand: 'garmin',
    name: 'Garmin Watch',
    type: 'smartwatch',
    manufacturer: 'Garmin',
    supportedMetrics: ['heart-rate', 'sleep', 'activity', 'hrv', 'blood-oxygen', 'stress', 'recovery', 'temperature'],
    connectionTypes: ['bluetooth', 'api'],
    icon: Watch,
    color: 'oklch(0.45 0.15 220)'
  },
  {
    brand: 'oura',
    name: 'Oura Ring',
    type: 'smart-ring',
    manufacturer: 'Oura',
    supportedMetrics: ['heart-rate', 'sleep', 'hrv', 'temperature', 'recovery', 'activity'],
    connectionTypes: ['bluetooth', 'api'],
    icon: HeartStraight,
    color: 'oklch(0.85 0.05 80)'
  },
  {
    brand: 'whoop',
    name: 'WHOOP Strap',
    type: 'fitness-tracker',
    manufacturer: 'WHOOP',
    supportedMetrics: ['heart-rate', 'sleep', 'hrv', 'recovery', 'stress', 'activity'],
    connectionTypes: ['bluetooth', 'api'],
    icon: Pulse,
    color: 'oklch(0.30 0 0)'
  },
  {
    brand: 'polar',
    name: 'Polar Device',
    type: 'fitness-tracker',
    manufacturer: 'Polar',
    supportedMetrics: ['heart-rate', 'sleep', 'activity', 'hrv', 'recovery'],
    connectionTypes: ['bluetooth', 'api'],
    icon: Watch,
    color: 'oklch(0.60 0.20 20)'
  },
  {
    brand: 'samsung',
    name: 'Samsung Galaxy Watch',
    type: 'smartwatch',
    manufacturer: 'Samsung',
    supportedMetrics: ['heart-rate', 'sleep', 'activity', 'hrv', 'blood-oxygen', 'stress', 'blood-pressure'],
    connectionTypes: ['bluetooth', 'api'],
    icon: Watch,
    color: 'oklch(0.45 0.15 250)'
  },
  {
    brand: 'withings',
    name: 'Withings Device',
    type: 'smart-scale',
    manufacturer: 'Withings',
    supportedMetrics: ['heart-rate', 'sleep', 'blood-pressure', 'temperature'],
    connectionTypes: ['wifi', 'api'],
    icon: FirstAidKit,
    color: 'oklch(0.40 0.10 200)'
  },
  {
    brand: 'biostrap',
    name: 'Biostrap Monitor',
    type: 'fitness-tracker',
    manufacturer: 'Biostrap',
    supportedMetrics: ['heart-rate', 'sleep', 'hrv', 'blood-oxygen', 'recovery', 'activity'],
    connectionTypes: ['bluetooth', 'api'],
    icon: Pulse,
    color: 'oklch(0.65 0.18 285)'
  },
  {
    brand: 'continuous-glucose',
    name: 'CGM Sensor',
    type: 'medical-monitor',
    manufacturer: 'Various',
    supportedMetrics: ['glucose'],
    connectionTypes: ['bluetooth', 'api'],
    icon: FirstAidKit,
    color: 'oklch(0.70 0.15 50)'
  },
  {
    brand: 'blood-pressure',
    name: 'Blood Pressure Monitor',
    type: 'medical-monitor',
    manufacturer: 'Various',
    supportedMetrics: ['blood-pressure', 'heart-rate'],
    connectionTypes: ['bluetooth', 'usb'],
    icon: FirstAidKit,
    color: 'oklch(0.55 0.20 25)'
  },
  {
    brand: 'smart-scale',
    name: 'Smart Scale',
    type: 'smart-scale',
    manufacturer: 'Various',
    supportedMetrics: ['temperature'],
    connectionTypes: ['wifi', 'bluetooth'],
    icon: DeviceMobile,
    color: 'oklch(0.60 0.10 280)'
  },
]

export function DeviceIntegration({ onDeviceConnected, onReadingReceived }: DeviceIntegrationProps) {
  const [devices, setDevices] = useKV<BiometricDevice[]>('biometric-devices', [])
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<DeviceTemplate | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [discoveredDevices, setDiscoveredDevices] = useState<any[]>([])
  const [connectionMethod, setConnectionMethod] = useState<'bluetooth' | 'wifi' | 'usb' | 'api'>('bluetooth')
  const [customDeviceName, setCustomDeviceName] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [autoSync, setAutoSync] = useKV<boolean>('device-auto-sync', true)
  const [syncInterval, setSyncInterval] = useKV<number>('device-sync-interval', 15)

  const handleScanDevices = async () => {
    setIsScanning(true)
    toast.info('Scanning for nearby devices...')
    
    setTimeout(() => {
      const mockDevices = [
        { id: 'mock-1', name: 'Apple Watch Series 9', rssi: -45, type: 'bluetooth' },
        { id: 'mock-2', name: 'Garmin Fenix 7', rssi: -60, type: 'bluetooth' },
        { id: 'mock-3', name: 'Oura Ring Gen 3', rssi: -55, type: 'bluetooth' },
      ]
      setDiscoveredDevices(mockDevices)
      setIsScanning(false)
      toast.success(`Found ${mockDevices.length} devices`)
    }, 2000)
  }

  const handleConnectDevice = async (template: DeviceTemplate, deviceId?: string) => {
    toast.info(`Connecting to ${template.name}...`)
    
    setTimeout(() => {
      const newDevice: BiometricDevice = {
        id: Date.now().toString(),
        name: customDeviceName || template.name,
        type: template.type,
        manufacturer: template.manufacturer,
        connected: true,
        lastSync: new Date().toISOString(),
        supportedMetrics: template.supportedMetrics,
        batteryLevel: Math.floor(Math.random() * 30) + 70,
        connectionType: connectionMethod,
        apiKey: connectionMethod === 'api' ? apiKey : undefined,
      }
      
      setDevices(current => [...(current || []), newDevice])
      toast.success(`${template.name} connected successfully!`)
      onDeviceConnected?.(newDevice)
      setShowAddDialog(false)
      setSelectedTemplate(null)
      setCustomDeviceName('')
      setApiKey('')
    }, 1500)
  }

  const handleDisconnectDevice = (deviceId: string) => {
    setDevices(current => 
      (current || []).map(d => 
        d.id === deviceId ? { ...d, connected: false } : d
      )
    )
    toast.info('Device disconnected')
  }

  const handleReconnectDevice = (deviceId: string) => {
    toast.info('Reconnecting device...')
    setTimeout(() => {
      setDevices(current => 
        (current || []).map(d => 
          d.id === deviceId ? { ...d, connected: true, lastSync: new Date().toISOString() } : d
        )
      )
      toast.success('Device reconnected')
    }, 1000)
  }

  const handleSyncDevice = async (deviceId: string) => {
    const device = (devices || []).find(d => d.id === deviceId)
    if (!device) return

    toast.info(`Syncing ${device.name}...`)
    
    setTimeout(() => {
      const mockReadings: BiometricReading[] = []
      
      device.supportedMetrics.forEach(metric => {
        let value = 0
        let unit = ''
        
        switch(metric) {
          case 'heart-rate':
            value = 60 + Math.floor(Math.random() * 20)
            unit = 'bpm'
            break
          case 'sleep':
            value = 6 + Math.random() * 2
            unit = 'hours'
            break
          case 'activity':
            value = 5000 + Math.floor(Math.random() * 5000)
            unit = 'steps'
            break
          case 'hrv':
            value = 40 + Math.floor(Math.random() * 30)
            unit = 'ms'
            break
          case 'blood-oxygen':
            value = 95 + Math.floor(Math.random() * 5)
            unit = '%'
            break
          case 'temperature':
            value = 97 + Math.random() * 2
            unit = '°F'
            break
          case 'blood-pressure':
            value = 120
            unit = 'mmHg'
            break
          case 'glucose':
            value = 90 + Math.floor(Math.random() * 20)
            unit = 'mg/dL'
            break
          case 'stress':
            value = 30 + Math.floor(Math.random() * 40)
            unit = 'score'
            break
          case 'recovery':
            value = 60 + Math.floor(Math.random() * 40)
            unit = 'score'
            break
        }
        
        const reading: BiometricReading = {
          id: `${Date.now()}-${metric}`,
          type: metric,
          value,
          unit,
          timestamp: new Date().toISOString(),
          source: 'device',
          deviceName: device.name,
          quality: 'good',
        }
        
        mockReadings.push(reading)
        onReadingReceived?.(reading)
      })
      
      setDevices(current => 
        (current || []).map(d => 
          d.id === deviceId ? { ...d, lastSync: new Date().toISOString() } : d
        )
      )
      
      toast.success(`Synced ${mockReadings.length} readings from ${device.name}`)
    }, 2000)
  }

  const handleRemoveDevice = (deviceId: string) => {
    setDevices(current => (current || []).filter(d => d.id !== deviceId))
    toast.success('Device removed')
  }

  const getConnectionIcon = (type: 'bluetooth' | 'wifi' | 'usb' | 'api') => {
    switch(type) {
      case 'bluetooth': return Bluetooth
      case 'wifi': return WifiHigh
      case 'usb': return Usb
      case 'api': return Lightning
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Device Integration</h2>
          <p className="text-muted-foreground">Connect real biometric devices to track your health data</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={handleScanDevices}
            variant="outline"
            className="border-primary/50 hover:bg-primary/10"
            disabled={isScanning}
          >
            <ArrowsClockwise size={18} className={cn("mr-2", isScanning && "animate-spin")} weight="bold" />
            {isScanning ? 'Scanning...' : 'Scan Devices'}
          </Button>
          <Button 
            onClick={() => setShowAddDialog(true)}
            className="bg-accent hover:bg-accent/90 glow-accent"
          >
            <Plus size={18} weight="bold" className="mr-2" />
            Add Device
          </Button>
        </div>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Auto-Sync Settings</CardTitle>
              <CardDescription>Configure automatic data synchronization</CardDescription>
            </div>
            <Switch checked={autoSync} onCheckedChange={setAutoSync} />
          </div>
        </CardHeader>
        {autoSync && (
          <CardContent>
            <div className="space-y-2">
              <Label>Sync Interval (minutes)</Label>
              <Select value={(syncInterval || 15).toString()} onValueChange={(v) => setSyncInterval(parseInt(v))}>
                <SelectTrigger className="bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">Every 5 minutes</SelectItem>
                  <SelectItem value="15">Every 15 minutes</SelectItem>
                  <SelectItem value="30">Every 30 minutes</SelectItem>
                  <SelectItem value="60">Every hour</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        )}
      </Card>

      {(devices || []).length === 0 ? (
        <Card className="border-border bg-card/30">
          <CardContent className="pt-6 text-center py-16">
            <DeviceMobile size={64} className="mx-auto text-muted-foreground mb-4" weight="duotone" />
            <h3 className="text-xl font-semibold text-foreground mb-2">No Devices Connected</h3>
            <p className="text-muted-foreground mb-6">Connect your first biometric device to start syncing data</p>
            <Button onClick={() => setShowAddDialog(true)} className="bg-accent hover:bg-accent/90">
              <Plus size={18} weight="bold" className="mr-2" />
              Connect First Device
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(devices || []).map(device => {
            const template = DEVICE_TEMPLATES.find(t => t.manufacturer === device.manufacturer)
            const Icon = template?.icon || DeviceMobile
            const ConnectionIcon = device.connectionType ? getConnectionIcon(device.connectionType) : Bluetooth
            
            return (
              <motion.div
                key={device.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <Card className={cn(
                  "border-border bg-card hover:border-primary/50 transition-all",
                  !device.connected && "opacity-60"
                )}>
                  <CardHeader>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                          <Icon size={24} weight="duotone" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">{device.name}</h3>
                          <p className="text-xs text-muted-foreground capitalize">{device.type.replace('-', ' ')}</p>
                        </div>
                      </div>
                      <Badge variant={device.connected ? 'default' : 'secondary'} className={device.connected ? 'bg-accent' : ''}>
                        {device.connected ? (
                          <><CheckCircle size={12} className="mr-1" weight="fill" /> Connected</>
                        ) : (
                          <><XCircle size={12} className="mr-1" weight="fill" /> Offline</>
                        )}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Manufacturer</span>
                      <span className="text-foreground">{device.manufacturer}</span>
                    </div>
                    
                    {device.connectionType && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Connection</span>
                        <div className="flex items-center gap-1 text-foreground">
                          <ConnectionIcon size={14} weight="fill" />
                          <span className="capitalize">{device.connectionType}</span>
                        </div>
                      </div>
                    )}
                    
                    {device.batteryLevel !== undefined && (
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Battery</span>
                        <div className="flex items-center gap-2">
                          <Progress value={device.batteryLevel} className="w-16 h-2" />
                          <span className="text-foreground font-mono text-xs w-10">{device.batteryLevel}%</span>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Last Sync</span>
                      <span className="text-foreground">{new Date(device.lastSync).toLocaleTimeString()}</span>
                    </div>
                    
                    <div className="pt-2">
                      <p className="text-xs text-muted-foreground mb-2">Tracking ({device.supportedMetrics.length}):</p>
                      <div className="flex flex-wrap gap-1">
                        {device.supportedMetrics.slice(0, 3).map(metric => (
                          <Badge key={metric} variant="outline" className="text-xs">
                            {metric.replace('-', ' ')}
                          </Badge>
                        ))}
                        {device.supportedMetrics.length > 3 && (
                          <Badge variant="outline" className="text-xs">+{device.supportedMetrics.length - 3}</Badge>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2 pt-2">
                      {device.connected ? (
                        <>
                          <Button 
                            size="sm" 
                            onClick={() => handleSyncDevice(device.id)}
                            className="flex-1 bg-primary/10 hover:bg-primary/20 text-primary"
                          >
                            <ArrowsClockwise size={14} className="mr-1" weight="bold" />
                            Sync Now
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleDisconnectDevice(device.id)}
                            className="flex-1"
                          >
                            Disconnect
                          </Button>
                        </>
                      ) : (
                        <Button 
                          size="sm" 
                          onClick={() => handleReconnectDevice(device.id)}
                          className="flex-1"
                        >
                          <Lightning size={14} className="mr-1" weight="fill" />
                          Reconnect
                        </Button>
                      )}
                    </div>
                    
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => handleRemoveDevice(device.id)}
                      className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      Remove Device
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-4xl bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle className="text-2xl">Connect Biometric Device</DialogTitle>
            <DialogDescription>Choose your device and connection method</DialogDescription>
          </DialogHeader>
          
          <Tabs defaultValue="popular" className="space-y-4">
            <TabsList className="bg-secondary">
              <TabsTrigger value="popular">Popular Devices</TabsTrigger>
              <TabsTrigger value="medical">Medical Monitors</TabsTrigger>
              <TabsTrigger value="discovered">Discovered ({discoveredDevices.length})</TabsTrigger>
            </TabsList>
            
            <TabsContent value="popular" className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto pr-2">
                {DEVICE_TEMPLATES.filter(t => ['apple', 'fitbit', 'garmin', 'oura', 'whoop', 'samsung'].includes(t.brand)).map(template => {
                  const Icon = template.icon
                  return (
                    <motion.button
                      key={template.brand}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedTemplate(template)}
                      className={cn(
                        "p-4 border rounded-xl text-left transition-all",
                        selectedTemplate?.brand === template.brand
                          ? "border-primary bg-primary/10"
                          : "border-border bg-card hover:border-primary/50"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${template.color}20`, color: template.color }}>
                          <Icon size={20} weight="duotone" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground text-sm truncate">{template.name}</p>
                          <p className="text-xs text-muted-foreground">{template.manufacturer}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {template.connectionTypes.map(type => {
                          const ConnIcon = getConnectionIcon(type)
                          return (
                            <div key={type} className="p-1 rounded bg-secondary/50" title={type}>
                              <ConnIcon size={10} weight="fill" />
                            </div>
                          )
                        })}
                      </div>
                    </motion.button>
                  )
                })}
              </div>
            </TabsContent>
            
            <TabsContent value="medical" className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto pr-2">
                {DEVICE_TEMPLATES.filter(t => ['continuous-glucose', 'blood-pressure', 'withings', 'smart-scale'].includes(t.brand)).map(template => {
                  const Icon = template.icon
                  return (
                    <motion.button
                      key={template.brand}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedTemplate(template)}
                      className={cn(
                        "p-4 border rounded-xl text-left transition-all",
                        selectedTemplate?.brand === template.brand
                          ? "border-primary bg-primary/10"
                          : "border-border bg-card hover:border-primary/50"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${template.color}20`, color: template.color }}>
                          <Icon size={20} weight="duotone" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground text-sm truncate">{template.name}</p>
                          <p className="text-xs text-muted-foreground">{template.manufacturer}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {template.supportedMetrics.slice(0, 2).map(metric => (
                          <Badge key={metric} variant="outline" className="text-xs h-5">
                            {metric}
                          </Badge>
                        ))}
                      </div>
                    </motion.button>
                  )
                })}
              </div>
            </TabsContent>
            
            <TabsContent value="discovered" className="space-y-4">
              {discoveredDevices.length === 0 ? (
                <div className="text-center py-12">
                  <Bluetooth size={48} className="mx-auto text-muted-foreground mb-3" weight="duotone" />
                  <p className="text-muted-foreground mb-4">No devices discovered</p>
                  <Button onClick={handleScanDevices} disabled={isScanning}>
                    <ArrowsClockwise size={16} className={cn("mr-2", isScanning && "animate-spin")} />
                    {isScanning ? 'Scanning...' : 'Scan for Devices'}
                  </Button>
                </div>
              ) : (
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                  {discoveredDevices.map((device, idx) => (
                    <motion.div
                      key={device.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="p-3 border border-border bg-card rounded-lg flex items-center justify-between hover:border-primary/50 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <Bluetooth size={24} className="text-primary" weight="fill" />
                        <div>
                          <p className="font-semibold text-foreground">{device.name}</p>
                          <p className="text-xs text-muted-foreground">Signal: {device.rssi} dBm</p>
                        </div>
                      </div>
                      <Button size="sm" onClick={() => {
                        const template = DEVICE_TEMPLATES.find(t => device.name.toLowerCase().includes(t.brand))
                        if (template) {
                          handleConnectDevice(template, device.id)
                        }
                      }}>
                        Connect
                      </Button>
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
          
          {selectedTemplate && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 pt-4 border-t border-border"
            >
              <div>
                <Label>Connection Method</Label>
                <Select value={connectionMethod} onValueChange={(v: any) => setConnectionMethod(v)}>
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedTemplate.connectionTypes.map(type => {
                      const Icon = getConnectionIcon(type)
                      return (
                        <SelectItem key={type} value={type}>
                          <div className="flex items-center gap-2">
                            <Icon size={14} weight="fill" />
                            <span className="capitalize">{type}</span>
                          </div>
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Device Name (Optional)</Label>
                <Input
                  value={customDeviceName}
                  onChange={(e) => setCustomDeviceName(e.target.value)}
                  placeholder={selectedTemplate.name}
                  className="bg-background"
                />
              </div>
              
              {connectionMethod === 'api' && (
                <div>
                  <Label>API Key</Label>
                  <Input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your device API key"
                    className="bg-background"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    You can find this in your {selectedTemplate.manufacturer} account settings
                  </p>
                </div>
              )}
              
              <Button 
                onClick={() => handleConnectDevice(selectedTemplate)}
                className="w-full bg-accent hover:bg-accent/90"
                disabled={connectionMethod === 'api' && !apiKey}
              >
                <Lightning size={16} className="mr-2" weight="fill" />
                Connect {selectedTemplate.name}
              </Button>
            </motion.div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
