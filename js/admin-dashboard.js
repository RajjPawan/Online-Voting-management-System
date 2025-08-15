// Admin Dashboard JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initializeAdminDashboard();
    checkAdminAuth();
    loadDashboardData();
    startRealTimeUpdates();
});

function initializeAdminDashboard() {
    // Admin menu toggle
    const adminMenuBtn = document.getElementById('adminMenuBtn');
    const adminDropdown = document.getElementById('adminDropdown');
    
    if (adminMenuBtn && adminDropdown) {
        adminMenuBtn.addEventListener('click', function() {
            adminDropdown.classList.toggle('show');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', function(e) {
            if (!adminMenuBtn.contains(e.target)) {
                adminDropdown.classList.remove('show');
            }
        });
    }
    
    // Logout functionality
    const logoutBtn = document.getElementById('adminLogoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleAdminLogout);
    }
}

function checkAdminAuth() {
    // Check if session manager is available
    if (window.session) {
        const userData = window.session.getUser();
        
        if (!userData || userData.role !== 'admin') {
            showAlert('Access denied. Admin privileges required.', 'error');
            setTimeout(() => {
                window.location.href = 'admin-login.html';
            }, 2000);
            return;
        }
        
        // Update admin display
        updateAdminDisplay(userData);
    } else {
        // Fallback for when session manager is not loaded
        const userRole = localStorage.getItem('userRole');
        const adminUser = localStorage.getItem('adminUser');
        
        if (userRole !== 'admin' || !adminUser) {
            showAlert('Access denied. Admin privileges required.', 'error');
            setTimeout(() => {
                window.location.href = 'admin-login.html';
            }, 2000);
            return;
        }
        
        try {
            const userData = JSON.parse(adminUser);
            updateAdminDisplay(userData);
        } catch (error) {
            console.error('Error parsing admin user data:', error);
            window.location.href = 'admin-login.html';
        }
    }
}

function updateAdminDisplay(userData) {
    const adminMenuBtn = document.getElementById('adminMenuBtn');
    if (adminMenuBtn) {
        const span = adminMenuBtn.querySelector('span');
        if (span) {
            span.textContent = userData.username || 'Admin User';
        }
    }
}

function loadDashboardData() {
    // Load statistics
    loadStatistics();
    
    // Load recent activity
    loadRecentActivity();
    
    // Load pending approvals
    loadPendingApprovals();
    
    // Load election status
    loadElectionStatus();
}

function loadStatistics() {
    // Simulate loading statistics from API
    const stats = {
        totalVoters: 15420,
        totalCandidates: 45,
        totalVotes: 12850,
        activeElections: 3
    };
    
    // Update UI with animation
    Object.keys(stats).forEach(key => {
        const element = document.getElementById(key);
        if (element) {
            animateCounter(element, 0, stats[key], 1000);
        }
    });
}

function animateCounter(element, start, end, duration) {
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= end) {
            current = end;
            clearInterval(timer);
        }
        element.textContent = Math.floor(current).toLocaleString();
    }, 16);
}

