import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ShoppingCart, Wallet, CreditCard, Lock, CheckCircle, Warning, X } from '@phosphor-icons/react'
import { CyberShopItem, WalletData, Transaction, PaymentMethod } from '@/lib/types'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface PaymentDialogProps {
  item: CyberShopItem | null
  isOpen: boolean
  onClose: () => void
  onSuccess: (item: CyberShopItem) => void
}

type PaymentStep = 'confirm' | 'processing' | 'success' | 'insufficient-funds'

export function PaymentDialog({ item, isOpen, onClose, onSuccess }: PaymentDialogProps) {
  const [wallet, setWallet] = useKV<WalletData>('cyber-wallet', {
    balance: 150000,
    currency: 'credits',
    transactions: [],
    lastUpdated: new Date().toISOString()
  })

  const [paymentMethods] = useKV<PaymentMethod[]>('payment-methods', [])
  const [step, setStep] = useState<PaymentStep>('confirm')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (isOpen && item) {
      if ((wallet?.balance || 0) < item.price) {
        setStep('insufficient-funds')
      } else {
        setStep('confirm')
      }
      setProgress(0)
    }
  }, [isOpen, item, wallet?.balance])

  const defaultPaymentMethod = paymentMethods?.find(pm => pm.isDefault)

  const handlePurchase = () => {
    if (!item || !wallet) return

    if (wallet.balance < item.price) {
      setStep('insufficient-funds')
      return
    }

    setStep('processing')
    setProgress(0)

    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval)
          return 100
        }
        return prev + 10
      })
    }, 150)

    setTimeout(() => {
      const newTransaction: Transaction = {
        id: Date.now().toString(),
        type: 'purchase',
        amount: item.price,
        description: 'Cyberware purchase',
        timestamp: new Date().toISOString(),
        itemId: item.id,
        itemName: item.name,
        balanceAfter: wallet.balance - item.price
      }

      setWallet(current => ({
        ...current!,
        balance: (current?.balance || 0) - item.price,
        transactions: [newTransaction, ...(current?.transactions || [])],
        lastUpdated: new Date().toISOString()
      }))

      setStep('success')
      toast.success(`${item.name} purchased successfully!`)

      setTimeout(() => {
        onSuccess(item)
        handleClose()
      }, 2000)
    }, 1800)
  }

  const handleClose = () => {
    setStep('confirm')
    setProgress(0)
    onClose()
  }

  if (!item) return null

  const defaultMethod = defaultPaymentMethod || {
    type: 'neural-link',
    name: 'Default Payment',
    lastFour: '****'
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl bg-card border-primary/30">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <ShoppingCart size={28} weight="fill" />
            </div>
            Purchase Confirmation
          </DialogTitle>
          <DialogDescription>
            {step === 'confirm' && 'Review your purchase details'}
            {step === 'processing' && 'Processing your transaction...'}
            {step === 'success' && 'Purchase successful!'}
            {step === 'insufficient-funds' && 'Insufficient funds'}
          </DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {step === 'confirm' && (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <Card className="p-4 bg-secondary/30 border-border">
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-foreground mb-2">{item.name}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{item.description}</p>
                    
                    <div className="flex items-center gap-3 mb-3">
                      <Badge className={cn(
                        "capitalize",
                        item.riskLevel === 'low' && "bg-accent/20 text-accent",
                        item.riskLevel === 'medium' && "bg-primary/20 text-primary",
                        item.riskLevel === 'high' && "bg-destructive/20 text-destructive",
                        item.riskLevel === 'extreme' && "bg-destructive text-destructive-foreground"
                      )}>
                        {item.riskLevel} Risk
                      </Badge>
                      <Badge className="bg-muted text-muted-foreground">
                        {item.installationTime}
                      </Badge>
                    </div>

                    <div className="text-xs text-muted-foreground">
                      Manufacturer: {item.manufacturer}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold font-mono text-gradient">
                      ₵{item.price.toLocaleString()}
                    </div>
                  </div>
                </div>
              </Card>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-foreground">
                    <Wallet size={20} weight="fill" className="text-primary" />
                    <span className="font-semibold">Wallet Balance</span>
                  </div>
                  <span className="font-mono text-lg font-semibold">
                    ₵{(wallet?.balance || 0).toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-foreground">
                    <CreditCard size={20} weight="fill" className="text-primary" />
                    <span className="font-semibold">Payment Method</span>
                  </div>
                  <span className="text-sm text-muted-foreground capitalize">
                    {defaultMethod.type.replace('-', ' ')} •••• {defaultMethod.lastFour}
                  </span>
                </div>

                <Separator />

                <div className="flex items-center justify-between text-lg">
                  <span className="font-semibold text-foreground">Balance After Purchase</span>
                  <span className={cn(
                    "font-mono font-bold",
                    (wallet?.balance || 0) - item.price >= 0 ? "text-accent" : "text-destructive"
                  )}>
                    ₵{((wallet?.balance || 0) - item.price).toLocaleString()}
                  </span>
                </div>
              </div>

              <Card className="p-4 bg-primary/5 border-primary/30">
                <div className="flex items-start gap-3">
                  <Lock size={20} weight="fill" className="text-primary mt-0.5" />
                  <div className="text-sm text-muted-foreground">
                    <div className="font-semibold text-foreground mb-1">Secure Transaction</div>
                    Your payment is encrypted and processed through secure neural channels. 
                    All transactions are verified and logged.
                  </div>
                </div>
              </Card>

              <div className="flex gap-3">
                <Button
                  onClick={handleClose}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handlePurchase}
                  className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
                >
                  <ShoppingCart size={20} weight="bold" className="mr-2" />
                  Complete Purchase
                </Button>
              </div>
            </motion.div>
          )}

          {step === 'processing' && (
            <motion.div
              key="processing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="py-12"
            >
              <div className="text-center space-y-6">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-primary via-accent to-primary p-1"
                >
                  <div className="w-full h-full rounded-full bg-card flex items-center justify-center">
                    <CreditCard size={32} weight="fill" className="text-primary" />
                  </div>
                </motion.div>

                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-foreground">Processing Transaction</h3>
                  <p className="text-muted-foreground">Verifying payment and preparing installation...</p>
                </div>

                <div className="max-w-md mx-auto space-y-2">
                  <Progress value={progress} className="h-2" />
                  <div className="text-sm text-muted-foreground">{progress}% complete</div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="py-12"
            >
              <div className="text-center space-y-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring" }}
                >
                  <CheckCircle size={80} weight="fill" className="text-accent mx-auto" />
                </motion.div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-foreground">Purchase Successful!</h3>
                  <p className="text-muted-foreground">
                    {item.name} has been added to your inventory
                  </p>
                </div>

                <Card className="max-w-md mx-auto p-4 bg-accent/10 border-accent/30">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Transaction ID</span>
                      <span className="font-mono text-foreground">{Date.now().toString().slice(-8)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Amount Paid</span>
                      <span className="font-mono font-semibold text-foreground">₵{item.price.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">New Balance</span>
                      <span className="font-mono font-semibold text-accent">
                        ₵{((wallet?.balance || 0) - item.price).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </Card>

                <p className="text-sm text-muted-foreground">
                  Redirecting to installation...
                </p>
              </div>
            </motion.div>
          )}

          {step === 'insufficient-funds' && (
            <motion.div
              key="insufficient"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="py-12"
            >
              <div className="text-center space-y-6">
                <Warning size={80} weight="fill" className="text-destructive mx-auto" />

                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-foreground">Insufficient Funds</h3>
                  <p className="text-muted-foreground">
                    You don't have enough credits to complete this purchase
                  </p>
                </div>

                <Card className="max-w-md mx-auto p-4 bg-destructive/10 border-destructive/30">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Item Price</span>
                      <span className="font-mono font-semibold text-foreground">₵{item.price.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Your Balance</span>
                      <span className="font-mono font-semibold text-foreground">₵{(wallet?.balance || 0).toLocaleString()}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Amount Needed</span>
                      <span className="font-mono font-semibold text-destructive">
                        ₵{(item.price - (wallet?.balance || 0)).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </Card>

                <Button
                  onClick={handleClose}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Wallet size={20} weight="bold" className="mr-2" />
                  Go to Wallet
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  )
}
