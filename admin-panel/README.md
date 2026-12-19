# ACE React.js Web Admin Panel

This is the web-based Administrator Console for the ACE (Active Community Events) College Platform.

## 🚀 Instant Launch
The React Web Admin Panel is automatically served by the Node.js / Express backend server at:
👉 **http://localhost:5000/admin**

When you start the backend server (`npm start` inside `/backend` or via `start_project.bat`), simply open your browser and navigate to:
```
http://localhost:5000/admin
```

## 🔑 Default Admin Credentials
- **Email:** `admin@ace.com`
- **Password:** `adminpassword`

## ✨ Features Available in Admin Panel
1. **Live Analytics & Dashboard**:
   - Total Students count, Event counts, Club numbers, Registrations, and Pending requests.
2. **Intelligent Event Management**:
   - Post Events with criteria: Allowed Departments, Min Year, Min CGPA (e.g. Hackathons for CSE/IT ≥ 7.0 CGPA), Max Slots, and Ticket pricing with UPI payment details.
3. **QR Ticket Scanner & Entry Verification**:
   - Enter or scan ticket codes (e.g. `ACE-XXXX-XXXX` or QR payload).
   - Validates attendee pass and records attendance timestamp.
   - Prevents duplicate check-ins!
4. **Student Clubs Management**:
   - Register clubs across categories (Technical, Cultural, Sports, Photography, Innovation).
5. **Student Resource & Lab Requests**:
   - Review and Approve / Reject Seminar Hall Bookings, Projectors, Lab Access, and Complaints with admin feedback.
6. **Campus Broadcasts**:
   - Publish exam timetables, placement alerts, and emergency circulars.