function loadRecentActivity() {
    const activityList = document.getElementById('activityList');
    if (!activityList) return;
    
    const activities = [
        {
            icon: 'fas fa-user-plus',
            title: 'New Voter Registration',
            description: 'John Doe completed registration',
            time: '2 minutes ago'
        },
        {
            icon: 'fas fa-user-tie',
            title: 'Candidate Added',
            description: 'Sarah Johnson added to General Election 2024',
            time: '15 minutes ago'
        },
        {
            icon: 'fas fa-vote-yea',
            title: 'Vote Cast',
            description: 'Voter ID 12345 cast vote in District 5',
            time: '1 hour ago'
        },
        {
            icon: 'fas fa-calendar-check',
            title: 'Election Created',
            description: 'Local Council Election scheduled for March 2024',
            time: '2 hours ago'
        }
    ];
    
    activityList.innerHTML = activities.map(activity => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="${activity.icon}"></i>
            </div>
            <div class="activity-content">
                <h4>${activity.title}</h4>
                <p>${activity.description}</p>
            </div>
            <div class="activity-time">${activity.time}</div>
        </div>
    `).join('');
}

function loadPendingApprovals() {
    const pendingApprovals = document.getElementById('pendingApprovals');
    if (!pendingApprovals) return;
    
    const pending = [
        {
            icon: 'fas fa-user-clock',
            title: 'Voter Registration Pending',
            description: '5 new voter registrations awaiting approval',
            time: 'Updated 30 minutes ago'
        },
        {
            icon: 'fas fa-file-alt',
            title: 'Document Verification',
            description: '12 ID proofs need verification',
            time: 'Updated 1 hour ago'
        },
        {
            icon: 'fas fa-exclamation-triangle',
            title: 'Dispute Resolution',
            description: '3 voting disputes require attention',
            time: 'Updated 2 hours ago'
        }
    ];
    
    pendingApprovals.innerHTML = pending.map(item => `
        <div class="pending-item">
            <div class="pending-icon">
                <i class="${item.icon}"></i>
            </div>
            <div class="pending-content">
                <h4>${item.title}</h4>
                <p>${item.description}</p>
            </div>
            <div class="pending-time">${item.time}</div>
        </div>
    `).join('');
}

function loadElectionStatus() {
    const electionStatus = document.getElementById('electionStatus');
    if (!electionStatus) return;
    
    const elections = [
        {
            icon: 'fas fa-play-circle',
            title: 'General Election 2024',
            description: 'Active - 68% votes cast',
            time: 'Ends in 2 days'
        },
        {
            icon: 'fas fa-clock',
            title: 'Local Council Election',
            description: 'Scheduled - Starts in 5 days',
            time: 'Registration open'
        },
        {
            icon: 'fas fa-check-circle',
            title: 'Student Council Election',
            description: 'Completed - Results published',
            time: 'Finalized yesterday'
        }
    ];
    
    electionStatus.innerHTML = elections.map(election => `
        <div class="election-item">
            <div class="election-icon">
                <i class="${election.icon}"></i>
            </div>
            <div class="election-content">
                <h4>${election.title}</h4>
                <p>${election.description}</p>
            </div>
            <div class="election-time">${election.time}</div>
        </div>
    `).join('');
}

function startRealTimeUpdates() {
    // Update statistics every 30 seconds
    setInterval(() => {
        updateStatistics();
    }, 30000);
    
    // Update activity every 2 minutes
    setInterval(() => {
        updateRecentActivity();
    }, 120000);
    
    // Update pending approvals every minute
    setInterval(() => {
        updatePendingApprovals();
    }, 60000);
}

function updateStatistics() {
    // Simulate real-time updates
    const stats = {
        totalVoters: Math.floor(Math.random() * 100) + 15400,
        totalCandidates: Math.floor(Math.random() * 10) + 40,
        totalVotes: Math.floor(Math.random() * 200) + 12800,
        activeElections: Math.floor(Math.random() * 2) + 2
    };
    
    Object.keys(stats).forEach(key => {
        const element = document.getElementById(key);
        if (element) {
            element.textContent = stats[key].toLocaleString();
        }
    });
}

function updateRecentActivity() {
    // Add new activity items
    const activityList = document.getElementById('activityList');
    if (!activityList) return;
    
    const newActivity = {
        icon: 'fas fa-sync',
        title: 'System Update',
        description: 'Database synchronized successfully',
        time: 'Just now'
    };
    
    const newActivityElement = document.createElement('div');
    newActivityElement.className = 'activity-item';
    newActivityElement.innerHTML = `
        <div class="activity-icon">
            <i class="${newActivity.icon}"></i>
        </div>
        <div class="activity-content">
            <h4>${newActivity.title}</h4>
            <p>${newActivity.description}</p>
        </div>
        <div class="activity-time">${newActivity.time}</div>
    `;
    
    // Add to top of list
    activityList.insertBefore(newActivityElement, activityList.firstChild);
    
    // Remove oldest item if more than 4
    const items = activityList.querySelectorAll('.activity-item');
    if (items.length > 4) {
        items[items.length - 1].remove();
    }
}

function updatePendingApprovals() {
    // Simulate updates to pending items
    const pendingItems = document.querySelectorAll('.pending-item');
    pendingItems.forEach(item => {
        const timeElement = item.querySelector('.pending-time');
        if (timeElement) {
            const currentText = timeElement.textContent;
            if (currentText.includes('minutes')) {
                const minutes = parseInt(currentText.match(/\d+/)[0]);
                timeElement.textContent = `Updated ${minutes + 1} minutes ago`;
            }
        }
    });
}

function handleAdminLogout(event) {
    event.preventDefault();
    
    if (confirm('Are you sure you want to logout?')) {
        // Clear admin session using session manager
        if (window.session) {
            window.session.logout();
        } else {
            // Fallback logout
            localStorage.removeItem('userRole');
            localStorage.removeItem('adminUser');
            sessionStorage.clear();
        }
        
        showAlert('Logged out successfully', 'success');
        
        // Redirect to admin login
        setTimeout(() => {
            window.location.href = 'admin-login.html';
        }, 1000);
    }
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

// Export functions for use in other admin scripts
window.adminDashboard = {
    loadDashboardData,
    updateStatistics,
    showAlert
}; 