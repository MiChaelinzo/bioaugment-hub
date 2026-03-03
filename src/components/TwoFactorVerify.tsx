import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { verifyTOTP, verifyBackupCode } from '@/lib/twoFactor'
import { Shield, Warning, Key } from '@phosphor-icons/react'
import { motion } from 'framer-motion'

interface TwoFactorVerifyProps {
  isOpen: boolean
  onClose: () => void
  secret: string
  backupCodes: string[]
  onSuccess: () => void
  onBackupCodeUsed: (remainingCodes: string[]) => void
}

export function TwoFactorVerify({ 
  isOpen, 
  onClose, 
  secret, 
  backupCodes,
  onSuccess,
  onBackupCodeUsed
}: TwoFactorVerifyProps) {
  const [verificationCode, setVerificationCode] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [verificationError, setVerificationError] = useState('')
  const [useBackupCode, setUseBackupCode] = useState(false)

  const handleVerify = async () => {
    if (!verificationCode) {
      setVerificationError('Please enter a code')
      return
    }

    setIsVerifying(true)
    setVerificationError('')

    try {
      if (useBackupCode) {
        const result = verifyBackupCode(backupCodes, verificationCode)
        
        if (result.valid) {
          onBackupCodeUsed(result.remainingCodes)
          onSuccess()
          handleClose()
        } else {
          setVerificationError('Invalid backup code')
        }
      } else {
        if (verificationCode.length !== 6) {
          setVerificationError('Code must be 6 digits')
          setIsVerifying(false)
          return
        }

        const isValid = await verifyTOTP(secret, verificationCode)
        
        if (isValid) {
          onSuccess()
          handleClose()
        } else {
          setVerificationError('Invalid code. Please try again.')
        }
      }
    } catch (error) {
      setVerificationError('Verification failed. Please try again.')
    } finally {
      setIsVerifying(false)
    }
  }

  const handleClose = () => {
    setVerificationCode('')
    setVerificationError('')
    setUseBackupCode(false)
    onClose()
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && verificationCode) {
      handleVerify()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-primary/30 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent/10 text-accent">
              <Shield size={32} weight="duotone" />
            </div>
            Two-Factor Authentication
          </DialogTitle>
          <DialogDescription>
            Enter your authentication code to continue
          </DialogDescription>
        </DialogHeader>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div>
            <Label htmlFor="verification-code" className="text-base font-semibold mb-3 block">
              {useBackupCode ? 'Backup Code' : 'Verification Code'}
            </Label>
            <p className="text-sm text-muted-foreground mb-3">
              {useBackupCode 
                ? 'Enter one of your backup codes'
                : 'Enter the 6-digit code from your authenticator app'
              }
            </p>
            <Input
              id="verification-code"
              type="text"
              inputMode={useBackupCode ? 'text' : 'numeric'}
              maxLength={useBackupCode ? 19 : 6}
              value={verificationCode}
              onChange={(e) => {
                const value = useBackupCode 
                  ? e.target.value.toUpperCase()
                  : e.target.value.replace(/\D/g, '')
                setVerificationCode(value)
                setVerificationError('')
              }}
              onKeyPress={handleKeyPress}
              placeholder={useBackupCode ? 'XXXX-XXXX-XXXX-XXXX' : '000000'}
              className="font-mono text-2xl text-center tracking-widest bg-background border-input"
              autoFocus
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

          <div className="text-center">
            <Button
              variant="link"
              onClick={() => {
                setUseBackupCode(!useBackupCode)
                setVerificationCode('')
                setVerificationError('')
              }}
              className="text-primary hover:text-primary/80"
            >
              <Key size={16} className="mr-2" />
              {useBackupCode 
                ? 'Use authenticator app instead' 
                : 'Use a backup code instead'
              }
            </Button>
          </div>

          <Button
            onClick={handleVerify}
            disabled={!verificationCode || isVerifying}
            className="w-full bg-primary hover:bg-primary/90 glow-effect"
          >
            {isVerifying ? (
              <>
                <span className="animate-spin mr-2">⟳</span>
                Verifying...
              </>
            ) : (
              <>
                <Shield size={20} weight="bold" className="mr-2" />
                Verify
              </>
            )}
          </Button>
        </motion.div>
      </DialogContent>
    </Dialog>
  )
}
