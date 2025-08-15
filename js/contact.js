// Contact Page JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Initialize contact form
    initializeContactForm();
    
    // Initialize FAQ functionality
    initializeFAQ();
    
    // Initialize form validation
    initializeFormValidation();
});

function initializeContactForm() {
    const contactForm = document.getElementById('contactForm');
    
    if (contactForm) {
        contactForm.addEventListener('submit', handleContactForm);
    }
    
    // Subject change handler
    const subjectSelect = document.getElementById('subject');
    if (subjectSelect) {
        subjectSelect.addEventListener('change', function() {
            updateMessagePlaceholder(this.value);
        });
    }
}

function handleContactForm(event) {
    event.preventDefault();
    
    // Validate form
    if (!validateContactForm()) {
        return;
    }
    
    // Get form data
    const formData = new FormData(event.target);
    const contactData = {
        name: formData.get('name'),
        email: formData.get('email'),
        subject: formData.get('subject'),
        message: formData.get('message'),
        privacy: formData.get('privacy') === 'on'
    };
    
    // Show loading state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    
    // Simulate form submission (replace with actual API call)
    setTimeout(() => {
        // Simulate success
        showContactSuccess();
        
        // Reset form
        event.target.reset();
        
        // Reset button
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }, 2000);
}

function validateContactForm() {
    let isValid = true;
    const errors = [];
    
    // Name validation
    const name = document.getElementById('name').value.trim();
    if (!name) {
        errors.push('Name is required');
        isValid = false;
    } else if (name.length < 2) {
        errors.push('Name must be at least 2 characters');
        isValid = false;
    }
    
    // Email validation
    const email = document.getElementById('email').value.trim();
    if (!email) {
        errors.push('Email is required');
        isValid = false;
    } else if (!isValidEmail(email)) {
        errors.push('Please enter a valid email address');
        isValid = false;
    }
    
    // Subject validation
    const subject = document.getElementById('subject').value;
    if (!subject) {
        errors.push('Please select a subject');
        isValid = false;
    }
    
    // Message validation
    const message = document.getElementById('message').value.trim();
    if (!message) {
        errors.push('Message is required');
        isValid = false;
    } else if (message.length < 10) {
        errors.push('Message must be at least 10 characters');
        isValid = false;
    }
    
    // Privacy checkbox validation
    const privacy = document.getElementById('privacy').checked;
    if (!privacy) {
        errors.push('You must agree to the Privacy Policy');
        isValid = false;
    }
    
    // Display errors if any
    if (!isValid) {
        showContactErrors(errors);
    }
    
    return isValid;
}

function showContactErrors(errors) {
    // Remove existing error messages
    const existingErrors = document.querySelectorAll('.contact-error');
    existingErrors.forEach(error => error.remove());
    
    // Create error container
    const errorContainer = document.createElement('div');
    errorContainer.className = 'alert alert-error contact-error';
    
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
    const contactForm = document.getElementById('contactForm');
    contactForm.parentNode.insertBefore(errorContainer, contactForm);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (errorContainer.parentNode) {
            errorContainer.remove();
        }
    }, 5000);
}

function showContactSuccess() {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.contact-success, .contact-error');
    existingMessages.forEach(msg => msg.remove());
    
    // Create success message
    const successContainer = document.createElement('div');
    successContainer.className = 'alert alert-success contact-success';
    successContainer.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <strong>Thank you for your message!</strong> We have received your inquiry and will get back to you within 24 hours.
    `;
    
    // Insert success message before the form
    const contactForm = document.getElementById('contactForm');
    contactForm.parentNode.insertBefore(successContainer, contactForm);
    
    // Auto remove after 8 seconds
    setTimeout(() => {
        if (successContainer.parentNode) {
            successContainer.remove();
        }
    }, 8000);
}

function updateMessagePlaceholder(subject) {
    const messageTextarea = document.getElementById('message');
    if (!messageTextarea) return;
    
    const placeholders = {
        'general': 'Please describe your general inquiry or question...',
        'voter-registration': 'Please describe any issues or questions about voter registration...',
        'technical-support': 'Please describe the technical issue you are experiencing...',
        'election-info': 'Please specify what election information you need...',
        'complaint': 'Please describe your complaint in detail...',
        'other': 'Please describe your inquiry or concern...'
    };
    
    messageTextarea.placeholder = placeholders[subject] || 'Please describe your inquiry or concern...';
}

function initializeFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        
        if (question && answer) {
            question.addEventListener('click', function() {
                toggleFAQ(item);
            });
        }
    });
}

function toggleFAQ(faqItem) {
    const isActive = faqItem.classList.contains('active');
    
    // Close all FAQ items
    document.querySelectorAll('.faq-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Open clicked item if it wasn't active
    if (!isActive) {
        faqItem.classList.add('active');
    }
}

function initializeFormValidation() {
    const inputs = document.querySelectorAll('.form-input, .form-select, .form-textarea');
    
    inputs.forEach(input => {
        // Real-time validation
        input.addEventListener('blur', function() {
            validateContactField(this);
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

function validateContactField(field) {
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

// Auto-resize textarea
function autoResizeTextarea() {
    const textareas = document.querySelectorAll('.form-textarea');
    textareas.forEach(textarea => {
        textarea.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = this.scrollHeight + 'px';
        });
    });
}

// Initialize auto-resize
document.addEventListener('DOMContentLoaded', autoResizeTextarea);

// Contact form analytics (optional)
function trackContactFormSubmission(data) {
    // In a real application, you might want to track form submissions
    // for analytics purposes
    console.log('Contact form submitted:', {
        subject: data.subject,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent
    });
}

// Export functions for use in other scripts
window.contact = {
    validateContactForm,
    showContactErrors,
    showContactSuccess,
    toggleFAQ
}; 