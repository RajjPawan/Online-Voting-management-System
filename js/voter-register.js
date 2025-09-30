document.addEventListener('DOMContentLoaded', () => {
    new VoterRegistration();
});

class VoterRegistration {
    constructor() {
        this.currentStep = 1;
        this.form = document.getElementById('voterRegistrationForm');
        this.steps = document.querySelectorAll('.form-step');
        this.progressSteps = document.querySelectorAll('.progress-step');

        if (!this.form) {
            console.error('Registration form not found!');
            return;
        }

        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadConstituencies();
    }

    setupEventListeners() {
        // Next/Prev buttons
        this.form.querySelectorAll('[id^="nextStep"]').forEach(button => {
            button.addEventListener('click', () => this.changeStep(1));
        });

        this.form.querySelectorAll('[id^="prevStep"]').forEach(button => {
            button.addEventListener('click', () => this.changeStep(-1));
        });

        // Handle email copy to login field
        document.getElementById('email')?.addEventListener('blur', (e) => {
            document.getElementById('loginEmail').value = e.target.value;
        });

        // File previews
        this.setupFilePreview('profilePhoto', 'profilePhotoPreview');
        this.setupFilePreview('idProof', 'idProofPreview');
        
        // Password strength and toggle
        this.setupPasswordFeatures();

        // Captcha
        this.refreshCaptcha();
        document.getElementById('refreshCaptcha')?.addEventListener('click', () => this.refreshCaptcha());

        // Form submission
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    }

    changeStep(direction) {
        const newStep = this.currentStep + direction;

        if (direction > 0) {
            if (!this.validateStep(this.currentStep)) {
                return;
            }
        }
        
        if (newStep > 0 && newStep <= this.steps.length) {
            if (newStep === 5) { // Review step
                this.populateReview();
            }
            this.currentStep = newStep;
            this.updateFormStep();
        }
    }

    updateFormStep() {
        this.steps.forEach(step => step.classList.remove('active'));
        this.steps[this.currentStep - 1].classList.add('active');

        this.progressSteps.forEach(step => {
            const stepNum = parseInt(step.dataset.step, 10);
            if (stepNum <= this.currentStep) {
                step.classList.add('active');
            } else {
                step.classList.remove('active');
            }
        });
        window.scrollTo(0, 0);
    }

    validateStep(stepNumber) {
        this.clearAllErrors();
        let isValid = true;
        const step = document.getElementById(`step${stepNumber}`);
        if (!step) return false;

        const inputs = step.querySelectorAll('input[required], select[required], textarea[required]');

        for (const input of inputs) {
            if (!this.validateInput(input)) {
                isValid = false;
            }
        }
        
        // Custom validation for specific steps
        if (stepNumber === 4) {
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            if (password !== confirmPassword) {
                this.showError('confirmPassword', 'Passwords do not match.');
                isValid = false;
            }
        }

        if (stepNumber === 5) {
            const terms = document.getElementById('termsAgreement');
            if (!terms.checked) {
                this.showError('termsAgreement', 'You must agree to the terms.');
                isValid = false;
            }
        }

        return isValid;
    }

    validateInput(input) {
        const value = input.value.trim();
        let isValid = true;
        let errorMessage = '';

        if (input.required && !value) {
            isValid = false;
            errorMessage = 'This field is required.';
        } else {
            switch (input.id) {
                case 'email':
                case 'loginEmail':
                    if (!/^\S+@\S+\.\S+$/.test(value)) {
                        isValid = false;
                        errorMessage = 'Please enter a valid email address.';
                    }
                    break;
                case 'phone':
                    if (!/^\d{10}$/.test(value)) {
                        isValid = false;
                        errorMessage = 'Please enter a valid 10-digit phone number.';
                    }
                    break;
                case 'dateOfBirth':
                    const dob = new Date(value);
                    const today = new Date();
                    let age = today.getFullYear() - dob.getFullYear();
                    const m = today.getMonth() - dob.getMonth();
                    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
                        age--;
                    }
                    if (age < 18) {
                        isValid = false;
                        errorMessage = 'You must be at least 18 years old.';
                    }
                    break;
                case 'aadhaarNumber':
                    if (!/^\d{12}$/.test(value)) {
                        isValid = false;
                        errorMessage = 'Please enter a valid 12-digit Aadhaar number.';
                    }
                    break;
                case 'pincode':
                    if (!/^\d{6}$/.test(value)) {
                        isValid = false;
                        errorMessage = 'Please enter a valid 6-digit PIN code.';
                    }
                    break;
                case 'password':
                    if (value.length < 8 || !/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/\d/.test(value) || !/[^a-zA-Z0-9]/.test(value)) {
                        isValid = false;
                        errorMessage = 'Password must be at least 8 characters long and include uppercase, lowercase, number, and a symbol.';
                    }
                    break;
            }
        }

