// Manage Candidates JavaScript
class CandidateManager {
    constructor() {
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.totalItems = 0;
        this.currentFilters = {};
        this.candidates = [];
        this.elections = [];
        this.constituencies = [];
        this.parties = [];
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadInitialData();
    }

    bindEvents() {
        // Modal events
        document.getElementById('addCandidateBtn').addEventListener('click', () => this.showAddModal());
        document.getElementById('closeModal').addEventListener('click', () => this.hideModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.hideModal());
        document.getElementById('candidateForm').addEventListener('submit', (e) => this.handleFormSubmit(e));

        // Delete modal events
        document.getElementById('closeDeleteModal').addEventListener('click', () => this.hideDeleteModal());
        document.getElementById('cancelDeleteBtn').addEventListener('click', () => this.hideDeleteModal());
        document.getElementById('confirmDeleteBtn').addEventListener('click', () => this.confirmDelete());

        // Filter events
        document.getElementById('electionFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('constituencyFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('partyFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('statusFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('clearFiltersBtn').addEventListener('click', () => this.clearFilters());

        // Search event
        document.getElementById('searchCandidates').addEventListener('input', (e) => this.handleSearch(e.target.value));

        // File upload event
        document.getElementById('candidatePhoto').addEventListener('change', (e) => this.handleFileUpload(e));

        // Export event
        document.getElementById('exportBtn').addEventListener('click', () => this.exportCandidates());

        // Bulk import event
        document.getElementById('bulkImportBtn').addEventListener('click', () => this.showBulkImportModal());

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('candidateModal');
            const deleteModal = document.getElementById('deleteModal');
            if (e.target === modal) this.hideModal();
            if (e.target === deleteModal) this.hideDeleteModal();
        });
    }

