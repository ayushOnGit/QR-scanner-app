# Firebase Setup for Ticket System

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or use an existing project
3. Enter project name (e.g., "ticket-system")
4. Enable Google Analytics (optional)
5. Click "Create project"

## Step 2: Enable Services

### Enable Firestore Database
1. In Firebase Console, go to "Firestore Database"
2. Click "Create database"
3. Choose "Start in test mode" (for development)
4. Select a location (choose closest to your users)
5. Click "Done"

### Enable Authentication (Optional)
1. Go to "Authentication" in Firebase Console
2. Click "Get started"
3. Enable "Email/Password" provider
4. Click "Save"

## Step 3: Get Firebase Configuration

1. In Firebase Console, click the gear icon (⚙️) next to "Project Overview"
2. Select "Project settings"
3. Scroll down to "Your apps" section
4. Click the web icon (</>)
5. Register your app with a nickname (e.g., "ticket-system-web")
6. Copy the configuration object

## Step 4: Create .env File

Create a `.env` file in your backend directory with your Firebase config:

```bash
# Server Configuration
PORT=3000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Database Configuration
MONGODB_URI=mongodb+srv://ayushonmac:ayushonmac@cluster0.n2l0r9x.mongodb.net/raze-mail?retryWrites=true&w=majority

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3001

# Firebase Configuration
FIREBASE_API_KEY=your-actual-api-key
FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_STORAGE_BUCKET=your-project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=123456789
FIREBASE_APP_ID=1:123456789:web:abcdef123456

# Logging
LOG_LEVEL=info
```

## Step 5: Test Firebase Connection

1. Start your backend server
2. Test the Firebase connection:
   ```bash
   curl http://localhost:3000/api/tickets/test/email
   ```

## Step 6: Optional - Firebase Functions for Email

For actual email sending, you can set up Firebase Functions:

1. Install Firebase CLI:
   ```bash
   npm install -g firebase-tools
   ```

2. Initialize Firebase Functions:
   ```bash
   firebase init functions
   ```

3. Create an email function in `functions/index.js`:
   ```javascript
   const functions = require('firebase-functions');
   const nodemailer = require('nodemailer');

   exports.sendEmail = functions.firestore
     .document('emails/{emailId}')
     .onCreate(async (snap, context) => {
       const emailData = snap.data();
       
       // Configure your email service here
       const transporter = nodemailer.createTransporter({
         service: 'gmail',
         auth: {
           user: 'your-email@gmail.com',
           pass: 'your-app-password'
         }
       });

       try {
         await transporter.sendMail({
           from: emailData.from,
           to: emailData.to,
           subject: emailData.subject,
           html: emailData.html
         });

         // Update status to sent
         await snap.ref.update({ status: 'sent' });
       } catch (error) {
         await snap.ref.update({ status: 'failed', error: error.message });
       }
     });
   ```

4. Deploy the function:
   ```bash
   firebase deploy --only functions
   ```

## Benefits of Using Firebase

1. **No SMTP Setup**: No need to configure email credentials
2. **Scalable**: Firebase handles email queuing and delivery
3. **Reliable**: Built-in retry mechanisms
4. **Monitoring**: Firebase Console provides email delivery analytics
5. **Cost-Effective**: Pay only for what you use

## Current Implementation

The current implementation stores email data in Firestore. You can:

1. **View emails in Firebase Console** under Firestore Database
2. **Monitor email status** through the database
3. **Set up Firebase Functions** for actual email sending
4. **Use Firebase Extensions** for email functionality

## Testing

After setup, upload a CSV file with your email address to test the complete flow. The system will:

1. Process the CSV file
2. Generate QR codes
3. Store email data in Firestore
4. Queue emails for delivery (if Firebase Functions are set up) 