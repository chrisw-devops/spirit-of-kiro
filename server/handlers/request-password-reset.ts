import { RequestPasswordResetMessage, ConnectionState } from '../types';
import { getUserByEmail, savePasswordResetToken } from '../state/user-store';

interface RequestPasswordResetResponse {
  type: string;
  body?: any;
}

// Token validity duration: 1 hour
const TOKEN_VALIDITY_MS = 60 * 60 * 1000;

export default async function handleRequestPasswordReset(
  _state: ConnectionState,
  data: RequestPasswordResetMessage
): Promise<RequestPasswordResetResponse> {
  try {
    const { email } = data.body;

    if (!email) {
      return {
        type: 'request_password_reset_failure',
        body: '`email` is required'
      };
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        type: 'request_password_reset_failure',
        body: 'Invalid email format'
      };
    }

    // Check if user exists
    const user = await getUserByEmail(email);
    
    // For security reasons, we don't reveal whether the email exists or not
    // We always return success to prevent email enumeration attacks
    if (!user) {
      // Still return success to prevent email enumeration
      return {
        type: 'request_password_reset_success',
        body: 'If an account with that email exists, a password reset link has been sent.'
      };
    }

    // Generate unique reset token
    const token = crypto.randomUUID();
    
    // Calculate expiration time
    const expiresAt = new Date(Date.now() + TOKEN_VALIDITY_MS).toISOString();

    // Save the token
    await savePasswordResetToken(email, token, expiresAt);

    // In a real application, you would send an email here with the reset link
    // For this implementation, we log the token for testing purposes
    console.log(`Password reset token generated for ${email}: ${token}`);

    return {
      type: 'request_password_reset_success',
      body: 'If an account with that email exists, a password reset link has been sent.'
    };
  } catch (error: any) {
    console.error('Request password reset error:', error);
    return {
      type: 'request_password_reset_failure',
      body: error.message || 'An error occurred while processing your request'
    };
  }
}
