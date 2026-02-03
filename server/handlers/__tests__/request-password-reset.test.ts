import { describe, beforeAll, afterAll, expect, test } from 'bun:test';
import { eventToData, formatMessage, once, setupDatabase } from '../../__tests__/util';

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

describe('Request Password Reset handler', () => {
  test('should handle missing email during password reset request', async () => {
    socket.send(formatMessage('request-password-reset', {}));
    const event = await once(socket, 'message');
    const data = eventToData(event);
    expect(data.type).toEqual('request_password_reset_failure');
    expect(data.body).toContain('`email` is required');
  });

  test('should handle invalid email format', async () => {
    socket.send(formatMessage('request-password-reset', {
      email: 'invalid-email'
    }));
    const event = await once(socket, 'message');
    const data = eventToData(event);
    expect(data.type).toEqual('request_password_reset_failure');
    expect(data.body).toContain('Invalid email format');
  });

  test('should return success for non-existent email (prevent enumeration)', async () => {
    socket.send(formatMessage('request-password-reset', {
      email: 'nonexistent@example.com'
    }));
    const event = await once(socket, 'message');
    const data = eventToData(event);
    expect(data.type).toEqual('request_password_reset_success');
    expect(data.body).toContain('If an account with that email exists');
  });

  test('should successfully generate reset token for existing user', async () => {
    const testUser = {
      username: 'resetuser@example.com',
      password: process.env.TEST_PASSWORD || 'Test-password1!'
    };

    // First signup the test user
    socket.send(formatMessage('signup', testUser));
    const signupEvent = await once(socket, 'message');
    const signupData = eventToData(signupEvent);
    expect(signupData.type).toEqual('signup_success');

    // Request password reset
    socket.send(formatMessage('request-password-reset', {
      email: testUser.username
    }));
    const resetEvent = await once(socket, 'message');
    const resetData = eventToData(resetEvent);
    expect(resetData.type).toEqual('request_password_reset_success');
    expect(resetData.body).toContain('If an account with that email exists');
  }, 10000);
});
