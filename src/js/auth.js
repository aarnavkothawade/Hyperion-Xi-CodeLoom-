/* =============================================
   OptiAssist AI — Authentication Module
============================================= */

import { $, showToast } from './utils.js';
import { setCurrentUser } from './data.js';

const USERS_STORAGE_KEY = 'optiassist_users';
const SESSION_KEY = 'optiassist_session';

/** Get stored users registry */
function getUsers() {
    try {
        const raw = localStorage.getItem(USERS_STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return {};
}

/** Save users registry */
function saveUsers(users) {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

/** Hash password (simple but consistent hash for localStorage auth) */
function hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const ch = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + ch;
        hash |= 0;
    }
    return 'h_' + Math.abs(hash).toString(36) + '_' + password.length;
}

/** Generate a userId from login id */
function makeUserId(loginId) {
    return loginId.toLowerCase().replace(/[^a-z0-9]/g, '_');
}

/** Sign up a new user */
export function signUp(loginId, password) {
    if (!loginId || !password) return { ok: false, error: 'Please fill in all fields' };
    if (loginId.length < 3) return { ok: false, error: 'Login ID must be at least 3 characters' };
    if (password.length < 4) return { ok: false, error: 'Password must be at least 4 characters' };

    const users = getUsers();
    const userId = makeUserId(loginId);

    if (users[userId]) {
        return { ok: false, error: 'This Login ID is already taken. Please sign in.' };
    }

    users[userId] = {
        loginId: loginId,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
    };
    saveUsers(users);

    // Set session
    localStorage.setItem(SESSION_KEY, userId);
    setCurrentUser(userId);

    return { ok: true, userId };
}

/** Sign in an existing user */
export function signIn(loginId, password) {
    if (!loginId || !password) return { ok: false, error: 'Please fill in all fields' };

    const users = getUsers();
    const userId = makeUserId(loginId);
    const user = users[userId];

    if (!user) {
        return { ok: false, error: 'No account found with this Login ID. Please sign up.' };
    }

    if (user.passwordHash !== hashPassword(password)) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
    }

    // Set session
    localStorage.setItem(SESSION_KEY, userId);
    setCurrentUser(userId);

    return { ok: true, userId };
}

/** Sign out */
export function signOut() {
    localStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
}

/** Check if user is already logged in (session exists) */
export function restoreSession() {
    const userId = localStorage.getItem(SESSION_KEY);
    if (userId) {
        const users = getUsers();
        if (users[userId]) {
            setCurrentUser(userId);
            return userId;
        }
        // Invalid session — clear it
        localStorage.removeItem(SESSION_KEY);
    }
    return null;
}

/** Get the display name (login ID) for the current session */
export function getSessionDisplayName() {
    const userId = localStorage.getItem(SESSION_KEY);
    if (!userId) return '';
    const users = getUsers();
    return users[userId]?.loginId || userId;
}

/** Initialize auth UI */
export function initAuth(onAuthenticated) {
    const overlay = $('#auth-overlay');
    if (!overlay) return;

    // Check existing session
    const existingUser = restoreSession();
    if (existingUser) {
        overlay.classList.remove('active');
        onAuthenticated(existingUser);
        return;
    }

    // Show auth overlay
    overlay.classList.add('active');

    let isSignUp = false;

    function render() {
        const container = overlay.querySelector('.auth-container');
        if (!container) return;

        container.innerHTML = `
            <div class="auth-logo">OA</div>
            <h2 class="auth-title">${isSignUp ? 'Create Account' : 'Welcome Back'}</h2>
            <p class="auth-subtitle">${isSignUp ? 'Start managing your business today' : 'Sign in to access your dashboard'}</p>
            
            <div class="auth-form">
                <div class="input-group">
                    <label class="input-label">Login ID</label>
                    <input class="input-field" type="text" id="auth-login-id" placeholder="Enter your login ID" autocomplete="username">
                </div>
                <div class="input-group">
                    <label class="input-label">Password</label>
                    <div class="password-input-wrap">
                        <input class="input-field" type="password" id="auth-password" placeholder="Enter your password" autocomplete="${isSignUp ? 'new-password' : 'current-password'}">
                        <button type="button" class="password-toggle-btn" id="password-toggle" title="Show password" aria-label="Toggle password visibility">
                            <svg class="eye-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                            <svg class="eye-closed" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" style="display:none"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        </button>
                    </div>
                </div>
                <div class="auth-error" id="auth-error"></div>
                <button class="btn btn-primary auth-submit" id="auth-submit">${isSignUp ? 'Create Account' : 'Sign In'}</button>
            </div>

            <div class="auth-toggle">
                ${isSignUp
                ? 'Already have an account? <button class="auth-toggle-btn" id="auth-toggle-btn">Sign In</button>'
                : 'Don\'t have an account? <button class="auth-toggle-btn" id="auth-toggle-btn">Sign Up</button>'}
            </div>
        `;

        // Toggle handler
        container.querySelector('#auth-toggle-btn')?.addEventListener('click', () => {
            isSignUp = !isSignUp;
            render();
        });

        // Password visibility toggle
        const pwToggle = container.querySelector('#password-toggle');
        if (pwToggle) {
            pwToggle.addEventListener('click', () => {
                const passField = container.querySelector('#auth-password');
                const eyeOpen = pwToggle.querySelector('.eye-open');
                const eyeClosed = pwToggle.querySelector('.eye-closed');
                if (passField.type === 'password') {
                    passField.type = 'text';
                    eyeOpen.style.display = 'none';
                    eyeClosed.style.display = 'block';
                    pwToggle.title = 'Hide password';
                } else {
                    passField.type = 'password';
                    eyeOpen.style.display = 'block';
                    eyeClosed.style.display = 'none';
                    pwToggle.title = 'Show password';
                }
            });
        }

        // Submit handler
        const submitBtn = container.querySelector('#auth-submit');
        const loginInput = container.querySelector('#auth-login-id');
        const passInput = container.querySelector('#auth-password');
        const errorEl = container.querySelector('#auth-error');

        function handleSubmit() {
            const loginId = loginInput.value.trim();
            const password = passInput.value;

            const result = isSignUp ? signUp(loginId, password) : signIn(loginId, password);

            if (result.ok) {
                overlay.classList.remove('active');
                showToast(isSignUp ? 'Account created! Welcome! 🎉' : 'Welcome back! 👋', 'success');
                onAuthenticated(result.userId);
            } else {
                errorEl.textContent = result.error;
                errorEl.classList.add('show');
            }
        }

        submitBtn.addEventListener('click', handleSubmit);
        passInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleSubmit();
        });
        loginInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') passInput.focus();
        });

        // Auto-focus
        setTimeout(() => loginInput.focus(), 100);
    }

    render();
}
