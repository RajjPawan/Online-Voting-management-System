// Manage Voters JavaScript
class VoterManager {
    constructor() {
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.totalPages = 1;
        this.voters = [];
        this.constituencies = [];
        this.searchTimeout = null;
        
        this.init();
    }
    
    async init() {
        // Check authentication
        if (!session.isAuthenticated() || session.getUser().role !== 'admin') {
            window.location.href = 'admin-login.html';
            return;
        }
        
        await this.loadConstituencies();
        await this.loadVoters();
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => {
                    this.currentPage = 1;
                    this.loadVoters();
                }, 500);
            });
        }
        
        // Filter functionality
        const constituencyFilter = document.getElementById('constituencyFilter');
        const statusFilter = document.getElementById('statusFilter');
        
        if (constituencyFilter) {
            constituencyFilter.addEventListener('change', () => {
                this.currentPage = 1;
                this.loadVoters();
            });
        }
        
        if (statusFilter) {
            statusFilter.addEventListener('change', () => {
                this.currentPage = 1;
                this.loadVoters();
            });
        }
        
        // Form submission
        const voterForm = document.getElementById('voterForm');
        if (voterForm) {
            voterForm.addEventListener('submit', this.handleFormSubmit.bind(this));
        }
        
        // Modal close on outside click
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('voterModal');
            const viewModal = document.getElementById('viewVoterModal');
            
            if (e.target === modal) {
                this.closeVoterModal();
            }
            if (e.target === viewModal) {
                this.closeViewVoterModal();
            }
        });
    }
    
    async loadConstituencies() {
        try {
            const response = await fetch('api/elections.php?constituencies=1');
            if (response.ok) {
                this.constituencies = await response.json();
                this.populateConstituencyDropdowns();
            }
        } catch (error) {
            console.error('Error loading constituencies:', error);
            this.showNotification('Error loading constituencies', 'error');
        }
    }
    
    populateConstituencyDropdowns() {
        const filterSelect = document.getElementById('constituencyFilter');
        const formSelect = document.getElementById('constituencyInput');
        
        // Clear existing options (except first)
        if (filterSelect) {
            while (filterSelect.children.length > 1) {
                filterSelect.removeChild(filterSelect.lastChild);
            }
        }
        
        if (formSelect) {
            while (formSelect.children.length > 1) {
                formSelect.removeChild(formSelect.lastChild);
            }
        }
        
        // Add constituency options
        this.constituencies.forEach(constituency => {
            if (filterSelect) {
                const option = document.createElement('option');
                option.value = constituency.id;
                option.textContent = constituency.name;
                filterSelect.appendChild(option);
            }
            
            if (formSelect) {
                const option = document.createElement('option');
                option.value = constituency.id;
                option.textContent = constituency.name;
                formSelect.appendChild(option);
            }
        });
    }
    
    async loadVoters() {
        const container = document.getElementById('votersContainer');
        const countElement = document.getElementById('voterCount');
        
        // Show loading
        container.innerHTML = `
            <div class="loading">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Loading voters...</p>
            </div>
        `;
        
        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: this.itemsPerPage
            });
            
            // Add search parameter
            const searchValue = document.getElementById('searchInput')?.value;
            if (searchValue) {
                params.append('search', searchValue);
            }
            
            // Add filter parameters
            const constituencyFilter = document.getElementById('constituencyFilter')?.value;
            if (constituencyFilter) {
                params.append('constituency', constituencyFilter);
            }
            
            const statusFilter = document.getElementById('statusFilter')?.value;
            if (statusFilter) {
                params.append('status', statusFilter);
            }
            
            const response = await fetch(`api/voters.php?${params}`);
            
            if (response.ok) {
                const data = await response.json();
                this.voters = data.voters;
                this.totalPages = data.pagination.pages;
                
                this.renderVoters();
                this.updatePagination();
                
                if (countElement) {
                    countElement.textContent = `${data.pagination.total} voters`;
                }
            } else {
                throw new Error('Failed to load voters');
            }
        } catch (error) {
            console.error('Error loading voters:', error);
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Error Loading Voters</h3>
                    <p>Unable to load voter data. Please try again.</p>
                    <button class="btn btn-primary" onclick="voterManager.loadVoters()">
                        <i class="fas fa-refresh"></i> Retry
                    </button>
                </div>
            `;
            this.showNotification('Error loading voters', 'error');
        }
    }
    
    renderVoters() {
        const container = document.getElementById('votersContainer');
        
        if (this.voters.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <h3>No Voters Found</h3>
                    <p>No voters match your current filters.</p>
                    <button class="btn btn-primary" onclick="openAddVoterModal()">
                        <i class="fas fa-plus"></i> Add First Voter
                    </button>
                </div>
            `;
            return;
        }
        
        const votersHTML = this.voters.map(voter => this.renderVoterCard(voter)).join('');
        
        container.innerHTML = `
            <div class="voters-grid">
                ${votersHTML}
            </div>
        `;
    }
    
    renderVoterCard(voter) {
        const initials = `${voter.first_name.charAt(0)}${voter.last_name.charAt(0)}`.toUpperCase();
        const statusClass = `status-${voter.status}`;
        
        return `
            <div class="voter-card">
                <div class="voter-info">
                    <div class="voter-avatar">
                        ${voter.profile_photo ? 
                            `<img src="${voter.profile_photo}" alt="${voter.first_name}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">` : 
                            initials
                        }
                    </div>
                    <div class="voter-details">
                        <h3>${voter.first_name} ${voter.last_name}</h3>
                        <p><i class="fas fa-id-card"></i> ${voter.voter_id}</p>
                        <p><i class="fas fa-envelope"></i> ${voter.email}</p>
                        <p><i class="fas fa-phone"></i> ${voter.phone}</p>
                        <p><i class="fas fa-map-marker-alt"></i> ${voter.constituency_name || 'No Constituency'}</p>
                        <span class="status-badge ${statusClass}">${voter.status.charAt(0).toUpperCase() + voter.status.slice(1)}</span>
                    </div>
                    <div class="voter-actions">
                        <button class="action-btn btn-view" onclick="voterManager.viewVoter(${voter.id})" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn btn-edit" onclick="voterManager.editVoter(${voter.id})" title="Edit Voter">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn btn-delete" onclick="voterManager.deleteVoter(${voter.id})" title="Delete Voter">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
    
    updatePagination() {
        const paginationContainer = document.getElementById('paginationContainer');
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const pageInfo = document.getElementById('pageInfo');
        
        if (this.totalPages <= 1) {
            paginationContainer.style.display = 'none';
            return;
        }
        
        paginationContainer.style.display = 'flex';
        
        if (prevBtn) {
            prevBtn.disabled = this.currentPage <= 1;
        }
        
        if (nextBtn) {
            nextBtn.disabled = this.currentPage >= this.totalPages;
        }
        
        if (pageInfo) {
            pageInfo.textContent = `Page ${this.currentPage} of ${this.totalPages}`;
        }
    }
    
    changePage(direction) {
        const newPage = this.currentPage + direction;
        if (newPage >= 1 && newPage <= this.totalPages) {
            this.currentPage = newPage;
            this.loadVoters();
        }
    }
    
    openAddVoterModal() {
        const modal = document.getElementById('voterModal');
        const modalTitle = document.getElementById('modalTitle');
        const form = document.getElementById('voterForm');
        
        modalTitle.textContent = 'Add New Voter';
        form.reset();
        document.getElementById('voterId').value = '';
        
        modal.style.display = 'block';
        
        // Focus on first input
        setTimeout(() => {
            document.getElementById('voterIdInput')?.focus();
        }, 100);
    }
    
    async editVoter(id) {
        try {
            const response = await fetch(`api/voters.php?id=${id}`);
            if (response.ok) {
                const voter = await response.json();
                this.populateForm(voter);
                
                const modal = document.getElementById('voterModal');
                const modalTitle = document.getElementById('modalTitle');
                
                modalTitle.textContent = 'Edit Voter';
                modal.style.display = 'block';
            } else {
                throw new Error('Failed to load voter details');
            }
        } catch (error) {
            console.error('Error loading voter:', error);
            this.showNotification('Error loading voter details', 'error');
        }
    }
    
    populateForm(voter) {
        document.getElementById('voterId').value = voter.id;
        document.getElementById('voterIdInput').value = voter.voter_id;
        document.getElementById('firstNameInput').value = voter.first_name;
        document.getElementById('lastNameInput').value = voter.last_name;
        document.getElementById('emailInput').value = voter.email;
        document.getElementById('phoneInput').value = voter.phone;
        document.getElementById('dobInput').value = voter.date_of_birth;
        document.getElementById('constituencyInput').value = voter.constituency_id;
        document.getElementById('addressInput').value = voter.address;
        document.getElementById('statusInput').value = voter.status;
    }
    
    async viewVoter(id) {
        try {
            const response = await fetch(`api/voters.php?id=${id}`);
            if (response.ok) {
                const voter = await response.json();
                this.showVoterDetails(voter);
            } else {
                throw new Error('Failed to load voter details');
            }
        } catch (error) {
            console.error('Error loading voter:', error);
            this.showNotification('Error loading voter details', 'error');
        }
    }
    
    showVoterDetails(voter) {
        const modal = document.getElementById('viewVoterModal');
        const content = document.getElementById('viewVoterContent');
        
        const initials = `${voter.first_name.charAt(0)}${voter.last_name.charAt(0)}`.toUpperCase();
        const statusClass = `status-${voter.status}`;
        
        content.innerHTML = `
            <div style="text-align: center; margin-bottom: 2rem;">
                <div class="voter-avatar" style="width: 100px; height: 100px; margin: 0 auto 1rem;">
                    ${voter.profile_photo ? 
                        `<img src="${voter.profile_photo}" alt="${voter.first_name}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">` : 
                        initials
                    }
                </div>
                <h2>${voter.first_name} ${voter.last_name}</h2>
                <span class="status-badge ${statusClass}">${voter.status.charAt(0).toUpperCase() + voter.status.slice(1)}</span>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">Voter ID</label>
                    <p style="margin: 0; padding: 0.75rem; background: #f8f9fa; border-radius: 5px;">${voter.voter_id}</p>
                </div>
                <div class="form-group">
                    <label class="form-label">Date of Birth</label>
                    <p style="margin: 0; padding: 0.75rem; background: #f8f9fa; border-radius: 5px;">${new Date(voter.date_of_birth).toLocaleDateString()}</p>
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <p style="margin: 0; padding: 0.75rem; background: #f8f9fa; border-radius: 5px;">${voter.email}</p>
                </div>
                <div class="form-group">
                    <label class="form-label">Phone</label>
                    <p style="margin: 0; padding: 0.75rem; background: #f8f9fa; border-radius: 5px;">${voter.phone}</p>
                </div>
            </div>
            
            <div class="form-row full-width">
                <div class="form-group">
                    <label class="form-label">Constituency</label>
                    <p style="margin: 0; padding: 0.75rem; background: #f8f9fa; border-radius: 5px;">${voter.constituency_name || 'Not assigned'}</p>
                </div>
            </div>
            
            <div class="form-row full-width">
                <div class="form-group">
                    <label class="form-label">Address</label>
                    <p style="margin: 0; padding: 0.75rem; background: #f8f9fa; border-radius: 5px;">${voter.address}</p>
                </div>
            </div>
            
            <div class="form-row full-width">
                <div class="form-group">
                    <label class="form-label">Registration Date</label>
                    <p style="margin: 0; padding: 0.75rem; background: #f8f9fa; border-radius: 5px;">${new Date(voter.created_at).toLocaleString()}</p>
                </div>
            </div>
            
            <div style="margin-top: 2rem; text-align: center;">
                <button class="btn btn-primary" onclick="voterManager.editVoter(${voter.id}); voterManager.closeViewVoterModal();">
                    <i class="fas fa-edit"></i> Edit Voter
                </button>
            </div>
        `;
        
        modal.style.display = 'block';
    }
    
    async deleteVoter(id) {
        const voter = this.voters.find(v => v.id === id);
        if (!voter) return;
        
        if (confirm(`Are you sure you want to delete voter "${voter.first_name} ${voter.last_name}"? This action cannot be undone.`)) {
            try {
                const response = await fetch(`api/voters.php?id=${id}`, {
                    method: 'DELETE'
                });
                
                if (response.ok) {
                    this.showNotification('Voter deleted successfully', 'success');
                    this.loadVoters();
                } else {
                    const error = await response.json();
                    throw new Error(error.error || 'Failed to delete voter');
                }
            } catch (error) {
                console.error('Error deleting voter:', error);
                this.showNotification(error.message, 'error');
            }
        }
    }
    
    async handleFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const voterId = document.getElementById('voterId').value;
        
        try {
            const url = voterId ? `api/voters.php?id=${voterId}` : 'api/voters.php';
            const method = voterId ? 'PUT' : 'POST';
            
            let body;
            if (method === 'POST') {
                // For POST, use FormData to handle file uploads
                body = formData;
            } else {
                // For PUT, convert to JSON (file uploads not supported in updates yet)
                const data = {};
                for (let [key, value] of formData.entries()) {
                    if (key !== 'profile_photo') {
                        data[key] = value;
                    }
                }
                body = JSON.stringify(data);
            }
            
            const headers = {};
            if (method === 'PUT') {
                headers['Content-Type'] = 'application/json';
            }
            
            const response = await fetch(url, {
                method: method,
                headers: headers,
                body: body
            });
            
            if (response.ok) {
                const result = await response.json();
                this.showNotification(result.message, 'success');
                this.closeVoterModal();
                this.loadVoters();
            } else {
                const error = await response.json();
                throw new Error(error.error || 'Failed to save voter');
            }
        } catch (error) {
            console.error('Error saving voter:', error);
            this.showNotification(error.message, 'error');
        }
    }
    
    closeVoterModal() {
        const modal = document.getElementById('voterModal');
        modal.style.display = 'none';
        document.getElementById('voterForm').reset();
    }
    
    closeViewVoterModal() {
        const modal = document.getElementById('viewVoterModal');
        modal.style.display = 'none';
    }
    
    async exportVoters() {
        try {
            const response = await fetch('api/voters.php?export=csv');
            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `voters_${new Date().toISOString().split('T')[0]}.csv`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                
                this.showNotification('Voters exported successfully', 'success');
            } else {
                throw new Error('Failed to export voters');
            }
        } catch (error) {
            console.error('Error exporting voters:', error);
            this.showNotification('Error exporting voters', 'error');
        }
    }
    
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `alert alert-${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            min-width: 300px;
            animation: slideInRight 0.3s ease;
        `;
        
        const icon = type === 'success' ? 'check-circle' : 
                    type === 'error' ? 'exclamation-triangle' : 
                    'info-circle';
        
        notification.innerHTML = `
            <i class="fas fa-${icon}"></i> ${message}
        `;
        
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.parentNode.removeChild(notification);
                    }
                }, 300);
            }
        }, 5000);
    }
}

// Global functions for onclick handlers
function openAddVoterModal() {
    voterManager.openAddVoterModal();
}

function closeVoterModal() {
    voterManager.closeVoterModal();
}

function closeViewVoterModal() {
    voterManager.closeViewVoterModal();
}

function changePage(direction) {
    voterManager.changePage(direction);
}

function exportVoters() {
    voterManager.exportVoters();
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.voterManager = new VoterManager();
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);
