declare const spark: typeof window.spark

export interface AuthProvider {
  id: 'github' | 'google' | 'email'
  name: string
}

export interface AuthUser {
  id: string
  username: string
  email: string
  avatarUrl?: string
  provider: AuthProvider['id']
  accessToken?: string
}

export interface AuthResult {
  success: boolean
  user?: AuthUser
  error?: string
}

class AuthService {
  private storageKey = 'bioaugment-auth'
  
  async loginWithGitHub(): Promise<AuthResult> {
    try {
      const user = await spark.user()
      
      if (!user || !user.login) {
        return {
          success: false,
          error: 'GitHub authentication failed. Please ensure you are logged into GitHub.'
        }
      }

      const authUser: AuthUser = {
        id: String(user.id),
        username: user.login,
        email: user.email || `${user.login}@github.user`,
        avatarUrl: user.avatarUrl || undefined,
        provider: 'github'
      }

      this.saveAuthUser(authUser)
      
      return {
        success: true,
        user: authUser
      }
    } catch (error) {
      console.error('GitHub auth error:', error)
      return {
        success: false,
        error: 'Failed to authenticate with GitHub. Please try again.'
      }
    }
  }

  async loginWithGoogle(): Promise<AuthResult> {
    try {
      const width = 500
      const height = 600
      const left = window.screenX + (window.outerWidth - width) / 2
      const top = window.screenY + (window.outerHeight - height) / 2
      
      const popup = window.open(
        'about:blank',
        'Google Login',
        `width=${width},height=${height},left=${left},top=${top}`
      )

      if (!popup) {
        return {
          success: false,
          error: 'Popup blocked. Please allow popups for this site.'
        }
      }

      popup.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Google Login</title>
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                display: flex;
                align-items: center;
                justify-content: center;
                height: 100vh;
                margin: 0;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
              }
              .container {
                text-align: center;
                padding: 2rem;
              }
              .message {
                font-size: 1.2rem;
                margin-bottom: 1rem;
              }
              .info {
                font-size: 0.9rem;
                opacity: 0.9;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="message">🔐 Google Authentication</div>
              <div class="info">Google OAuth is not available in this environment.</div>
              <div class="info" style="margin-top: 1rem;">Please use GitHub login or email signup instead.</div>
            </div>
            <script>
              setTimeout(() => {
                window.close();
              }, 3000);
            </script>
          </body>
        </html>
      `)

      return {
        success: false,
        error: 'Google OAuth is not available. Please use GitHub login or email signup.'
      }
    } catch (error) {
      console.error('Google auth error:', error)
      return {
        success: false,
        error: 'Failed to authenticate with Google. Please try again.'
      }
    }
  }

  async loginWithEmail(username: string, email: string, password: string): Promise<AuthResult> {
    try {
      if (!username.trim() || !email.trim() || !password.trim()) {
        return {
          success: false,
          error: 'Please fill in all fields'
        }
      }

      if (password.length < 8) {
        return {
          success: false,
          error: 'Password must be at least 8 characters'
        }
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) {
        return {
          success: false,
          error: 'Please enter a valid email address'
        }
      }

      const authUser: AuthUser = {
        id: Date.now().toString(),
        username,
        email,
        provider: 'email'
      }

      this.saveAuthUser(authUser)
      
      return {
        success: true,
        user: authUser
      }
    } catch (error) {
      console.error('Email auth error:', error)
      return {
        success: false,
        error: 'Failed to create account. Please try again.'
      }
    }
  }

  async validateLogin(email: string, password: string): Promise<AuthResult> {
    try {
      if (!email.trim() || !password.trim()) {
        return {
          success: false,
          error: 'Please enter your credentials'
        }
      }

      const savedAuth = this.getSavedAuthUser()
      if (!savedAuth) {
        return {
          success: false,
          error: 'No account found. Please sign up first.'
        }
      }

      if (savedAuth.email !== email) {
        return {
          success: false,
          error: 'Invalid email or password'
        }
      }

      return {
        success: true,
        user: savedAuth
      }
    } catch (error) {
      console.error('Login validation error:', error)
      return {
        success: false,
        error: 'Failed to log in. Please try again.'
      }
    }
  }

  async tryGitHubAuth(): Promise<AuthUser | null> {
    try {
      const user = await spark.user()
      if (user && user.login) {
        const authUser: AuthUser = {
          id: String(user.id),
          username: user.login,
          email: user.email || `${user.login}@github.user`,
          avatarUrl: user.avatarUrl || undefined,
          provider: 'github'
        }
        this.saveAuthUser(authUser)
        return authUser
      }
    } catch (error) {
      console.log('GitHub auth not available:', error)
    }
    return null
  }

  private saveAuthUser(user: AuthUser): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(user))
    } catch (error) {
      console.error('Failed to save auth user:', error)
    }
  }

  getSavedAuthUser(): AuthUser | null {
    try {
      const saved = localStorage.getItem(this.storageKey)
      if (saved) {
        return JSON.parse(saved)
      }
    } catch (error) {
      console.error('Failed to load auth user:', error)
    }
    return null
  }

  logout(): void {
    try {
      localStorage.removeItem(this.storageKey)
    } catch (error) {
      console.error('Failed to logout:', error)
    }
  }

  isAuthenticated(): boolean {
    return this.getSavedAuthUser() !== null
  }
}

export const authService = new AuthService()
