// Session Management for E-JanMat Digital Voting System
class SessionManager {
    constructor() {
        this.storageKey = 'ejanmat_session';
        this.userKey = 'ejanmat_user';
        this.init();
    }

    init() {
        // Check if session exists and is valid
        this.validateSession();
    }

    // Set user session
    setUser(userData) {
        const sessionData = {
            user: userData,
            timestamp: Date.now(),
            expiresAt: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
            isActive: true
        };

        // Store in both localStorage and sessionStorage for redundancy
        localStorage.setItem(this.storageKey, JSON.stringify(sessionData));
        localStorage.setItem(this.userKey, JSON.stringify(userData));
        sessionStorage.setItem(this.storageKey, JSON.stringify(sessionData));
        sessionStorage.setItem('userRole', userData.role);
        localStorage.setItem('userRole', userData.role);

        // Dispatch custom event for session change
        window.dispatchEvent(new CustomEvent('sessionChanged', {
            detail: { user: userData, action: 'login' }
        }));

        console.log('Session set for user:', userData.username);
    }

    // Get current user
    getUser() {
        try {
            const sessionData = this.getSessionData();
            if (sessionData && sessionData.isActive && !this.isExpired(sessionData)) {
                return sessionData.user;
            }
        } catch (error) {
            console.error('Error getting user session:', error);
        }
        return null;
    }

    // Check if user is authenticated
    isAuthenticated() {
        const user = this.getUser();
        return user !== null;
    }

    // Check if user has specific role
    hasRole(role) {
        const user = this.getUser();
        return user && user.role === role;
    }

    // Check if user has specific permission
    hasPermission(permission) {
        const user = this.getUser();
        return user && user.permissions && user.permissions.includes(permission);
    }

    // Get session data
    getSessionData() {
        try {
            // Try localStorage first, then sessionStorage
            let sessionData = localStorage.getItem(this.storageKey);
            if (!sessionData) {
                sessionData = sessionStorage.getItem(this.storageKey);
            }
            
            if (sessionData) {
                return JSON.parse(sessionData);
            }
        } catch (error) {
            console.error('Error parsing session data:', error);
        }
        return null;
    }

    // Check if session is expired
    isExpired(sessionData) {
        if (!sessionData || !sessionData.expiresAt) {
            return true;
        }
        return Date.now() > sessionData.expiresAt;
    }

    // Validate current session
    validateSession() {
        const sessionData = this.getSessionData();
        if (sessionData) {
            if (this.isExpired(sessionData)) {
                console.log('Session expired, clearing...');
                this.logout();
                return false;
            }
            
            // Extend session if it's still valid
            this.extendSession();
            return true;
        }
        return false;
    }

    // Extend session expiry
    extendSession() {
        const sessionData = this.getSessionData();
        if (sessionData && !this.isExpired(sessionData)) {
            sessionData.expiresAt = Date.now() + (24 * 60 * 60 * 1000); // Extend by 24 hours
            localStorage.setItem(this.storageKey, JSON.stringify(sessionData));
            sessionStorage.setItem(this.storageKey, JSON.stringify(sessionData));
        }
    }

    // Update user data
    updateUser(userData) {
        const sessionData = this.getSessionData();
        if (sessionData) {
            sessionData.user = { ...sessionData.user, ...userData };
            localStorage.setItem(this.storageKey, JSON.stringify(sessionData));
            localStorage.setItem(this.userKey, JSON.stringify(sessionData.user));
            sessionStorage.setItem(this.storageKey, JSON.stringify(sessionData));
            
            // Dispatch update event
            window.dispatchEvent(new CustomEvent('sessionChanged', {
                detail: { user: sessionData.user, action: 'update' }
            }));
        }
    }

    // Logout user
    logout() {
        const user = this.getUser();
        
        // Clear all session data
        localStorage.removeItem(this.storageKey);
        localStorage.removeItem(this.userKey);
        localStorage.removeItem('userRole');
        sessionStorage.removeItem(this.storageKey);
        sessionStorage.removeItem('userRole');
        
        // Clear any other related data
        localStorage.removeItem('rememberMe');
        sessionStorage.clear();

        // Dispatch logout event
        window.dispatchEvent(new CustomEvent('sessionChanged', {
            detail: { user: user, action: 'logout' }
        }));

        console.log('User logged out successfully');
    }

    // Check authentication for admin pages
    requireAuth(requiredRole = null) {
        const user = this.getUser();
        
        if (!user) {
            this.redirectToLogin('Authentication required');
            return false;
        }

        if (requiredRole && user.role !== requiredRole) {
            this.redirectToLogin(`${requiredRole} access required`);
            return false;
        }

        return true;
    }

    // Redirect to appropriate login page
    redirectToLogin(message = 'Please login to continue') {
        // Show message if possible
        if (typeof showAlert === 'function') {
            showAlert(message, 'warning');
        } else {
            console.warn(message);
        }

        // Delay redirect to show message
        setTimeout(() => {
            // Determine which login page to redirect to
            const currentPath = window.location.pathname.toLowerCase();
            if (currentPath.includes('admin')) {
                window.location.href = 'admin-login.html';
            } else {
                window.location.href = 'login.html';
            }
        }, 1000);
    }

    // Get user's display name
    getDisplayName() {
        const user = this.getUser();
        return user ? (user.fullName || user.username || 'User') : 'Guest';
    }

    // Get user's role display
    getRoleDisplay() {
        const user = this.getUser();
        if (!user) return 'Guest';
        
        const roleMap = {
            'admin': 'Administrator',
            'superadmin': 'Super Administrator',
            'election_officer': 'Election Officer',
            'voter': 'Voter'
        };
        
        return roleMap[user.role] || user.role;
    }

    // Start session monitoring
    startMonitoring() {
        // Check session validity every 5 minutes
        setInterval(() => {
            this.validateSession();
        }, 5 * 60 * 1000);

        // Listen for storage changes (for multi-tab support)
        window.addEventListener('storage', (e) => {
            if (e.key === this.storageKey) {
                if (!e.newValue) {
                    // Session was cleared in another tab
                    window.dispatchEvent(new CustomEvent('sessionChanged', {
                        detail: { user: null, action: 'logout' }
                    }));
                }
            }
        });

        // Extend session on user activity
        const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
        let lastActivity = Date.now();
        
        activityEvents.forEach(event => {
            document.addEventListener(event, () => {
                const now = Date.now();
                // Only extend if more than 5 minutes since last activity
                if (now - lastActivity > 5 * 60 * 1000) {
                    this.extendSession();
                    lastActivity = now;
                }
            }, { passive: true });
        });
    }

    // Debug method to get session info
    getSessionInfo() {
        const sessionData = this.getSessionData();
        if (sessionData) {
            return {
                user: sessionData.user,
                isActive: sessionData.isActive,
                createdAt: new Date(sessionData.timestamp).toLocaleString(),
                expiresAt: new Date(sessionData.expiresAt).toLocaleString(),
                isExpired: this.isExpired(sessionData),
                timeUntilExpiry: Math.max(0, sessionData.expiresAt - Date.now())
            };
        }
        return null;
    }
}

// Create global session instance
const session = new SessionManager();

// Start monitoring when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    session.startMonitoring();
});

// Export for use in other scripts
window.session = session;

// Backward compatibility
window.SessionManager = SessionManager;
