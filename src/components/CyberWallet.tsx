import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Wallet, ArrowCircleUp, ArrowCircleDown, TrendUp, CreditCard, Lightning, ShieldCheck, X } from '@phosphor-icons/react'
import { WalletData, Transaction, PaymentMethod } from '@/lib/types'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface CyberWalletProps {
  isOpen: boolean
  onClose: () => void
}

export function CyberWallet({ isOpen, onClose }: CyberWalletProps) {
  const [wallet, setWallet] = useKV<WalletData>('cyber-wallet', {
    balance: 150000,
    currency: 'credits',
    transactions: [
      {
        id: '1',
        type: 'deposit',
        amount: 150000,
        description: 'Initial account funding',
        timestamp: new Date().toISOString(),
        balanceAfter: 150000
      }
    ],
    lastUpdated: new Date().toISOString()
  })

  const [paymentMethods, setPaymentMethods] = useKV<PaymentMethod[]>('payment-methods', [
    {
      id: '1',
      type: 'neural-link',
      name: 'Neural Link Direct',
      lastFour: '8429',
      verified: true,
      isDefault: true
    },
    {
      id: '2',
      type: 'crypto-wallet',
      name: 'CyberCoin Wallet',
      lastFour: 'AB3F',
      verified: true,
      isDefault: false
    }
  ])

  const [depositAmount, setDepositAmount] = useState('')
  const [showDepositDialog, setShowDepositDialog] = useState(false)
  const [showAddPaymentDialog, setShowAddPaymentDialog] = useState(false)
  const [newPaymentMethod, setNewPaymentMethod] = useState({
    type: 'credit-chip' as PaymentMethod['type'],
    name: '',
    lastFour: ''
  })

  const handleDeposit = () => {
    const amount = parseFloat(depositAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount')
      return
    }

    if (amount > 1000000) {
      toast.error('Maximum deposit is ₵1,000,000 per transaction')
      return
    }

    const newTransaction: Transaction = {
      id: Date.now().toString(),
      type: 'deposit',
      amount: amount,
      description: 'Account deposit',
      timestamp: new Date().toISOString(),
      balanceAfter: (wallet?.balance || 0) + amount
    }

    setWallet(current => ({
      ...current!,
      balance: (current?.balance || 0) + amount,
      transactions: [newTransaction, ...(current?.transactions || [])],
      lastUpdated: new Date().toISOString()
    }))

    toast.success(`₵${amount.toLocaleString()} deposited successfully!`)
    setDepositAmount('')
    setShowDepositDialog(false)
  }

  const handleAddPaymentMethod = () => {
    if (!newPaymentMethod.name || !newPaymentMethod.lastFour) {
      toast.error('Please fill in all fields')
      return
    }

    if (newPaymentMethod.lastFour.length !== 4) {
      toast.error('Last four digits must be exactly 4 characters')
      return
    }

    const method: PaymentMethod = {
      id: Date.now().toString(),
      ...newPaymentMethod,
      verified: true,
      isDefault: (paymentMethods?.length || 0) === 0
    }

    setPaymentMethods(current => [...(current || []), method])
    toast.success('Payment method added successfully!')
    setNewPaymentMethod({ type: 'credit-chip', name: '', lastFour: '' })
    setShowAddPaymentDialog(false)
  }

  const handleSetDefaultPayment = (id: string) => {
    setPaymentMethods(current =>
      (current || []).map(pm => ({
        ...pm,
        isDefault: pm.id === id
      }))
    )
    toast.success('Default payment method updated')
  }

  const handleRemovePaymentMethod = (id: string) => {
    const method = paymentMethods?.find(pm => pm.id === id)
    if (method?.isDefault && (paymentMethods?.length || 0) > 1) {
      toast.error('Cannot remove default payment method. Set another as default first.')
      return
    }

    setPaymentMethods(current => (current || []).filter(pm => pm.id !== id))
    toast.success('Payment method removed')
  }

  const getTransactionIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'deposit':
        return <ArrowCircleDown size={20} weight="fill" className="text-accent" />
      case 'purchase':
        return <ArrowCircleUp size={20} weight="fill" className="text-primary" />
      case 'refund':
        return <ArrowCircleDown size={20} weight="fill" className="text-accent" />
      case 'reward':
        return <TrendUp size={20} weight="fill" className="text-accent" />
    }
  }

  const getPaymentIcon = (type: PaymentMethod['type']) => {
    switch (type) {
      case 'neural-link':
        return <Lightning size={24} weight="fill" />
      case 'crypto-wallet':
        return <CreditCard size={24} weight="fill" />
      case 'credit-chip':
        return <CreditCard size={24} weight="fill" />
      case 'corp-account':
        return <ShieldCheck size={24} weight="fill" />
    }
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl bg-card border-primary/30 max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-4 border-b border-border">
            <DialogTitle className="text-3xl flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <Wallet size={32} weight="fill" />
              </div>
              CyberWallet
            </DialogTitle>
            <DialogDescription>
              Manage your credits and payment methods
            </DialogDescription>
          </DialogHeader>

          <div className="p-6">
            <Card className="p-6 bg-gradient-to-br from-primary/20 via-accent/10 to-card border-primary/30 mb-6 relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,oklch(0.75_0.15_195_/_0.2),transparent_50%)]" />
              <div className="absolute inset-0 bg-[linear-gradient(to_right,oklch(0.30_0.04_265_/_0.05)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0.30_0.04_265_/_0.05)_1px,transparent_1px)] bg-[size:2rem_2rem]" />
              
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Available Balance</div>
                    <div className="text-5xl font-bold font-mono text-gradient flex items-baseline gap-2">
                      ₵{(wallet?.balance || 0).toLocaleString()}
                      <span className="text-base text-muted-foreground">credits</span>
                    </div>
                  </div>
                  <Button
                    onClick={() => setShowDepositDialog(true)}
                    className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
                  >
                    <ArrowCircleDown size={20} weight="bold" className="mr-2" />
                    Deposit
                  </Button>
                </div>
                
                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <span className="text-muted-foreground">Total Transactions:</span>
                    <span className="ml-2 font-semibold text-foreground">{wallet?.transactions.length || 0}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Last Updated:</span>
                    <span className="ml-2 font-semibold text-foreground">
                      {wallet?.lastUpdated ? new Date(wallet.lastUpdated).toLocaleString() : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            <Tabs defaultValue="transactions" className="space-y-4">
              <TabsList className="bg-card border border-border w-full">
                <TabsTrigger value="transactions" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  Transaction History
                </TabsTrigger>
                <TabsTrigger value="payments" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  Payment Methods
                </TabsTrigger>
              </TabsList>

              <TabsContent value="transactions" className="space-y-4">
                <ScrollArea className="h-[400px] pr-4">
                  <AnimatePresence>
                    {(wallet?.transactions || []).length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        No transactions yet
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(wallet?.transactions || []).map((transaction, index) => (
                          <motion.div
                            key={transaction.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                          >
                            <Card className="p-4 hover:border-primary/50 transition-colors">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="p-2 rounded-lg bg-secondary/50">
                                    {getTransactionIcon(transaction.type)}
                                  </div>
                                  <div>
                                    <div className="font-semibold text-foreground">{transaction.description}</div>
                                    {transaction.itemName && (
                                      <div className="text-sm text-muted-foreground">{transaction.itemName}</div>
                                    )}
                                    <div className="text-xs text-muted-foreground mt-1">
                                      {new Date(transaction.timestamp).toLocaleString()}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className={cn(
                                    "text-xl font-bold font-mono",
                                    transaction.type === 'purchase' ? 'text-destructive' : 'text-accent'
                                  )}>
                                    {transaction.type === 'purchase' ? '-' : '+'}₵{transaction.amount.toLocaleString()}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    Balance: ₵{transaction.balanceAfter.toLocaleString()}
                                  </div>
                                </div>
                              </div>
                            </Card>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </AnimatePresence>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="payments" className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    onClick={() => setShowAddPaymentDialog(true)}
                    variant="outline"
                    className="border-accent/30 hover:bg-accent/10"
                  >
                    <CreditCard size={18} className="mr-2" />
                    Add Payment Method
                  </Button>
                </div>

                <ScrollArea className="h-[400px] pr-4">
                  <div className="space-y-3">
                    {(paymentMethods || []).map((method) => (
                      <Card key={method.id} className="p-4 hover:border-primary/50 transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="p-2 rounded-lg bg-primary/10 text-primary">
                              {getPaymentIcon(method.type)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-foreground">{method.name}</span>
                                {method.isDefault && (
                                  <Badge className="bg-accent text-accent-foreground">Default</Badge>
                                )}
                                {method.verified && (
                                  <ShieldCheck size={16} weight="fill" className="text-accent" />
                                )}
                              </div>
                              <div className="text-sm text-muted-foreground capitalize">
                                {method.type.replace('-', ' ')} •••• {method.lastFour}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {!method.isDefault && (
                              <Button
                                onClick={() => handleSetDefaultPayment(method.id)}
                                variant="outline"
                                size="sm"
                                className="border-primary/30"
                              >
                                Set Default
                              </Button>
                            )}
                            <Button
                              onClick={() => handleRemovePaymentMethod(method.id)}
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <X size={18} />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showDepositDialog} onOpenChange={setShowDepositDialog}>
        <DialogContent className="bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle className="text-2xl">Deposit Credits</DialogTitle>
            <DialogDescription>
              Add credits to your CyberWallet
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="deposit-amount">Amount (₵)</Label>
              <Input
                id="deposit-amount"
                type="number"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="Enter amount"
                className="bg-background border-input text-lg font-mono"
                min="1"
                max="1000000"
              />
              <div className="text-xs text-muted-foreground mt-2">
                Maximum deposit: ₵1,000,000 per transaction
              </div>
            </div>
            
            <div className="grid grid-cols-4 gap-2">
              {[1000, 5000, 10000, 50000].map(amount => (
                <Button
                  key={amount}
                  onClick={() => setDepositAmount(amount.toString())}
                  variant="outline"
                  className="border-primary/30 hover:bg-primary/10"
                >
                  ₵{(amount / 1000).toFixed(0)}K
                </Button>
              ))}
            </div>

            <Button
              onClick={handleDeposit}
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
            >
              <ArrowCircleDown size={20} weight="bold" className="mr-2" />
              Deposit ₵{depositAmount ? parseFloat(depositAmount).toLocaleString() : '0'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddPaymentDialog} onOpenChange={setShowAddPaymentDialog}>
        <DialogContent className="bg-card border-primary/30">
          <DialogHeader>
            <DialogTitle className="text-2xl">Add Payment Method</DialogTitle>
            <DialogDescription>
              Link a new payment source to your wallet
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="payment-type">Payment Type</Label>
              <select
                id="payment-type"
                value={newPaymentMethod.type}
                onChange={(e) => setNewPaymentMethod(prev => ({ ...prev, type: e.target.value as PaymentMethod['type'] }))}
                className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground"
              >
                <option value="credit-chip">Credit Chip</option>
                <option value="neural-link">Neural Link</option>
                <option value="crypto-wallet">Crypto Wallet</option>
                <option value="corp-account">Corporate Account</option>
              </select>
            </div>

            <div>
              <Label htmlFor="payment-name">Account Name</Label>
              <Input
                id="payment-name"
                value={newPaymentMethod.name}
                onChange={(e) => setNewPaymentMethod(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., My Neural Link"
                className="bg-background border-input"
              />
            </div>

            <div>
              <Label htmlFor="payment-last-four">Last Four Digits/Characters</Label>
              <Input
                id="payment-last-four"
                value={newPaymentMethod.lastFour}
                onChange={(e) => setNewPaymentMethod(prev => ({ ...prev, lastFour: e.target.value.toUpperCase() }))}
                placeholder="e.g., 1234"
                maxLength={4}
                className="bg-background border-input font-mono"
              />
            </div>

            <Button
              onClick={handleAddPaymentMethod}
              className="w-full bg-primary hover:bg-primary/90 glow-effect"
            >
              <CreditCard size={20} weight="bold" className="mr-2" />
              Add Payment Method
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
