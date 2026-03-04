import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Plus, Lightning, ChartBar, Sparkle, Target, Calendar, Download, Heartbeat, UsersThree } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'

interface QuickActionsMenuProps {
  onAddAugmentation: () => void
  onViewAnalytics: () => void
  onViewGoals: () => void
  onViewSchedule: () => void
  onExport: () => void
  onAIChat: () => void
  onViewBiometrics?: () => void
  onAIDebate?: () => void
}

export function QuickActionsMenu({
  onAddAugmentation,
  onViewAnalytics,
  onViewGoals,
  onViewSchedule,
  onExport,
  onAIChat,
  onViewBiometrics,
  onAIDebate,
}: QuickActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false)

  const actions = [
    {
      icon: Plus,
      label: 'Add Augmentation',
      onClick: onAddAugmentation,
      color: 'text-accent',
      bgColor: 'bg-accent/10',
      hoverColor: 'hover:bg-accent/20',
    },
    {
      icon: ChartBar,
      label: 'View Analytics',
      onClick: onViewAnalytics,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      hoverColor: 'hover:bg-primary/20',
    },
    ...(onViewBiometrics ? [{
      icon: Heartbeat,
      label: 'Biometrics',
      onClick: onViewBiometrics,
      color: 'text-red-400',
      bgColor: 'bg-red-400/10',
      hoverColor: 'hover:bg-red-400/20',
    }] : []),
    ...(onAIDebate ? [{
      icon: UsersThree,
      label: 'AI Debate',
      onClick: onAIDebate,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-400/10',
      hoverColor: 'hover:bg-cyan-400/20',
    }] : []),
    {
      icon: Target,
      label: 'Goals',
      onClick: onViewGoals,
      color: 'text-blue-400',
      bgColor: 'bg-blue-400/10',
      hoverColor: 'hover:bg-blue-400/20',
    },
    {
      icon: Calendar,
      label: 'Schedule',
      onClick: onViewSchedule,
      color: 'text-purple-400',
      bgColor: 'bg-purple-400/10',
      hoverColor: 'hover:bg-purple-400/20',
    },
    {
      icon: Download,
      label: 'Export',
      onClick: onExport,
      color: 'text-green-400',
      bgColor: 'bg-green-400/10',
      hoverColor: 'hover:bg-green-400/20',
    },
    {
      icon: Sparkle,
      label: 'AI Assistant',
      onClick: onAIChat,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-400/10',
      hoverColor: 'hover:bg-yellow-400/20',
    },
  ]

  return (
    <div className="fixed bottom-24 right-8 z-40">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="mb-4 flex flex-col gap-2"
          >
            {actions.map((action, index) => (
              <motion.div
                key={action.label}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.05 }}
              >
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    'group relative overflow-hidden border-border bg-card/95 backdrop-blur-xl shadow-lg min-w-[140px] justify-start gap-3',
                    action.hoverColor
                  )}
                  onClick={() => {
                    action.onClick()
                    setIsOpen(false)
                  }}
                >
                  <div className={cn('p-1.5 rounded-md', action.bgColor)}>
                    <action.icon size={16} className={action.color} weight="duotone" />
                  </div>
                  <span className="text-sm font-medium text-foreground">{action.label}</span>
                </Button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <Button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            'h-14 w-14 rounded-full shadow-2xl transition-all duration-300',
            isOpen
              ? 'bg-destructive hover:bg-destructive/90 rotate-45'
              : 'bg-gradient-to-br from-accent via-primary to-accent/80 hover:shadow-accent/50'
          )}
        >
          <Lightning size={24} weight="fill" className="text-accent-foreground" />
        </Button>
      </motion.div>

      {!isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, repeat: Infinity, repeatDelay: 3, duration: 0.3 }}
          className="absolute -top-1 -right-1"
        >
          <div className="h-3 w-3 rounded-full bg-accent animate-ping" />
        </motion.div>
      )}
    </div>
  )
}
