import { ConfirmPasswordResetMessage, ConnectionState } from '../types';
import { 
  getPasswordResetToken, 
  deletePasswordResetToken, 
  getUserByEmail, 
  updateUserPassword 
} from '../state/user-store';
import { hashPassword } from '../utils/password';

interface ConfirmPasswordResetResponse {
  type: string;
  body?: any;
}

export default async function handleConfirmPasswordReset(
  _state: ConnectionState,
  data: ConfirmPasswordResetMessage
): Promise<ConfirmPasswordResetResponse> {
  try {
    const { token, newPassword } = data.body;

    if (!token) {
      return {
        type: 'confirm_password_reset_failure',
        body: '`token` is required'
      };
    }

    if (!newPassword) {
      return {
        type: 'confirm_password_reset_failure',
        body: '`newPassword` is required'
      };
    }

    // Validate password strength
    if (newPassword.length < 8) {
      return {
        type: 'confirm_password_reset_failure',
        body: 'Password must be at least 8 characters long'
      };
    }

    // Get the token from the database
    const tokenData = await getPasswordResetToken(token);

    if (!tokenData) {
      return {
        type: 'confirm_password_reset_failure',
        body: 'Invalid or expired reset token'
      };
    }

    // Check if token has expired
    const expiresAt = new Date(tokenData.expiresAt);
    if (expiresAt < new Date()) {
      // Delete the expired token
      await deletePasswordResetToken(token);
      return {
        type: 'confirm_password_reset_failure',
        body: 'Reset token has expired. Please request a new password reset.'
      };
    }

    // Get the user by email
    const user = await getUserByEmail(tokenData.email);
    if (!user) {
      // Delete the token since the user no longer exists
      await deletePasswordResetToken(token);
      return {
        type: 'confirm_password_reset_failure',
        body: 'User account not found'
      };
    }

    // Hash the new password
    const hashedPassword = await hashPassword(newPassword);

    // Update the user's password
    await updateUserPassword(user.userId, hashedPassword);

    // Delete the used token to prevent reuse
    await deletePasswordResetToken(token);

    console.log(`Password successfully reset for user: ${tokenData.email}`);

    return {
      type: 'confirm_password_reset_success',
      body: 'Password has been successfully reset. You can now sign in with your new password.'
    };
  } catch (error: any) {
    console.error('Confirm password reset error:', error);
    return {
      type: 'confirm_password_reset_failure',
      body: error.message || 'An error occurred while resetting your password'
    };
  }
}
