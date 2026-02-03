<template>
  <div class="auth-screen">
    <div class="utility-buttons-top">
      <button class="source-button" @click="openSourceCode">Source</button>
      <button class="guide-button" @click="openGuide">Guide</button>
    </div>
    <div class="auth-wrapper">
      <router-link to="/signin" class="back-link">← Back to Login</router-link>
      <div class="auth-container">
        <h1>Reset Password</h1>
        
        <p class="description">
          Enter your new password below.
        </p>

        <form v-if="!resetSuccess" @submit.prevent="handleSubmit" class="auth-form">
          <div class="form-group">
            <label for="newPassword">New Password</label>
            <input 
              type="password" 
              id="newPassword" 
              v-model="newPassword" 
              required
              autocomplete="new-password"
              placeholder="Enter new password"
              @input="validatePassword"
            />
            <div class="password-requirements">
              <div class="requirement" :class="{ met: passwordValidation.length }">
                ✓ At least 8 characters
              </div>
              <div class="requirement" :class="{ met: passwordValidation.lowercase }">
                ✓ Contains lowercase letter
              </div>
              <div class="requirement" :class="{ met: passwordValidation.uppercase }">
                ✓ Contains uppercase letter
              </div>
              <div class="requirement" :class="{ met: passwordValidation.number }">
                ✓ Contains number
              </div>
              <div class="requirement" :class="{ met: passwordValidation.symbol }">
                ✓ Contains symbol
              </div>
            </div>
          </div>

          <div class="form-group">
            <label for="confirmPassword">Confirm New Password</label>
            <input 
              type="password" 
              id="confirmPassword" 
              v-model="confirmPassword" 
              required
              autocomplete="new-password"
              placeholder="Confirm new password"
            />
            <div v-if="confirmPassword && !passwordsMatch" class="password-mismatch">
              Passwords do not match
            </div>
          </div>

          <div v-if="error" class="error-message">
            {{ error }}
          </div>

          <button 
            type="submit" 
            class="submit-button"
            :disabled="!isFormValid || isLoading"
            :class="{ 'disabled': !isFormValid || isLoading }"
          >
            {{ isLoading ? 'Resetting...' : 'Reset Password' }}
          </button>
        </form>

        <div v-else class="success-container">
          <div class="success-message">
            <span class="success-icon">✓</span>
            <p>{{ successMessage }}</p>
          </div>
          <router-link to="/signin" class="submit-button return-button">
            Sign In
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onUnmounted, onMounted, computed } from 'vue'
import { useGameStore } from '../stores/game'
import { useRoute, useRouter } from 'vue-router'

const gameStore = useGameStore()
const route = useRoute()
const router = useRouter()

const newPassword = ref('')
const confirmPassword = ref('')
const error = ref('')
const successMessage = ref('')
const resetSuccess = ref(false)
const isLoading = ref(false)

// Get token from URL parameter
const token = computed(() => route.params.token as string)

// Validate that we have a token
onMounted(() => {
  if (!token.value) {
    error.value = 'Invalid reset link. Please request a new password reset.';
  }
});

// Store listener IDs
let successListenerId: string | null = null;
let failureListenerId: string | null = null;

// Setup event listeners
const setupListeners = () => {
  // Remove any existing listeners first
  removeListeners();
  
  successListenerId = gameStore.addEventListener('confirm_password_reset_success', (data) => {
    isLoading.value = false;
    successMessage.value = data || 'Your password has been successfully reset.';
    resetSuccess.value = true;
    removeListeners();
  })
  
  failureListenerId = gameStore.addEventListener('confirm_password_reset_failure', (data) => {
    isLoading.value = false;
    error.value = data || 'An error occurred while resetting your password';
    removeListeners();
  })
}

// Cleanup event listeners
const removeListeners = () => {
  if (successListenerId) {
    gameStore.removeEventListener('confirm_password_reset_success', successListenerId)
    successListenerId = null;
  }
  if (failureListenerId) {
    gameStore.removeEventListener('confirm_password_reset_failure', failureListenerId)
    failureListenerId = null;
  }
}

const passwordValidation = ref({
  length: false,
  lowercase: false,
  uppercase: false,
  number: false,
  symbol: false
})

