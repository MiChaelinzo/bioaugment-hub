import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Augmentation, CompatibilityIssue } from '@/lib/types'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowsOut, Minus, Plus, ArrowsClockwise } from '@phosphor-icons/react'
import { motion } from 'framer-motion'

interface NetworkNode extends d3.SimulationNodeDatum {
  id: string
  name: string
  type: string
  conflicts: number
  effectiv: number
  x?: number
  y?: number
  fx?: number | null
  fy?: number | null
}

interface NetworkLink extends d3.SimulationLinkDatum<NetworkNode> {
  source: string | NetworkNode
  target: string | NetworkNode
  severity: 'critical' | 'warning' | 'info'
  type: string
}

interface NetworkGraphProps {
  augmentations: Augmentation[]
  conflictMap: Map<string, CompatibilityIssue[]>
  onNodeClick?: (augId: string) => void
}

export function NetworkGraph({ augmentations, conflictMap, onNodeClick }: NetworkGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 })
  const [zoom, setZoom] = useState(1)
  const [filterType, setFilterType] = useState<'all' | 'critical' | 'warning' | 'info'>('all')
  const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(null)
  const simulationRef = useRef<d3.Simulation<NetworkNode, NetworkLink> | null>(null)

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        setDimensions({
          width: rect.width,
          height: Math.max(600, rect.height)
        })
      }
    }

    updateDimensions()
    window.addEventListener('resize', updateDimensions)
    return () => window.removeEventListener('resize', updateDimensions)
  }, [])

  useEffect(() => {
    if (!svgRef.current || augmentations.length === 0) return

    const activeAugs = augmentations.filter(aug => aug.status === 'active' || aug.status === 'monitoring')
    if (activeAugs.length === 0) return

    const nodes: NetworkNode[] = activeAugs.map(aug => ({
      id: aug.id,
      name: aug.name,
      type: aug.type,
      conflicts: (conflictMap.get(aug.id) || []).length,
      effectiv: aug.effectiveness
    }))

    const links: NetworkLink[] = []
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

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const g = svg.append('g')

    const zoomBehavior = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        g.attr('transform', event.transform.toString())
        setZoom(event.transform.k)
      })

    svg.call(zoomBehavior)

    if (simulationRef.current) {
      simulationRef.current.stop()
    }

    const simulation = d3.forceSimulation<NetworkNode>(nodes)
      .force('link', d3.forceLink<NetworkNode, NetworkLink>(links)
        .id((d: NetworkNode) => d.id)
        .distance((d: NetworkLink) => {
          if (d.severity === 'critical') return 120
          if (d.severity === 'warning') return 150
          return 180
        })
        .strength(0.5)
      )
      .force('charge', d3.forceManyBody<NetworkNode>().strength(-400))
      .force('center', d3.forceCenter(dimensions.width / 2, dimensions.height / 2))
      .force('collision', d3.forceCollide<NetworkNode>().radius(50))

    simulationRef.current = simulation

    const getTypeColor = (type: string) => {
      const colors: Record<string, string> = {
        combat: 'oklch(0.60 0.22 25)',
        cybernetic: 'oklch(0.75 0.15 195)',
        neural: 'oklch(0.65 0.18 285)',
        sensory: 'oklch(0.80 0.20 150)',
        physical: 'oklch(0.70 0.18 120)',
        stealth: 'oklch(0.45 0.15 265)',
        social: 'oklch(0.75 0.12 340)',
        genetic: 'oklch(0.68 0.20 160)',
        pharmaceutical: 'oklch(0.72 0.16 250)',
        bionic: 'oklch(0.65 0.19 210)',
        cognitive: 'oklch(0.70 0.17 280)'
      }
      return colors[type] || 'oklch(0.75 0.15 195)'
    }

    const getLinkColor = (severity: 'critical' | 'warning' | 'info') => {
      switch (severity) {
        case 'critical':
          return 'oklch(0.60 0.22 25)'
        case 'warning':
          return 'oklch(0.80 0.20 60)'
        case 'info':
          return 'oklch(0.75 0.15 195)'
      }
    }

    const defs = svg.append('defs')

    const glow = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%')

    glow.append('feGaussianBlur')
      .attr('stdDeviation', '3')
      .attr('result', 'coloredBlur')

    const feMerge = glow.append('feMerge')
    feMerge.append('feMergeNode').attr('in', 'coloredBlur')
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic')

    links.forEach((link, i) => {
      const gradient = defs.append('linearGradient')
        .attr('id', `gradient-${i}`)
        .attr('gradientUnits', 'userSpaceOnUse')
      
      gradient.append('stop')
        .attr('offset', '0%')
        .attr('stop-color', getLinkColor(link.severity))
        .attr('stop-opacity', 0.8)
      
      gradient.append('stop')
        .attr('offset', '100%')
        .attr('stop-color', getLinkColor(link.severity))
        .attr('stop-opacity', 0.3)
    })

    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', (_d: NetworkLink, i: number) => `url(#gradient-${i})`)
      .attr('stroke-width', (d: NetworkLink) => {
        if (d.severity === 'critical') return 4
        if (d.severity === 'warning') return 3
        return 2
      })
      .attr('stroke-dasharray', (d: NetworkLink) => d.severity === 'info' ? '5,5' : '0')
      .style('opacity', 0.7)

    const node = g.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .call(d3.drag<SVGGElement, NetworkNode>()
        .on('start', (event: d3.D3DragEvent<SVGGElement, NetworkNode, NetworkNode>, d: NetworkNode) => {
          if (!event.active) simulation.alphaTarget(0.3).restart()
          d.fx = d.x
          d.fy = d.y
        })
        .on('drag', (event: d3.D3DragEvent<SVGGElement, NetworkNode, NetworkNode>, d: NetworkNode) => {
          d.fx = event.x
          d.fy = event.y
        })
        .on('end', (event: d3.D3DragEvent<SVGGElement, NetworkNode, NetworkNode>, d: NetworkNode) => {
          if (!event.active) simulation.alphaTarget(0)
          d.fx = null
          d.fy = null
        }) as any
      )
      .style('cursor', 'pointer')
      .on('click', (_event: MouseEvent, d: NetworkNode) => {
        setSelectedNode(d)
        if (onNodeClick) onNodeClick(d.id)
      })

    node.append('circle')
      .attr('r', (d: NetworkNode) => 20 + (d.effectiv / 10))
      .attr('fill', (d: NetworkNode) => getTypeColor(d.type))
      .attr('stroke', 'oklch(0.95 0.01 265)')
      .attr('stroke-width', 2)
      .attr('filter', 'url(#glow)')
      .style('opacity', 0.9)
      .on('mouseenter', function(this: SVGCircleElement) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', function(this: SVGCircleElement) { 
            const currentR = parseFloat(d3.select(this).attr('r'))
            return currentR * 1.2 
          })
          .style('opacity', 1)
      })
      .on('mouseleave', function(this: SVGCircleElement, _event: MouseEvent, d: NetworkNode) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', 20 + (d.effectiv / 10))
          .style('opacity', 0.9)
      })

    node.each(function(d: NetworkNode) {
      if (d.conflicts > 0) {
        d3.select(this as SVGGElement).append('circle')
          .attr('r', 12)
          .attr('cx', 15)
          .attr('cy', -15)
          .attr('fill', 'oklch(0.60 0.22 25)')
          .attr('stroke', 'oklch(0.95 0.01 265)')
          .attr('stroke-width', 2)

        d3.select(this).append('text')
          .attr('x', 15)
          .attr('y', -11)
          .attr('text-anchor', 'middle')
          .attr('fill', 'white')
          .attr('font-size', '10px')
          .attr('font-weight', 'bold')
          .attr('pointer-events', 'none')
          .text(d.conflicts)
      }
    })

    const label = g.append('g')
      .selectAll('text')
      .data(nodes)
      .join('text')
      .text((d: NetworkNode) => d.name.length > 20 ? d.name.substring(0, 18) + '...' : d.name)
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('fill', 'oklch(0.95 0.01 265)')
      .attr('text-anchor', 'middle')
      .attr('dy', (d: NetworkNode) => 35 + (d.effectiv / 10))
      .attr('pointer-events', 'none')
      .style('text-shadow', '0 0 4px oklch(0.15 0.02 265), 0 0 8px oklch(0.15 0.02 265)')

    simulation.on('tick', () => {
      link
        .attr('x1', (d: NetworkLink) => (d.source as NetworkNode).x!)
        .attr('y1', (d: NetworkLink) => (d.source as NetworkNode).y!)
        .attr('x2', (d: NetworkLink) => (d.target as NetworkNode).x!)
        .attr('y2', (d: NetworkLink) => (d.target as NetworkNode).y!)

      node.attr('transform', (d: NetworkNode) => `translate(${d.x},${d.y})`)
      label.attr('x', (d: NetworkNode) => d.x!).attr('y', (d: NetworkNode) => d.y!)
    })

    return () => {
      if (simulationRef.current) {
        simulationRef.current.stop()
      }
    }
  }, [augmentations, conflictMap, filterType, dimensions])

  const handleZoomIn = () => {
    if (svgRef.current) {
      const svg = d3.select(svgRef.current)
      svg.transition().duration(300).call(
        d3.zoom<SVGSVGElement, unknown>().scaleBy as any,
        1.3
      )
    }
  }

  const handleZoomOut = () => {
    if (svgRef.current) {
      const svg = d3.select(svgRef.current)
      svg.transition().duration(300).call(
        d3.zoom<SVGSVGElement, unknown>().scaleBy as any,
        0.7
      )
    }
  }

  const handleReset = () => {
    if (svgRef.current) {
      const svg = d3.select(svgRef.current)
      svg.transition().duration(500).call(
        d3.zoom<SVGSVGElement, unknown>().transform as any,
        d3.zoomIdentity
      )
    }
    if (simulationRef.current) {
      simulationRef.current.alpha(1).restart()
    }
  }

  const activeAugs = augmentations.filter(aug => aug.status === 'active' || aug.status === 'monitoring')

  if (activeAugs.length === 0) {
    return (
      <Card className="p-12 text-center border-primary/30 bg-card/50">
        <ArrowsOut size={64} className="mx-auto mb-4 text-muted-foreground" weight="duotone" />
        <h3 className="text-xl font-semibold text-foreground mb-2">No Active Augmentations</h3>
        <p className="text-muted-foreground max-w-md mx-auto">
          Add active augmentations to visualize their network relationships and conflicts.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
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
          <Badge variant="outline" className="text-xs font-mono">
            Zoom: {(zoom * 100).toFixed(0)}%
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
        </div>
      </div>

      <Card className="relative overflow-hidden border-primary/30 bg-card/30 backdrop-blur-sm">
        <div 
          ref={containerRef} 
          className="relative w-full"
          style={{ height: `${dimensions.height}px` }}
        >
          <svg
            ref={svgRef}
            width={dimensions.width}
            height={dimensions.height}
            className="w-full h-full"
          />

          {selectedNode && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-4 left-4 right-4 max-w-md mx-auto"
            >
              <Card className="p-4 bg-card/95 backdrop-blur-md border-primary/40">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold text-foreground mb-1">{selectedNode.name}</h4>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Badge variant="outline" className="capitalize text-xs">
                        {selectedNode.type}
                      </Badge>
                      <span className="font-mono">{selectedNode.effectiv}% effective</span>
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
        </div>

        <div className="absolute top-4 left-4 space-y-2">
          <Card className="p-3 bg-card/80 backdrop-blur-sm border-border">
            <div className="text-xs font-semibold text-foreground mb-2">Legend</div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[oklch(0.60_0.22_25)]" />
                <span className="text-muted-foreground">Critical Conflict</span>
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
              <div>• Drag nodes to reposition</div>
              <div>• Scroll to zoom</div>
              <div>• Click node for details</div>
            </div>
          </Card>
        </div>
      </Card>
    </div>
  )
}
