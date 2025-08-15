// Enhanced Voter Registration JavaScript with Multi-Step Workflow

document.addEventListener('DOMContentLoaded', function() {
    initializeMultiStepRegistration();
    initializeFormValidation();
    initializePasswordValidation();
    initializeFileUploads();
    initializeCaptcha();
    initializeAgeVerification();
});

let currentStep = 1;
let formData = {};

function initializeMultiStepRegistration() {
    // Step navigation
    const nextButtons = document.querySelectorAll('[id^="nextStep"]');
    const prevButtons = document.querySelectorAll('[id^="prevStep"]');
    
    nextButtons.forEach(btn => btn.addEventListener('click', handleNextStep));
    prevButtons.forEach(btn => btn.addEventListener('click', handlePrevStep));
    
    // Form submission
    const form = document.getElementById('voterRegistrationForm');
    if (form) form.addEventListener('submit', handleRegistration);
    
    // Auto-fill login email
    const emailInput = document.getElementById('email');
    const loginEmailInput = document.getElementById('loginEmail');
    if (emailInput && loginEmailInput) {
        emailInput.addEventListener('input', () => {
            loginEmailInput.value = emailInput.value;
        });
    }
}

function handleNextStep(event) {
    const button = event.target;
    const stepNumber = parseInt(button.id.replace('nextStep', ''));
    
    if (validateCurrentStep(stepNumber)) {
        goToStep(stepNumber + 1);
        updateProgressIndicator(stepNumber + 1);
    }
}

function handlePrevStep(event) {
    const button = event.target;
    const stepNumber = parseInt(button.id.replace('prevStep', ''));
    goToStep(stepNumber - 1);
    updateProgressIndicator(stepNumber - 1);
}

function goToStep(step) {
    // Hide all steps
    document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
    
    // Show target step
    const targetStep = document.getElementById(`step${step}`);
    if (targetStep) {
        targetStep.classList.add('active');
        currentStep = step;
        
        // Populate review data if on last step
        if (step === 5) populateReviewData();
    }
}

function updateProgressIndicator(activeStep) {
    document.querySelectorAll('.progress-step').forEach((step, index) => {
        const stepNumber = index + 1;
        step.classList.remove('active', 'completed');
        
        if (stepNumber === activeStep) {
            step.classList.add('active');
        } else if (stepNumber < activeStep) {
            step.classList.add('completed');
        }
    });
}

function validateCurrentStep(step) {
    const stepElement = document.getElementById(`step${step}`);
    const requiredFields = stepElement.querySelectorAll('[required]');
    let isValid = true;
    
    requiredFields.forEach(field => {
        if (!validateField(field)) {
            isValid = false;
        }
    });
    
    if (!isValid) {
        showAlert('Please fill all required fields correctly', 'error');
    }
    
    return isValid;
}

function validateField(field) {
    const value = field.value.trim();
    const fieldName = field.name;
    const errorElement = document.getElementById(`${fieldName}Error`);
    
    // Clear previous errors
    field.classList.remove('error', 'valid');
    if (errorElement) errorElement.textContent = '';
    
    // Required field validation
    if (field.hasAttribute('required') && !value) {
        showFieldError(field, 'This field is required');
        return false;
    }
    
    // Field-specific validation
    switch (fieldName) {
        case 'email':
            if (!isValidEmail(value)) {
                showFieldError(field, 'Please enter a valid email address');
                return false;
            }
            break;
        case 'phone':
            if (!isValidPhone(value)) {
                showFieldError(field, 'Please enter a valid 10-digit phone number');
                return false;
            }
            break;
        case 'aadhaarNumber':
            if (!/^\d{12}$/.test(value)) {
                showFieldError(field, 'Aadhaar number must be 12 digits');
                return false;
            }
            break;
        case 'pincode':
            if (!/^\d{6}$/.test(value)) {
                showFieldError(field, 'PIN code must be 6 digits');
                return false;
            }
            break;
        case 'username':
            if (value.length < 4) {
                showFieldError(field, 'Username must be at least 4 characters');
                return false;
            }
            break;
        case 'password':
            if (!isPasswordStrong(value)) {
                showFieldError(field, 'Password does not meet strength requirements');
                return false;
            }
            break;
        case 'confirmPassword':
            const password = document.getElementById('password').value;
            if (value !== password) {
                showFieldError(field, 'Passwords do not match');
                return false;
            }
            break;
    }
    
    // Mark as valid
    field.classList.add('valid');
    return true;
}