const validatePassword = () => {
  const pass = newPassword.value
  passwordValidation.value = {
    length: pass.length >= 8,
    lowercase: /[a-z]/.test(pass),
    uppercase: /[A-Z]/.test(pass),
    number: /[0-9]/.test(pass),
    symbol: /[!@#$%^&*(),.?":{}|<>]/.test(pass)
  }
}

const passwordsMatch = computed(() => {
  return newPassword.value === confirmPassword.value;
})

const openSourceCode = () => {
  window.open('https://github.com/kirodotdev/spirit-of-kiro/', '_blank')
}

const openGuide = () => {
  window.open('https://kiro.dev/docs/guides/learn-by-playing/', '_blank')
}

const handleSubmit = async () => {
  error.value = ''
  
  // Validate password requirements
  if (!Object.values(passwordValidation.value).every(Boolean)) {
    error.value = 'Password does not meet all requirements';
    return;
  }

  // Validate passwords match
  if (!passwordsMatch.value) {
    error.value = 'Passwords do not match';
    return;
  }

  // Validate token exists
  if (!token.value) {
    error.value = 'Invalid reset link. Please request a new password reset.';
    return;
  }

  isLoading.value = true
  
  try {
    if (!gameStore.ws) {
      // Try to reconnect if WebSocket is not available
      gameStore.reconnect()
      throw new Error('No WebSocket connection available. Attempting to reconnect...')
    }

    // Setup listeners before sending message
    setupListeners();

    const message = {
      type: 'confirm-password-reset',
      body: {
        token: token.value,
        newPassword: newPassword.value
      }
    }

    // Send password reset confirmation
    gameStore.ws.send(JSON.stringify(message))
  } catch (e: any) {
    isLoading.value = false
    error.value = e.message || 'An error occurred'
  }
}

// Setup connection status listeners
let connectionListenerId: string | null = null;
let reconnectFailedId: string | null = null;

onMounted(() => {
  // Listen for connection status changes
  connectionListenerId = gameStore.addEventListener('reconnect-attempt', (data) => {
    error.value = `Connection lost. Reconnecting... (${data.attempt}/${data.maxAttempts})`;
  });
  
  reconnectFailedId = gameStore.addEventListener('reconnect-failed', () => {
    error.value = 'Failed to reconnect. Please try again later.';
    isLoading.value = false;
  });
});

// Cleanup listeners when component is unmounted
onUnmounted(() => {
  removeListeners();
  
  // Clean up connection status listeners
  if (connectionListenerId) {
    gameStore.removeEventListener('reconnect-attempt', connectionListenerId);
  }
  
  if (reconnectFailedId) {
    gameStore.removeEventListener('reconnect-failed', reconnectFailedId);
  }
})

const isFormValid = computed(() => {
  return token.value && 
         Object.values(passwordValidation.value).every(Boolean) && 
         passwordsMatch.value;
})
</script>

<style scoped>
.auth-screen {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.auth-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 400px;
}

.back-link {
  color: #4CAF50;
  text-decoration: none;
  font-size: 0.9rem;
  transition: color 0.3s;
  margin-bottom: 1rem;
  align-self: flex-start;
}

.back-link:hover {
  color: #45a049;
}

.auth-container {
  background: #1a1a1a;
  padding: 2rem;
  border-radius: 8px;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.5);
}

h1 {
  color: #fff;
  text-align: center;
  margin-bottom: 1rem;
}

.description {
  color: #aaa;
  text-align: center;
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
  line-height: 1.5;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

label {
  color: #fff;
  font-size: 0.9rem;
}

input {
  padding: 0.75rem;
  border-radius: 4px;
  border: 1px solid #333;
  background: #222;
  color: #fff;
  font-size: 1rem;
}

input:focus {
  outline: none;
  border-color: #4CAF50;
}

input::placeholder {
  color: #666;
}

.password-requirements {
  margin-top: 0.5rem;
  font-size: 0.8rem;
  color: #666;
}

.requirement {
  margin: 0.2rem 0;
  color: #666;
}

.requirement.met {
  color: #4CAF50;
}

.password-mismatch {
  color: #ff4444;
  font-size: 0.8rem;
  margin-top: 0.25rem;
}

.submit-button {
  padding: 0.75rem;
  background: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.3s;
  text-decoration: none;
  text-align: center;
  display: block;
}

.submit-button:hover {
  background: #45a049;
}

.submit-button.disabled {
  background: #666;
  cursor: not-allowed;
  opacity: 0.7;
}

.submit-button.disabled:hover {
  background: #666;
}

.error-message {
  color: #ff4444;
  text-align: center;
  font-size: 0.9rem;
  margin-top: 0.5rem;
}

.success-container {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.success-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: rgba(76, 175, 80, 0.1);
  border-radius: 8px;
  border: 1px solid rgba(76, 175, 80, 0.3);
}

.success-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: #4CAF50;
  color: white;
  border-radius: 50%;
  font-size: 1.5rem;
}

.success-message p {
  color: #4CAF50;
  text-align: center;
  font-size: 0.95rem;
  line-height: 1.5;
  margin: 0;
}

.return-button {
  margin-top: 0.5rem;
}

.utility-buttons-top {
  position: absolute;
  top: 20px;
  right: 20px;
  display: flex;
  gap: 10px;
  z-index: 1001;
}

.source-button {
  padding: 8px 16px;
  background-color: #2196F3;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background-color 0.3s;
}

.source-button:hover {
  background-color: #1976D2;
}

.guide-button {
  padding: 8px 16px;
  background-color: #FF9800;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background-color 0.3s;
}

.guide-button:hover {
  background-color: #F57C00;
}
</style>
