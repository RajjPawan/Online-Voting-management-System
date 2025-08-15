// Vote Now Page JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Initialize voting system
    initializeVotingSystem();
    
    // Start countdown timer
    startVoteCountdown();
    
    // Check user authentication
    checkUserAuth();
    
    // Check if user has already voted
    checkVotingStatus();
});

let selectedCandidate = null;
let currentStep = 1;
let otpCode = '';

function initializeVotingSystem() {
    // Candidate selection
    const candidateCards = document.querySelectorAll('.candidate-card');
    candidateCards.forEach(card => {
        card.addEventListener('click', function() {
            selectCandidate(this);
        });
    });
    
    // Step navigation
    const nextStep1Btn = document.getElementById('nextStep1');
    const nextStep2Btn = document.getElementById('nextStep2');
    const backStep2Btn = document.getElementById('backStep2');
    const backStep3Btn = document.getElementById('backStep3');
    const submitVoteBtn = document.getElementById('submitVote');
    
    if (nextStep1Btn) {
        nextStep1Btn.addEventListener('click', () => goToStep(2));
    }
    
    if (nextStep2Btn) {
        nextStep2Btn.addEventListener('click', () => goToStep(3));
    }
    
    if (backStep2Btn) {
        backStep2Btn.addEventListener('click', () => goToStep(1));
    }
    
    if (backStep3Btn) {
        backStep3Btn.addEventListener('click', () => goToStep(2));
    }
    
    if (submitVoteBtn) {
        submitVoteBtn.addEventListener('click', submitVote);
    }
    
    // OTP input handling
    initializeOTPInputs();
    
    // OTP resend functionality
    const resendOTPBtn = document.getElementById('resendOTP');
    if (resendOTPBtn) {
        resendOTPBtn.addEventListener('click', resendOTP);
    }
    
    // Vote confirmation checkbox
    const voteConfirmationCheckbox = document.getElementById('voteConfirmation');
    if (voteConfirmationCheckbox) {
        voteConfirmationCheckbox.addEventListener('change', function() {
            const submitVoteBtn = document.getElementById('submitVote');
            if (submitVoteBtn) {
                submitVoteBtn.disabled = !this.checked;
            }
        });
    }
}

function selectCandidate(card) {
    // Remove selection from all cards
    document.querySelectorAll('.candidate-card').forEach(c => {
        c.classList.remove('selected');
    });
    
    // Select clicked card
    card.classList.add('selected');
    
    // Store selected candidate data
    selectedCandidate = {
        id: card.getAttribute('data-candidate-id'),
        name: card.querySelector('h3').textContent,
        party: card.querySelector('.party').textContent,
        photo: card.querySelector('img').src,
        symbol: card.querySelector('.party-symbol').innerHTML
    };
    
    // Enable next button
    const nextStep1Btn = document.getElementById('nextStep1');
    if (nextStep1Btn) {
        nextStep1Btn.disabled = false;
    }
    
    // Show success message
    showAlert(`Selected: ${selectedCandidate.name} (${selectedCandidate.party})`, 'success');
}

