# Authentication System Documentation

## Overview

BioAugment AI now includes a full-featured authentication system with support for multiple login methods:

- **GitHub OAuth** - Authenticate using your GitHub account
- **Google OAuth** - Authenticate using your Google account (informational, shows unavailability message)
- **Email/Password** - Traditional email and password registration

## Features

### 🔐 Multi-Provider Authentication
- **GitHub Integration**: Uses the Spark SDK's `spark.user()` API to authenticate GitHub users automatically
- **Email Registration**: Secure email/password signup with validation
- **Persistent Sessions**: Authentication state persists across browser sessions

### ✨ User Experience
- Beautiful animated welcome page
- Smooth transitions between welcome and auth screens
- Loading states for all authentication actions
- Clear error messaging
- "Remember me" functionality
- Forgot password link (UI ready)

### 🛡️ Security Features
- Password minimum length validation (8 characters)
- Email format validation
- Secure session storage
- Protected routes - redirects to login if not authenticated

## How It Works

### GitHub Authentication

When a user clicks "GitHub" login:

1. The system calls `spark.user()` API
2. If the user is logged into GitHub in their Spark environment, authentication succeeds
3. User profile is created with GitHub username, email, and avatar
4. Session is persisted to localStorage
5. User proceeds to onboarding or main app

### Email Authentication

When a user signs up with email:

1. Validates all required fields are filled
2. Checks password meets minimum requirements (8 chars)
3. Validates email format
4. Creates user profile with provided information
5. Stores authentication in localStorage
6. Proceeds to onboarding flow

### Login Flow

When returning users log in:

1. System checks for existing session in localStorage
2. If found, validates against stored credentials
3. On success, restores user session
4. On failure, shows appropriate error message

## Code Structure

### `/src/lib/auth.ts`
Main authentication service that handles:
- GitHub OAuth via Spark SDK
- Google OAuth (informational popup)
- Email/password registration
- Login validation
- Session persistence
- Logout functionality

### `/src/components/WelcomePage.tsx`
Beautiful welcome and authentication UI:
- Animated welcome screen with feature highlights
- Login/signup forms with validation
- Social auth buttons
- Smooth transitions

### `/src/App.tsx`
Main app integration:
- Checks for existing auth on mount
- Handles GitHub auto-authentication
- Manages user profile state
- Protects routes

## Usage Examples

### Checking Authentication Status

```typescript
import { authService } from '@/lib/auth'

// Check if user is authenticated
if (authService.isAuthenticated()) {
  // User is logged in
}

// Get current user
const user = authService.getSavedAuthUser()
if (user) {
  console.log(`Welcome ${user.username}!`)
}
```

### Implementing Logout

```typescript
import { authService } from '@/lib/auth'

const handleLogout = () => {
  authService.logout()
  // Redirect to welcome page or update UI
}
```

### Automatic GitHub Authentication

```typescript
import { authService } from '@/lib/auth'

// Try to authenticate with GitHub automatically
const user = await authService.tryGitHubAuth()
if (user) {
  console.log(`GitHub user ${user.username} authenticated`)
}
```

## User Flow

### New User Journey
1. **Welcome Screen** → Beautiful landing page with feature highlights
2. **Click "Get Started"** → Navigate to auth screen
3. **Choose Auth Method**:
   - GitHub: Instant authentication if logged into GitHub
   - Google: Shows informational message about availability
   - Email: Fill registration form and create account
4. **Onboarding Flow** → Complete profile setup, API keys, preferences
5. **Main Application** → Full access to BioAugment AI features

### Returning User Journey
1. **App Loads** → Checks for existing session
2. **Session Found** → Automatically logs in
3. **Main Application** → Direct access to features

### Manual Login Journey
1. **Welcome Screen** → Click "Get Started"
2. **Auth Screen** → Toggle to "Sign In" mode
3. **Enter Credentials** → Email and password
4. **Login** → Validates against stored credentials
5. **Main Application** → Access granted

## API Integration

The authentication system is designed to work with the Spark SDK:

```typescript
// GitHub user info from Spark SDK
const user = await spark.user()
// Returns: { id, login, email, avatarUrl, isOwner }
```

This provides seamless integration with GitHub's authentication when running in the Spark environment.

## Security Considerations

### Current Implementation
- ✅ Client-side validation
- ✅ Session persistence
- ✅ Password requirements
- ✅ Email format validation
- ✅ Secure credential checking

### Future Enhancements
- Add password hashing (bcrypt or similar)
- Implement JWT tokens for session management
- Add password reset functionality
- Implement 2FA for email accounts
- Add OAuth refresh token handling
- Rate limiting on login attempts

## Testing

### Test GitHub Authentication
1. Ensure you're logged into GitHub in your Spark environment
2. Click "GitHub" button on auth screen
3. Should automatically authenticate and proceed

### Test Email Registration
1. Click "Get Started" on welcome screen
2. Fill in username, email (format: user@example.com), and password (min 8 chars)
3. Click "Create Account"
4. Should proceed to onboarding

### Test Login
1. After creating an account, log out
2. Return to welcome screen
3. Click "Get Started" and toggle to "Sign In"
4. Enter registered email and password
5. Should authenticate and proceed to app

## Troubleshooting

### GitHub Authentication Not Working
- **Cause**: Not logged into GitHub in Spark environment
- **Solution**: Ensure GitHub authentication is available in your Spark workspace

### Email Authentication Failing
- **Cause**: Invalid email format or password too short
- **Solution**: Use valid email format and password with minimum 8 characters

### Session Not Persisting
- **Cause**: LocalStorage is disabled or cleared
- **Solution**: Check browser settings allow localStorage

### Can't Login After Signup
- **Cause**: Using different email address
- **Solution**: Use exact email address used during signup

## Future Development

### Planned Features
- [ ] Backend authentication server
- [ ] Database user storage
- [ ] Password reset via email
- [ ] Social profile data import
- [ ] Multi-device session management
- [ ] Security audit logging
- [ ] Enhanced password requirements
- [ ] Biometric authentication (fingerprint, face ID)

### Integration Opportunities
- AWS Cognito for user pool management
- Amazon Nova AI for security threat detection
- Enhanced profile recommendations based on auth provider

## Support

For issues or questions about authentication:
1. Check this documentation
2. Review the code in `/src/lib/auth.ts`
3. Test with different authentication methods
4. Check browser console for error messages

---

**Note**: This authentication system is designed for the BioAugment AI platform and integrates seamlessly with the Spark SDK and Amazon Nova AI features.
