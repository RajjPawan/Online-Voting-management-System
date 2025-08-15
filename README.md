# E-JanMat - Digital Voting System

A comprehensive, secure, and user-friendly online voting system built with HTML, CSS, and JavaScript. This system provides both voter and administrative modules for managing elections, voter registration, and voting processes.

## 🌟 Features

### Voter Module
- **User Registration**: Complete voter registration with document upload and verification
- **Secure Login**: Role-based authentication (Voter/Admin)
- **Voter Dashboard**: Personalized dashboard with election information and notifications
- **Voting Interface**: Multi-step voting process with OTP verification
- **Profile Management**: Update personal information and account settings
- **Election Results**: View real-time and final election results

### Admin Module
- **Admin Dashboard**: Comprehensive overview of system statistics
- **Voter Management**: Approve/reject registrations, manage voter accounts
- **Candidate Management**: Add, edit, and remove election candidates
- **Election Management**: Create and manage election events
- **Results Management**: Monitor live results and generate reports

### Security Features
- **Multi-Factor Authentication**: OTP verification for voting
- **Password Strength Validation**: Enforced strong password requirements
- **CAPTCHA Protection**: Prevents automated registrations
- **Session Management**: Secure user sessions and logout
- **Data Encryption**: Secure data transmission and storage

## 🚀 Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Local web server (for development)
- No additional software installation required

### Installation

1. **Clone or Download**
   ```bash
   git clone <repository-url>
   cd voter-management-system
   ```

2. **Start Local Server**
   - **Option 1**: Use Python (if installed)
     ```bash
     python -m http.server 8000
     ```
   - **Option 2**: Use Node.js (if installed)
     ```bash
     npx http-server
     ```
   - **Option 3**: Use Live Server extension in VS Code
   - **Option 4**: Use any local web server of your choice

3. **Open in Browser**
   ```
   http://localhost:8000
   ```

### File Structure
```
voter-management-system/
├── index.html              # Home page
├── about.html              # About page
├── contact.html            # Contact page
├── login.html              # Login page
├── voter-register.html     # Voter registration
├── voter-dashboard.html    # Voter dashboard
├── vote-now.html          # Voting interface
├── election-results.html   # Election results
├── admin-dashboard.html    # Admin dashboard
├── styles/
│   ├── main.css           # Main stylesheet
│   ├── home.css           # Home page styles
│   ├── about.css          # About page styles
│   ├── contact.css        # Contact page styles
│   ├── login.css          # Login page styles
│   ├── register.css       # Registration styles
│   ├── dashboard.css      # Dashboard styles
│   └── vote.css           # Voting page styles
├── js/
│   ├── main.js            # Main JavaScript functions
│   ├── login.js           # Login functionality
│   ├── register.js        # Registration functionality
│   ├── dashboard.js       # Dashboard functionality
│   ├── contact.js         # Contact form handling
│   └── vote.js            # Voting system
└── README.md              # This file
```

## 📱 Pages Overview

### Public Pages
- **Home** (`index.html`): Landing page with system introduction and features
- **About** (`about.html`): Information about the election commission and rules
- **Contact** (`contact.html`): Contact form and office information
- **Login** (`login.html`): User authentication for voters and admins
- **Voter Registration** (`voter-register.html`): Complete registration form

### Voter Pages
- **Dashboard** (`voter-dashboard.html`): Personal voter dashboard
- **Vote Now** (`vote-now.html`): Multi-step voting process
- **Election Results** (`election-results.html`): View election outcomes
- **Profile** (`voter-profile.html`): Manage personal information

### Admin Pages
- **Admin Dashboard** (`admin-dashboard.html`): Administrative overview
- **Manage Voters** (`manage-voters.html`): Voter account management
- **Manage Candidates** (`manage-candidates.html`): Candidate management
- **Manage Elections** (`manage-elections.html`): Election event management

## 🎯 Usage Guide

### For Voters

1. **Registration**
   - Visit the registration page
   - Fill out the complete form with required information
   - Upload profile photo and ID proof
   - Complete CAPTCHA verification
   - Submit for approval

2. **Login**
   - Use registered username/email and password
   - Select "Voter" role
   - Access your personalized dashboard

3. **Voting**
   - Navigate to "Vote Now" from dashboard
   - Select your preferred candidate
   - Confirm your choice
   - Enter OTP sent to your email
   - Submit your vote

### For Administrators

1. **Login**
   - Use admin credentials
   - Select "Admin" role
   - Access administrative dashboard

2. **Manage System**
   - Approve/reject voter registrations
   - Add and manage election candidates
   - Create and configure elections
   - Monitor voting progress and results

## 🔧 Customization

### Styling
- Modify CSS files in the `styles/` directory
- Update color schemes in `main.css`
- Customize component styles in individual CSS files

### Functionality
- Extend JavaScript files in the `js/` directory
- Add new features to existing modules
- Integrate with backend APIs as needed

### Content
- Update HTML files for content changes
- Modify election dates and information
- Customize candidate details and party information

## 🛡️ Security Considerations

### Current Implementation
- Client-side validation and security measures
- OTP verification for voting
- Password strength requirements
- CAPTCHA protection

### Production Recommendations
- Implement server-side validation
- Use HTTPS for all communications
- Implement rate limiting
- Add logging and monitoring
- Regular security audits
- Database encryption
- API key management

## 🌐 Browser Support

- **Chrome**: 60+
- **Firefox**: 55+
- **Safari**: 12+
- **Edge**: 79+

## 📊 Demo Credentials

### Voter Demo
- Username: `voter123`
- Password: `password123`

### Admin Demo
- Username: `admin`
- Password: `admin123`

> **Note**: These are demo credentials for development purposes only. Remove them in production.

## 🚧 Development Status

### Completed Features
- ✅ Complete UI/UX design
- ✅ Voter registration system
- ✅ Login and authentication
- ✅ Voter dashboard
- ✅ Voting interface
- ✅ Responsive design
- ✅ Form validation
- ✅ OTP system simulation

### Planned Features
- 🔄 Admin dashboard implementation
- 🔄 Election results visualization
- 🔄 Real-time updates
- 🔄 Advanced reporting
- 🔄 Multi-language support
- 🔄 Accessibility improvements

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support and questions:
- Email: support@votesys.com
- Phone: +1 (555) 123-4567
- Office Hours: Monday-Friday 8:00 AM - 6:00 PM

## 🙏 Acknowledgments

- Font Awesome for icons
- Google Fonts for typography
- Modern CSS Grid and Flexbox for layouts
- ES6+ JavaScript features for enhanced functionality

---

**Built with ❤️ for democratic processes and secure voting** 