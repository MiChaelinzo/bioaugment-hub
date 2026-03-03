import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Download, Share, FileText, FileCsv, FileCode, Link } from '@phosphor-icons/react'
import { Augmentation } from '@/lib/types'
import { invokeNova } from '@/lib/nova-client'
import { toast } from 'sonner'
import { motion } from 'framer-motion'

interface ExportPanelProps {
  augmentations: Augmentation[]
}

type ExportFormat = 'json' | 'csv' | 'pdf' | 'share-link'

export function ExportPanel({ augmentations }: ExportPanelProps) {
  const [showDialog, setShowDialog] = useState(false)
  const [format, setFormat] = useState<ExportFormat>('json')
  const [includeMetrics, setIncludeMetrics] = useState(true)
  const [includeNotes, setIncludeNotes] = useState(true)
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async () => {
    setIsExporting(true)
    
    try {
      if (format === 'json') {
        exportAsJSON()
      } else if (format === 'csv') {
        exportAsCSV()
      } else if (format === 'pdf') {
        await exportAsPDF()
      } else if (format === 'share-link') {
        generateShareLink()
      }
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Export failed')
    } finally {
      setIsExporting(false)
    }
  }

  const prepareData = () => {
    return augmentations.map(aug => ({
      ...aug,
      metrics: includeMetrics ? aug.metrics : undefined,
      notes: includeNotes ? aug.notes : undefined,
    }))
  }

  const exportAsJSON = () => {
    const data = prepareData()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    downloadFile(blob, `bioaugment-export-${Date.now()}.json`)
    toast.success('JSON exported successfully!')
    setShowDialog(false)
  }

  const exportAsCSV = () => {
    const data = prepareData()
    const headers = ['ID', 'Name', 'Type', 'Status', 'Effectiveness', 'Start Date', 'Last Updated']
    if (includeNotes) headers.push('Notes')
    
    const rows = data.map(aug => [
      aug.id,
      aug.name,
      aug.type,
      aug.status,
      aug.effectiveness,
      new Date(aug.startDate).toLocaleDateString(),
      new Date(aug.lastUpdated).toLocaleDateString(),
      ...(includeNotes ? [aug.notes || ''] : [])
    ])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    downloadFile(blob, `bioaugment-export-${Date.now()}.csv`)
    toast.success('CSV exported successfully!')
    setShowDialog(false)
  }

  const exportAsPDF = async () => {
    const data = prepareData()
    
    const promptText = `Generate a professional medical report for the following biological augmentation data. Format it as clean, readable Markdown suitable for conversion to PDF:

${JSON.stringify(data, null, 2)}

Include:
- Executive Summary
- Individual Augmentation Details
- Progress Metrics (if available)
- Recommendations

Use proper medical documentation formatting.`

    try {
      const response = await invokeNova(promptText)
      
      const blob = new Blob([response], { type: 'text/markdown' })
      downloadFile(blob, `bioaugment-report-${Date.now()}.md`)
      toast.success('Report exported successfully! (Markdown format)')
      setShowDialog(false)
    } catch (error) {
      toast.error('Failed to generate report')
    }
  }

  const generateShareLink = () => {
    const data = prepareData()
    const encoded = btoa(JSON.stringify(data))
    const shareableData = encoded.substring(0, 100)
    
    navigator.clipboard.writeText(`https://bioaugment.ai/shared/${shareableData}`)
    toast.success('Share link copied to clipboard!')
    setShowDialog(false)
  }

  const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const getFormatIcon = (fmt: ExportFormat) => {
    switch (fmt) {
      case 'json':
        return <FileCode size={24} weight="duotone" />
      case 'csv':
        return <FileCsv size={24} weight="duotone" />
      case 'pdf':
        return <FileText size={24} weight="duotone" />
      case 'share-link':
        return <Link size={24} weight="duotone" />
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Export & Share</h2>
        <p className="text-muted-foreground">Download your augmentation data or generate shareable links</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(['json', 'csv', 'pdf', 'share-link'] as ExportFormat[]).map((fmt) => (
          <motion.div
            key={fmt}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Card
              className="p-6 cursor-pointer hover:border-primary/50 transition-all duration-300 bg-card border-border group"
              onClick={() => {
                setFormat(fmt)
                setShowDialog(true)
              }}
            >
              <div className="flex flex-col items-center text-center gap-3">
                <div className="p-3 rounded-lg bg-primary/10 text-primary group-hover:glow-effect transition-all duration-300">
                  {getFormatIcon(fmt)}
                </div>
                <div>
                  <h3 className="font-semibold text-foreground capitalize">{fmt.replace('-', ' ')}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {fmt === 'json' && 'Raw data export'}
                    {fmt === 'csv' && 'Spreadsheet format'}
                    {fmt === 'pdf' && 'AI-generated report'}
                    {fmt === 'share-link' && 'Shareable link'}
                  </p>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card className="p-6 bg-card/50 border-primary/20">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-lg bg-accent/10 text-accent">
            <Share size={24} weight="duotone" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-foreground mb-2">Quick Export</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Export all augmentations with full data including metrics and notes
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="border-primary/30 hover:bg-primary/10"
                onClick={() => {
                  setFormat('json')
                  setIncludeMetrics(true)
                  setIncludeNotes(true)
                  handleExport()
                }}
              >
                <Download size={16} className="mr-2" />
                Export JSON
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-accent/30 hover:bg-accent/10"
                onClick={() => {
                  setFormat('csv')
                  setIncludeMetrics(true)
                  setIncludeNotes(true)
                  handleExport()
                }}
              >
                <Download size={16} className="mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              {getFormatIcon(format)}
              Export as {format.toUpperCase().replace('-', ' ')}
            </DialogTitle>
            <DialogDescription>Configure your export settings</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Export Format</Label>
              <Select value={format} onValueChange={(v) => setFormat(v as ExportFormat)}>
                <SelectTrigger className="bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="json">JSON (Raw Data)</SelectItem>
                  <SelectItem value="csv">CSV (Spreadsheet)</SelectItem>
                  <SelectItem value="pdf">PDF (AI Report)</SelectItem>
                  <SelectItem value="share-link">Shareable Link</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label>Include in Export</Label>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="include-metrics"
                  checked={includeMetrics}
                  onCheckedChange={(checked) => setIncludeMetrics(checked as boolean)}
                />
                <label htmlFor="include-metrics" className="text-sm text-foreground cursor-pointer">
                  Progress metrics and tracking data
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="include-notes"
                  checked={includeNotes}
                  onCheckedChange={(checked) => setIncludeNotes(checked as boolean)}
                />
                <label htmlFor="include-notes" className="text-sm text-foreground cursor-pointer">
                  Personal notes and observations
                </label>
              </div>
            </div>

            <div className="bg-muted/30 p-4 rounded-lg border border-border">
              <p className="text-sm text-muted-foreground">
                {augmentations.length} augmentation{augmentations.length !== 1 ? 's' : ''} will be exported
              </p>
            </div>

            <Button
              onClick={handleExport}
              disabled={isExporting}
              className="w-full bg-primary hover:bg-primary/90 glow-effect"
            >
              {isExporting ? (
                'Exporting...'
              ) : (
                <>
                  <Download size={20} className="mr-2" />
                  Export Data
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
