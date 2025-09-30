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
        if (!session.isAuthenticated() || session.getUser().role !== 'admin') {
            window.location.href = 'admin-login.html';
            return;
        }

        this.setupEventListeners();
        await this.loadConstituencies();
        await this.loadVoters();
    }

    setupEventListeners() {
        // Search
        document.getElementById('searchInput')?.addEventListener('input', () => {
            clearTimeout(this.searchTimeout);
            this.searchTimeout = setTimeout(() => {
                this.currentPage = 1;
                this.loadVoters();
            }, 500);
        });

        // Filters
        document.getElementById('constituencyFilter')?.addEventListener('change', () => {
            this.currentPage = 1;
            this.loadVoters();
        });
        document.getElementById('statusFilter')?.addEventListener('change', () => {
            this.currentPage = 1;
            this.loadVoters();
        });

        // Main actions
        document.getElementById('addVoterBtn')?.addEventListener('click', () => this.openAddVoterModal());
        document.getElementById('exportVotersBtn')?.addEventListener('click', () => this.exportVoters());

        // Pagination
        document.getElementById('prevBtn')?.addEventListener('click', () => this.changePage(-1));
        document.getElementById('nextBtn')?.addEventListener('click', () => this.changePage(1));

        // Form submission
        document.getElementById('voterForm')?.addEventListener('submit', (e) => this.handleFormSubmit(e));

        // Modals
        document.getElementById('closeVoterModalBtn')?.addEventListener('click', () => this.closeVoterModal());
        document.getElementById('closeViewVoterModalBtn')?.addEventListener('click', () => this.closeViewVoterModal());

        window.addEventListener('click', (e) => {
            if (e.target === document.getElementById('voterModal')) {
                this.closeVoterModal();
            }
            if (e.target === document.getElementById('viewVoterModal')) {
                this.closeViewVoterModal();
            }
        });

        // Event delegation for voter cards
        document.getElementById('votersContainer')?.addEventListener('click', (e) => {
            const button = e.target.closest('.action-btn');
            const card = e.target.closest('.voter-card');
            const voterId = card?.dataset.voterId;

            if (button && voterId) {
                const action = button.dataset.action;
                switch (action) {
                    case 'view': this.viewVoter(voterId); break;
                    case 'edit': this.editVoter(voterId); break;
                    case 'delete': this.deleteVoter(voterId); break;
                }
            }
        });
    }

    async loadConstituencies() {
        try {
            const response = await fetch('api/constituencies.php');
            if (!response.ok) throw new Error('Failed to load constituencies');
            this.constituencies = await response.json();
            this.populateConstituencyDropdowns();
        } catch (error) {
            console.error('Error loading constituencies:', error);
            this.showNotification('Error loading constituencies', 'error');
        }
    }

    populateConstituencyDropdowns() {
        const populate = (selectId) => {
            const select = document.getElementById(selectId);
            if (!select) return;
            while (select.children.length > 1) select.removeChild(select.lastChild);
            this.constituencies.forEach(c => {
                const option = document.createElement('option');
                option.value = c.id;
                option.textContent = c.name;
                select.appendChild(option);
            });
        };
        populate('constituencyFilter');
        populate('constituencyInput');
    }

    async loadVoters() {
        const container = document.getElementById('votersContainer');
        container.innerHTML = `<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading voters...</p></div>`;

        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: this.itemsPerPage,
                search: document.getElementById('searchInput')?.value || '',
                constituency: document.getElementById('constituencyFilter')?.value || '',
                status: document.getElementById('statusFilter')?.value || ''
            });

            const response = await fetch(`api/voters.php?${params}`);
            if (!response.ok) throw new Error('Failed to load voters');

            const data = await response.json();
            this.voters = data.voters;
            this.totalPages = data.pagination.pages;

            this.renderVoters();
            this.updatePagination();
            document.getElementById('voterCount').textContent = `${data.pagination.total} voters`;

        } catch (error) {
            console.error('Error loading voters:', error);
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Error Loading Voters</h3>
                    <p>Please try again.</p>
                    <button id="retryLoadVotersBtn" class="btn btn-primary"><i class="fas fa-refresh"></i> Retry</button>
                </div>
            `;
            document.getElementById('retryLoadVotersBtn')?.addEventListener('click', () => this.loadVoters());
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
                    <button id="addFirstVoterBtn" class="btn btn-primary"><i class="fas fa-plus"></i> Add First Voter</button>
                </div>
            `;
            document.getElementById('addFirstVoterBtn')?.addEventListener('click', () => this.openAddVoterModal());
            return;
        }
        container.innerHTML = `<div class="voters-grid">${this.voters.map(voter => this.renderVoterCard(voter)).join('')}</div>`;
    }

    renderVoterCard(voter) {
        const initials = `${voter.first_name.charAt(0)}${voter.last_name.charAt(0)}`.toUpperCase();
        return `
            <div class="voter-card" data-voter-id="${voter.id}">
                <div class="voter-info">
                    <div class="voter-avatar">${voter.profile_photo ? `<img src="${voter.profile_photo}" alt="${voter.first_name}">` : initials}</div>
                    <div class="voter-details">
                        <h3>${voter.first_name} ${voter.last_name}</h3>
                        <p><i class="fas fa-id-card"></i> ${voter.voter_id}</p>
                        <p><i class="fas fa-envelope"></i> ${voter.email}</p>
                        <p><i class="fas fa-map-marker-alt"></i> ${voter.constituency_name || 'N/A'}</p>
                        <span class="status-badge status-${voter.status}">${voter.status}</span>
                    </div>
                    <div class="voter-actions">
                        <button class="action-btn btn-view" data-action="view" title="View"><i class="fas fa-eye"></i></button>
                        <button class="action-btn btn-edit" data-action="edit" title="Edit"><i class="fas fa-edit"></i></button>
                        <button class="action-btn btn-delete" data-action="delete" title="Delete"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
            </div>
        `;
    }

    updatePagination() {
        const paginationContainer = document.getElementById('paginationContainer');
        if (this.totalPages <= 1) {
            paginationContainer.style.display = 'none';
        } else {
            paginationContainer.style.display = 'flex';
            document.getElementById('prevBtn').disabled = this.currentPage <= 1;
            document.getElementById('nextBtn').disabled = this.currentPage >= this.totalPages;
            document.getElementById('pageInfo').textContent = `Page ${this.currentPage} of ${this.totalPages}`;
        }
    }

    changePage(direction) {
        this.currentPage += direction;
        this.loadVoters();
    }

    openAddVoterModal() {
        document.getElementById('modalTitle').textContent = 'Add New Voter';
        document.getElementById('voterForm').reset();
        document.getElementById('voterId').value = '';
        document.getElementById('voterModal').style.display = 'block';
        document.getElementById('voterIdInput')?.focus();
    }

    async editVoter(id) {
        try {
            const response = await fetch(`api/voters.php?id=${id}`);
            if (!response.ok) throw new Error('Failed to load voter details');
            const voter = await response.json();
            this.populateForm(voter);
            document.getElementById('modalTitle').textContent = 'Edit Voter';
            document.getElementById('voterModal').style.display = 'block';
        } catch (error) {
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
            if (!response.ok) throw new Error('Failed to load voter details');
            const voter = await response.json();
            this.showVoterDetails(voter);
        } catch (error) {
            this.showNotification('Error loading voter details', 'error');
        }
    }

    showVoterDetails(voter) {
        const initials = `${voter.first_name.charAt(0)}${voter.last_name.charAt(0)}`.toUpperCase();
        document.getElementById('viewVoterContent').innerHTML = `
            <div style="text-align: center; margin-bottom: 1rem;">
                <div class="voter-avatar">${voter.profile_photo ? `<img src="${voter.profile_photo}" alt="${voter.first_name}">` : initials}</div>
                <h2>${voter.first_name} ${voter.last_name}</h2>
                <span class="status-badge status-${voter.status}">${voter.status}</span>
            </div>
            <div class="details-grid">
                <div><label>Voter ID</label><p>${voter.voter_id}</p></div>
                <div><label>DOB</label><p>${new Date(voter.date_of_birth).toLocaleDateString()}</p></div>
                <div><label>Email</label><p>${voter.email}</p></div>
                <div><label>Phone</label><p>${voter.phone}</p></div>
                <div class="full-width"><label>Constituency</label><p>${voter.constituency_name || 'N/A'}</p></div>
                <div class="full-width"><label>Address</label><p>${voter.address}</p></div>
                <div class="full-width"><label>Registered</label><p>${new Date(voter.created_at).toLocaleString()}</p></div>
            </div>
            <div style="margin-top: 2rem; text-align: center;">
                <button id="editFromViewBtn" class="btn btn-primary"><i class="fas fa-edit"></i> Edit Voter</button>
            </div>
        `;
        document.getElementById('editFromViewBtn').addEventListener('click', () => {
            this.closeViewVoterModal();
            this.editVoter(voter.id);
        });
        document.getElementById('viewVoterModal').style.display = 'block';
    }

    async deleteVoter(id) {
        const voter = this.voters.find(v => v.id == id);
        if (voter && confirm(`Delete voter "${voter.first_name} ${voter.last_name}"?`)) {
            try {
                const response = await fetch(`api/voters.php?id=${id}`, { method: 'DELETE' });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error || 'Failed to delete');
                this.showNotification('Voter deleted', 'success');
                this.loadVoters();
            } catch (error) {
                this.showNotification(error.message, 'error');
            }
        }
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        const voterId = document.getElementById('voterId').value;
        const url = voterId ? `api/voters.php?id=${voterId}` : 'api/voters.php';
        const isUpdate = !!voterId;

        let body;
        let headers = {};
        if (isUpdate) {
            const data = Object.fromEntries(new FormData(e.target));
            delete data.profile_photo;
            body = JSON.stringify(data);
            headers['Content-Type'] = 'application/json';
        } else {
            body = new FormData(e.target);
        }

        try {
            const response = await fetch(url, { method: isUpdate ? 'PUT' : 'POST', headers, body });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Failed to save voter');
            this.showNotification(result.message, 'success');
            this.closeVoterModal();
            this.loadVoters();
        } catch (error) {
            this.showNotification(error.message, 'error');
        }
    }

    closeVoterModal() {
        document.getElementById('voterModal').style.display = 'none';
    }

    closeViewVoterModal() {
        document.getElementById('viewVoterModal').style.display = 'none';
    }

    async exportVoters() {
        this.showNotification('Exporting voters...', 'info');
        try {
            const response = await fetch('api/voters.php?export=csv');
            if (!response.ok) throw new Error('Export failed');
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `voters_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            this.showNotification('Error exporting voters', 'error');
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type}`;
        notification.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-triangle'}"></i> ${message}`;
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 5000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.voterManager = new VoterManager();
});

const style = document.createElement('style');
style.textContent = `
    .alert { position: fixed; top: 20px; right: 20px; z-index: 10000; min-width: 250px; padding: 1rem; border-radius: 0.25rem; color: #fff; animation: slideInRight 0.3s ease; }
    .alert-success { background-color: #28a745; }
    .alert-error { background-color: #dc3545; }
    .alert-info { background-color: #17a2b8; }
    .voter-avatar img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
    .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .details-grid .full-width { grid-column: 1 / -1; }
    .details-grid label { font-weight: bold; color: #6c757d; font-size: 0.9rem; }
    .details-grid p { margin: 0; padding: 0.5rem; background: #f8f9fa; border-radius: 5px; }
    @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
`;
document.head.appendChild(style);
