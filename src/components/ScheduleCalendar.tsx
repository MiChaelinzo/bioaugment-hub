import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CalendarBlank, Bell, CheckCircle, Clock } from '@phosphor-icons/react'
import { Augmentation } from '@/lib/types'
import { motion } from 'framer-motion'
import { toast } from 'sonner'

interface ScheduleCalendarProps {
  augmentations: Augmentation[]
}

interface ScheduledDose {
  augmentationId: string
  augmentationName: string
  time: string
  taken: boolean
}

export function ScheduleCalendar({ augmentations }: ScheduleCalendarProps) {
  const [todayDoses, setTodayDoses] = useKV<ScheduledDose[]>('today-doses', [])
  const [selectedDate, setSelectedDate] = useState(new Date())

  const activeAugs = augmentations.filter((aug) => aug.status === 'active')

  const parsedDoses: ScheduledDose[] = activeAugs
    .filter((aug) => aug.timing)
    .map((aug) => {
      const existingDose = (todayDoses || []).find((d) => d.augmentationId === aug.id)
      return {
        augmentationId: aug.id,
        augmentationName: aug.name,
        time: aug.timing || '9:00 AM',
        taken: existingDose?.taken || false,
      }
    })

  const sortedDoses = [...parsedDoses].sort((a, b) => {
    const timeA = convertTo24Hour(a.time)
    const timeB = convertTo24Hour(b.time)
    return timeA.localeCompare(timeB)
  })

  const convertTo24Hour = (time: string): string => {
    const match = time.match(/(\d+):(\d+)\s*(AM|PM)/i)
    if (!match) return time

    let [, hours, minutes, period] = match
    let hour = parseInt(hours)

    if (period.toUpperCase() === 'PM' && hour !== 12) {
      hour += 12
    } else if (period.toUpperCase() === 'AM' && hour === 12) {
      hour = 0
    }

    return `${hour.toString().padStart(2, '0')}:${minutes}`
  }

  const markAsTaken = (augmentationId: string) => {
    setTodayDoses((current) => {
      const existing = (current || []).filter((d) => d.augmentationId !== augmentationId)
      const dose = parsedDoses.find((d) => d.augmentationId === augmentationId)
      if (!dose) return current || []

      return [
        ...existing,
        {
          ...dose,
          taken: true,
        },
      ]
    })
    toast.success('Dose marked as taken!')
  }

  const undoTaken = (augmentationId: string) => {
    setTodayDoses((current) => {
      const existing = (current || []).filter((d) => d.augmentationId !== augmentationId)
      return existing
    })
    toast.info('Dose unmarked')
  }

  const takenCount = sortedDoses.filter((d) => d.taken).length
  const totalCount = sortedDoses.length

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Augmentation Schedule</h2>
        <p className="text-muted-foreground">Track your daily dosing and protocol timing</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 bg-card border-primary/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <CalendarBlank size={24} weight="duotone" />
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Today's Date</div>
              <div className="font-semibold text-foreground">
                {selectedDate.toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-accent/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent/10 text-accent">
              <CheckCircle size={24} weight="fill" />
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Progress</div>
              <div className="font-semibold text-foreground font-mono">
                {takenCount} / {totalCount} taken
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-muted text-foreground">
              <Bell size={24} weight="duotone" />
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Next Dose</div>
              <div className="font-semibold text-foreground">
                {sortedDoses.find((d) => !d.taken)?.time || 'All done!'}
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6 bg-card border-border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Clock size={20} className="text-primary" />
            Today's Schedule
          </h3>
          {totalCount > 0 && takenCount === totalCount && (
            <Badge className="bg-accent/20 text-accent border-accent/30">All Complete! 🎉</Badge>
          )}
        </div>

        {sortedDoses.length === 0 ? (
          <div className="text-center py-12">
            <CalendarBlank size={48} className="mx-auto text-muted-foreground mb-3" weight="duotone" />
            <p className="text-muted-foreground">
              No scheduled augmentations for today. Add timing information to your augmentations to see them here.
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-3">
              {sortedDoses.map((dose, index) => (
                <motion.div
                  key={dose.augmentationId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card
                    className={`p-4 transition-all duration-300 ${
                      dose.taken
                        ? 'bg-accent/10 border-accent/30'
                        : 'bg-card border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <div
                          className={`p-2 rounded-lg ${
                            dose.taken ? 'bg-accent/20 text-accent' : 'bg-primary/10 text-primary'
                          }`}
                        >
                          {dose.taken ? (
                            <CheckCircle size={24} weight="fill" />
                          ) : (
                            <Clock size={24} weight="duotone" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="font-semibold text-foreground">{dose.augmentationName}</div>
                          <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                            <Clock size={14} />
                            {dose.time}
                            {dose.taken && <Badge variant="outline" className="text-xs border-accent text-accent">Taken</Badge>}
                          </div>
                        </div>
                      </div>
                      <div>
                        {dose.taken ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => undoTaken(dose.augmentationId)}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            Undo
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            className="bg-accent hover:bg-accent/90 glow-accent"
                            onClick={() => markAsTaken(dose.augmentationId)}
                          >
                            <CheckCircle size={16} weight="fill" className="mr-2" />
                            Mark Taken
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </ScrollArea>
        )}
      </Card>
    </div>
  )
}
