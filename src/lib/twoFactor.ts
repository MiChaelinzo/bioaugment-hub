export function generateSecret(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let secret = ''
  const randomBytes = new Uint8Array(20)
  crypto.getRandomValues(randomBytes)
  
  for (let i = 0; i < 32; i++) {
    secret += chars[randomBytes[i % 20] % 32]
  }
  
  return secret
}

export function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = []
  
  for (let i = 0; i < count; i++) {
    const randomBytes = new Uint8Array(4)
    crypto.getRandomValues(randomBytes)
    
    const code = Array.from(randomBytes)
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
      .match(/.{1,4}/g)
      ?.join('-') || ''
    
    codes.push(code)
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
    bytes[i] = parseInt(bits.substr(i * 8, 8), 2)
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

function dynamicTruncate(hash: Uint8Array): number {
  const offset = hash[hash.length - 1] & 0xf
  const binary = 
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff)
  
  return binary % 1000000
}

export async function generateTOTP(secret: string, window: number = 0): Promise<string> {
  const epoch = Math.floor(Date.now() / 1000)
  const time = Math.floor(epoch / 30) + window
  
  const timeBytes = new Uint8Array(8)
  for (let i = 7; i >= 0; i--) {
    timeBytes[i] = time & 0xff
    time >> 8
  }
  
  const key = base32Decode(secret)
  const hash = await hmacSha1(key, timeBytes)
  const code = dynamicTruncate(hash)
  
  return code.toString().padStart(6, '0')
}

export async function verifyTOTP(secret: string, token: string, windowSize: number = 1): Promise<boolean> {
  for (let i = -windowSize; i <= windowSize; i++) {
    const validToken = await generateTOTP(secret, i)
    if (validToken === token) {
      return true
    }
  }
  return false
}

export function verifyBackupCode(backupCodes: string[], code: string): { valid: boolean; remainingCodes: string[] } {
  const normalizedCode = code.replace(/[\s-]/g, '').toUpperCase()
  const normalizedCodes = backupCodes.map(c => c.replace(/[\s-]/g, '').toUpperCase())
  
  const index = normalizedCodes.indexOf(normalizedCode)
  
  if (index !== -1) {
    const remainingCodes = [...backupCodes]
    remainingCodes.splice(index, 1)
    return { valid: true, remainingCodes }
  }
  
  return { valid: false, remainingCodes: backupCodes }
}
