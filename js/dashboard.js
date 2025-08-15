// Dashboard JavaScript for Voter Management System

document.addEventListener('DOMContentLoaded', function() {
    // Initialize dashboard functionality
    initializeDashboard();
    
    // Start countdown timer for active elections
    startElectionCountdown();
    
    // Initialize notification system
    initializeNotifications();
    
    // Check user authentication
    checkUserAuth();
});

function initializeDashboard() {
    // User menu toggle
    const userMenuBtn = document.getElementById('userMenuBtn');
    const userDropdown = document.getElementById('userDropdown');
    
    if (userMenuBtn && userDropdown) {
        userMenuBtn.addEventListener('click', function() {
            userDropdown.classList.toggle('show');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', function(event) {
            if (!userMenuBtn.contains(event.target) && !userDropdown.contains(event.target)) {
                userDropdown.classList.remove('show');
            }
        });
    }
    
    // Logout functionality
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            handleLogout();
        });
    }
    
    // Mark notification as read
    const markReadBtns = document.querySelectorAll('.mark-read-btn');
    markReadBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            markNotificationAsRead(this);
        });
    });
    
    // Quick action cards hover effects
    const actionCards = document.querySelectorAll('.action-card');
    actionCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-5px)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
}

function startElectionCountdown() {
    const timeRemainingElement = document.getElementById('timeRemaining');
    if (!timeRemainingElement) return;
    
    // Set election end date (December 20, 2024, 11:59 PM)
    const electionEndDate = new Date('2024-12-20T23:59:59');
    
    function updateCountdown() {
        const now = new Date();
        const timeLeft = electionEndDate - now;
        
        if (timeLeft <= 0) {
            timeRemainingElement.textContent = 'Election Ended';
            timeRemainingElement.style.color = '#dc3545';
            return;
        }
        
        const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
        const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
        
        let timeString = '';
        if (days > 0) {
            timeString = `${days}d ${hours}h ${minutes}m`;
        } else if (hours > 0) {
            timeString = `${hours}h ${minutes}m ${seconds}s`;
        } else if (minutes > 0) {
            timeString = `${minutes}m ${seconds}s`;
        } else {
            timeString = `${seconds}s`;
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
    
    // Update countdown immediately and then every second
    updateCountdown();
    setInterval(updateCountdown, 1000);
}

function initializeNotifications() {
    // Load notifications from storage or use defaults
    const notifications = loadNotifications();
    
    // Update notification count in navigation if exists
    updateNotificationCount(notifications.filter(n => n.unread).length);
    
    // Handle notification interactions
    const notificationItems = document.querySelectorAll('.notification-item');
    notificationItems.forEach(item => {
        item.addEventListener('click', function() {
            if (!this.classList.contains('unread')) return;
            
            // Mark as read on click
            this.classList.remove('unread');
            updateNotificationCount();
        });
    });
}

function loadNotifications() {
    // In a real app, this would come from an API
    // For demo purposes, we'll use localStorage
    const stored = localStorage.getItem('dashboardNotifications');
    if (stored) {
        return JSON.parse(stored);
    }
    
    // Default notifications
    const defaultNotifications = [
        {
            id: 1,
            title: 'Election Reminder',
            message: 'General Election 2024 is now active. Cast your vote before December 20, 2024.',
            time: '2 hours ago',
            unread: true,
            type: 'election'
        },
        {
            id: 2,
            title: 'Registration Approved',
            message: 'Your voter registration has been approved. You are now eligible to vote.',
            time: '1 day ago',
            unread: false,
            type: 'status'
        },
        {
            id: 3,
            title: 'System Update',
            message: 'New security features have been added to the voting system.',
            time: '3 days ago',
            unread: false,
            type: 'system'
        }
    ];
    
    localStorage.setItem('dashboardNotifications', JSON.stringify(defaultNotifications));
    return defaultNotifications;
}

function markNotificationAsRead(button) {
    const notificationItem = button.closest('.notification-item');
    if (notificationItem) {
        notificationItem.classList.remove('unread');
        
        // Update notification count
        updateNotificationCount();
        
        // Show success feedback
        button.innerHTML = '<i class="fas fa-check"></i>';
        button.style.color = '#28a745';
        
        setTimeout(() => {
            button.innerHTML = '<i class="fas fa-check"></i>';
            button.style.color = '#667eea';
        }, 1000);
    }
}

function updateNotificationCount(count) {
    if (count === undefined) {
        // Count unread notifications
        const unreadNotifications = document.querySelectorAll('.notification-item.unread');
        count = unreadNotifications.length;
    }
    
    // Update notification badge if exists
    const notificationBadge = document.querySelector('.notification-badge');
    if (notificationBadge) {
        if (count > 0) {
            notificationBadge.textContent = count;
            notificationBadge.style.display = 'inline-block';
        } else {
            notificationBadge.style.display = 'none';
        }
    }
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
    
    // Update user display
    updateUserDisplay(userData);
    
    // Check if user has access to this dashboard
    if (userRole !== 'voter') {
        showAlert('Access denied. Voter dashboard is only for registered voters.', 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }
}

function updateUserDisplay(userData) {
    // Update user name in navigation
    const userNameSpan = document.querySelector('.user-menu-btn span');
    if (userNameSpan && userData.name) {
        userNameSpan.textContent = userData.name;
    }
    
    // Update welcome message
    const welcomeTitle = document.querySelector('.welcome-content h1');
    if (welcomeTitle && userData.name) {
        welcomeTitle.textContent = `Welcome back, ${userData.name}!`;
    }
    
    // Update profile picture if available
    const profilePicture = document.querySelector('.profile-picture img');
    if (profilePicture && userData.profilePhoto) {
        profilePicture.src = userData.profilePhoto;
        profilePicture.alt = `${userData.name}'s Profile Picture`;
    }
}

function handleLogout() {
    // Show confirmation dialog
    if (confirm('Are you sure you want to logout?')) {
        // Clear user data
        session.logout();
        
        // Show success message
        showAlert('Logout successful! Redirecting to home page...', 'success');
        
        // Redirect to home page
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
    }
}

// Real-time updates simulation
function startRealTimeUpdates() {
    // Simulate real-time notifications
    setInterval(() => {
        // Random chance to add a new notification
        if (Math.random() < 0.1) { // 10% chance every 30 seconds
            addRandomNotification();
        }
    }, 30000);
}

function addRandomNotification() {
    const notifications = [
        {
            title: 'Voting Reminder',
            message: 'Don\'t forget to cast your vote in the General Election 2024!',
            type: 'reminder'
        },
        {
            title: 'System Maintenance',
            message: 'Scheduled maintenance will occur tonight from 2-4 AM.',
            type: 'maintenance'
        }
    ];
    
    const randomNotification = notifications[Math.floor(Math.random() * notifications.length)];
    const notificationList = document.querySelector('.notification-list');
    
    if (notificationList) {
        const newNotification = createNotificationElement(randomNotification);
        notificationList.insertBefore(newNotification, notificationList.firstChild);
        
        // Update count
        updateNotificationCount();
        
        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (newNotification.parentNode) {
                newNotification.remove();
                updateNotificationCount();
            }
        }, 10000);
    }
}

function createNotificationElement(notification) {
    const notificationDiv = document.createElement('div');
    notificationDiv.className = 'notification-item unread';
    notificationDiv.innerHTML = `
        <div class="notification-icon">
            <i class="fas fa-${notification.type === 'reminder' ? 'bell' : 'tools'}"></i>
        </div>
        <div class="notification-content">
            <h4>${notification.title}</h4>
            <p>${notification.message}</p>
            <span class="notification-time">Just now</span>
        </div>
        <button class="mark-read-btn" title="Mark as read">
            <i class="fas fa-check"></i>
        </button>
    `;
    
    // Add event listeners
    const markReadBtn = notificationDiv.querySelector('.mark-read-btn');
    markReadBtn.addEventListener('click', function() {
        markNotificationAsRead(this);
    });
    
    return notificationDiv;
}

// Initialize real-time updates (optional - can be disabled)
// startRealTimeUpdates();

// Export functions for use in other scripts
window.dashboard = {
    updateNotificationCount,
    markNotificationAsRead,
    addRandomNotification
}; 