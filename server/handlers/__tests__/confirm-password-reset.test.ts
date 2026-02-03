import { describe, beforeAll, afterAll, expect, test } from 'bun:test';
import { eventToData, formatMessage, once, setupDatabase } from '../../__tests__/util';
import { savePasswordResetToken } from '../../state/user-store';

let socket: WebSocket;

beforeAll(async () => {
  await setupDatabase();
  // amazonq-ignore-next-line
  socket = new WebSocket("ws://localhost:8080");

  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
});

afterAll(() => {
  if (socket) {
    socket.close();
  }
});

describe('Confirm Password Reset handler', () => {
  test('should handle missing token during password reset confirmation', async () => {
    socket.send(formatMessage('confirm-password-reset', {
      newPassword: 'NewPassword123!'
    }));
    const event = await once(socket, 'message');
    const data = eventToData(event);
    expect(data.type).toEqual('confirm_password_reset_failure');
    expect(data.body).toContain('`token` is required');
  });

  test('should handle missing new password during password reset confirmation', async () => {
    socket.send(formatMessage('confirm-password-reset', {
      token: 'some-token'
    }));
    const event = await once(socket, 'message');
    const data = eventToData(event);
    expect(data.type).toEqual('confirm_password_reset_failure');
    expect(data.body).toContain('`newPassword` is required');
  });

  test('should reject password that is too short', async () => {
    socket.send(formatMessage('confirm-password-reset', {
      token: 'some-token',
      newPassword: 'short'
    }));
    const event = await once(socket, 'message');
    const data = eventToData(event);
    expect(data.type).toEqual('confirm_password_reset_failure');
    expect(data.body).toContain('at least 8 characters');
  });

  test('should handle invalid token', async () => {
    socket.send(formatMessage('confirm-password-reset', {
      token: 'invalid-token-that-does-not-exist',
      newPassword: 'NewPassword123!'
    }));
    const event = await once(socket, 'message');
    const data = eventToData(event);
    expect(data.type).toEqual('confirm_password_reset_failure');
    expect(data.body).toContain('Invalid or expired reset token');
  });

  test('should handle expired token', async () => {
    const testUser = {
      username: 'expiredtokenuser@example.com',
      password: process.env.TEST_PASSWORD || 'Test-password1!'
    };

    // First signup the test user
    socket.send(formatMessage('signup', testUser));
    const signupEvent = await once(socket, 'message');
    const signupData = eventToData(signupEvent);
    expect(signupData.type).toEqual('signup_success');

    // Create an expired token directly in the database
    const expiredToken = 'expired-test-token';
    const expiredTime = new Date(Date.now() - 1000).toISOString(); // 1 second ago
    await savePasswordResetToken(testUser.username, expiredToken, expiredTime);

    // Try to use the expired token
    socket.send(formatMessage('confirm-password-reset', {
      token: expiredToken,
      newPassword: 'NewPassword123!'
    }));
    const confirmEvent = await once(socket, 'message');
    const confirmData = eventToData(confirmEvent);
    expect(confirmData.type).toEqual('confirm_password_reset_failure');
    expect(confirmData.body).toContain('expired');
  }, 10000);

  test('should successfully reset password with valid token', async () => {
    const testUser = {
      username: 'validresetuser@example.com',
      password: process.env.TEST_PASSWORD || 'Test-password1!'
    };

    // First signup the test user
    socket.send(formatMessage('signup', testUser));
    const signupEvent = await once(socket, 'message');
    const signupData = eventToData(signupEvent);
    expect(signupData.type).toEqual('signup_success');

    // Create a valid token directly in the database
    const validToken = 'valid-test-token';
    const futureTime = new Date(Date.now() + 3600000).toISOString(); // 1 hour from now
    await savePasswordResetToken(testUser.username, validToken, futureTime);

    // Use the valid token to reset password
    const newPassword = 'NewSecurePassword123!';
    socket.send(formatMessage('confirm-password-reset', {
      token: validToken,
      newPassword: newPassword
    }));
    const confirmEvent = await once(socket, 'message');
    const confirmData = eventToData(confirmEvent);
    expect(confirmData.type).toEqual('confirm_password_reset_success');
    expect(confirmData.body).toContain('successfully reset');

    // Try to sign in with the new password
    socket.send(formatMessage('signin', {
      username: testUser.username,
      password: newPassword
    }));
    const signinEvent = await once(socket, 'message');
    const signinData = eventToData(signinEvent);
    expect(signinData.type).toEqual('signin_success');
  }, 15000);

  test('should reject reuse of already used token', async () => {
    const testUser = {
      username: 'reusetoken@example.com',
      password: process.env.TEST_PASSWORD || 'Test-password1!'
    };

    // First signup the test user
    socket.send(formatMessage('signup', testUser));
    const signupEvent = await once(socket, 'message');
    const signupData = eventToData(signupEvent);
    expect(signupData.type).toEqual('signup_success');

    // Create a valid token directly in the database
    const reuseToken = 'reuse-test-token';
    const futureTime = new Date(Date.now() + 3600000).toISOString();
    await savePasswordResetToken(testUser.username, reuseToken, futureTime);

    // Use the token once
    socket.send(formatMessage('confirm-password-reset', {
      token: reuseToken,
      newPassword: 'FirstNewPassword123!'
    }));
    const firstConfirmEvent = await once(socket, 'message');
    const firstConfirmData = eventToData(firstConfirmEvent);
    expect(firstConfirmData.type).toEqual('confirm_password_reset_success');

    // Try to reuse the same token
    socket.send(formatMessage('confirm-password-reset', {
      token: reuseToken,
      newPassword: 'SecondNewPassword123!'
    }));
    const secondConfirmEvent = await once(socket, 'message');
    const secondConfirmData = eventToData(secondConfirmEvent);
    expect(secondConfirmData.type).toEqual('confirm_password_reset_failure');
    expect(secondConfirmData.body).toContain('Invalid or expired reset token');
  }, 15000);
});
