export function generateSecret(): string {
  const base32chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let secret = ''
  const randomBytes = new Uint8Array(32)
  crypto.getRandomValues(randomBytes)
  
  for (let i = 0; i < 32; i++) {
    secret += base32chars[randomBytes[i] % 32]
  }
  
  return secret
}

export function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] =[]
  const randomBytes = new Uint8Array(count * 4)
  crypto.getRandomValues(randomBytes)
  
  for (let i = 0; i < count; i++) {
    const chunk = Array.from(randomBytes.slice(i * 4, i * 4 + 4))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
    codes.push(`${chunk.slice(0, 4)}-${chunk.slice(4)}`)
  }
  
  return codes
}

export function generateQRCodeURL(secret: string, username: string, issuer: string = 'BioAugment AI'): string {
  const otpauthURL = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(username)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(otpauthURL)}`
}

function base32Decode(base32: string): Uint8Array {
  const base32chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const cleanedBase32 = base32.replace(/=+$/, '').toUpperCase()
  
  let bits = ''
  for (const char of cleanedBase32) {
    const val = base32chars.indexOf(char)
    if (val === -1) continue
    bits += val.toString(2).padStart(5, '0')
  }
  
  const bytes = new Uint8Array(Math.floor(bits.length / 8))
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(bits.substring(i * 8, i * 8 + 8), 2)
  }
  
  return bytes
}

async function hmacSha1(key: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, message.buffer as ArrayBuffer)
  return new Uint8Array(signature)
}

export async function verifyTOTP(token: string, secret: string): Promise<boolean> {
  const key = base32Decode(secret)
  const timeStep = 30
  const t = Math.floor(Date.now() / 1000 / timeStep)
  
  for (let i = -1; i <= 1; i++) {
    const step = t + i
    const message = new Uint8Array(8)
    
    let tempStep = step
    for (let j = 7; j >= 0; j--) {
      message[j] = tempStep & 0xff
      tempStep = Math.floor(tempStep / 256)
    }
    
    const hash = await hmacSha1(key, message)
    
    const offset = hash[19] & 0xf
    const code = (
      ((hash[offset] & 0x7f) << 24) |
      ((hash[offset + 1] & 0xff) << 16) |
      ((hash[offset + 2] & 0xff) << 8) |
      (hash[offset + 3] & 0xff)
    ) % 1000000
    
    const tokenStr = code.toString().padStart(6, '0')
    if (token === tokenStr) return true
  }
  
  return false
}

export function verifyBackupCode(code: string, backupCodes: string[]): { valid: boolean; remainingCodes: string[] } {
  const normalizedCode = code.trim().toLowerCase()
  const normalizedBackupCodes = backupCodes.map(c => c.toLowerCase())
  
  const index = normalizedBackupCodes.indexOf(normalizedCode)
  
  if (index === -1) {
    return { valid: false, remainingCodes: backupCodes }
  }
  
  const remainingCodes = [...backupCodes]
  remainingCodes.splice(index, 1)
  
  return { valid: true, remainingCodes }
}
