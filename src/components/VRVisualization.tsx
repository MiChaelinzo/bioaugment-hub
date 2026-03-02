import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Augmentation } from '@/lib/types'
import { Eye, EyeSlash, CircleNotch, X, Info, Hand } from '@phosphor-icons/react'
import * as THREE from 'three'
import { toast } from 'sonner'
import { HandTrackingController, GestureType } from '@/components/HandTrackingController'

interface VRVisualizationProps {
  augmentations: Augmentation[]
  isOpen: boolean
  onClose: () => void
}

interface VRSession {
  session: XRSession | null
  isSupported: boolean
  isActive: boolean
}

interface GestureAction {
  gesture: GestureType
  description: string
  action: string
}

export function VRVisualization({ augmentations, isOpen, onClose }: VRVisualizationProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [vrSession, setVRSession] = useState<VRSession>({ session: null, isSupported: false, isActive: false })
  const [isChecking, setIsChecking] = useState(true)
  const [showInstructions, setShowInstructions] = useState(false)
  const [handTrackingActive, setHandTrackingActive] = useState(false)
  const [currentGesture, setCurrentGesture] = useState<GestureType>('none')
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const animationIdRef = useRef<number | null>(null)
  const augmentationMeshesRef = useRef<Map<string, THREE.Group>>(new Map())
  const handTrackingRef = useRef<HandTrackingController | null>(null)
  const xrReferenceSpaceRef = useRef<XRReferenceSpace | null>(null)
  const grabbedNodeRef = useRef<{ id: string; initialPosition: THREE.Vector3; offset: THREE.Vector3 } | null>(null)
  const twoHandScaleStartRef = useRef<number | null>(null)

  useEffect(() => {
    checkVRSupport()
    return () => {
      cleanupVR()
    }
  }, [])

  useEffect(() => {
    if (isOpen && !vrSession.isActive) {
      initializeScene()
    }
  }, [isOpen])

  useEffect(() => {
    if (vrSession.isActive) {
      updateAugmentationNodes()
    }
  }, [augmentations, vrSession.isActive])

  const checkVRSupport = async () => {
    setIsChecking(true)
    if ('xr' in navigator) {
      try {
        const supported = await (navigator as any).xr?.isSessionSupported('immersive-vr')
        setVRSession(prev => ({ ...prev, isSupported: supported || false }))
      } catch (error) {
        console.error('VR check error:', error)
        setVRSession(prev => ({ ...prev, isSupported: false }))
      }
    } else {
      setVRSession(prev => ({ ...prev, isSupported: false }))
    }
    setIsChecking(false)
  }

  const initializeScene = () => {
    if (!containerRef.current || !canvasRef.current) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0a15)

    const camera = new THREE.PerspectiveCamera(
      75,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    )
    camera.position.set(0, 1.6, 5)

    const renderer = new THREE.WebGLRenderer({ 
      canvas: canvasRef.current, 
      antialias: true,
      alpha: true 
    })
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight)
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.xr.enabled = true

    const ambientLight = new THREE.AmbientLight(0x404040, 1.5)
    scene.add(ambientLight)

    const pointLight1 = new THREE.PointLight(0x00d4ff, 2, 100)
    pointLight1.position.set(5, 5, 5)
    scene.add(pointLight1)

    const pointLight2 = new THREE.PointLight(0x00ff88, 1.5, 100)
    pointLight2.position.set(-5, 3, -5)
    scene.add(pointLight2)

    const pointLight3 = new THREE.PointLight(0x9d4edd, 1.5, 100)
    pointLight3.position.set(0, -3, 0)
    scene.add(pointLight3)

    const gridHelper = new THREE.GridHelper(20, 20, 0x00d4ff, 0x1a1a2e)
    gridHelper.position.y = -2
    scene.add(gridHelper)

    rendererRef.current = renderer
    sceneRef.current = scene
    cameraRef.current = camera

    createAugmentationNodes()
    animate()
  }

  const createAugmentationNodes = () => {
    if (!sceneRef.current) return

    augmentationMeshesRef.current.forEach(mesh => {
      sceneRef.current?.remove(mesh)
    })
    augmentationMeshesRef.current.clear()

    const radius = 4
    const angleStep = (Math.PI * 2) / augmentations.length

    augmentations.forEach((aug, index) => {
      const angle = angleStep * index
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const y = (aug.effectiveness / 100) * 2 - 1

      const group = new THREE.Group()

      const geometry = new THREE.IcosahedronGeometry(0.3, 1)
      const color = getAugmentationColor(aug.type)
      const material = new THREE.MeshPhongMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.3,
        shininess: 100,
        transparent: true,
        opacity: 0.9
      })
      const mesh = new THREE.Mesh(geometry, material)
      group.add(mesh)

      const glowGeometry = new THREE.IcosahedronGeometry(0.35, 1)
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.2
      })
      const glow = new THREE.Mesh(glowGeometry, glowMaterial)
      group.add(glow)

      const particleCount = 20
      const particleGeometry = new THREE.BufferGeometry()
      const particlePositions = new Float32Array(particleCount * 3)
      
      for (let i = 0; i < particleCount; i++) {
        particlePositions[i * 3] = (Math.random() - 0.5) * 0.5
        particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 0.5
        particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 0.5
      }
      
      particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3))
      const particleMaterial = new THREE.PointsMaterial({
        color: color,
        size: 0.05,
        transparent: true,
        opacity: 0.6
      })
      const particles = new THREE.Points(particleGeometry, particleMaterial)
      group.add(particles)

      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')
      if (context) {
        canvas.width = 512
        canvas.height = 256
        context.fillStyle = 'rgba(0, 0, 0, 0.8)'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.fillStyle = '#ffffff'
        context.font = 'bold 32px Space Grotesk, sans-serif'
        context.textAlign = 'center'
        context.fillText(aug.name, canvas.width / 2, 80)
        context.font = '24px Space Grotesk, sans-serif'
        context.fillStyle = '#aaaaaa'
        context.fillText(aug.type.toUpperCase(), canvas.width / 2, 120)
        context.font = 'bold 48px JetBrains Mono, monospace'
        context.fillStyle = colorToHex(color)
        context.fillText(`${aug.effectiveness}%`, canvas.width / 2, 180)
      }
      
      const texture = new THREE.CanvasTexture(canvas)
      const labelMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true })
      const label = new THREE.Sprite(labelMaterial)
      label.position.set(0, 0.8, 0)
      label.scale.set(2, 1, 1)
      group.add(label)

      group.position.set(x, y, z)
      group.userData = { augmentation: aug, angle: angle }

      if (sceneRef.current) {
        sceneRef.current.add(group)
      }
      augmentationMeshesRef.current.set(aug.id, group)
    })

    augmentations.forEach((aug1, i) => {
      augmentations.forEach((aug2, j) => {
        if (i < j) {
          const mesh1 = augmentationMeshesRef.current.get(aug1.id)
          const mesh2 = augmentationMeshesRef.current.get(aug2.id)
          if (mesh1 && mesh2 && sceneRef.current) {
            const points = []
            points.push(mesh1.position)
            points.push(mesh2.position)
            const lineGeometry = new THREE.BufferGeometry().setFromPoints(points)
            const lineMaterial = new THREE.LineBasicMaterial({
              color: 0x4444ff,
              transparent: true,
              opacity: 0.2
            })
            const line = new THREE.Line(lineGeometry, lineMaterial)
            sceneRef.current.add(line)
          }
        }
      })
    })
  }

  const updateAugmentationNodes = () => {
    createAugmentationNodes()
  }

  const getAugmentationColor = (type: string): number => {
    const colors: Record<string, number> = {
      cognitive: 0x00d4ff,
      physical: 0xff4444,
      sensory: 0xffaa00,
      genetic: 0x9d4edd,
      bionic: 0x00ff88,
      pharmaceutical: 0x44ffff,
      cybernetic: 0xff00ff,
      neural: 0x00ffff,
      combat: 0xff0000,
      stealth: 0x666666,
      social: 0xff88ff
    }
    return colors[type] || 0xffffff
  }

  const colorToHex = (num: number): string => {
    return '#' + num.toString(16).padStart(6, '0')
  }

  const animate = () => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return

    animationIdRef.current = requestAnimationFrame(animate)

    const time = Date.now() * 0.001

    augmentationMeshesRef.current.forEach((group, id) => {
      if (id === selectedNodeId) {
        group.children[0].rotation.y += 0.05
        group.children.forEach((child, index) => {
          if (index === 1) {
            child.scale.setScalar(1.3 + Math.sin(time * 4) * 0.2)
          }
        })
      } else {
        group.rotation.y += 0.01
        group.children.forEach((child, index) => {
          if (index === 1) {
            child.scale.setScalar(1 + Math.sin(time * 2) * 0.1)
          }
        })
      }

      const userData = group.userData as { angle: number }
      const baseAngle = userData.angle || 0
      const radius = 4
      const x = Math.cos(baseAngle + time * 0.2) * radius
      const z = Math.sin(baseAngle + time * 0.2) * radius
      
      if (!grabbedNodeRef.current || grabbedNodeRef.current.id !== id) {
        group.position.x = x
        group.position.z = z
      }
    })

    if (!vrSession.isActive) {
      cameraRef.current.position.x = Math.sin(time * 0.1) * 8
      cameraRef.current.position.z = Math.cos(time * 0.1) * 8
      cameraRef.current.lookAt(0, 0, 0)
    }

    rendererRef.current.render(sceneRef.current, cameraRef.current)
  }

  const setupHandTracking = async (session: XRSession) => {
    if (!sceneRef.current || !rendererRef.current) return

    try {
      const referenceSpace = await session.requestReferenceSpace('local')
      xrReferenceSpaceRef.current = referenceSpace

      const handController = new HandTrackingController(sceneRef.current, rendererRef.current)
      const initialized = await handController.initialize(session)

      if (initialized) {
        handTrackingRef.current = handController
        setHandTrackingActive(true)

        handController.onGestureDetected((gesture) => {
          setCurrentGesture(gesture)
          handleGesture(gesture)
        })

        handController.onPinchStart((hand, position) => {
          handlePinchStart(hand, position)
        })

        handController.onPinchMove((hand, position) => {
          handlePinchMove(hand, position)
        })

        handController.onPinchEnd((hand) => {
          handlePinchEnd(hand)
        })

        toast.success('Hand tracking activated! Use gestures to interact')
      }
    } catch (error) {
      console.error('Hand tracking setup failed:', error)
      toast.info('VR active without hand tracking')
    }
  }

  const handleGesture = (gesture: GestureType) => {
    switch (gesture) {
      case 'thumbs-up':
        toast.success('Thumbs up detected!')
        break
      case 'palm-push':
        toast.info('Palm push - resetting view')
        resetCameraPosition()
        break
      case 'pointing':
        break
      default:
        break
    }
  }

  const handlePinchStart = (hand: 'left' | 'right', position: THREE.Vector3) => {
    const closestNode = findClosestNode(position)
    if (closestNode && closestNode.distance < 0.5) {
      grabbedNodeRef.current = {
        id: closestNode.id,
        initialPosition: closestNode.group.position.clone(),
        offset: closestNode.group.position.clone().sub(position)
      }
      setSelectedNodeId(closestNode.id)
      toast.info(`Grabbed: ${closestNode.augmentation.name}`)
    }
  }

  const handlePinchMove = (hand: 'left' | 'right', position: THREE.Vector3) => {
    if (grabbedNodeRef.current) {
      const group = augmentationMeshesRef.current.get(grabbedNodeRef.current.id)
      if (group) {
        const newPosition = position.clone().add(grabbedNodeRef.current.offset)
        group.position.copy(newPosition)
      }
    }
  }

  const handlePinchEnd = (hand: 'left' | 'right') => {
    if (grabbedNodeRef.current) {
      toast.success(`Released: ${grabbedNodeRef.current.id}`)
      grabbedNodeRef.current = null
    }
  }

  const findClosestNode = (position: THREE.Vector3): { id: string; group: THREE.Group; distance: number; augmentation: Augmentation } | null => {
    let closest: { id: string; group: THREE.Group; distance: number; augmentation: Augmentation } | null = null
    let minDistance = Infinity

    augmentationMeshesRef.current.forEach((group, id) => {
      const distance = group.position.distanceTo(position)
      if (distance < minDistance) {
        minDistance = distance
        const aug = augmentations.find(a => a.id === id)
        if (aug) {
          closest = { id, group, distance, augmentation: aug }
        }
      }
    })

    return closest
  }

  const resetCameraPosition = () => {
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 1.6, 5)
      cameraRef.current.lookAt(0, 0, 0)
    }
  }

  const startVRSession = async () => {
    if (!vrSession.isSupported || !rendererRef.current) {
      toast.error('VR not supported on this device')
      return
    }

    try {
      const session = await (navigator as any).xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']
      })

      await rendererRef.current.xr.setSession(session)
      
      session.addEventListener('end', () => {
        setVRSession(prev => ({ ...prev, session: null, isActive: false }))
        setHandTrackingActive(false)
        setCurrentGesture('none')
        if (handTrackingRef.current) {
          handTrackingRef.current.dispose()
          handTrackingRef.current = null
        }
        toast.info('VR session ended')
      })

      await setupHandTracking(session)
      
      const xrLoop = () => {
        if (handTrackingRef.current && xrReferenceSpaceRef.current) {
          session.requestAnimationFrame((_time: DOMHighResTimeStamp, frame?: XRFrame) => {
            if (frame && xrReferenceSpaceRef.current) {
              handTrackingRef.current?.update(frame, xrReferenceSpaceRef.current)
            }
            xrLoop()
          })
        }
      }
      xrLoop()

      setVRSession({ session, isSupported: true, isActive: true })
      toast.success('VR session started - use hand gestures to interact!')
    } catch (error) {
      console.error('Failed to start VR session:', error)
      toast.error('Failed to start VR session. Please check your headset.')
    }
  }

  const endVRSession = async () => {
    if (vrSession.session) {
      await vrSession.session.end()
    }
  }

  const cleanupVR = () => {
    if (animationIdRef.current) {
      cancelAnimationFrame(animationIdRef.current)
    }
    if (vrSession.session) {
      vrSession.session.end()
    }
    if (rendererRef.current) {
      rendererRef.current.dispose()
    }
  }

  const handleClose = () => {
    if (vrSession.isActive) {
      endVRSession()
    }
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl h-[85vh] bg-card border-primary/30 p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-3xl font-bold text-gradient">VR Augmentation Visualization</DialogTitle>
              <DialogDescription className="mt-2">
                Immersive 3D visualization of your enhancement network
              </DialogDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="rounded-full hover:bg-destructive/20"
            >
              <X size={20} />
            </Button>
          </div>

          <div className="flex flex-wrap gap-3 mt-4">
            {isChecking ? (
              <Button disabled className="bg-muted">
                <CircleNotch size={18} className="mr-2 animate-spin" />
                Checking VR support...
              </Button>
            ) : vrSession.isSupported ? (
              <>
                {!vrSession.isActive ? (
                  <Button
                    onClick={startVRSession}
                    className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
                  >
                    <Eye size={18} weight="bold" className="mr-2" />
                    Enter VR Mode
                  </Button>
                ) : (
                  <Button
                    onClick={endVRSession}
                    variant="destructive"
                    className="glow-effect"
                  >
                    <EyeSlash size={18} weight="bold" className="mr-2" />
                    Exit VR Mode
                  </Button>
                )}
              </>
            ) : (
              <Alert className="border-destructive/30 bg-destructive/10">
                <AlertDescription className="text-destructive-foreground">
                  VR headset not detected. Connect a WebXR-compatible device to use VR mode.
                </AlertDescription>
              </Alert>
            )}

            <Button
              variant="outline"
              onClick={() => setShowInstructions(!showInstructions)}
              className="border-primary/30 hover:bg-primary/10"
            >
              <Info size={18} className="mr-2" />
              {showInstructions ? 'Hide' : 'Show'} Instructions
            </Button>

            {vrSession.isActive && (
              <Badge className="bg-accent text-accent-foreground animate-pulse">
                VR SESSION ACTIVE
              </Badge>
            )}

            {handTrackingActive && (
              <Badge className="bg-primary text-primary-foreground border-primary/50">
                <Hand size={16} weight="fill" className="mr-1" />
                HAND TRACKING
              </Badge>
            )}

            {currentGesture !== 'none' && (
              <Badge variant="outline" className="border-accent text-accent animate-pulse">
                {currentGesture.toUpperCase().replace(/-/g, ' ')}
              </Badge>
            )}

            {selectedNodeId && (
              <Badge variant="outline" className="border-primary/50 text-primary">
                Selected: {augmentations.find(a => a.id === selectedNodeId)?.name || 'Unknown'}
              </Badge>
            )}

            <Badge variant="outline" className="border-primary/50 text-primary">
              {augmentations.length} augmentations
            </Badge>
          </div>

          {showInstructions && (
            <Card className="mt-4 p-4 bg-secondary/30 border-primary/20">
              <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                <Info size={18} className="text-primary" />
                VR Controls & Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground mb-2">
                    <strong className="text-foreground">Desktop Mode:</strong>
                  </p>
                  <ul className="text-muted-foreground space-y-1 ml-4">
                    <li>• Camera auto-rotates around augmentations</li>
                    <li>• Each node represents an augmentation</li>
                    <li>• Node height = effectiveness level</li>
                    <li>• Color = augmentation type</li>
                  </ul>
                </div>
                <div>
                  <p className="text-muted-foreground mb-2">
                    <strong className="text-foreground">VR Mode:</strong>
                  </p>
                  <ul className="text-muted-foreground space-y-1 ml-4">
                    <li>• Look around naturally with your headset</li>
                    <li>• Walk to move closer to nodes</li>
                    <li>• Nodes orbit around you</li>
                    <li>• Labels show augmentation details</li>
                  </ul>
                </div>
                <div>
                  <p className="text-muted-foreground mb-2">
                    <strong className="text-foreground flex items-center gap-1">
                      <Hand size={14} weight="fill" className="text-accent" />
                      Hand Gestures:
                    </strong>
                  </p>
                  <ul className="text-muted-foreground space-y-1 ml-4">
                    <li>• <strong className="text-accent">Pinch & Drag:</strong> Grab and move nodes</li>
                    <li>• <strong className="text-accent">Two-Hand Scale:</strong> Pinch with both hands</li>
                    <li>• <strong className="text-accent">Point:</strong> Select augmentations</li>
                    <li>• <strong className="text-accent">Palm Push:</strong> Reset camera view</li>
                    <li>• <strong className="text-accent">Thumbs Up:</strong> Confirm action</li>
                  </ul>
                </div>
                <div>
                  <p className="text-muted-foreground mb-2">
                    <strong className="text-foreground">Supported Devices:</strong>
                  </p>
                  <ul className="text-muted-foreground space-y-1 ml-4">
                    <li>• Meta Quest 2/3/Pro (with hand tracking)</li>
                    <li>• HTC Vive</li>
                    <li>• Valve Index</li>
                    <li>• Any WebXR-compatible headset</li>
                  </ul>
                </div>
                <div>
                  <p className="text-muted-foreground mb-2">
                    <strong className="text-foreground">Visual Guide:</strong>
                  </p>
                  <ul className="text-muted-foreground space-y-1 ml-4">
                    <li>• Glowing spheres = active augmentations</li>
                    <li>• Particles = neural activity</li>
                    <li>• Connecting lines = relationships</li>
                    <li>• Grid = reference plane</li>
                    <li>• Hand cursors = tracked hands</li>
                  </ul>
                </div>
                <div>
                  <p className="text-muted-foreground mb-2">
                    <strong className="text-foreground">Interaction Tips:</strong>
                  </p>
                  <ul className="text-muted-foreground space-y-1 ml-4">
                    <li>• Selected nodes glow brighter</li>
                    <li>• Get close to nodes for details</li>
                    <li>• Hand tracking works controller-free</li>
                    <li>• Natural hand movements only</li>
                  </ul>
                </div>
              </div>
            </Card>
          )}
        </DialogHeader>

        <div ref={containerRef} className="relative w-full flex-1 bg-gradient-to-br from-background via-secondary/20 to-background">
          <canvas ref={canvasRef} className="w-full h-full" />
          
          {augmentations.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Card className="p-8 bg-card/90 backdrop-blur-xl border-primary/30 text-center max-w-md">
                <Eye size={64} className="mx-auto text-primary mb-4" weight="duotone" />
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  No Augmentations to Visualize
                </h3>
                <p className="text-muted-foreground">
                  Add some augmentations to see them in immersive 3D
                </p>
              </Card>
            </div>
          )}

          {!vrSession.isActive && augmentations.length > 0 && (
            <div className="absolute bottom-4 left-4 right-4 pointer-events-none">
              <Card className="p-4 bg-card/80 backdrop-blur-xl border-primary/30">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="text-muted-foreground mb-1">Total Nodes</div>
                    <div className="text-lg font-bold text-primary font-mono">{augmentations.length}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-1">Avg Effectiveness</div>
                    <div className="text-lg font-bold text-accent font-mono">
                      {augmentations.length > 0
                        ? Math.round(augmentations.reduce((sum, a) => sum + a.effectiveness, 0) / augmentations.length)
                        : 0}%
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-1">Active</div>
                    <div className="text-lg font-bold text-foreground font-mono">
                      {augmentations.filter(a => a.status === 'active').length}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-1">Mode</div>
                    <div className="text-lg font-bold text-foreground">
                      {vrSession.isActive ? 'VR' : '3D'}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
