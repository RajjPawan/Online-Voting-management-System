// Admin Login JavaScript for E-JanMat

document.addEventListener('DOMContentLoaded', function() {
    initializeAdminLogin();
    initializeFormValidation();
});

function initializeAdminLogin() {
    const adminLoginForm = document.getElementById('adminLoginForm');
    const passwordToggle = document.getElementById('adminPasswordToggle');
    const passwordInput = document.getElementById('adminPassword');
    const sendOTPBtn = document.getElementById('sendOTPBtn');
    
    // Password toggle functionality
    if (passwordToggle && passwordInput) {
        passwordToggle.addEventListener('click', function() {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
        });
    }
    
    // Form submission
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', handleAdminLogin);
    }
    
    // Send OTP functionality
    if (sendOTPBtn) {
        sendOTPBtn.addEventListener('click', sendAdminOTP);
    }
    
    // Real-time validation
    const inputs = adminLoginForm.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('blur', () => validateAdminField(input));
        input.addEventListener('input', () => {
            if (input.classList.contains('error')) {
                validateAdminField(input);
            }
        });
    });
}

function handleAdminLogin(event) {
    event.preventDefault();
    
    // Clear previous errors
    clearAdminErrors();
    
    // Validate form
    const validationResult = validateAdminForm();
    if (!validationResult.isValid) {
        showAdminErrors(validationResult.errors);
        return;
    }
    
    // Show loading state
    const submitBtn = document.querySelector('.admin-login-btn');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Authenticating...';
    
    // Simulate authentication process
    setTimeout(() => {
        const formData = new FormData(event.target);
        const username = formData.get('adminUsername');
        const password = formData.get('adminPassword');
        const otp = formData.get('adminOTP');
        
        // Simulate admin authentication
        if (authenticateAdmin(username, password, otp)) {
            showAdminSuccess();
            
            // Set admin session with proper user data
            const userData = {
                username: username,
                role: 'admin',
                fullName: getAdminFullName(username),
                permissions: getAdminPermissions(username),
                loginTime: new Date().toISOString()
            };
            
            // Use the session manager to set user data
            if (window.session) {
                window.session.setUser(userData);
            } else {
                // Fallback if session manager not loaded
                localStorage.setItem('userRole', 'admin');
                localStorage.setItem('adminUser', JSON.stringify(userData));
            }
            
            // Redirect to admin dashboard
            setTimeout(() => {
                window.location.href = 'admin-dashboard.html';
            }, 1500);
        } else {
            showAdminError('Authentication failed. Please check your credentials and OTP.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    }, 2000);
}

function validateAdminForm() {
    const errors = {};
    const form = document.getElementById('adminLoginForm');
    
    // Username validation
    const username = form.querySelector('[name="adminUsername"]');
    if (!username.value.trim()) {
        errors.username = 'Admin username is required';
    } else if (username.value.length < 3) {
        errors.username = 'Username must be at least 3 characters';
    }
    
    // Password validation
    const password = form.querySelector('[name="adminPassword"]');
    if (!password.value) {
        errors.password = 'Password is required';
    } else if (password.value.length < 6) {
        errors.password = 'Password must be at least 6 characters';
    }
    
    // OTP validation
    const otp = form.querySelector('[name="adminOTP"]');
    if (!otp.value) {
        errors.otp = 'OTP is required';
    } else if (!/^\d{6}$/.test(otp.value)) {
        errors.otp = 'OTP must be 6 digits';
    }
    
    return {
        isValid: Object.keys(errors).length === 0,
        errors: errors
    };
}

function validateAdminField(field) {
    const fieldName = field.name;
    const value = field.value.trim();
    const errorElement = document.getElementById(`${fieldName}Error`);
    
    // Clear previous validation
    field.classList.remove('error', 'valid');
    if (errorElement) errorElement.textContent = '';
    
    let isValid = true;
    let errorMessage = '';
    
    switch (fieldName) {
        case 'adminUsername':
            if (!value) {
                errorMessage = 'Admin username is required';
                isValid = false;
            } else if (value.length < 3) {
                errorMessage = 'Username must be at least 3 characters';
                isValid = false;
            }
            break;
            
        case 'adminPassword':
            if (!value) {
                errorMessage = 'Password is required';
                isValid = false;
            } else if (value.length < 6) {
                errorMessage = 'Password must be at least 6 characters';
                isValid = false;
            }
            break;
            
        case 'adminOTP':
            if (!value) {
                errorMessage = 'OTP is required';
                isValid = false;
            } else if (!/^\d{6}$/.test(value)) {
                errorMessage = 'OTP must be 6 digits';
                isValid = false;
            }
            break;
    }
    
    if (!isValid) {
        field.classList.add('error');
        if (errorElement) errorElement.textContent = errorMessage;
    } else {
        field.classList.add('valid');
    }
    
    return isValid;
}

function clearAdminErrors() {
    const errorElements = document.querySelectorAll('.form-error');
    errorElements.forEach(element => {
        element.textContent = '';
    });
    
    const inputs = document.querySelectorAll('.form-input');
    inputs.forEach(input => {
        input.classList.remove('error');
    });
}

function showAdminErrors(errors) {
    Object.keys(errors).forEach(fieldName => {
        const errorElement = document.getElementById(`${fieldName}Error`);
        if (errorElement) {
            errorElement.textContent = errors[fieldName];
        }
        
        const input = document.querySelector(`[name="${fieldName}"]`);
        if (input) {
            input.classList.add('error');
        }
    });
}

function sendAdminOTP() {
    const sendOTPBtn = document.getElementById('sendOTPBtn');
    const originalText = sendOTPBtn.innerHTML;
    
    // Show loading state
    sendOTPBtn.disabled = true;
    sendOTPBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    
    // Simulate OTP sending
    setTimeout(() => {
        // Generate demo OTP
        const demoOTP = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Show OTP to user (remove in production)
        showAlert(`Demo OTP: ${demoOTP} (This would be sent via SMS in production)`, 'info');
        
        // Reset button
        sendOTPBtn.disabled = false;
        sendOTPBtn.innerHTML = originalText;
        
        // Start cooldown timer
        startOTPTimer();
    }, 1500);
}

function startOTPTimer() {
    const sendOTPBtn = document.getElementById('sendOTPBtn');
    let countdown = 60;
    
    sendOTPBtn.disabled = true;
    sendOTPBtn.innerHTML = `<i class="fas fa-clock"></i> Resend in ${countdown}s`;
    
    const timer = setInterval(() => {
        countdown--;
        sendOTPBtn.innerHTML = `<i class="fas fa-clock"></i> Resend in ${countdown}s`;
        
        if (countdown <= 0) {
            clearInterval(timer);
            sendOTPBtn.disabled = false;
            sendOTPBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send OTP';
        }
    }, 1000);
}

function authenticateAdmin(username, password, otp) {
    // Demo authentication (replace with real API call)
    const validCredentials = {
        'admin': { password: 'admin123', otp: '123456' },
        'superadmin': { password: 'super123', otp: '654321' },
        'admin123': { password: 'password123', otp: '111111' }
    };
    
    if (validCredentials[username]) {
        const creds = validCredentials[username];
        return creds.password === password && creds.otp === otp;
    }
    
    return false;
}

function getAdminPermissions(username) {
    // Demo permissions (replace with real permission system)
    const permissions = {
        'admin': ['manage_voters', 'manage_candidates', 'view_results'],
        'superadmin': ['manage_voters', 'manage_candidates', 'manage_elections', 'manage_admins', 'view_results', 'export_data'],
        'admin123': ['manage_voters', 'view_results']
    };
    
    return permissions[username] || [];
}

function getAdminFullName(username) {
    // Demo full names (replace with real user data)
    const fullNames = {
        'admin': 'System Administrator',
        'superadmin': 'Super Administrator',
        'admin123': 'Admin User'
    };
    
    return fullNames[username] || username;
}

function showAdminSuccess() {
    showAlert('Authentication successful! Redirecting to admin dashboard...', 'success');
}

function showAdminError(message) {
    showAlert(message, 'error');
}

function showAlert(message, type = 'info') {
    // Create alert element
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
        <button class="alert-close">&times;</button>
    `;
    
    // Add to page
    document.body.appendChild(alert);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (alert.parentNode) alert.remove();
    }, 5000);
    
    // Close button functionality
    const closeBtn = alert.querySelector('.alert-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => alert.remove());
    }
}

// Demo credential fillers
function fillDemoCredentials(type) {
    const usernameField = document.getElementById('adminUsername');
    const passwordField = document.getElementById('adminPassword');
    const otpField = document.getElementById('adminOTP');
    
    switch (type) {
        case 'admin':
            usernameField.value = 'admin';
            passwordField.value = 'admin123';
            otpField.value = '123456';
            break;
        case 'superadmin':
            usernameField.value = 'superadmin';
            passwordField.value = 'super123';
            otpField.value = '654321';
            break;
    }
    
    // Trigger validation
    [usernameField, passwordField, otpField].forEach(field => {
        field.classList.remove('error', 'valid');
        validateAdminField(field);
    });
    
    showAlert('Demo credentials filled! Click "Access Admin Panel" to continue.', 'info');
}

// Export functions for use in other scripts
window.adminLogin = {
    validateAdminField,
    sendAdminOTP,
    authenticateAdmin
}; 