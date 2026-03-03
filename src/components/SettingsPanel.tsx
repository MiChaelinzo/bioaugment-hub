import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { TwoFactorSetup } from '@/components/TwoFactorSetup'
import { 
  User, 
  Key, 
  ShieldCheck, 
  Sparkle, 
  FloppyDisk,
  Eye,
  EyeSlash,
  Shield,
  CheckCircle,
  Warning
} from '@phosphor-icons/react'
import { UserProfile } from '@/lib/types'
import { toast } from 'sonner'
import { generateBackupCodes } from '@/lib/twoFactor'

interface SettingsPanelProps {
  userProfile: UserProfile
  onUpdate: (profile: UserProfile) => void
}

export function SettingsPanel({ userProfile, onUpdate }: SettingsPanelProps) {
  const [username, setUsername] = useState(userProfile.username)
  const [email, setEmail] = useState(userProfile.email)
  const [bio, setBio] = useState(userProfile.bio || '')
  const [goals, setGoals] = useState(userProfile.goals?.join('\n') || '')
  const [apiKey, setApiKey] = useState(userProfile.apiKeys?.novaAI || '')
  const [showApiKey, setShowApiKey] = useState(false)
  const [preferences, setPreferences] = useState(userProfile.preferences)
  const [show2FASetup, setShow2FASetup] = useState(false)
  const [showBackupCodes, setShowBackupCodes] = useState(false)

  const handleSaveProfile = () => {
    const updatedProfile: UserProfile = {
      ...userProfile,
      username,
      email,
      bio: bio || undefined,
      goals: goals ? goals.split('\n').filter(g => g.trim()) : undefined,
    }
    onUpdate(updatedProfile)
    toast.success('Profile updated successfully!')
  }

  const handleSaveApiKey = () => {
    const updatedProfile: UserProfile = {
      ...userProfile,
      apiKeys: {
        novaAI: apiKey || undefined,
      },
    }
    onUpdate(updatedProfile)
    toast.success('API key updated successfully!')
  }

  const handleSavePreferences = () => {
    const updatedProfile: UserProfile = {
      ...userProfile,
      preferences,
    }
    onUpdate(updatedProfile)
    toast.success('Preferences updated successfully!')
  }

  const handle2FAComplete = (secret: string, backupCodes: string[]) => {
    const updatedProfile: UserProfile = {
      ...userProfile,
      twoFactorAuth: {
        enabled: true,
        secret,
        backupCodes,
        method: '2fa-app',
        lastVerified: new Date().toISOString(),
      },
    }
    onUpdate(updatedProfile)
    toast.success('Two-factor authentication enabled successfully!')
  }

  const handleDisable2FA = () => {
    const updatedProfile: UserProfile = {
      ...userProfile,
      twoFactorAuth: {
        enabled: false,
        method: 'none',
      },
    }
    onUpdate(updatedProfile)
    toast.success('Two-factor authentication disabled')
  }

  const handleRegenerateBackupCodes = () => {
    const newBackupCodes = generateBackupCodes()
    const updatedProfile: UserProfile = {
      ...userProfile,
      twoFactorAuth: {
        ...userProfile.twoFactorAuth!,
        backupCodes: newBackupCodes,
      },
    }
    onUpdate(updatedProfile)
    toast.success('Backup codes regenerated successfully!')
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Settings</h2>
        <p className="text-muted-foreground">Manage your account and preferences</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="profile" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <User size={18} className="mr-2" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="security" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Shield size={18} className="mr-2" />
            Security
          </TabsTrigger>
          <TabsTrigger value="api" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Key size={18} className="mr-2" />
            API Keys
          </TabsTrigger>
          <TabsTrigger value="privacy" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <ShieldCheck size={18} className="mr-2" />
            Privacy
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <Card className="p-6 bg-card/80 backdrop-blur-sm border-primary/30">
            <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
              <User size={24} className="text-primary" weight="duotone" />
              Profile Information
            </h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="settings-username">Username</Label>
                  <Input
                    id="settings-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="bg-background border-input"
                  />
                </div>
                <div>
                  <Label htmlFor="settings-email">Email</Label>
                  <Input
                    id="settings-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-background border-input"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="settings-bio">Bio</Label>
                <Textarea
                  id="settings-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about yourself..."
                  className="bg-background border-input min-h-[100px]"
                />
              </div>

              <div>
                <Label htmlFor="settings-goals">Enhancement Goals</Label>
                <Textarea
                  id="settings-goals"
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  placeholder="Enter each goal on a new line"
                  className="bg-background border-input min-h-[120px]"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  One goal per line
                </p>
              </div>

              <Button 
                onClick={handleSaveProfile}
                className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
              >
                <FloppyDisk size={20} weight="fill" className="mr-2" />
                Save Profile
              </Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card className="p-6 bg-card/80 backdrop-blur-sm border-primary/30">
            <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
              <Shield size={24} className="text-primary" weight="duotone" />
              Two-Factor Authentication (2FA)
            </h3>

            {!userProfile.twoFactorAuth?.enabled ? (
              <div className="space-y-4">
                <Alert className="border-accent/30 bg-accent/5">
                  <Shield className="text-accent" size={20} weight="duotone" />
                  <AlertDescription className="text-foreground/80 ml-2">
                    Two-factor authentication adds an extra layer of security to your account by requiring a code from your authenticator app in addition to your password.
                  </AlertDescription>
                </Alert>

                <div className="flex items-start gap-4 p-4 bg-muted/30 rounded-lg border border-border">
                  <div className="p-2 rounded-lg bg-destructive/10 text-destructive flex-shrink-0">
                    <Warning size={24} weight="duotone" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Account Not Protected</h4>
                    <p className="text-sm text-muted-foreground">
                      Your account is currently protected by password only. Enable 2FA to add an extra layer of security.
                    </p>
                  </div>
                </div>

                <Button
                  onClick={() => setShow2FASetup(true)}
                  className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
                >
                  <Shield size={20} weight="bold" className="mr-2" />
                  Enable Two-Factor Authentication
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <Alert className="border-primary/30 bg-primary/5">
                  <CheckCircle className="text-primary" size={20} weight="duotone" />
                  <AlertDescription className="text-foreground/80 ml-2">
                    Two-factor authentication is enabled and protecting your account.
                    {userProfile.twoFactorAuth.lastVerified && (
                      <span className="block mt-1 text-xs text-muted-foreground">
                        Last verified: {new Date(userProfile.twoFactorAuth.lastVerified).toLocaleString()}
                      </span>
                    )}
                  </AlertDescription>
                </Alert>

                <div className="flex items-start gap-4 p-4 bg-secondary/30 rounded-lg border border-border">
                  <div>
                    <h4 className="font-semibold text-foreground mb-2">2FA Method</h4>
                    <Badge className="bg-primary/20 text-primary border-primary/30">
                      Authenticator App
                    </Badge>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 bg-secondary/30 rounded-lg border border-border">
                  <div className="flex-1">
                    <h4 className="font-semibold text-foreground mb-1">Backup Codes</h4>
                    <p className="text-sm text-muted-foreground mb-3">
                      You have {userProfile.twoFactorAuth.backupCodes?.length || 0} backup codes remaining. These can be used if you lose access to your authenticator app.
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowBackupCodes(!showBackupCodes)}
                        className="border-primary/30 hover:bg-primary/10"
                      >
                        {showBackupCodes ? 'Hide' : 'View'} Backup Codes
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRegenerateBackupCodes}
                        className="border-accent/30 hover:bg-accent/10"
                      >
                        Regenerate Codes
                      </Button>
                    </div>
                  </div>
                </div>

                {showBackupCodes && userProfile.twoFactorAuth.backupCodes && (
                  <div className="p-4 bg-muted/30 rounded-lg border border-border">
                    <h5 className="font-semibold text-sm text-foreground mb-3">Your Backup Codes</h5>
                    <div className="grid grid-cols-2 gap-2">
                      {userProfile.twoFactorAuth.backupCodes.map((code, index) => (
                        <div
                          key={index}
                          className="p-2 bg-background rounded border border-border/50 font-mono text-sm text-foreground"
                        >
                          {code}
                        </div>
                      ))}
                    </div>
                    <Alert className="mt-4 border-destructive/30 bg-destructive/5">
                      <Warning className="text-destructive" size={16} weight="duotone" />
                      <AlertDescription className="text-destructive ml-2 text-xs">
                        Save these codes securely. Each code can only be used once.
                      </AlertDescription>
                    </Alert>
                  </div>
                )}

                <Button
                  variant="destructive"
                  onClick={handleDisable2FA}
                  className="w-full"
                >
                  <Warning size={20} weight="bold" className="mr-2" />
                  Disable Two-Factor Authentication
                </Button>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="api" className="space-y-6">
          <Card className="p-6 bg-card/80 backdrop-blur-sm border-primary/30">
            <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
              <Sparkle size={24} className="text-primary" weight="duotone" />
              Amazon Nova AI Integration
            </h3>

            <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg mb-6">
              <p className="text-sm text-foreground/80">
                Connect your Amazon Nova AI API key to unlock advanced features including intelligent augmentation analysis, personalized protocol generation, and AI-powered recommendations.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="settings-api-key">Nova AI API Key</Label>
                <div className="relative">
                  <Input
                    id="settings-api-key"
                    type={showApiKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your Nova AI API key"
                    className="bg-background border-input font-mono pr-12"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                    onClick={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? (
                      <EyeSlash size={18} className="text-muted-foreground" />
                    ) : (
                      <Eye size={18} className="text-muted-foreground" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Your API key is stored securely and never shared. Get your key from{' '}
                  <a 
                    href="https://aws.amazon.com/bedrock/nova/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    AWS Bedrock Console
                  </a>
                </p>
              </div>

              <Button 
                onClick={handleSaveApiKey}
                className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
              >
                <FloppyDisk size={20} weight="fill" className="mr-2" />
                Save API Key
              </Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="privacy" className="space-y-6">
          <Card className="p-6 bg-card/80 backdrop-blur-sm border-primary/30">
            <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
              <ShieldCheck size={24} className="text-primary" weight="duotone" />
              Privacy & Preferences
            </h3>

            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg border border-border">
                <div className="flex-1">
                  <Label htmlFor="settings-notifications" className="text-base font-semibold">
                    Enable Notifications
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Receive reminders for logging progress and dosing schedules
                  </p>
                </div>
                <Switch
                  id="settings-notifications"
                  checked={preferences.notifications}
                  onCheckedChange={(checked) =>
                    setPreferences((prev) => ({ ...prev, notifications: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg border border-border">
                <div className="flex-1">
                  <Label htmlFor="settings-privacy-mode" className="text-base font-semibold">
                    Privacy Mode
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Hide sensitive augmentation details in previews and shared views
                  </p>
                </div>
                <Switch
                  id="settings-privacy-mode"
                  checked={preferences.privacyMode}
                  onCheckedChange={(checked) =>
                    setPreferences((prev) => ({ ...prev, privacyMode: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg border border-border">
                <div className="flex-1">
                  <Label htmlFor="settings-data-sharing" className="text-base font-semibold">
                    Anonymous Data Sharing
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Help improve BioAugment AI by sharing anonymized usage data
                  </p>
                </div>
                <Switch
                  id="settings-data-sharing"
                  checked={preferences.dataSharing}
                  onCheckedChange={(checked) =>
                    setPreferences((prev) => ({ ...prev, dataSharing: checked }))
                  }
                />
              </div>

              <Button 
                onClick={handleSavePreferences}
                className="bg-accent hover:bg-accent/90 text-accent-foreground glow-accent"
              >
                <FloppyDisk size={20} weight="fill" className="mr-2" />
                Save Preferences
              </Button>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <TwoFactorSetup
        isOpen={show2FASetup}
        onClose={() => setShow2FASetup(false)}
        username={username}
        onComplete={handle2FAComplete}
      />
    </div>
  )
}
