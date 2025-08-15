// Login Page JavaScript

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const passwordToggle = document.getElementById('passwordToggle');
    const passwordInput = document.getElementById('password');
    const roleOptions = document.querySelectorAll('input[name="role"]');
    
    // Password toggle functionality
    if (passwordToggle && passwordInput) {
        passwordToggle.addEventListener('click', function() {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            const icon = this.querySelector('i');
            icon.className = type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
        });
    }
    
    // Role selection styling
    roleOptions.forEach(option => {
        option.addEventListener('change', function() {
            // Remove active class from all role cards
            document.querySelectorAll('.role-card').forEach(card => {
                card.style.transform = 'translateY(0px)';
                card.style.boxShadow = 'none';
            });
            
            // Add active styling to selected role card
            if (this.checked) {
                const selectedCard = this.nextElementSibling;
                selectedCard.style.transform = 'translateY(-2px)';
                selectedCard.style.boxShadow = '0 5px 15px rgba(102, 126, 234, 0.3)';
            }
        });
    });
    
    // Form submission
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Initialize form validation
    initializeFormValidation();
});

function handleLogin(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const loginData = {
        role: formData.get('role'),
        username: formData.get('username'),
        password: formData.get('password'),
        remember: formData.get('remember') === 'on'
    };
    
    // Basic validation
    if (!validateLoginForm(loginData)) {
        return;
    }
    
    // Show loading state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';
    
    // Simulate login process (replace with actual API call)
    setTimeout(() => {
        if (loginData.role === 'voter') {
            handleVoterLogin(loginData);
        } else if (loginData.role === 'admin') {
            handleAdminLogin(loginData);
        }
        
        // Reset button
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }, 2000);
}

function validateLoginForm(data) {
    let isValid = true;
    const errors = [];
    
    // Username validation
    if (!data.username.trim()) {
        errors.push('Username is required');
        isValid = false;
    } else if (data.username.length < 3) {
        errors.push('Username must be at least 3 characters');
        isValid = false;
    }
    
    // Password validation
    if (!data.password) {
        errors.push('Password is required');
        isValid = false;
    } else if (data.password.length < 6) {
        errors.push('Password must be at least 6 characters');
        isValid = false;
    }
    
    // Role validation
    if (!data.role) {
        errors.push('Please select a role');
        isValid = false;
    }
    
    // Display errors if any
    if (!isValid) {
        showLoginErrors(errors);
    }
    
    return isValid;
}

function showLoginErrors(errors) {
    // Remove existing error messages
    const existingErrors = document.querySelectorAll('.login-error');
    existingErrors.forEach(error => error.remove());
    
    // Create error container
    const errorContainer = document.createElement('div');
    errorContainer.className = 'alert alert-error login-error';
    
    if (errors.length === 1) {
        errorContainer.textContent = errors[0];
    } else {
        const errorList = document.createElement('ul');
        errors.forEach(error => {
            const li = document.createElement('li');
            li.textContent = error;
            errorList.appendChild(li);
        });
        errorContainer.appendChild(errorList);
    }
    
    // Insert error before the form
    const loginForm = document.getElementById('loginForm');
    loginForm.parentNode.insertBefore(errorContainer, loginForm);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (errorContainer.parentNode) {
            errorContainer.remove();
        }
    }, 5000);
}

function handleVoterLogin(loginData) {
    // Simulate successful voter login
    const userData = {
        id: 'voter_001',
        username: loginData.username,
        role: 'voter',
        name: 'John Doe',
        email: 'john.doe@example.com',
        constituency: 'District 5',
        registrationStatus: 'approved'
    };
    
    // Store user data (in real app, this would be a JWT token)
    if (loginData.remember) {
        localStorage.setItem('userData', JSON.stringify(userData));
        localStorage.setItem('userRole', 'voter');
    } else {
        sessionStorage.setItem('userData', JSON.stringify(userData));
        sessionStorage.setItem('userRole', 'voter');
    }
    
    // Show success message
    showAlert('Login successful! Redirecting to dashboard...', 'success');
    
    // Redirect to voter dashboard
    setTimeout(() => {
        window.location.href = 'voter-dashboard.html';
    }, 1500);
}