function showFieldError(field, message) {
    field.classList.add('error');
    const errorElement = document.getElementById(`${field.name}Error`);
    if (errorElement) errorElement.textContent = message;
}

function populateReviewData() {
    // Personal Info
    const personalInfo = document.getElementById('personalInfoReview');
    if (personalInfo) {
        personalInfo.innerHTML = `
            <p><strong>Name:</strong> ${getFieldValue('firstName')} ${getFieldValue('lastName')}</p>
            <p><strong>Date of Birth:</strong> ${getFieldValue('dateOfBirth')}</p>
            <p><strong>Gender:</strong> ${getFieldValue('gender')}</p>
            <p><strong>Email:</strong> ${getFieldValue('email')}</p>
            <p><strong>Phone:</strong> ${getFieldValue('phone')}</p>
        `;
    }
    
    // Voter Details
    const voterDetails = document.getElementById('voterDetailsReview');
    if (voterDetails) {
        voterDetails.innerHTML = `
            <p><strong>Aadhaar:</strong> ${getFieldValue('aadhaarNumber')}</p>
            <p><strong>Nationality:</strong> ${getFieldValue('nationality')}</p>
            <p><strong>Religion:</strong> ${getFieldValue('religion') || 'Not specified'}</p>
            <p><strong>Caste:</strong> ${getFieldValue('caste') || 'Not specified'}</p>
        `;
    }
    
    // Address
    const address = document.getElementById('addressReview');
    if (address) {
        address.innerHTML = `
            <p><strong>Address:</strong> ${getFieldValue('houseNumber')}, ${getFieldValue('street')}</p>
            <p><strong>City:</strong> ${getFieldValue('city')}, ${getFieldValue('district')}</p>
            <p><strong>State:</strong> ${getFieldValue('state')}</p>
            <p><strong>PIN Code:</strong> ${getFieldValue('pincode')}</p>
            <p><strong>Constituency:</strong> ${getFieldValue('constituency')}</p>
        `;
    }
    
    // Account
    const account = document.getElementById('accountReview');
    if (account) {
        account.innerHTML = `
            <p><strong>Username:</strong> ${getFieldValue('username')}</p>
            <p><strong>Email:</strong> ${getFieldValue('loginEmail')}</p>
        `;
    }
}

function getFieldValue(fieldName) {
    const field = document.querySelector(`[name="${fieldName}"]`);
    return field ? field.value : '';
}

function initializePasswordValidation() {
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    
    if (passwordInput) {
        passwordInput.addEventListener('input', () => {
            validatePasswordStrength(passwordInput.value);
        });
    }
    
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', () => {
            validatePasswordConfirmation();
        });
    }
}

