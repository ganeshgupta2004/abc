# Ankit Studios Lead Management System - Deployment Guide

## System Overview

A comprehensive lead management system for Ankit Studios photography business with role-based access control, activity tracking, and real-time statistics.

## Tech Stack

- **Backend**: FastAPI (Python 3.11)
- **Frontend**: React 19 with Shadcn UI
- **Database**: MongoDB
- **Authentication**: JWT (JSON Web Tokens)

## Default Admin Credentials

```
Email: admin@ankitstudios.com
Password: Admin@123
```

**IMPORTANT**: Change these credentials after first login by creating a new admin user and deleting the default one.

## Features

### Admin / Lead Putter Features
- Add new leads with client information
- Assign leads to Lead Followers
- Create and manage Lead Follower accounts
- View all leads across all statuses
- Full system visibility and control

### Lead Follower Features
- View only assigned leads
- Update lead status (Ringing, Quotation Sent, Booking Done, Blacklisted)
- Add notes to leads
- View activity history for assigned leads

### System Features
- Real-time lead statistics by status
- Separate today's leads from older leads
- Complete activity history tracking (who did what and when)
- Mobile-responsive design
- Handles 50,000+ leads efficiently

## Deployment on Emergent Platform

The application is pre-configured for deployment on Emergent platform.

### Environment Variables

**Backend (.env)**:
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=ankit_studios_leads
JWT_SECRET_KEY=your-secure-secret-key-here
CORS_ORIGINS=*
```

**Frontend (.env)**:
```
REACT_APP_BACKEND_URL=https://your-domain.preview.emergentagent.com
```

### Deployment Steps

1. **Native Deployment**
   - Your application is ready for Emergent's native deployment
   - All dependencies are configured in `requirements.txt` and `package.json`
   - Services are managed via Supervisor

2. **Start Services**
   ```bash
   sudo supervisorctl restart backend
   sudo supervisorctl restart frontend
   ```

3. **Verify Deployment**
   - Check backend logs: `tail -f /var/log/supervisor/backend.*.log`
   - Check frontend logs: `tail -f /var/log/supervisor/frontend.*.log`
   - Access the application at your deployed URL

## Database Setup

The application automatically:
- Connects to MongoDB on startup
- Creates the default admin account
- Initializes required collections

No manual database setup required.

## User Management

### Adding Lead Followers

1. Login as Admin
2. Click "Users" button in the header
3. Click "Add User"
4. Fill in details:
   - Name
   - Email
   - Password
   - Role: Select "Lead Follower"
5. Click "Add User"

### Deleting Users

1. Open User Management dialog
2. Click trash icon next to the user
3. Confirm deletion

**Note**: Admin users cannot be deleted from the interface for security.

## Lead Management Workflow

### Creating Leads (Admin Only)

1. Click "Add Lead" button
2. Fill in required fields:
   - Client Name
   - Event Date
   - Location
   - Contact Number
   - Assigned To (optional)
   - Notes (optional)
3. Click "Add Lead"

### Updating Lead Status

1. Click on any lead card
2. In the popup dialog:
   - Select new status from dropdown
   - Add/update notes
   - View activity history
3. Click "Update Lead"

### Activity Tracking

Every action is automatically logged with:
- User name who made the change
- Timestamp of the change
- Old and new values
- Associated notes

## Status Categories

1. **All Leads**: Default status for new leads
2. **Ringing**: Lead is being contacted
3. **Quotation Sent**: Quotation has been sent to client
4. **Booking Done**: Client has confirmed booking
5. **Blacklisted**: Lead is marked as not to be contacted

## Performance Considerations

The system is optimized for handling large datasets:
- Efficient MongoDB queries with indexing
- Pagination support for large lead lists
- Real-time statistics without heavy computation
- Optimized frontend rendering

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Protected API endpoints
- Secure token storage

## Troubleshooting

### Backend Issues

**Check logs**:
```bash
tail -f /var/log/supervisor/backend.*.log
```

**Restart backend**:
```bash
sudo supervisorctl restart backend
```

### Frontend Issues

**Check logs**:
```bash
tail -f /var/log/supervisor/frontend.*.log
```

**Restart frontend**:
```bash
sudo supervisorctl restart frontend
```

### Database Connection Issues

Verify MongoDB is running:
```bash
sudo systemctl status mongodb
```

Check database connection in backend logs.

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Register new user (Admin only)
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/followers` - Get all Lead Followers
- `DELETE /api/users/{user_id}` - Delete user (Admin only)

### Leads
- `POST /api/leads` - Create lead (Admin only)
- `GET /api/leads` - Get leads (filtered by role)
- `GET /api/leads/{lead_id}` - Get single lead
- `PATCH /api/leads/{lead_id}` - Update lead
- `GET /api/leads/{lead_id}/activities` - Get lead activity history

### Statistics
- `GET /api/stats` - Get lead statistics by status

## Support

For deployment assistance or questions about the Emergent platform, contact Emergent support or use the support agent.

## Backup and Maintenance

### Regular Backups

Backup MongoDB database regularly:
```bash
mongodump --db ankit_studios_leads --out /backup/$(date +%Y%m%d)
```

### Updating Dependencies

**Backend**:
```bash
cd /app/backend
pip install -r requirements.txt
sudo supervisorctl restart backend
```

**Frontend**:
```bash
cd /app/frontend
yarn install
sudo supervisorctl restart frontend
```

## Scaling Recommendations

For handling 50,000+ leads:
1. Add MongoDB indexes on frequently queried fields
2. Consider implementing pagination on frontend
3. Enable MongoDB connection pooling
4. Monitor system resources regularly

## License

Proprietary - Ankit Studios