function handleAdminLogin(loginData) {
    // Simulate successful admin login
    const adminData = {
        id: 'admin_001',
        username: loginData.username,
        role: 'admin',
        name: 'Admin User',
        email: 'admin@ejanmat.com',
        permissions: ['manage_voters', 'manage_candidates', 'manage_elections', 'view_results']
    };
    
    // Store admin data
    if (loginData.remember) {
        localStorage.setItem('userData', JSON.stringify(adminData));
        localStorage.setItem('userRole', 'admin');
    } else {
        sessionStorage.setItem('userData', JSON.stringify(adminData));
        sessionStorage.setItem('userRole', 'admin');
    }
    
    // Show success message
    showAlert('Admin login successful! Redirecting to admin panel...', 'success');
    
    // Redirect to admin dashboard
    setTimeout(() => {
        window.location.href = 'admin-dashboard.html';
    }, 1500);
}

function initializeFormValidation() {
    const inputs = document.querySelectorAll('.form-input');
    
    inputs.forEach(input => {
        // Real-time validation
        input.addEventListener('blur', function() {
            validateField(this);
        });
        
        // Clear error on input
        input.addEventListener('input', function() {
            if (this.classList.contains('error')) {
                this.classList.remove('error');
                const errorMessage = this.parentNode.querySelector('.field-error');
                if (errorMessage) {
                    errorMessage.remove();
                }
            }
        });
    });
}

function validateField(field) {
    const value = field.value.trim();
    let isValid = true;
    let errorMessage = '';
    
    // Remove existing error
    const existingError = field.parentNode.querySelector('.field-error');
    if (existingError) {
        existingError.remove();
    }
    
    // Field-specific validation
    if (field.hasAttribute('required') && !value) {
        isValid = false;
        errorMessage = 'This field is required';
    } else if (field.type === 'email' && value && !isValidEmail(value)) {
        isValid = false;
        errorMessage = 'Please enter a valid email address';
    } else if (field.type === 'tel' && value && !isValidPhone(value)) {
        isValid = false;
        errorMessage = 'Please enter a valid phone number';
    }
    
    // Apply validation result
    if (!isValid) {
        field.classList.add('error');
        showFieldError(field, errorMessage);
    } else {
        field.classList.remove('error');
    }
    
    return isValid;
}

function showFieldError(field, message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'field-error';
    errorDiv.textContent = message;
    errorDiv.style.color = '#dc3545';
    errorDiv.style.fontSize = '0.85rem';
    errorDiv.style.marginTop = '0.25rem';
    
    field.parentNode.appendChild(errorDiv);
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function isValidPhone(phone) {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
}

// Demo login credentials (remove in production)
function fillDemoCredentials(role) {
    const usernameField = document.getElementById('username');
    const passwordField = document.getElementById('password');
    const roleRadio = document.querySelector(`input[value="${role}"]`);
    
    if (role === 'voter') {
        usernameField.value = 'voter123';
        passwordField.value = 'password123';
    } else if (role === 'admin') {
        usernameField.value = 'admin';
        passwordField.value = 'admin123';
    }
    
    if (roleRadio) {
        roleRadio.checked = true;
        roleRadio.dispatchEvent(new Event('change'));
    }
}

// Add demo login buttons (for development purposes)
function addDemoButtons() {
    const formContainer = document.querySelector('.login-form-container');
    
    if (formContainer) {
        const demoSection = document.createElement('div');
        demoSection.className = 'demo-section';
        demoSection.style.marginTop = '2rem';
        demoSection.style.paddingTop = '1rem';
        demoSection.style.borderTop = '1px solid #e1e5e9';
        demoSection.style.textAlign = 'center';
        
        demoSection.innerHTML = `
            <p style="color: #666; margin-bottom: 1rem;">Demo Credentials:</p>
            <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                <button type="button" class="btn btn-outline" onclick="fillDemoCredentials('voter')" style="font-size: 0.9rem;">
                    <i class="fas fa-user"></i> Voter Demo
                </button>
                <button type="button" class="btn btn-outline" onclick="fillDemoCredentials('admin')" style="font-size: 0.9rem;">
                    <i class="fas fa-user-shield"></i> Admin Demo
                </button>
            </div>
        `;
        
        formContainer.appendChild(demoSection);
    }
}

// Initialize demo buttons (remove in production)
document.addEventListener('DOMContentLoaded', function() {
    // Only add demo buttons in development
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        addDemoButtons();
    }
}); 