function goToStep(step) {
    // Validate current step before proceeding
    if (!validateCurrentStep(step)) {
        return;
    }
    
    // Hide current step
    const currentStepElement = document.getElementById(`step${currentStep}`);
    if (currentStepElement) {
        currentStepElement.classList.remove('active');
    }
    
    // Show new step
    const newStepElement = document.getElementById(`step${step}`);
    if (newStepElement) {
        newStepElement.classList.add('active');
    }
    
    // Update step indicator
    updateStepIndicator(step);
    
    // Update current step
    currentStep = step;
    
    // Handle step-specific actions
    handleStepActions(step);
    
    // Scroll to top of step
    if (newStepElement) {
        newStepElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function validateCurrentStep(step) {
    if (step === 2 && !selectedCandidate) {
        showAlert('Please select a candidate before proceeding', 'error');
        return false;
    }
    
    if (step === 3 && !selectedCandidate) {
        showAlert('Please select a candidate before proceeding', 'error');
        return false;
    }
    
    return true;
}

function updateStepIndicator(activeStep) {
    // Update step classes
    document.querySelectorAll('.step').forEach((step, index) => {
        const stepNumber = index + 1;
        step.classList.remove('active', 'completed');
        
        if (stepNumber === activeStep) {
            step.classList.add('active');
        } else if (stepNumber < activeStep) {
            step.classList.add('completed');
        }
    });
}

function handleStepActions(step) {
    switch (step) {
        case 2:
            // Populate confirmation data
            populateConfirmationData();
            break;
        case 3:
            // Generate and send OTP
            generateAndSendOTP();
            // Populate final confirmation
            populateFinalConfirmation();
            break;
    }
}

function populateConfirmationData() {
    if (!selectedCandidate) return;
    
    // Update confirmation card
    const confirmPhoto = document.getElementById('confirmPhoto');
    const confirmName = document.getElementById('confirmName');
    const confirmParty = document.getElementById('confirmParty');
    const confirmSymbol = document.getElementById('confirmSymbol');
    
    if (confirmPhoto) confirmPhoto.src = selectedCandidate.photo;
    if (confirmName) confirmName.textContent = selectedCandidate.name;
    if (confirmParty) confirmParty.textContent = selectedCandidate.party;
    if (confirmSymbol) confirmSymbol.innerHTML = selectedCandidate.symbol;
}

function populateFinalConfirmation() {
    if (!selectedCandidate) return;
    
    const finalCandidateName = document.getElementById('finalCandidateName');
    if (finalCandidateName) {
        finalCandidateName.textContent = selectedCandidate.name;
    }
}

function generateAndSendOTP() {
    // Generate 6-digit OTP
    otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    // In a real application, this would be sent via email/SMS
    console.log('OTP Code:', otpCode);
    
    // Show OTP to user (for demo purposes - remove in production)
    showAlert(`Demo OTP: ${otpCode} (This would be sent to your email in production)`, 'info');
    
    // Start OTP timer
    startOTPTimer();
    
    // Enable OTP inputs
    enableOTPInputs();
}

function initializeOTPInputs() {
    const otpInputs = document.querySelectorAll('.otp-input');
    
    otpInputs.forEach((input, index) => {
        input.addEventListener('input', function() {
            handleOTPInput(this, index);
        });
        
        input.addEventListener('keydown', function(e) {
            handleOTPKeydown(e, index);
        });
    });
}

function handleOTPInput(input, index) {
    const value = input.value;
    
    if (value.length === 1) {
        input.classList.add('filled');
        
        // Move to next input
        if (index < 5) {
            const nextInput = document.querySelector(`[data-index="${index + 1}"]`);
            if (nextInput) {
                nextInput.focus();
            }
        }
    } else {
        input.classList.remove('filled');
    }
    
    // Check if all inputs are filled
    checkOTPCompletion();
}

function handleOTPKeydown(e, index) {
    if (e.key === 'Backspace' && e.target.value === '') {
        // Move to previous input on backspace
        if (index > 0) {
            const prevInput = document.querySelector(`[data-index="${index - 1}"]`);
            if (prevInput) {
                prevInput.focus();
                prevInput.value = '';
                prevInput.classList.remove('filled');
            }
        }
    }
}

function checkOTPCompletion() {
    const otpInputs = document.querySelectorAll('.otp-input');
    const allFilled = Array.from(otpInputs).every(input => input.value.length === 1);
    
    if (allFilled) {
        // Verify OTP
        verifyOTP();
    }
}

function verifyOTP() {
    const otpInputs = document.querySelectorAll('.otp-input');
    const enteredOTP = Array.from(otpInputs).map(input => input.value).join('');
    
    if (enteredOTP === otpCode) {
        // OTP is correct
        showAlert('OTP verified successfully!', 'success');
        enableVoteSubmission();
    } else {
        // OTP is incorrect
        showAlert('Incorrect OTP. Please try again.', 'error');
        clearOTPInputs();
    }
}

function clearOTPInputs() {
    const otpInputs = document.querySelectorAll('.otp-input');
    otpInputs.forEach(input => {
        input.value = '';
        input.classList.remove('filled');
    });
    
    // Focus on first input
    const firstInput = document.querySelector('[data-index="0"]');
    if (firstInput) {
        firstInput.focus();
    }
}

function enableOTPInputs() {
    const otpInputs = document.querySelectorAll('.otp-input');
    otpInputs.forEach(input => {
        input.disabled = false;
        input.placeholder = '';
    });
    
    // Focus on first input
    const firstInput = document.querySelector('[data-index="0"]');
    if (firstInput) {
        firstInput.focus();
    }
}

function startOTPTimer() {
    const resendBtn = document.getElementById('resendOTP');
    const timerSpan = document.getElementById('otpTimer');
    const countdownSpan = document.getElementById('countdown');
    
    if (resendBtn && timerSpan && countdownSpan) {
        resendBtn.disabled = true;
        let countdown = 60;
        
        const timer = setInterval(() => {
            countdown--;
            countdownSpan.textContent = countdown;
            
            if (countdown <= 0) {
                clearInterval(timer);
                resendBtn.disabled = false;
                timerSpan.style.display = 'none';
                resendBtn.style.display = 'inline-block';
            }
        }, 1000);
    }
}

function resendOTP() {
    // Generate new OTP
    generateAndSendOTP();
    
    // Reset timer
    const timerSpan = document.getElementById('otpTimer');
    const resendBtn = document.getElementById('resendOTP');
    
    if (timerSpan && resendBtn) {
        timerSpan.style.display = 'inline';
        resendBtn.style.display = 'none';
    }
}

function enableVoteSubmission() {
    const submitVoteBtn = document.getElementById('submitVote');
    if (submitVoteBtn) {
        submitVoteBtn.disabled = false;
    }
}

function submitVote() {
    if (!selectedCandidate) {
        showAlert('Please select a candidate first', 'error');
        return;
    }
    
    const voteConfirmation = document.getElementById('voteConfirmation');
    if (!voteConfirmation || !voteConfirmation.checked) {
        showAlert('Please confirm your vote before submitting', 'error');
        return;
    }
    
    // Show loading state
    const submitBtn = document.getElementById('submitVote');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting Vote...';
    
    // Simulate vote submission (replace with actual API call)
    setTimeout(() => {
        // Simulate success
        showVoteSuccess();
        
        // Reset button
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
        
        // Mark user as voted
        markUserAsVoted();
        
        // Redirect to results page after 3 seconds
        setTimeout(() => {
            window.location.href = 'election-results.html';
        }, 3000);
    }, 2000);
}

function showVoteSuccess() {
    // Create success overlay
    const successOverlay = document.createElement('div');
    successOverlay.className = 'vote-success-overlay';
    successOverlay.innerHTML = `
        <div class="vote-success-content">
            <div class="success-icon">
                <i class="fas fa-check-circle"></i>
            </div>
            <h2>Vote Submitted Successfully!</h2>
            <p>Thank you for participating in the democratic process.</p>
            <p><strong>Your vote for ${selectedCandidate.name} has been recorded.</strong></p>
            <div class="success-details">
                <p><strong>Election:</strong> General Election 2024</p>
                <p><strong>Constituency:</strong> District 5, Capitol City</p>
                <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
            </div>
            <p class="redirect-message">Redirecting to election results...</p>
        </div>
    `;
    
    // Add styles
    successOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        color: white;
        text-align: center;
    `;
    
    document.body.appendChild(successOverlay);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (successOverlay.parentNode) {
            successOverlay.remove();
        }
    }, 5000);
}

function markUserAsVoted() {
    // Store voting status in localStorage
    localStorage.setItem('hasVoted_2024', 'true');
    localStorage.setItem('votedFor_2024', selectedCandidate.id);
    localStorage.setItem('voteTimestamp_2024', new Date().toISOString());
}

function startVoteCountdown() {
    const timeRemainingElement = document.getElementById('voteTimeRemaining');
    if (!timeRemainingElement) return;
    
    // Set election end date (December 20, 2024, 11:59 PM)
    const electionEndDate = new Date('2024-12-20T23:59:59');
    
    function updateCountdown() {
        const now = new Date();
        const timeLeft = electionEndDate - now;
        
        if (timeLeft <= 0) {
            timeRemainingElement.textContent = 'Voting Ended';
            timeRemainingElement.style.color = '#dc3545';
            return;
        }
        
        const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
        const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
        
        let timeString = '';
        if (days > 0) {
            timeString = `${days}d ${hours}h ${minutes}m`;
        } else if (hours > 0) {
            timeString = `${hours}h ${minutes}m`;
        } else {
            timeString = `${minutes}m`;
        }
        
        timeRemainingElement.textContent = timeString;
        
        // Change color based on time remaining
        if (days <= 1) {
            timeRemainingElement.style.color = '#dc3545';
        } else if (days <= 3) {
            timeRemainingElement.style.color = '#ffc107';
        } else {
            timeRemainingElement.style.color = '#28a745';
        }
    }
    
    // Update countdown immediately and then every minute
    updateCountdown();
    setInterval(updateCountdown, 60000);
}

function checkUserAuth() {
    // Check if user is logged in
    const userData = session.getUser();
    const userRole = localStorage.getItem('userRole') || sessionStorage.getItem('userRole');
    
    if (!userData || !userRole) {
        // Redirect to login if not authenticated
        window.location.href = 'login.html';
        return;
    }
    
    // Check if user has access to voting
    if (userRole !== 'voter') {
        showAlert('Access denied. Voting is only for registered voters.', 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }
}

function checkVotingStatus() {
    // Check if user has already voted
    const hasVoted = localStorage.getItem('hasVoted_2024');
    
    if (hasVoted === 'true') {
        // User has already voted
        showVoteAlreadySubmitted();
    }
}

function showVoteAlreadySubmitted() {
    // Create already voted overlay
    const alreadyVotedOverlay = document.createElement('div');
    alreadyVotedOverlay.className = 'already-voted-overlay';
    alreadyVotedOverlay.innerHTML = `
        <div class="already-voted-content">
            <div class="already-voted-icon">
                <i class="fas fa-info-circle"></i>
            </div>
            <h2>You Have Already Voted</h2>
            <p>You have already submitted your vote for this election.</p>
            <div class="vote-details">
                <p><strong>Voted for:</strong> <span id="votedForName">Loading...</span></p>
                <p><strong>Vote timestamp:</strong> <span id="voteTimestamp">Loading...</span></p>
            </div>
            <div class="already-voted-actions">
                <a href="election-results.html" class="btn btn-primary">
                    <i class="fas fa-chart-bar"></i>
                    View Results
                </a>
                <a href="voter-dashboard.html" class="btn btn-outline">
                    <i class="fas fa-arrow-left"></i>
                    Back to Dashboard
                </a>
            </div>
        </div>
    `;
    
    // Add styles
    alreadyVotedOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        color: white;
        text-align: center;
    `;
    
    document.body.appendChild(alreadyVotedOverlay);
    
    // Populate vote details
    const votedForId = localStorage.getItem('votedFor_2024');
    const voteTimestamp = localStorage.getItem('voteTimestamp_2024');
    
    if (votedForId && voteTimestamp) {
        const votedForName = document.getElementById('votedForName');
        const voteTimestampSpan = document.getElementById('voteTimestamp');
        
        if (votedForName) {
            // Get candidate name from ID (in real app, this would come from API)
            const candidateNames = {
                '1': 'John Smith',
                '2': 'Mary Johnson',
                '3': 'Robert Lee'
            };
            votedForName.textContent = candidateNames[votedForId] || 'Unknown Candidate';
        }
        
        if (voteTimestampSpan) {
            voteTimestampSpan.textContent = new Date(voteTimestamp).toLocaleString();
        }
    }
}

// Export functions for use in other scripts
window.voting = {
    selectCandidate,
    goToStep,
    submitVote,
    checkVotingStatus
}; 