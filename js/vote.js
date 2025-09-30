class VoteManager {
    constructor() {
        this.currentStep = 1;
        this.selectedCandidate = null;
        this.activeElection = null;
        this.otpTimer = null;

        this.elements = {
            // Step Containers
            steps: document.querySelectorAll('.vote-step'),
            stepIndicators: document.querySelectorAll('.step-indicator .step'),

            // Step 1: Candidate Selection
            candidatesGrid: document.querySelector('.candidates-grid'),
            nextStep1Btn: document.getElementById('nextStep1'),

            // Step 2: Confirmation
            confirmPhoto: document.getElementById('confirmPhoto'),
            confirmName: document.getElementById('confirmName'),
            confirmParty: document.getElementById('confirmParty'),
            confirmSymbol: document.getElementById('confirmSymbol'),
            backStep2Btn: document.getElementById('backStep2'),
            nextStep2Btn: document.getElementById('nextStep2'),

            // Step 3: Verification & Submit
            otpInputs: document.querySelectorAll('.otp-input'),
            resendOTPBtn: document.getElementById('resendOTP'),
            otpTimer: document.getElementById('otpTimer'),
            countdown: document.getElementById('countdown'),
            finalCandidateName: document.getElementById('finalCandidateName'),
            voteConfirmationCheckbox: document.getElementById('voteConfirmation'),
            backStep3Btn: document.getElementById('backStep3'),
            submitVoteBtn: document.getElementById('submitVote'),

            // Header
            electionTitle: document.querySelector('.vote-header-content h1'),
            electionInfo: document.querySelector('.vote-header-content p'),
            electionPeriod: document.querySelector('.election-info .fa-calendar + span'),
            timeRemaining: document.getElementById('voteTimeRemaining'),
        };

        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadActiveElection();
    }

    bindEvents() {
        this.elements.candidatesGrid.addEventListener('click', e => this.handleCandidateSelection(e));
        this.elements.nextStep1Btn.addEventListener('click', () => this.goToStep(2));
        this.elements.nextStep2Btn.addEventListener('click', () => this.goToStep(3));
        this.elements.backStep2Btn.addEventListener('click', () => this.goToStep(1));
        this.elements.backStep3Btn.addEventListener('click', () => this.goToStep(2));
        this.elements.submitVoteBtn.addEventListener('click', () => this.handleSubmitVote());
        this.elements.resendOTPBtn.addEventListener('click', () => this.requestOTP());

        this.elements.otpInputs.forEach((input, index) => {
            input.addEventListener('input', () => this.handleOTPInput(input, index));
            input.addEventListener('keydown', e => this.handleOTPKeydown(e, index));
        });

        this.elements.voteConfirmationCheckbox.addEventListener('change', () => {
            this.elements.submitVoteBtn.disabled = !this.elements.voteConfirmationCheckbox.checked || !this.otpVerified;
        });
    }

    async loadActiveElection() {
        try {
            const response = await fetch('api/elections.php?status=active');
            if (!response.ok) throw new Error('Failed to fetch active election.');
            const elections = await response.json();

            if (elections.length === 0) {
                this.showError('No active election found.');
                return;
            }

            this.activeElection = elections[0];
            this.renderElectionDetails();
            this.startCountdown();
            await this.loadCandidates();
            await this.checkVotingStatus();

        } catch (error) {
            console.error('Error loading election:', error);
            this.showError('Could not load election data. Please try again later.');
        }
    }

    async loadCandidates() {
        try {
            const response = await fetch(`api/candidates.php?election_id=${this.activeElection.id}`);
            if (!response.ok) throw new Error('Failed to fetch candidates.');
            const candidates = await response.json();
            this.renderCandidates(candidates);
        } catch (error) {
            console.error('Error loading candidates:', error);
            this.showError('Could not load candidates for this election.');
        }
    }

    async checkVotingStatus() {
        try {
            const response = await fetch(`api/votes.php?election_id=${this.activeElection.id}`);
            const result = await response.json();
            if (result.hasVoted) {
                this.showAlreadyVoted(result.voteDetails);
            }
        } catch (error) {
            console.error('Error checking voting status:', error);
        }
    }

    renderElectionDetails() {
        document.title = `${this.activeElection.name} - Vote Now`;
        this.elements.electionTitle.textContent = 'Cast Your Vote';
        this.elements.electionInfo.textContent = `${this.activeElection.name} - ${this.activeElection.constituency_name}`;
        this.elements.electionPeriod.textContent = `Voting Period: ${new Date(this.activeElection.start_date).toLocaleDateString()} - ${new Date(this.activeElection.end_date).toLocaleDateString()}`;
    }

    renderCandidates(candidates) {
        this.elements.candidatesGrid.innerHTML = '';
        if (candidates.length === 0) {
            this.elements.candidatesGrid.innerHTML = '<p>No candidates found for this election.</p>';
            return;
        }

        candidates.forEach(candidate => {
            const card = document.createElement('div');
            card.className = 'candidate-card';
            card.dataset.candidateId = candidate.id;
            card.innerHTML = `
                <div class="candidate-photo">
                    <img src="${candidate.photo || 'https://via.placeholder.com/150'}" alt="${candidate.name}">
                </div>
                <div class="candidate-info">
                    <h3>${candidate.name}</h3>
                    <p class="party">${candidate.party}</p>
                    <div class="party-symbol">
                        <img src="${candidate.party_symbol || 'https://via.placeholder.com/40'}" alt="${candidate.party} Symbol" style="width: 40px; height: 40px; border-radius: 50%;">
                    </div>
                </div>
                <div class="select-indicator"><i class="fas fa-check-circle"></i></div>
            `;
            this.elements.candidatesGrid.appendChild(card);
        });
    }

    handleCandidateSelection(e) {
        const card = e.target.closest('.candidate-card');
        if (!card) return;

        document.querySelectorAll('.candidate-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');

        this.selectedCandidate = {
            id: card.dataset.candidateId,
            name: card.querySelector('h3').textContent,
            party: card.querySelector('.party').textContent,
            photo: card.querySelector('.candidate-photo img').src,
            symbol: card.querySelector('.party-symbol').innerHTML
        };

        this.elements.nextStep1Btn.disabled = false;
    }

    goToStep(stepNumber) {
        if (stepNumber === 2 && !this.selectedCandidate) {
            showNotification('Please select a candidate first.', 'error');
            return;
        }

        this.currentStep = stepNumber;

        this.elements.steps.forEach(step => step.classList.remove('active'));
        document.getElementById(`step${stepNumber}`).classList.add('active');

        this.elements.stepIndicators.forEach((indicator, index) => {
            indicator.classList.remove('active', 'completed');
            if (index + 1 === stepNumber) {
                indicator.classList.add('active');
            } else if (index + 1 < stepNumber) {
                indicator.classList.add('completed');
            }
        });

        if (stepNumber === 2) this.populateConfirmation();
        if (stepNumber === 3) {
            this.populateFinalConfirmation();
            this.requestOTP();
        }
    }

    populateConfirmation() {
        if (!this.selectedCandidate) return;
        this.elements.confirmPhoto.src = this.selectedCandidate.photo;
        this.elements.confirmName.textContent = this.selectedCandidate.name;
        this.elements.confirmParty.textContent = this.selectedCandidate.party;
        this.elements.confirmSymbol.innerHTML = this.selectedCandidate.symbol;
    }

    populateFinalConfirmation() {
        if (!this.selectedCandidate) return;
        this.elements.finalCandidateName.textContent = this.selectedCandidate.name;
    }

    async requestOTP() {
        showNotification('Sending OTP to your registered email...', 'info');
        try {
            const response = await fetch('api/votes.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'request_otp', election_id: this.activeElection.id })
            });
            const result = await response.json();
            if (result.success) {
                showNotification('OTP sent successfully!', 'success');
                this.startOTPTimer();
            } else {
                showNotification(result.message || 'Failed to send OTP.', 'error');
            }
        } catch (error) {
            showNotification('An error occurred while requesting OTP.', 'error');
        }
    }

    startOTPTimer() {
        clearInterval(this.otpTimer);
        let countdown = 60;
        this.elements.resendOTPBtn.disabled = true;
        this.elements.otpTimer.style.display = 'inline';
        this.elements.countdown.textContent = countdown;

        this.otpTimer = setInterval(() => {
            countdown--;
            this.elements.countdown.textContent = countdown;
            if (countdown <= 0) {
                clearInterval(this.otpTimer);
                this.elements.resendOTPBtn.disabled = false;
                this.elements.otpTimer.style.display = 'none';
            }
        }, 1000);
    }

    handleOTPInput(input, index) {
        if (input.value && index < this.elements.otpInputs.length - 1) {
            this.elements.otpInputs[index + 1].focus();
        }
        const allFilled = [...this.elements.otpInputs].every(i => i.value);
        if (allFilled) {
            this.verifyOTP();
        }
    }

    handleOTPKeydown(e, index) {
        if (e.key === 'Backspace' && !e.target.value && index > 0) {
            this.elements.otpInputs[index - 1].focus();
        }
    }

    async verifyOTP() {
        const otp = [...this.elements.otpInputs].map(i => i.value).join('');
        if (otp.length !== 6) return;

        try {
            const response = await fetch('api/votes.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'verify_otp', otp })
            });
            const result = await response.json();
            if (result.success) {
                showNotification('OTP verified!', 'success');
                this.otpVerified = true;
                this.elements.submitVoteBtn.disabled = !this.elements.voteConfirmationCheckbox.checked;
            } else {
                showNotification(result.message || 'Invalid OTP.', 'error');
                this.otpVerified = false;
            }
        } catch (error) {
            showNotification('An error occurred during OTP verification.', 'error');
        }
    }

    async handleSubmitVote() {
        if (!this.elements.voteConfirmationCheckbox.checked) {
            showNotification('Please confirm your choice.', 'error');
            return;
        }
        if (!this.otpVerified) {
            showNotification('Please verify your OTP first.', 'error');
            return;
        }

        this.elements.submitVoteBtn.disabled = true;
        this.elements.submitVoteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

        try {
            const response = await fetch('api/votes.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'submit_vote',
                    election_id: this.activeElection.id,
                    candidate_id: this.selectedCandidate.id
                })
            });
            const result = await response.json();
            if (result.success) {
                this.showVoteSuccess();
            } else {
                showNotification(result.message || 'Failed to submit vote.', 'error');
                this.elements.submitVoteBtn.disabled = false;
                this.elements.submitVoteBtn.innerHTML = '<i class="fas fa-vote-yea"></i> Submit Vote';
            }
        } catch (error) {
            showNotification('An error occurred while submitting your vote.', 'error');
        }
    }

    startCountdown() {
        const endDate = new Date(this.activeElection.end_date).getTime();
        const interval = setInterval(() => {
            const now = new Date().getTime();
            const distance = endDate - now;

            if (distance < 0) {
                clearInterval(interval);
                this.elements.timeRemaining.textContent = 'Voting Ended';
                this.showError('This election has ended.');
                return;
            }

            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            this.elements.timeRemaining.textContent = `${days}d ${hours}h ${minutes}m`;
        }, 60000);
    }

    showError(message) {
        const votingProcess = document.querySelector('.voting-process');
        votingProcess.innerHTML = `<div class="error-message">${message}</div>`;
    }

    showAlreadyVoted(voteDetails) {
        const overlay = document.createElement('div');
        overlay.className = 'already-voted-overlay';
        overlay.innerHTML = `
            <div class="already-voted-content">
                <div class="already-voted-icon"><i class="fas fa-info-circle"></i></div>
                <h2>You Have Already Voted</h2>
                <p>You submitted your vote for this election on ${new Date(voteDetails.timestamp).toLocaleString()}.</p>
                <div class="already-voted-actions">
                    <a href="election-results.html" class="btn btn-primary">View Results</a>
                    <a href="voter-dashboard.html" class="btn btn-outline">Dashboard</a>
                </div>
            </div>`;
        document.body.appendChild(overlay);
    }

    showVoteSuccess() {
        const overlay = document.createElement('div');
        overlay.className = 'vote-success-overlay';
        overlay.innerHTML = `
            <div class="vote-success-content">
                <div class="success-icon"><i class="fas fa-check-circle"></i></div>
                <h2>Vote Submitted Successfully!</h2>
                <p>Your vote for <strong>${this.selectedCandidate.name}</strong> has been recorded.</p>
                <p class="redirect-message">Redirecting to dashboard...</p>
            </div>`;
        document.body.appendChild(overlay);
        setTimeout(() => window.location.href = 'voter-dashboard.html', 4000);
    }
}

document.addEventListener('DOMContentLoaded', () => new VoteManager());