        if (!isValid) {
            this.showError(input.id, errorMessage);
        } else {
            this.clearError(input.id);
        }

        return isValid;
    }

    showError(inputId, message) {
        const errorDiv = document.getElementById(`${inputId}Error`);
        const input = document.getElementById(inputId);
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        }
        if (input) {
            input.classList.add('is-invalid');
        }
    }

    clearError(inputId) {
        const errorDiv = document.getElementById(`${inputId}Error`);
        const input = document.getElementById(inputId);
        if (errorDiv) {
            errorDiv.textContent = '';
            errorDiv.style.display = 'none';
        }
        if (input) {
            input.classList.remove('is-invalid');
        }
    }

    clearAllErrors() {
        this.form.querySelectorAll('.form-error').forEach(div => {
            div.textContent = '';
            div.style.display = 'none';
        });
        this.form.querySelectorAll('.is-invalid').forEach(input => {
            input.classList.remove('is-invalid');
        });
    }

    async loadConstituencies() {
        try {
            const response = await fetch('api/constituencies.php');
            if (!response.ok) throw new Error('Failed to load constituencies');
            const constituencies = await response.json();
            
            const constituencySelect = document.getElementById('constituency');
            const assemblySelect = document.getElementById('assembly-constituency');

            if (constituencySelect) {
                constituencySelect.innerHTML = '<option value="">Select Constituency</option>'; // Clear existing
                constituencies.forEach(c => {
                    const option = document.createElement('option');
                    option.value = c.id;
                    option.textContent = c.name;
                    constituencySelect.appendChild(option);
                });
            }
            // Assembly constituency can be loaded based on parliamentary selection if API supports it

        } catch (error) {
            console.error('Error loading constituencies:', error);
            // Maybe show an error to the user
        }
    }

    setupFilePreview(inputId, previewId) {
        const input = document.getElementById(inputId);
        const preview = document.getElementById(previewId);
        if (!input || !preview) return;

        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                preview.innerHTML = ''; // Clear previous preview

                if (file.type.startsWith('image/')) {
                    reader.onload = (event) => {
                        const img = document.createElement('img');
                        img.src = event.target.result;
                        img.style.maxWidth = '100px';
                        img.style.maxHeight = '100px';
                        preview.appendChild(img);
                    };
                    reader.readAsDataURL(file);
                } else {
                     preview.innerHTML = `<p><i class="fas fa-file-alt"></i> ${file.name}</p>`;
                }
            }
        });
    }

    setupPasswordFeatures() {
        const password = document.getElementById('password');
        const confirmPassword = document.getElementById('confirmPassword');
        const passwordToggle = document.getElementById('passwordToggle');
        const confirmPasswordToggle = document.getElementById('confirmPasswordToggle');

        const toggleVisibility = (input, toggle) => {
            if (input.type === 'password') {
                input.type = 'text';
                toggle.innerHTML = '<i class="fas fa-eye-slash"></i>';
            } else {
                input.type = 'password';
                toggle.innerHTML = '<i class="fas fa-eye"></i>';
            }
        };

        passwordToggle?.addEventListener('click', () => toggleVisibility(password, passwordToggle));
        confirmPasswordToggle?.addEventListener('click', () => toggleVisibility(confirmPassword, confirmPasswordToggle));

        // Password strength meter - basic implementation
        password?.addEventListener('input', (e) => {
            const pass = e.target.value;
            let strength = 0;
            if (pass.length > 7) strength++;
            if (pass.match(/[a-z]/)) strength++;
            if (pass.match(/[A-Z]/)) strength++;
            if (pass.match(/[0-9]/)) strength++;
            if (pass.match(/[^a-zA-Z0-9]/)) strength++;

            const strengthFill = document.getElementById('strengthFill');
            const strengthText = document.getElementById('strengthText');
            
            strengthFill.style.width = `${strength * 20}%`;
            if (strength < 3) {
                strengthFill.style.backgroundColor = '#dc3545';
                strengthText.textContent = 'Weak';
            } else if (strength < 5) {
                strengthFill.style.backgroundColor = '#ffc107';
                strengthText.textContent = 'Medium';
            } else {
                strengthFill.style.backgroundColor = '#28a745';
                strengthText.textContent = 'Strong';
            }
        });
    }

    refreshCaptcha() {
        const captchaText = document.getElementById('captchaText');
        if (captchaText) {
            const randomText = Math.random().toString(36).substring(2, 8).toUpperCase();
            captchaText.textContent = randomText;
        }
    }
    
    populateReview() {
        const formData = new FormData(this.form);
        const data = Object.fromEntries(formData.entries());

        const getSelectText = (selectId) => {
            const select = document.getElementById(selectId);
            return select.options[select.selectedIndex]?.text || 'Not specified';
        };

        // Personal Info
        document.getElementById('personalInfoReview').innerHTML = `
            <p><strong>Full Name:</strong> ${data.firstName || ''} ${data.lastName || ''}</p>
            <p><strong>Date of Birth:</strong> ${data.dateOfBirth || 'Not specified'}</p>
            <p><strong>Gender:</strong> ${getSelectText('gender')}</p>
            <p><strong>Email:</strong> ${data.email || 'Not specified'}</p>
            <p><strong>Phone:</strong> ${data.phone || 'Not specified'}</p>
            <p><strong>Profile Photo:</strong> ${data.profilePhoto?.name || 'Not uploaded'}</p>
            <p><strong>ID Proof:</strong> ${data.idProof?.name || 'Not uploaded'}</p>
        `;

        // Voter Details
        document.getElementById('voterDetailsReview').innerHTML = `
            <p><strong>Voter ID:</strong> ${data.voterId || 'N/A'}</p>
            <p><strong>Aadhaar Number:</strong> ${data.aadhaarNumber || 'Not specified'}</p>
            <p><strong>PAN Number:</strong> ${data.panNumber || 'N/A'}</p>
            <p><strong>Passport Number:</strong> ${data.passportNumber || 'N/A'}</p>
            <p><strong>Nationality:</strong> ${getSelectText('nationality')}</p>
            <p><strong>Religion:</strong> ${getSelectText('religion')}</p>
            <p><strong>Caste:</strong> ${getSelectText('caste')}</p>
            <p><strong>Occupation:</strong> ${getSelectText('occupation')}</p>
        `;

        // Address Info
        document.getElementById('addressInfoReview').innerHTML = `
            <p><strong>Address:</strong> ${data.houseNumber || ''}, ${data.street || ''}</p>
            <p><strong>Landmark:</strong> ${data.landmark || 'N/A'}</p>
            <p><strong>City/District:</strong> ${data.city || ''}, ${data.district || ''}</p>
            <p><strong>State:</strong> ${getSelectText('state')}</p>
            <p><strong>PIN Code:</strong> ${data.pincode || 'Not specified'}</p>
            <p><strong>Parliamentary Constituency:</strong> ${getSelectText('constituency')}</p>
            <p><strong>Assembly Constituency:</strong> ${getSelectText('assembly-constituency')}</p>
        `;

        // Account Info
        document.getElementById('accountInfoReview').innerHTML = `
            <p><strong>Username:</strong> ${data.username || 'Not specified'}</p>
            <p><strong>Login Email:</strong> ${data.loginEmail || 'Not specified'}</p>
        `;
    }

    async handleSubmit(e) {
        e.preventDefault();
        if (!this.validateStep(5)) return; // Final validation

        const captchaInput = document.getElementById('captchaInput').value.toUpperCase();
        const captchaText = document.getElementById('captchaText').textContent;

        if (captchaInput !== captchaText) {
            alert('CAPTCHA does not match. Please try again.');
            this.refreshCaptcha();
            return;
        }

        const formData = new FormData(this.form);
        const submitButton = this.form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

        try {
            const response = await fetch('api/voters.php', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (response.ok) {
                document.getElementById('voterRegistrationForm').innerHTML = `
                    <div class="form-step active" style="text-align: center;">
                        <i class="fas fa-check-circle" style="font-size: 4rem; color: #28a745; margin-bottom: 1rem;"></i>
                        <h2>Registration Successful!</h2>
                        <p>${result.message}</p>
                        <p>You can now log in with your credentials.</p>
                        <a href="login.html" class="btn btn-primary">Go to Login</a>
                    </div>
                `;
            } else {
                throw new Error(result.error || 'Registration failed.');
            }

        } catch (error) {
            alert(`An error occurred: ${error.message}`);
            submitButton.disabled = false;
            submitButton.innerHTML = 'Submit Registration';
        }
    }
}
