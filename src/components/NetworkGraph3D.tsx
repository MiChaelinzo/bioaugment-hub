import { useEffect, useRef, useState, useCallback } from 'react'
import * as THREE from 'three'
import { Augmentation, CompatibilityIssue } from '@/lib/types'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Cube, ArrowsOut, Plus, Minus, ArrowsClockwise, ArrowCounterClockwise } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'

interface Node3D {
  id: string
  name: string
  type: string
  conflicts: number
  effectiveness: number
  position: THREE.Vector3
  velocity: THREE.Vector3
  mesh?: THREE.Mesh
  sprite?: THREE.Sprite
}

interface Link3D {
  source: string
  target: string
  severity: 'critical' | 'warning' | 'info'
  type: string
  line?: THREE.Line
}

interface NetworkGraph3DProps {
  augmentations: Augmentation[]
  conflictMap: Map<string, CompatibilityIssue[]>
  onNodeClick?: (augId: string) => void
}

export function NetworkGraph3D({ augmentations, conflictMap, onNodeClick }: NetworkGraph3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const nodesRef = useRef<Node3D[]>([])
  const linksRef = useRef<Link3D[]>([])
  const raycasterRef = useRef<THREE.Raycaster | null>(null)
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2(0, 0))
  const animationFrameRef = useRef<number | undefined>(undefined)
  
  const [selectedNode, setSelectedNode] = useState<Node3D | null>(null)
  const [filterType, setFilterType] = useState<'all' | 'critical' | 'warning' | 'info'>('all')
  const [isRotating, setIsRotating] = useState(true)
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 })

  const getTypeColor = (type: string): THREE.Color => {
    const colors: Record<string, number> = {
      combat: 0xff4444,
      cybernetic: 0x44ccff,
      neural: 0xaa44ff,
      sensory: 0x44ffaa,
      physical: 0x44aaff,
      stealth: 0x6644cc,
      social: 0xff44aa,
      genetic: 0x44ff88,
      pharmaceutical: 0x8844ff,
      bionic: 0x4488ff,
      cognitive: 0x88ff44
    }
    return new THREE.Color(colors[type] || 0x44ccff)
  }

  const getSeverityColor = (severity: 'critical' | 'warning' | 'info'): THREE.Color => {
    switch (severity) {
      case 'critical':
        return new THREE.Color(0xff4444)
      case 'warning':
        return new THREE.Color(0xffaa44)
      case 'info':
        return new THREE.Color(0x44ccff)
    }
  }

  const createTextSprite = (text: string, color: THREE.Color): THREE.Sprite => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) {
      const defaultMaterial = new THREE.SpriteMaterial()
      return new THREE.Sprite(defaultMaterial)
    }

    canvas.width = 512
    canvas.height = 128
    
    context.fillStyle = 'transparent'
    context.fillRect(0, 0, canvas.width, canvas.height)
    
    context.font = 'Bold 48px Space Grotesk, sans-serif'
    context.fillStyle = `rgb(${color.r * 255}, ${color.g * 255}, ${color.b * 255})`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text.length > 18 ? text.substring(0, 16) + '...' : text, canvas.width / 2, canvas.height / 2)
    
    const texture = new THREE.CanvasTexture(canvas)
    const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true })
    const sprite = new THREE.Sprite(spriteMaterial)
    sprite.scale.set(8, 2, 1)
    
    return sprite
  }

  const initScene = useCallback(() => {
    if (!containerRef.current) return

    const width = containerRef.current.clientWidth
    const height = containerRef.current.clientHeight
    setDimensions({ width, height })

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0a12)
    scene.fog = new THREE.Fog(0x0a0a12, 50, 200)
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000)
    camera.position.set(0, 0, 50)
    camera.lookAt(0, 0, 0)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(window.devicePixelRatio)
    containerRef.current.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
    scene.add(ambientLight)

    const directionalLight1 = new THREE.DirectionalLight(0x44ccff, 0.8)
    directionalLight1.position.set(10, 10, 10)
    scene.add(directionalLight1)

    const directionalLight2 = new THREE.DirectionalLight(0xff44aa, 0.5)
    directionalLight2.position.set(-10, -10, -10)
    scene.add(directionalLight2)

    const pointLight = new THREE.PointLight(0x44ffaa, 1, 100)
    pointLight.position.set(0, 0, 20)
    scene.add(pointLight)

    const gridHelper = new THREE.GridHelper(100, 20, 0x44ccff, 0x222244)
    gridHelper.rotation.x = Math.PI / 2
    gridHelper.position.z = -30
    gridHelper.material.opacity = 0.15
    gridHelper.material.transparent = true
    scene.add(gridHelper)

    const particleGeometry = new THREE.BufferGeometry()
    const particleCount = 500
    const positions = new Float32Array(particleCount * 3)
    
    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 150
      positions[i + 1] = (Math.random() - 0.5) * 150
      positions[i + 2] = (Math.random() - 0.5) * 150
    }
    
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const particleMaterial = new THREE.PointsMaterial({
      color: 0x44ccff,
      size: 0.3,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending
    })
    const particles = new THREE.Points(particleGeometry, particleMaterial)
    scene.add(particles)

    raycasterRef.current = new THREE.Raycaster()
  }, [])

  const buildGraph = useCallback(() => {
    if (!sceneRef.current) return

    const scene = sceneRef.current
    nodesRef.current.forEach(node => {
      if (node.mesh) scene.remove(node.mesh)
      if (node.sprite) scene.remove(node.sprite)
    })
    linksRef.current.forEach(link => {
      if (link.line) scene.remove(link.line)
    })

    const activeAugs = augmentations.filter(aug => aug.status === 'active' || aug.status === 'monitoring')
    if (activeAugs.length === 0) return

    const nodes: Node3D[] = activeAugs.map((aug, i) => {
      const angle = (i / activeAugs.length) * Math.PI * 2
      const radius = 20 + (activeAugs.length * 0.5)
      const x = Math.cos(angle) * radius
      const y = Math.sin(angle) * radius
      const z = (Math.random() - 0.5) * 10
      
      return {
        id: aug.id,
        name: aug.name,
        type: aug.type,
        conflicts: (conflictMap.get(aug.id) || []).length,
        effectiveness: aug.effectiveness,
        position: new THREE.Vector3(x, y, z),
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02
        )
      }
    })

    nodes.forEach(node => {
      const size = 1 + (node.effectiveness / 50)
      const geometry = new THREE.SphereGeometry(size, 32, 32)
      const color = getTypeColor(node.type)
      
      const material = new THREE.MeshPhongMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.3,
        shininess: 100,
        transparent: true,
        opacity: 0.9
      })
      
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.copy(node.position)
      mesh.userData = { nodeId: node.id }
      scene.add(mesh)
      node.mesh = mesh

      if (node.conflicts > 0) {
        const ringGeometry = new THREE.RingGeometry(size + 0.3, size + 0.6, 32)
        const ringMaterial = new THREE.MeshBasicMaterial({
          color: 0xff4444,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.7
        })
        const ring = new THREE.Mesh(ringGeometry, ringMaterial)
        ring.position.copy(node.position)
        scene.add(ring)
        mesh.userData.ring = ring
      }

      const sprite = createTextSprite(node.name, new THREE.Color(0xffffff))
      sprite.position.copy(node.position)
      sprite.position.y += size + 2
      scene.add(sprite)
      node.sprite = sprite
    })

    const links: Link3D[] = []
    const processedPairs = new Set<string>()

    activeAugs.forEach(aug => {
      const conflicts = conflictMap.get(aug.id) || []
      conflicts.forEach(conflict => {
        if (conflict.conflictingAugmentationId === 'system') {
          return
        }
        
        const pairKey = [aug.id, conflict.conflictingAugmentationId].sort().join('-')
        
        if (!processedPairs.has(pairKey)) {
          processedPairs.add(pairKey)
          
          if (filterType === 'all' || conflict.severity === filterType) {
            links.push({
              source: aug.id,
              target: conflict.conflictingAugmentationId,
              severity: conflict.severity,
              type: conflict.issueType
            })
          }
        }
      })
    })

    links.forEach(link => {
      const sourceNode = nodes.find(n => n.id === link.source)
      const targetNode = nodes.find(n => n.id === link.target)
      
      if (sourceNode && targetNode) {
        const points = [sourceNode.position, targetNode.position]
        const geometry = new THREE.BufferGeometry().setFromPoints(points)
        const color = getSeverityColor(link.severity)
        
        const material = new THREE.LineBasicMaterial({
          color: color,
          transparent: true,
          opacity: link.severity === 'critical' ? 0.8 : link.severity === 'warning' ? 0.6 : 0.4,
          linewidth: link.severity === 'critical' ? 3 : 2
        })
        
        const line = new THREE.Line(geometry, material)
        scene.add(line)
        link.line = line
      }
    })

    nodesRef.current = nodes
    linksRef.current = links
  }, [augmentations, conflictMap, filterType])

  const updatePhysics = useCallback(() => {
    const nodes = nodesRef.current
    const links = linksRef.current

    nodes.forEach(node => {
      const centerForce = node.position.clone().multiplyScalar(-0.001)
      node.velocity.add(centerForce)
    })

    links.forEach(link => {
      const sourceNode = nodes.find(n => n.id === link.source)
      const targetNode = nodes.find(n => n.id === link.target)
      
      if (sourceNode && targetNode) {
        const diff = targetNode.position.clone().sub(sourceNode.position)
        const distance = diff.length()
        const targetDistance = link.severity === 'critical' ? 8 : link.severity === 'warning' ? 12 : 15
        
        if (distance > 0.1) {
          const force = diff.normalize().multiplyScalar((distance - targetDistance) * 0.001)
          sourceNode.velocity.add(force)
          targetNode.velocity.sub(force)
        }
      }
    })

    nodes.forEach((nodeA, i) => {
      nodes.slice(i + 1).forEach(nodeB => {
        const diff = nodeB.position.clone().sub(nodeA.position)
        const distance = diff.length()
        const minDistance = 5
        
        if (distance < minDistance && distance > 0.1) {
          const force = diff.normalize().multiplyScalar((minDistance - distance) * 0.01)
          nodeA.velocity.sub(force)
          nodeB.velocity.add(force)
        }
      })
    })

    nodes.forEach(node => {
      node.velocity.multiplyScalar(0.95)
      node.position.add(node.velocity)
      
      if (node.mesh) {
        node.mesh.position.copy(node.position)
        if (node.mesh.userData.ring) {
          node.mesh.userData.ring.position.copy(node.position)
          node.mesh.userData.ring.lookAt(cameraRef.current!.position)
        }
      }
      if (node.sprite) {
        node.sprite.position.copy(node.position)
        node.sprite.position.y += 1.5
      }
    })

    links.forEach(link => {
      const sourceNode = nodes.find(n => n.id === link.source)
      const targetNode = nodes.find(n => n.id === link.target)
      
      if (sourceNode && targetNode && link.line) {
        const positions = link.line.geometry.attributes.position
        positions.setXYZ(0, sourceNode.position.x, sourceNode.position.y, sourceNode.position.z)
        positions.setXYZ(1, targetNode.position.x, targetNode.position.y, targetNode.position.z)
        positions.needsUpdate = true
      }
    })
  }, [])

  const animate = useCallback(() => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return

    updatePhysics()

    if (isRotating && cameraRef.current) {
      const radius = 50
      const speed = 0.001
      const angle = Date.now() * speed
      cameraRef.current.position.x = Math.cos(angle) * radius
      cameraRef.current.position.z = Math.sin(angle) * radius
      cameraRef.current.lookAt(0, 0, 0)
    }

    nodesRef.current.forEach(node => {
      if (node.mesh) {
        node.mesh.rotation.y += 0.01
        node.mesh.rotation.x += 0.005
      }
    })

    rendererRef.current.render(sceneRef.current, cameraRef.current)
    animationFrameRef.current = requestAnimationFrame(animate)
  }, [isRotating, updatePhysics])

  const handleMouseClick = useCallback((event: MouseEvent) => {
    if (!containerRef.current || !cameraRef.current || !sceneRef.current || !raycasterRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current)
    
    const meshes = nodesRef.current.map(n => n.mesh).filter(Boolean) as THREE.Mesh[]
    const intersects = raycasterRef.current.intersectObjects(meshes)

    if (intersects.length > 0) {
      const nodeId = intersects[0].object.userData.nodeId
      const node = nodesRef.current.find(n => n.id === nodeId)
      if (node) {
        setSelectedNode(node)
        if (onNodeClick) onNodeClick(node.id)
      }
    } else {
      setSelectedNode(null)
    }
  }, [onNodeClick])

  const handleMouseMove = useCallback((event: MouseEvent) => {
    if (!containerRef.current || !cameraRef.current || !sceneRef.current || !raycasterRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current)
    
    const meshes = nodesRef.current.map(n => n.mesh).filter(Boolean) as THREE.Mesh[]
    const intersects = raycasterRef.current.intersectObjects(meshes)

    meshes.forEach(mesh => {
      if (mesh.material instanceof THREE.MeshPhongMaterial) {
        mesh.material.emissiveIntensity = 0.3
        mesh.scale.set(1, 1, 1)
      }
    })

    if (intersects.length > 0) {
      const mesh = intersects[0].object as THREE.Mesh
      if (mesh.material instanceof THREE.MeshPhongMaterial) {
        mesh.material.emissiveIntensity = 0.6
        mesh.scale.set(1.2, 1.2, 1.2)
      }
      containerRef.current.style.cursor = 'pointer'
    } else {
      containerRef.current.style.cursor = 'default'
    }
  }, [])

  const handleZoomIn = () => {
    if (cameraRef.current) {
      cameraRef.current.position.multiplyScalar(0.8)
    }
  }

  const handleZoomOut = () => {
    if (cameraRef.current) {
      cameraRef.current.position.multiplyScalar(1.25)
    }
  }

  const handleReset = () => {
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 0, 50)
      cameraRef.current.lookAt(0, 0, 0)
    }
    buildGraph()
  }

  useEffect(() => {
    initScene()
    
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return
      
      const width = containerRef.current.clientWidth
      const height = containerRef.current.clientHeight
      setDimensions({ width, height })
      
      cameraRef.current.aspect = width / height
      cameraRef.current.updateProjectionMatrix()
      rendererRef.current.setSize(width, height)
    }

    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      if (rendererRef.current && containerRef.current) {
        containerRef.current.removeChild(rendererRef.current.domElement)
        rendererRef.current.dispose()
      }
    }
  }, [initScene])

  useEffect(() => {
    if (sceneRef.current) {
      buildGraph()
    }
  }, [buildGraph])

  useEffect(() => {
    if (rendererRef.current) {
      animate()
    }
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [animate])

  useEffect(() => {
    const container = containerRef.current
    if (container) {
      container.addEventListener('click', handleMouseClick)
      container.addEventListener('mousemove', handleMouseMove)
      return () => {
        container.removeEventListener('click', handleMouseClick)
        container.removeEventListener('mousemove', handleMouseMove)
      }
    }
  }, [handleMouseClick, handleMouseMove])

  const activeAugs = augmentations.filter(aug => aug.status === 'active' || aug.status === 'monitoring')

  if (activeAugs.length === 0) {
    return (
      <Card className="p-12 text-center border-primary/30 bg-card/50">
        <Cube size={64} className="mx-auto mb-4 text-muted-foreground" weight="duotone" />
        <h3 className="text-xl font-semibold text-foreground mb-2">No Active Augmentations</h3>
        <p className="text-muted-foreground max-w-md mx-auto">
          Add active augmentations to visualize their 3D network relationships and conflicts.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Select value={filterType} onValueChange={(v) => setFilterType(v as typeof filterType)}>
            <SelectTrigger className="w-[180px] bg-card border-primary/30">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Conflicts</SelectItem>
              <SelectItem value="critical">Critical Only</SelectItem>
              <SelectItem value="warning">Warnings Only</SelectItem>
              <SelectItem value="info">Info Only</SelectItem>
            </SelectContent>
          </Select>
          <Badge 
            variant="outline" 
            className={`text-xs font-mono cursor-pointer transition-colors ${isRotating ? 'bg-primary/20 border-primary' : ''}`}
            onClick={() => setIsRotating(!isRotating)}
          >
            {isRotating ? '⟳ Auto-Rotate' : '⦾ Static'}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleZoomIn}
            variant="outline"
            size="sm"
            className="border-primary/30 hover:bg-primary/10"
          >
            <Plus size={16} weight="bold" />
          </Button>
          <Button
            onClick={handleZoomOut}
            variant="outline"
            size="sm"
            className="border-primary/30 hover:bg-primary/10"
          >
            <Minus size={16} weight="bold" />
          </Button>
          <Button
            onClick={handleReset}
            variant="outline"
            size="sm"
            className="border-primary/30 hover:bg-primary/10"
          >
            <ArrowsClockwise size={16} weight="bold" />
          </Button>
          <Button
            onClick={() => setIsRotating(!isRotating)}
            variant="outline"
            size="sm"
            className="border-primary/30 hover:bg-primary/10"
          >
            <ArrowCounterClockwise size={16} weight="bold" />
          </Button>
        </div>
      </div>

      <Card className="relative overflow-hidden border-primary/30 bg-card/30 backdrop-blur-sm">
        <div 
          ref={containerRef} 
          className="relative w-full"
          style={{ height: '600px' }}
        />

        <AnimatePresence>
          {selectedNode && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute bottom-4 left-4 right-4 max-w-md mx-auto"
            >
              <Card className="p-4 bg-card/95 backdrop-blur-md border-primary/40 glow-effect">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold text-foreground mb-1">{selectedNode.name}</h4>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Badge variant="outline" className="capitalize text-xs">
                        {selectedNode.type}
                      </Badge>
                      <span className="font-mono">{selectedNode.effectiveness}% effective</span>
                    </div>
                    {selectedNode.conflicts > 0 && (
                      <div className="mt-2 text-xs text-destructive font-medium">
                        ⚠ {selectedNode.conflicts} conflict{selectedNode.conflicts !== 1 ? 's' : ''} detected
                      </div>
                    )}
                  </div>
                  <Button
                    onClick={() => setSelectedNode(null)}
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                  >
                    ✕
                  </Button>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="absolute top-4 left-4 space-y-2">
          <Card className="p-3 bg-card/80 backdrop-blur-sm border-border">
            <div className="text-xs font-semibold text-foreground mb-2 flex items-center gap-2">
              <Cube size={16} weight="duotone" />
              3D View
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[oklch(0.60_0.22_25)]" />
                <span className="text-muted-foreground">Critical</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[oklch(0.80_0.20_60)]" />
                <span className="text-muted-foreground">Warning</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[oklch(0.75_0.15_195)]" />
                <span className="text-muted-foreground">Info</span>
              </div>
            </div>
          </Card>

          <Card className="p-3 bg-card/80 backdrop-blur-sm border-border">
            <div className="text-xs text-muted-foreground">
              <div className="font-semibold text-foreground mb-1">Controls</div>
              <div>• Click node for details</div>
              <div>• Toggle auto-rotate</div>
              <div>• Zoom in/out with buttons</div>
            </div>
          </Card>
        </div>
      </Card>
    </div>
  )
}
