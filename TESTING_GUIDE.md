# 🎫 Ticket Generation System - Testing Guide

## Quick Start Testing

### Prerequisites
1. **MongoDB** - Make sure MongoDB is running
2. **Node.js** - Version 18+ 
3. **Dependencies** - All installed via `npm install`

### Step 1: Start MongoDB
```bash
# Option 1: Use the MongoDB app (recommended)
open /Applications/MongoDB.app

# Option 2: If you have mongod installed
mongod
```

### Step 2: Start the Server
```bash
npm run dev
```

You should see:
```
🚀 Server running on port 3000
📊 Health check: http://localhost:3000/health
🌍 Environment: development
📦 MongoDB connected successfully
```

### Step 3: Test the System

#### Option A: Automated Testing
```bash
./test-system.sh
```

#### Option B: Manual Testing

**1. Health Check**
```bash
curl http://localhost:3000/health
```

**2. Register a User**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@example.com","password":"password123"}'
```

**3. Login to Get Token**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password123"}'
```

**4. Upload CSV File**
```bash
curl -X POST http://localhost:3000/api/tickets/upload \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -F "file=@test-attendees.csv" \
  -F "eventName=Tech Conference 2024" \
  -F "eventDate=2024-06-15" \
  -F "eventLocation=Convention Center"
```

**5. Generate QR Codes and Send Emails**
```bash
curl -X POST http://localhost:3000/api/tickets/generate/BATCH_ID_HERE \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**6. Check Batch Summary**
```bash
curl -X GET http://localhost:3000/api/tickets/batch/BATCH_ID_HERE \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 📁 Test Files Created

- `test-attendees.csv` - Sample attendee data
- `test-system.sh` - Automated test script
- `simple-test.js` - Simple test instructions

## 🔍 What to Check

### 1. Database
- Check MongoDB for created users and tickets
- Use MongoDB Compass for visual inspection

### 2. QR Codes
- Check `uploads/qr-codes/` directory
- QR codes should be generated as PNG files

### 3. Emails (if SMTP configured)
- Check your email for ticket notifications
- Each attendee should receive an email with QR code

### 4. API Responses
- All endpoints should return proper JSON responses
- Check for any error messages

## 🐛 Troubleshooting

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
ps aux | grep mongod

# Start MongoDB manually
mongod --dbpath /usr/local/var/mongodb
```

### Server Issues
```bash
# Check if port 3000 is available
lsof -i :3000

# Kill process if needed
kill -9 <PID>
```

### File Upload Issues
- Make sure CSV file has correct format
- Check file permissions
- Verify file size (max 10MB)

### Email Issues
- Check SMTP configuration in `.env`
- Verify email credentials
- Check firewall settings

## 📊 Expected Results

### Successful Registration
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "...",
    "name": "Admin",
    "email": "admin@example.com"
  },
  "token": "..."
}
```

### Successful File Upload
```json
{
  "message": "File processed successfully",
  "batchId": "BATCH_1234567890_ABC123",
  "summary": {
    "totalRows": 3,
    "validTickets": 3,
    "invalidRows": 0,
    "errors": []
  },
  "tickets": [...]
}
```

### Successful Ticket Generation
```json
{
  "message": "Ticket generation completed",
  "batchId": "BATCH_1234567890_ABC123",
  "results": {
    "successCount": 3,
    "failedCount": 0,
    "pendingCount": 0,
    "errors": []
  }
}
```

## 🎯 Testing Checklist

- [ ] MongoDB is running
- [ ] Server starts without errors
- [ ] Health endpoint responds
- [ ] User registration works
- [ ] User login works
- [ ] File upload works
- [ ] QR codes are generated
- [ ] Emails are sent (if SMTP configured)
- [ ] Batch summary is accessible
- [ ] All tickets are listed

## 🚀 Advanced Testing

### Test with Different File Formats
```bash
# Test with Excel file
curl -X POST http://localhost:3000/api/tickets/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test-attendees.xlsx" \
  -F "eventName=Conference" \
  -F "eventDate=2024-06-15" \
  -F "eventLocation=Venue"
```

### Test Error Handling
```bash
# Test with invalid CSV
curl -X POST http://localhost:3000/api/tickets/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@invalid-file.csv"
```

### Test Authentication
```bash
# Test without token
curl -X GET http://localhost:3000/api/tickets
```

## 📝 Notes

- The system creates unique booking IDs for each ticket
- QR codes contain ticket information in JSON format
- Failed tickets can be retried using the retry endpoint
- All files are cleaned up automatically after processing
- The system supports both CSV and Excel file formats

## 🆘 Need Help?

If you encounter issues:

1. Check the server logs for error messages
2. Verify MongoDB connection
3. Check file permissions
4. Ensure all dependencies are installed
5. Verify environment variables in `.env`

Happy testing! 🎉 