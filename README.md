# Raze Mail Backend

A modern Node.js backend API for the Raze Mail application, built with Express.js and featuring authentication, email management, user profile functionality, and **ticket generation system**.

## Features

- 🔐 **Authentication & Authorization**: JWT-based authentication with secure password hashing
- 📧 **Email Management**: Send, receive, read, and delete emails
- 👤 **User Management**: User registration, profile management, and account settings
- 🎫 **Ticket Generation System**: Upload CSV/Excel files and generate QR code tickets
- 📊 **QR Code Generation**: Automatic QR code creation for each ticket
- 📧 **Email Notifications**: Send tickets with QR codes via email
- 🗄️ **Database Integration**: MongoDB with Mongoose ODM
- 🛡️ **Security**: Rate limiting, CORS protection, and input validation
- 📝 **Logging**: Request logging with Morgan
- 🧪 **Testing Ready**: Jest testing framework configured
- 🔍 **Code Quality**: ESLint configuration for code standards

## Tech Stack

- **Runtime**: Node.js (>=18.0.0)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT + bcryptjs
- **File Processing**: Multer, xlsx, csv-parser
- **QR Code**: qrcode
- **Email**: nodemailer
- **Validation**: express-validator
- **Security**: helmet, express-rate-limit
- **Logging**: morgan
- **Testing**: Jest + Supertest
- **Linting**: ESLint

## Quick Start

### Prerequisites

- Node.js (>=18.0.0)
- npm or yarn
- MongoDB (local or cloud)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd raze-mail-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   Edit `.env` file with your configuration:
   ```env
   PORT=3000
   NODE_ENV=development
   JWT_SECRET=your-super-secret-jwt-key
   FRONTEND_URL=http://localhost:3000
   
   # MongoDB Configuration
   MONGODB_URI=mongodb://localhost:27017/raze-mail
   
   # Email Configuration (for ticket emails)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   EMAIL_FROM_NAME=Ticket System
   ```

4. **Start MongoDB** (if using local MongoDB)
   ```bash
   # On macOS with Homebrew
   brew services start mongodb-community
   
   # Or start MongoDB manually
   mongod
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000`

## Available Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests
- `npm run lint` - Check code with ESLint
- `npm run lint:fix` - Fix ESLint issues automatically

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user info

### Users

- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `PUT /api/users/password` - Change password
- `DELETE /api/users/account` - Delete account

### Emails

- `GET /api/emails/inbox` - Get user's inbox
- `GET /api/emails/sent` - Get sent emails
- `GET /api/emails/:id` - Get specific email
- `POST /api/emails/send` - Send new email
- `PATCH /api/emails/:id/read` - Mark email as read/unread
- `DELETE /api/emails/:id` - Delete email
- `GET /api/emails/search/:query` - Search emails

### Tickets 🎫

- `POST /api/tickets/upload` - Upload CSV/Excel file and create tickets
- `POST /api/tickets/generate/:batchId` - Generate QR codes and send emails
- `GET /api/tickets` - Get all tickets for user
- `GET /api/tickets/:ticketId` - Get specific ticket
- `GET /api/tickets/batch/:batchId` - Get batch summary
- `POST /api/tickets/retry/:batchId` - Retry failed tickets
- `DELETE /api/tickets/:ticketId` - Delete ticket
- `GET /api/tickets/:ticketId/qr` - Get QR code image

### Health Check

- `GET /health` - Server health check

## Ticket Generation System

### How it Works

1. **Upload File**: Upload a CSV or Excel file with attendee data
2. **Process Data**: System validates and processes the data
3. **Create Tickets**: Generate unique booking IDs for each attendee
4. **Generate QR Codes**: Create QR codes containing ticket information
5. **Send Emails**: Email tickets with QR codes to attendees
6. **Track Status**: Monitor ticket generation and email delivery status

### File Format Requirements

Your CSV/Excel file must contain these columns:
- `Name` (or `name`) - Attendee's full name
- `Email` (or `email`) - Attendee's email address
- `PhoneNumber` (or `phonenumber`, `phone`) - Attendee's phone number

### Example CSV Format
```csv
Name,Email,PhoneNumber
John Doe,john.doe@example.com,1234567890
Jane Smith,jane.smith@example.com,9876543210
```

### API Usage Examples

#### Upload File and Create Tickets
```http
POST /api/tickets/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

Form Data:
- file: your-file.csv
- eventName: Tech Conference 2024
- eventDate: 2024-06-15
- eventLocation: Convention Center
```

#### Generate QR Codes and Send Emails
```http
POST /api/tickets/generate/BATCH_1234567890_ABC123
Authorization: Bearer <token>
```

