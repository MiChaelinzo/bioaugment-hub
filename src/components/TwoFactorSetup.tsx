import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { generateSecret, generateBackupCodes, generateQRCodeURL, verifyTOTP } from '@/lib/twoFactor'
import { Shield, Copy, CheckCircle, Warning, QrCode } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'

interface TwoFactorSetupProps {
  isOpen: boolean
  onClose: () => void
  username: string
  onComplete: (secret: string, backupCodes: string[]) => void
}

export function TwoFactorSetup({ isOpen, onClose, username, onComplete }: TwoFactorSetupProps) {
  const [step, setStep] = useState<'generate' | 'verify' | 'backup'>('generate')
  const [secret, setSecret] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [verificationCode, setVerificationCode] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [verificationError, setVerificationError] = useState('')

  const handleGenerate = () => {
    const newSecret = generateSecret()
    const newBackupCodes = generateBackupCodes()
    setSecret(newSecret)
    setBackupCodes(newBackupCodes)
    setStep('verify')
  }

  const handleVerify = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setVerificationError('Please enter a 6-digit code')
      return
    }

    setIsVerifying(true)
    setVerificationError('')

    try {
      const isValid = await verifyTOTP(secret, verificationCode)
      
      if (isValid) {
        toast.success('2FA verified successfully!')
        setStep('backup')
      } else {
        setVerificationError('Invalid code. Please try again.')
      }
    } catch (error) {
      setVerificationError('Verification failed. Please try again.')
    } finally {
      setIsVerifying(false)
    }
  }

  const handleComplete = () => {
    onComplete(secret, backupCodes)
    handleClose()
  }

  const handleClose = () => {
    setStep('generate')
    setSecret('')
    setBackupCodes([])
    setVerificationCode('')
    setVerificationError('')
    onClose()
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard')
  }

  const copyAllBackupCodes = () => {
    const allCodes = backupCodes.join('\n')
    navigator.clipboard.writeText(allCodes)
    toast.success('All backup codes copied')
  }

  const downloadBackupCodes = () => {
    const content = `BioAugment AI - Two-Factor Authentication Backup Codes\n\nGenerated: ${new Date().toLocaleString()}\nUsername: ${username}\n\nBackup Codes:\n${backupCodes.map((code, i) => `${i + 1}. ${code}`).join('\n')}\n\nKeep these codes safe! Each code can only be used once.`
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bioaugment-2fa-backup-codes-${Date.now()}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Backup codes downloaded')
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-primary/30 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent/10 text-accent">
              <Shield size={32} weight="duotone" />
            </div>
            Enable Two-Factor Authentication
          </DialogTitle>
          <DialogDescription>
            Add an extra layer of security to your account
          </DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {step === 'generate' && (
            <motion.div
              key="generate"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <Alert className="border-accent/30 bg-accent/5">
                <Shield className="text-accent" size={20} weight="duotone" />
                <AlertDescription className="text-foreground/80 ml-2">
                  Two-factor authentication (2FA) adds an extra layer of security by requiring a code from your authenticator app in addition to your password.
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold flex-shrink-0">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Install an authenticator app</h4>
                    <p className="text-sm text-muted-foreground">
                      Download an app like Google Authenticator, Authy, or Microsoft Authenticator on your mobile device.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold flex-shrink-0">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Generate your secret key</h4>
                    <p className="text-sm text-muted-foreground">
                      Click the button below to generate a unique secret key and QR code for your account.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold flex-shrink-0">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Scan and verify</h4>
                    <p className="text-sm text-muted-foreground">
                      Scan the QR code with your authenticator app and enter the generated code to complete setup.
                    </p>
                  </div>
                </div>
              </div>

              <Button 
                onClick={handleGenerate}
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
              >
                <Shield size={20} weight="bold" className="mr-2" />
                Generate Secret Key
              </Button>
            </motion.div>
          )}

          {step === 'verify' && (
            <motion.div
              key="verify"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="space-y-4">
                <div>
                  <Label className="text-base font-semibold mb-3 flex items-center gap-2">
                    <QrCode size={20} weight="duotone" />
                    Scan QR Code
                  </Label>
                  <div className="flex flex-col items-center justify-center p-6 bg-muted/30 rounded-xl border border-border">
                    <img 
                      src={generateQRCodeURL(secret, username)}
                      alt="2FA QR Code"
                      className="w-64 h-64 rounded-lg"
                    />
                    <p className="text-sm text-muted-foreground mt-4 text-center">
                      Scan this code with your authenticator app
                    </p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-semibold mb-2 block">Or enter this secret key manually:</Label>
                  <div className="flex items-center gap-2">
                    <Input 
                      value={secret}
                      readOnly
                      className="font-mono bg-background border-input text-sm"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(secret)}
                      className="border-primary/30 hover:bg-primary/10"
                    >
                      <Copy size={16} />
                    </Button>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <Label htmlFor="verification-code" className="text-base font-semibold mb-3 block">
                    Enter Verification Code
                  </Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Enter the 6-digit code from your authenticator app to verify the setup.
                  </p>
                  <Input
                    id="verification-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '')
                      setVerificationCode(value)
                      setVerificationError('')
                    }}
                    placeholder="000000"
                    className="font-mono text-2xl text-center tracking-widest bg-background border-input"
                  />
                  {verificationError && (
                    <Alert className="mt-3 border-destructive/30 bg-destructive/5">
                      <Warning className="text-destructive" size={18} weight="duotone" />
                      <AlertDescription className="text-destructive ml-2">
                        {verificationError}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setStep('generate')}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleVerify}
                  disabled={verificationCode.length !== 6 || isVerifying}
                  className="flex-1 bg-primary hover:bg-primary/90 glow-effect"
                >
                  {isVerifying ? (
                    <>
                      <span className="animate-spin mr-2">⟳</span>
                      Verifying...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={20} weight="bold" className="mr-2" />
                      Verify & Continue
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {step === 'backup' && (
            <motion.div
              key="backup"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <Alert className="border-accent/30 bg-accent/5">
                <Shield className="text-accent" size={20} weight="duotone" />
                <AlertDescription className="text-foreground/80 ml-2">
                  <strong>Important:</strong> Save these backup codes in a secure location. Each code can only be used once if you lose access to your authenticator app.
                </AlertDescription>
              </Alert>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base font-semibold">Backup Codes</Label>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={copyAllBackupCodes}
                      className="border-primary/30 hover:bg-primary/10"
                    >
                      <Copy size={16} className="mr-2" />
                      Copy All
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={downloadBackupCodes}
                      className="border-accent/30 hover:bg-accent/10"
                    >
                      Download
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 p-4 bg-muted/30 rounded-xl border border-border">
                  {backupCodes.map((code, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-background rounded border border-border/50 hover:border-primary/30 transition-colors group"
                    >
                      <span className="font-mono text-sm text-foreground">{code}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard(code)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0"
                      >
                        <Copy size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-primary/5 rounded-xl border border-primary/20">
                <CheckCircle size={24} className="text-primary flex-shrink-0 mt-0.5" weight="duotone" />
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Two-Factor Authentication Enabled</h4>
                  <p className="text-sm text-muted-foreground">
                    Your account is now protected with 2FA. You'll need to enter a code from your authenticator app each time you log in.
                  </p>
                </div>
              </div>

              <Button 
                onClick={handleComplete}
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
              >
                <CheckCircle size={20} weight="bold" className="mr-2" />
                Complete Setup
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  )
}