function validatePasswordStrength(password) {
    const strengthFill = document.getElementById('strengthFill');
    const strengthText = document.getElementById('strengthText');
    
    if (!strengthFill || !strengthText) return;
    
    let strength = 0;
    let text = 'Weak';
    let className = 'weak';
    
    if (password.length >= 8) strength += 25;
    if (/[a-z]/.test(password)) strength += 25;
    if (/[A-Z]/.test(password)) strength += 25;
    if (/[0-9!@#$%^&*]/.test(password)) strength += 25;
    
    if (strength >= 100) {
        text = 'Strong';
        className = 'strong';
    } else if (strength >= 75) {
        text = 'Good';
        className = 'good';
    } else if (strength >= 50) {
        text = 'Fair';
        className = 'fair';
    }
    
    strengthFill.className = `strength-fill ${className}`;
    strengthText.textContent = text;
}

function validatePasswordConfirmation() {
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const confirmField = document.getElementById('confirmPassword');
    
    if (confirmPassword && password !== confirmPassword) {
        showFieldError(confirmField, 'Passwords do not match');
        return false;
    }
    
    confirmField.classList.remove('error');
    confirmField.classList.add('valid');
    return true;
}

function isPasswordStrong(password) {
    return password.length >= 8 && 
           /[a-z]/.test(password) && 
           /[A-Z]/.test(password) && 
           /[0-9!@#$%^&*]/.test(password);
}

function initializeFileUploads() {
    const profilePhoto = document.getElementById('profilePhoto');
    const idProof = document.getElementById('idProof');
    
    if (profilePhoto) {
        profilePhoto.addEventListener('change', (e) => handleFilePreview(e, 'profilePhotoPreview'));
    }
    
    if (idProof) {
        idProof.addEventListener('change', (e) => handleFilePreview(e, 'idProofPreview'));
    }
}

function handleFilePreview(event, previewId) {
    const file = event.target.files[0];
    const preview = document.getElementById(previewId);
    
    if (!file || !preview) return;
    
    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = `<div class="file-info">${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)</div>`;
    }
}

function initializeCaptcha() {
    const refreshBtn = document.getElementById('refreshCaptcha');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', generateNewCaptcha);
    }
}

function generateNewCaptcha() {
    const captchaText = document.getElementById('captchaText');
    if (captchaText) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < 6; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        captchaText.textContent = result;
    }
}

function initializeAgeVerification() {
    const dobInput = document.getElementById('dateOfBirth');
    if (dobInput) {
        dobInput.addEventListener('change', () => {
            validateAge(dobInput.value);
        });
    }
}

function validateAge(dateOfBirth) {
    if (!dateOfBirth) return;
    
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    const age = today.getFullYear() - birthDate.getFullYear();
    
    if (age < 18) {
        showFieldError(document.getElementById('dateOfBirth'), 'You must be at least 18 years old to register');
        return false;
    }
    
    document.getElementById('dateOfBirth').classList.remove('error');
    document.getElementById('dateOfBirth').classList.add('valid');
    return true;
}

function initializeFormValidation() {
    const inputs = document.querySelectorAll('.form-input, .form-select');
    inputs.forEach(input => {
        input.addEventListener('blur', () => validateField(input));
        input.addEventListener('input', () => {
            if (input.classList.contains('error')) {
                validateField(input);
            }
        });
    });
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
    return /^\d{10}$/.test(phone);
}

function handleRegistration(event) {
    event.preventDefault();
    
    if (!validateAllSteps()) {
        showAlert('Please complete all steps correctly', 'error');
        return;
    }
    
    // Collect all form data
    const form = event.target;
    const formDataObj = new FormData(form);
    
    // Show loading state
    const submitBtn = document.getElementById('submitRegistration');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    
    // Simulate registration process
    setTimeout(() => {
        showRegistrationSuccess();
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }, 2000);
}

function validateAllSteps() {
    let isValid = true;
    
    // Check all required fields across all steps
    const requiredFields = document.querySelectorAll('[required]');
    requiredFields.forEach(field => {
        if (!validateField(field)) {
            isValid = false;
        }
    });
    
    // Check terms acceptance
    const termsCheckboxes = ['termsAcceptance', 'privacyAcceptance', 'votingCommitment'];
    termsCheckboxes.forEach(id => {
        const checkbox = document.getElementById(id);
        if (!checkbox || !checkbox.checked) {
            isValid = false;
            if (checkbox) checkbox.classList.add('error');
        }
    });
    
    return isValid;
}

function showRegistrationSuccess() {
    showAlert('Registration submitted successfully! You will receive a verification email shortly.', 'success');
    
    // Redirect to login after 3 seconds
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 3000);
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