    async loadInitialData() {
        this.showLoading();
        try {
            await Promise.all([
                this.loadElections(),
                this.loadConstituencies(),
                this.loadCandidates()
            ]);
        } catch (error) {
            console.error('Error loading initial data:', error);
            this.showNotification('Error loading data. Please refresh the page.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async loadElections() {
        try {
            const response = await fetch('api/elections.php');
            const data = await response.json();
            
            if (data.success) {
                this.elections = data.elections;
                this.populateElectionDropdowns();
            }
        } catch (error) {
            console.error('Error loading elections:', error);
        }
    }

    async loadConstituencies() {
        try {
            const response = await fetch('api/constituencies.php');
            const data = await response.json();
            
            if (data.success) {
                this.constituencies = data.constituencies;
                this.populateConstituencyDropdowns();
            }
        } catch (error) {
            console.error('Error loading constituencies:', error);
        }
    }

    async loadCandidates(page = 1) {
        try {
            const params = new URLSearchParams({
                page: page,
                limit: this.itemsPerPage,
                ...this.currentFilters
            });

            const response = await fetch(`api/candidates.php?${params}`);
            const data = await response.json();
            
            if (data.success) {
                this.candidates = data.candidates;
                this.totalItems = data.total;
                this.currentPage = page;
                this.renderCandidatesTable();
                this.renderPagination();
                this.updatePartyFilter();
            }
        } catch (error) {
            console.error('Error loading candidates:', error);
            this.showNotification('Error loading candidates', 'error');
        }
    }

    populateElectionDropdowns() {
        const electionFilter = document.getElementById('electionFilter');
        const electionSelect = document.getElementById('electionId');
        
        // Clear existing options (keep first option)
        electionFilter.innerHTML = '<option value="">All Elections</option>';
        electionSelect.innerHTML = '<option value="">Select Election</option>';
        
        this.elections.forEach(election => {
            const option1 = new Option(election.election_name, election.election_id);
            const option2 = new Option(election.election_name, election.election_id);
            electionFilter.appendChild(option1);
            electionSelect.appendChild(option2);
        });
    }

    populateConstituencyDropdowns() {
        const constituencyFilter = document.getElementById('constituencyFilter');
        const constituencySelect = document.getElementById('constituencyId');
        
        // Clear existing options (keep first option)
        constituencyFilter.innerHTML = '<option value="">All Constituencies</option>';
        constituencySelect.innerHTML = '<option value="">Select Constituency</option>';
        
        this.constituencies.forEach(constituency => {
            const option1 = new Option(
                `${constituency.constituency_name} (${constituency.constituency_code})`, 
                constituency.constituency_id
            );
            const option2 = new Option(
                `${constituency.constituency_name} (${constituency.constituency_code})`, 
                constituency.constituency_id
            );
            constituencyFilter.appendChild(option1);
            constituencySelect.appendChild(option2);
        });
    }

    updatePartyFilter() {
        const partyFilter = document.getElementById('partyFilter');
        const currentValue = partyFilter.value;
        
        // Get unique parties from candidates
        this.parties = [...new Set(this.candidates.map(c => c.party_name))].sort();
        
        // Clear and repopulate
        partyFilter.innerHTML = '<option value="">All Parties</option>';
        this.parties.forEach(party => {
            const option = new Option(party, party);
            partyFilter.appendChild(option);
        });
        
        // Restore previous selection if still valid
        if (this.parties.includes(currentValue)) {
            partyFilter.value = currentValue;
        }
    }

    renderCandidatesTable() {
        const tbody = document.getElementById('candidatesTableBody');
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedCandidates = this.candidates.slice(startIndex, endIndex);

        tbody.innerHTML = ''; // Clear existing rows

        if (paginatedCandidates.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">No candidates found.</td></tr>';
            return;
        }

        paginatedCandidates.forEach(candidate => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    <div class="candidate-info">
                        <img src="${candidate.photo_url || 'assets/images/default-avatar.png'}" alt="Candidate Photo">
                        <div>
                            <strong>${candidate.full_name}</strong>
                            <small>${candidate.party_affiliation}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="constituency-info">
                        <strong>${candidate.constituency_name}</strong>
                        <small>${candidate.constituency_code}</small>
                    </div>
                </td>
                <td>${candidate.election_name}</td>
                <td>
                    <span class="status-badge status-${candidate.status.toLowerCase()}">
                        ${candidate.status}
                    </span>
                </td>
                <td class="actions">
                    <button class="btn-icon view" title="View Candidate" onclick="candidateManager.viewCandidate(${candidate.candidate_id})"><i class="fas fa-eye"></i></button>
                    <button class="btn-icon edit" title="Edit Candidate" onclick="candidateManager.editCandidate(${candidate.candidate_id})"><i class="fas fa-pencil-alt"></i></button>
                    <button class="btn-icon delete" title="Delete Candidate" onclick="candidateManager.deleteCandidate(${candidate.candidate_id})"><i class="fas fa-trash"></i></button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    renderPagination() {
        const pagination = document.getElementById('pagination');
        const totalPages = Math.ceil(this.totalItems / this.itemsPerPage);
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '<div class="pagination-container">';
        
        // Previous button
        if (this.currentPage > 1) {
            paginationHTML += `<button class="btn btn-outline btn-sm" onclick="candidateManager.loadCandidates(${this.currentPage - 1})">
                <i class="fas fa-chevron-left"></i> Previous
            </button>`;
        }

        // Page numbers
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(totalPages, this.currentPage + 2);

        if (startPage > 1) {
            paginationHTML += `<button class="btn btn-outline btn-sm" onclick="candidateManager.loadCandidates(1)">1</button>`;
            if (startPage > 2) {
                paginationHTML += '<span class="pagination-ellipsis">...</span>';
            }
        }

        for (let i = startPage; i <= endPage; i++) {
            const activeClass = i === this.currentPage ? 'btn-primary' : 'btn-outline';
            paginationHTML += `<button class="btn ${activeClass} btn-sm" onclick="candidateManager.loadCandidates(${i})">${i}</button>`;
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                paginationHTML += '<span class="pagination-ellipsis">...</span>';
            }
            paginationHTML += `<button class="btn btn-outline btn-sm" onclick="candidateManager.loadCandidates(${totalPages})">${totalPages}</button>`;
        }

        // Next button
        if (this.currentPage < totalPages) {
            paginationHTML += `<button class="btn btn-outline btn-sm" onclick="candidateManager.loadCandidates(${this.currentPage + 1})">
                Next <i class="fas fa-chevron-right"></i>
            </button>`;
        }

        paginationHTML += '</div>';
        pagination.innerHTML = paginationHTML;
    }

    showAddModal() {
        document.getElementById('modalTitle').textContent = 'Add New Candidate';
        document.getElementById('candidateForm').reset();
        document.getElementById('candidateId').value = '';
        document.getElementById('photoPreview').innerHTML = '';
        this.showModal();
    }

    async editCandidate(candidateId) {
        try {
            const response = await fetch(`api/candidates.php?id=${candidateId}`);
            const data = await response.json();
            
            if (data.success) {
                const candidate = data.candidate;
                
                document.getElementById('modalTitle').textContent = 'Edit Candidate';
                document.getElementById('candidateId').value = candidate.candidate_id;
                document.getElementById('candidateName').value = candidate.candidate_name;
                document.getElementById('partyName').value = candidate.party_name;
                document.getElementById('partySymbol').value = candidate.party_symbol || '';
                document.getElementById('age').value = candidate.age || '';
                document.getElementById('electionId').value = candidate.election_id;
                document.getElementById('constituencyId').value = candidate.constituency_id;
                document.getElementById('education').value = candidate.education || '';
                document.getElementById('profession').value = candidate.profession || '';
                document.getElementById('contactEmail').value = candidate.contact_email || '';
                document.getElementById('contactPhone').value = candidate.contact_phone || '';
                document.getElementById('criminalCases').value = candidate.criminal_cases || 0;
                document.getElementById('assetsDeclared').value = candidate.assets_declared || '';
                document.getElementById('biography').value = candidate.biography || '';
                document.getElementById('nominationDate').value = candidate.nomination_date || '';
                document.getElementById('status').value = candidate.status;
                
                // Show photo preview if exists
                const photoPreview = document.getElementById('photoPreview');
                if (candidate.candidate_photo_path) {
                    photoPreview.innerHTML = `
                        <div class="photo-preview">
                            <img src="${candidate.candidate_photo_path}" alt="Current photo">
                            <small>Current photo</small>
                        </div>
                    `;
                }
                
                this.showModal();
            }
        } catch (error) {
            console.error('Error loading candidate:', error);
            this.showNotification('Error loading candidate details', 'error');
        }
    }

    deleteCandidate(candidateId) {
        this.candidateToDelete = candidateId;
        document.getElementById('deleteModal').style.display = 'block';
    }

    async confirmDelete() {
        if (!this.candidateToDelete) return;

        try {
            const response = await fetch('api/candidates.php', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: this.candidateToDelete })
            });

            const data = await response.json();
            
            if (data.success) {
                this.showNotification('Candidate deleted successfully', 'success');
                this.loadCandidates(this.currentPage);
            } else {
                this.showNotification(data.message || 'Error deleting candidate', 'error');
            }
        } catch (error) {
            console.error('Error deleting candidate:', error);
            this.showNotification('Error deleting candidate', 'error');
        } finally {
            this.hideDeleteModal();
        }
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const candidateId = formData.get('candidateId');
        
        try {
            this.showLoading();
            
            const url = candidateId ? 'api/candidates.php' : 'api/candidates.php';
            const method = candidateId ? 'PUT' : 'POST';
            
            if (method === 'PUT') {
                formData.append('_method', 'PUT');
            }
            
            const response = await fetch(url, {
                method: 'POST', // Always POST for FormData with file uploads
                body: formData
            });

            const data = await response.json();
            
            if (data.success) {
                this.showNotification(
                    candidateId ? 'Candidate updated successfully' : 'Candidate added successfully',
                    'success'
                );
                this.hideModal();
                this.loadCandidates(this.currentPage);
            } else {
                this.showNotification(data.message || 'Error saving candidate', 'error');
                this.displayFormErrors(data.errors || {});
            }
        } catch (error) {
            console.error('Error saving candidate:', error);
            this.showNotification('Error saving candidate', 'error');
        } finally {
            this.hideLoading();
        }
    }

