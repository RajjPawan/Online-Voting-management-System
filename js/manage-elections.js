document.addEventListener('DOMContentLoaded', () => {
    const electionManager = new ElectionManager();
    electionManager.init();
});

class ElectionManager {
    constructor() {
        this.electionsContainer = document.getElementById('electionsContainer');
        this.statusFilter = document.getElementById('statusFilter');
        
        // Modals
        this.electionModal = document.getElementById('electionModal');
        this.viewElectionModal = document.getElementById('viewElectionModal');
        
        // Form elements
        this.electionForm = document.getElementById('electionForm');
        this.modalTitle = document.getElementById('modalTitle');
        this.electionId = document.getElementById('electionId');
        this.titleInput = document.getElementById('titleInput');
        this.typeInput = document.getElementById('typeInput');
        this.descriptionInput = document.getElementById('descriptionInput');
        this.startDateInput = document.getElementById('startDateInput');
        this.endDateInput = document.getElementById('endDateInput');
        this.registrationDeadlineInput = document.getElementById('registrationDeadlineInput');
        this.statusInput = document.getElementById('statusInput');
        this.constituencyGrid = document.getElementById('constituencyGrid');
        
        // Buttons
        this.addElectionBtn = document.getElementById('addElectionBtn');
        this.closeModalBtn = this.electionModal.querySelector('.close');
        this.cancelModalBtn = this.electionModal.querySelector('.btn-outline');

        this.allConstituencies = [];
    }

    init() {
        // Static event listeners
        this.statusFilter.addEventListener('change', () => this.loadElections());
        this.electionForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        this.addElectionBtn.addEventListener('click', () => this.openAddElectionModal());
        this.closeModalBtn.addEventListener('click', () => this.closeElectionModal());
        this.cancelModalBtn.addEventListener('click', () => this.closeElectionModal());

        // Event delegation for dynamic content
        this.electionsContainer.addEventListener('click', (e) => {
            const editButton = e.target.closest('.btn-edit');
            const deleteButton = e.target.closest('.btn-delete');

            if (editButton) {
                const id = editButton.dataset.id;
                this.openEditElectionModal(id);
            }

            if (deleteButton) {
                const id = deleteButton.dataset.id;
                this.deleteElection(id);
            }
        });

        this.loadElections();
        this.loadConstituencies();
    }