#### Get Batch Summary
```http
GET /api/tickets/batch/BATCH_1234567890_ABC123
Authorization: Bearer <token>
```

## API Documentation

### Authentication

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Ticket Generation

#### Upload File
```http
POST /api/tickets/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

Form Data:
- file: attendees.csv
- eventName: "Annual Conference"
- eventDate: "2024-06-15"
- eventLocation: "Convention Center"
```

Response:
```json
{
  "message": "File processed successfully",
  "batchId": "BATCH_1234567890_ABC123",
  "summary": {
    "totalRows": 5,
    "validTickets": 5,
    "invalidRows": 0,
    "errors": []
  },
  "tickets": [...]
}
```

#### Generate Tickets
```http
POST /api/tickets/generate/BATCH_1234567890_ABC123
Authorization: Bearer <token>
```

Response:
```json
{
  "message": "Ticket generation completed",
  "batchId": "BATCH_1234567890_ABC123",
  "results": {
    "successCount": 5,
    "failedCount": 0,
    "pendingCount": 0,
    "errors": []
  }
}
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `JWT_SECRET` | JWT signing secret | your-secret-key |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:3000 |
| `MONGODB_URI` | MongoDB connection string | mongodb://localhost:27017/raze-mail |
| `SMTP_HOST` | SMTP server host | smtp.gmail.com |
| `SMTP_PORT` | SMTP server port | 587 |
| `SMTP_USER` | SMTP username | - |
| `SMTP_PASS` | SMTP password | - |
| `EMAIL_FROM_NAME` | Email sender name | Ticket System |

## Project Structure

```
src/
├── server.js              # Main server file
├── config/
│   └── database.js        # MongoDB connection
├── models/
│   ├── User.js           # User model
│   ├── Email.js          # Email model
│   └── Ticket.js         # Ticket model
├── routes/
│   ├── auth.js           # Authentication routes
│   ├── users.js          # User management routes
│   ├── emails.js         # Email management routes
│   └── tickets.js        # Ticket generation routes
├── middleware/
│   └── auth.js           # Authentication middleware
├── utils/
│   ├── qrGenerator.js    # QR code generation
│   ├── emailService.js   # Email service
│   └── fileProcessor.js  # File processing
└── __tests__/
    ├── setup.js          # Test setup
    └── auth.test.js      # Authentication tests
```

## Database Schema

### User Model
- `name`: String (required)
- `email`: String (unique, required)
- `password`: String (hashed, required)
- `avatar`: String (optional)
- `isActive`: Boolean (default: true)
- `lastLogin`: Date
- `timestamps`: createdAt, updatedAt

### Ticket Model
- `bookingId`: String (unique, required)
- `name`: String (required)
- `email`: String (required)
- `phoneNumber`: String (required)
- `qrCode`: Object (data, imageUrl)
- `status`: String (pending, generated, sent, failed)
- `emailSent`: Boolean
- `emailSentAt`: Date
- `emailError`: String
- `eventDetails`: Object (eventName, eventDate, eventLocation)
- `batchId`: String (required)
- `uploadedBy`: ObjectId (ref: User)
- `timestamps`: createdAt, updatedAt

## Development

### Adding New Routes

1. Create a new route file in `src/routes/`
2. Export the router
3. Import and use in `src/server.js`

### Testing

Run tests with:
```bash
npm test
```

### Code Quality

Check code quality with:
```bash
npm run lint
```

## Security Features

- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS Protection**: Configurable CORS settings
- **Input Validation**: Request validation with express-validator
- **Password Hashing**: bcryptjs for secure password storage
- **JWT Authentication**: Secure token-based authentication
- **Helmet**: Security headers
- **File Upload Security**: File type and size validation

## Ticket System Features

- **File Upload**: Support for CSV and Excel files
- **Data Validation**: Automatic validation of attendee data
- **QR Code Generation**: Unique QR codes for each ticket
- **Email Integration**: Automated ticket delivery
- **Batch Processing**: Process multiple tickets at once
- **Error Handling**: Comprehensive error tracking
- **Retry Mechanism**: Retry failed ticket generations
- **Status Tracking**: Monitor ticket generation progress

## Future Enhancements

- [ ] Real-time notifications (WebSocket)
- [ ] Advanced email templates
- [ ] Ticket scanning API
- [ ] Analytics dashboard
- [ ] Bulk ticket operations
- [ ] Custom QR code designs
- [ ] Ticket expiration dates
- [ ] Multi-language support
- [ ] Advanced search and filtering
- [ ] Ticket categories and types

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Run linting and tests
6. Submit a pull request

## License

MIT License - see LICENSE file for details # QR-scanner-app