    displayFormErrors(errors) {
        // Clear previous errors
        document.querySelectorAll('.form-error').forEach(el => el.textContent = '');
        
        // Display new errors
        Object.keys(errors).forEach(field => {
            const errorElement = document.getElementById(`${field}Error`);
            if (errorElement) {
                errorElement.textContent = errors[field];
            }
        });
    }

    handleFileUpload(e) {
        const file = e.target.files[0];
        const preview = document.getElementById('photoPreview');
        
        if (file) {
            // Validate file size (5MB limit)
            if (file.size > 5 * 1024 * 1024) {
                this.showNotification('File size must be less than 5MB', 'error');
                e.target.value = '';
                return;
            }
            
            // Validate file type
            if (!file.type.startsWith('image/')) {
                this.showNotification('Please select a valid image file', 'error');
                e.target.value = '';
                return;
            }
            
            // Show preview
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.innerHTML = `
                    <div class="photo-preview">
                        <img src="${e.target.result}" alt="Preview">
                        <small>${file.name}</small>
                    </div>
                `;
            };
            reader.readAsDataURL(file);
        } else {
            preview.innerHTML = '';
        }
    }

    applyFilters() {
        this.currentFilters = {
            election: document.getElementById('electionFilter').value,
            constituency: document.getElementById('constituencyFilter').value,
            party: document.getElementById('partyFilter').value,
            status: document.getElementById('statusFilter').value
        };
        
        // Remove empty filters
        Object.keys(this.currentFilters).forEach(key => {
            if (!this.currentFilters[key]) {
                delete this.currentFilters[key];
            }
        });
        
        this.loadCandidates(1);
    }

    clearFilters() {
        document.getElementById('electionFilter').value = '';
        document.getElementById('constituencyFilter').value = '';
        document.getElementById('partyFilter').value = '';
        document.getElementById('statusFilter').value = '';
        document.getElementById('searchCandidates').value = '';
        
        this.currentFilters = {};
        this.loadCandidates(1);
    }

    handleSearch(query) {
        if (query.trim()) {
            this.currentFilters.search = query.trim();
        } else {
            delete this.currentFilters.search;
        }
        
        // Debounce search
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.loadCandidates(1);
        }, 300);
    }

    async viewCandidate(candidateId) {
        try {
            const response = await fetch(`api/candidates.php?id=${candidateId}`);
            const data = await response.json();
            
            if (data.success) {
                this.showCandidateDetails(data.candidate);
            }
        } catch (error) {
            console.error('Error loading candidate:', error);
            this.showNotification('Error loading candidate details', 'error');
        }
    }

    showCandidateDetails(candidate) {
        // Create and show candidate details modal
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Candidate Details</h2>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="candidate-details">
                        <div class="candidate-photo-large">
                            ${candidate.candidate_photo_path ? 
                                `<img src="${candidate.candidate_photo_path}" alt="${candidate.candidate_name}">` :
                                `<div class="photo-placeholder"><i class="fas fa-user"></i></div>`
                            }
                        </div>
                        <div class="candidate-info-grid">
                            <div class="info-item">
                                <label>Name:</label>
                                <span>${candidate.candidate_name}</span>
                            </div>
                            <div class="info-item">
                                <label>Party:</label>
                                <span>${candidate.party_name}</span>
                            </div>
                            <div class="info-item">
                                <label>Constituency:</label>
                                <span>${candidate.constituency_name} (${candidate.constituency_code})</span>
                            </div>
                            <div class="info-item">
                                <label>Election:</label>
                                <span>${candidate.election_name}</span>
                            </div>
                            ${candidate.age ? `
                                <div class="info-item">
                                    <label>Age:</label>
                                    <span>${candidate.age} years</span>
                                </div>
                            ` : ''}
                            ${candidate.education ? `
                                <div class="info-item">
                                    <label>Education:</label>
                                    <span>${candidate.education}</span>
                                </div>
                            ` : ''}
                            ${candidate.profession ? `
                                <div class="info-item">
                                    <label>Profession:</label>
                                    <span>${candidate.profession}</span>
                                </div>
                            ` : ''}
                            ${candidate.biography ? `
                                <div class="info-item full-width">
                                    <label>Biography:</label>
                                    <p>${candidate.biography}</p>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        modal.style.display = 'block';
    }

    async exportCandidates() {
        try {
            const params = new URLSearchParams({
                export: 'csv',
                ...this.currentFilters
            });

            const response = await fetch(`api/candidates.php?${params}`);
            const blob = await response.blob();
            
            // Create download link
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `candidates_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            this.showNotification('Candidates exported successfully', 'success');
        } catch (error) {
            console.error('Error exporting candidates:', error);
            this.showNotification('Error exporting candidates', 'error');
        }
    }

    showBulkImportModal() {
        // Implementation for bulk import modal
        this.showNotification('Bulk import feature coming soon', 'info');
    }

    showModal() {
        document.getElementById('candidateModal').style.display = 'block';
    }

    hideModal() {
        document.getElementById('candidateModal').style.display = 'none';
    }

    hideDeleteModal() {
        document.getElementById('deleteModal').style.display = 'none';
        this.candidateToDelete = null;
    }

    showLoading() {
        document.getElementById('loadingOverlay').style.display = 'flex';
    }

    hideLoading() {
        document.getElementById('loadingOverlay').style.display = 'none';
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
            <button class="notification-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }
}

// Initialize candidate manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.candidateManager = new CandidateManager();
});