    async apiRequest(url, method = 'GET', body = null) {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
            }
        };
        if (body) {
            options.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(url, options);
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'API request failed');
            }
            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            // You might want to show a notification to the user here
            throw error;
        }
    }

    async loadElections() {
        this.showLoading();
        const status = this.statusFilter.value;
        const url = `../api/elections.php?status=${status}`;

        try {
            const data = await this.apiRequest(url);
            this.renderElections(data.elections || []);
        } catch (error) {
            this.showError('Failed to load elections.');
        }
    }

    renderElections(elections) {
        this.electionsContainer.innerHTML = '';
        if (elections.length === 0) {
            this.showEmptyState();
            return;
        }

        elections.forEach(election => {
            const card = this.createElectionCard(election);
            this.electionsContainer.appendChild(card);
        });
    }
    
    createElectionCard(election) {
        const card = document.createElement('div');
        card.className = 'election-card';
        card.innerHTML = `
            <div class="election-header">
                <h3 class="election-title">${election.title}</h3>
                <span class="election-status status-${election.status.toLowerCase()}">${election.status}</span>
            </div>
            <div class="election-body">
                <div class="election-info">
                    <div class="info-item"><i class="fas fa-calendar-alt"></i> Start: <span>${new Date(election.start_date).toLocaleString()}</span></div>
                    <div class="info-item"><i class="fas fa-calendar-alt"></i> End: <span>${new Date(election.end_date).toLocaleString()}</span></div>
                    <div class="info-item"><i class="fas fa-users"></i> Constituencies: <span>${election.constituency_count || 0}</span></div>
                    <div class="info-item"><i class="fas fa-user-tie"></i> Candidates: <span>${election.candidate_count || 0}</span></div>
                </div>
                <div class="election-actions">
                    <button class="btn btn-secondary btn-edit" data-id="${election.election_id}"><i class="fas fa-edit"></i> Edit</button>
                    <button class="btn btn-danger btn-delete" data-id="${election.election_id}"><i class="fas fa-trash"></i> Delete</button>
                </div>
            </div>
        `;
        return card;
    }

    async loadConstituencies() {
        try {
            const data = await this.apiRequest('../api/constituencies.php');
            this.allConstituencies = data.constituencies || [];
            this.populateConstituencyGrid();
        } catch (error) {
            this.constituencyGrid.innerHTML = '<p class="error-text">Failed to load constituencies.</p>';
        }
    }

    populateConstituencyGrid(selectedIds = []) {
        this.constituencyGrid.innerHTML = '';
        if (this.allConstituencies.length === 0) {
            this.constituencyGrid.innerHTML = '<p>No constituencies found.</p>';
            return;
        }

        this.allConstituencies.forEach(c => {
            const isChecked = selectedIds.includes(c.constituency_id.toString());
            const label = document.createElement('label');
            label.className = 'constituency-checkbox';
            label.innerHTML = `
                <input type="checkbox" name="constituencies[]" value="${c.constituency_id}" ${isChecked ? 'checked' : ''}>
                <span>${c.constituency_name}</span>
            `;
            this.constituencyGrid.appendChild(label);
        });
    }

    openAddElectionModal() {
        this.electionForm.reset();
        this.electionId.value = '';
        this.modalTitle.textContent = 'Create New Election';
        this.populateConstituencyGrid();
        this.electionModal.style.display = 'block';
    }

    async openEditElectionModal(id) {
        try {
            const data = await this.apiRequest(`../api/elections.php?id=${id}`);
            const election = data.election;
            if (!election) throw new Error('Election not found');

            this.modalTitle.textContent = 'Edit Election';
            this.electionId.value = election.election_id;
            this.titleInput.value = election.title;
            this.typeInput.value = election.type;
            this.descriptionInput.value = election.description;
            this.startDateInput.value = election.start_date.slice(0, 16);
            this.endDateInput.value = election.end_date.slice(0, 16);
            this.registrationDeadlineInput.value = election.registration_deadline ? election.registration_deadline.slice(0, 16) : '';
            this.statusInput.value = election.status;
            
            const selectedConstituencyIds = election.constituencies.map(c => c.constituency_id.toString());
            this.populateConstituencyGrid(selectedConstituencyIds);

            this.electionModal.style.display = 'block';
        } catch (error) {
            alert('Failed to load election data for editing.');
        }
    }

    closeElectionModal() {
        this.electionModal.style.display = 'none';
    }

    async handleFormSubmit(event) {
        event.preventDefault();
        const id = this.electionId.value;
        const url = id ? `../api/elections.php?id=${id}` : '../api/elections.php';
        const method = id ? 'PUT' : 'POST';

        const formData = new FormData(this.electionForm);
        const data = Object.fromEntries(formData.entries());
        data.constituencies = formData.getAll('constituencies[]');

        // Basic validation
        if (data.constituencies.length === 0) {
            alert('Please select at least one constituency.');
            return;
        }

        try {
            const result = await this.apiRequest(url, method, data);
            if (result.success) {
                this.closeElectionModal();
                this.loadElections();
                // Show success notification
            } else {
                alert(result.message || 'Failed to save election.');
            }
        } catch (error) {
            alert(error.message || 'An error occurred while saving.');
        }
    }

    async deleteElection(id) {
        if (!confirm('Are you sure you want to delete this election? This action cannot be undone.')) {
            return;
        }

        try {
            const result = await this.apiRequest(`../api/elections.php?id=${id}`, 'DELETE');
            if (result.success) {
                this.loadElections();
                // Show success notification
            } else {
                alert(result.message || 'Failed to delete election.');
            }
        } catch (error) {
            alert(error.message || 'An error occurred during deletion.');
        }
    }

    showLoading() {
        this.electionsContainer.innerHTML = `
            <div class="loading">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Loading elections...</p>
            </div>
        `;
    }

    showEmptyState() {
        this.electionsContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <h3>No Elections Found</h3>
                <p>There are no elections matching the current filter. Try creating one!</p>
            </div>
        `;
    }

    showError(message) {
        this.electionsContainer.innerHTML = `
            <div class="empty-state error">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error</h3>
                <p>${message}</p>
            </div>
        `;
    }
}

