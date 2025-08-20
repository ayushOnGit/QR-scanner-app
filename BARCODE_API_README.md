# Barcode/QR Code API Documentation

This document describes the separate barcode/QR code generation endpoints that provide ticket information and QR codes to the frontend.

## Base URL
```
http://localhost:3000/api/barcodes
```

## Endpoints Overview

### 1. Generate QR Code for New Booking
**POST** `/generate-new`

Generates a QR code for a new ticket without saving it to the database. Useful for preview or temporary tickets.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "phoneNumber": "+1234567890",
  "ticketCategory": "VIP",
  "quantity": 1,
  "eventName": "Tech Conference 2024",
  "eventDate": "2024-12-25",
  "eventLocation": "San Francisco Convention Center"
}
```

**Required Fields:**
- `name` - Attendee name
- `email` - Attendee email
- `eventName` - Name of the event

**Response:**
```json
{
  "success": true,
  "message": "QR code generated successfully for new booking",
  "data": {
    "bookingId": "TEMP_1753858840239_ABC123",
    "qrCodeUrl": "/uploads/qr-codes/ticket_TEMP_1753858840239_ABC123_1753858840239.png",
    "qrCodeData": "{\"bookingId\":\"TEMP_1753858840239_ABC123\",...}",
    "ticketInfo": {
      "name": "John Doe",
      "email": "john.doe@example.com",
      "phoneNumber": "+1234567890",
      "ticketCategory": "VIP",
      "quantity": 1,
      "eventName": "Tech Conference 2024",
      "eventDate": "2024-12-25T00:00:00.000Z",
      "eventLocation": "San Francisco Convention Center"
    }
  }
}
```

### 2. Generate QR Code for Existing Ticket
**POST** `/generate`

Generates a QR code for an existing ticket in the database. Can be used with either a booking ID or ticket data.

**Request Body (Option 1 - Using Booking ID):**
```json
{
  "bookingId": "BK1753858840239ABC123"
}
```

**Request Body (Option 2 - Using Ticket Data):**
```json
{
  "ticketData": {
    "name": "John Doe",
    "email": "john.doe@example.com",
    "eventName": "Tech Conference 2024"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "QR code generated successfully",
  "data": {
    "bookingId": "BK1753858840239ABC123",
    "qrCodeUrl": "/uploads/qr-codes/ticket_BK1753858840239ABC123_1753858840239.png",
    "qrCodeData": "{\"bookingId\":\"BK1753858840239ABC123\",...}",
    "ticketInfo": {
      "name": "John Doe",
      "email": "john.doe@example.com",
      "phoneNumber": "+1234567890",
      "ticketCategory": "VIP",
      "quantity": 1,
      "eventName": "Tech Conference 2024",
      "eventDate": "2024-12-25T00:00:00.000Z",
      "eventLocation": "San Francisco Convention Center",
      "batchId": "BATCH_1753858840239_ABC123",
      "uploadedBy": "system",
      "createdAt": "2024-12-25T10:00:00.000Z"
    }
  }
}
```

### 3. Get Ticket Information and QR Code
**GET** `/ticket/:bookingId`

Retrieves ticket information and QR code URL for a specific booking ID.

**URL Parameters:**
- `bookingId` - The unique booking identifier

**Response:**
```json
{
  "success": true,
  "data": {
    "bookingId": "BK1753858840239ABC123",
    "qrCodeUrl": "/uploads/qr-codes/ticket_BK1753858840239ABC123_1753858840239.png",
    "ticketInfo": {
      "name": "John Doe",
      "email": "john.doe@example.com",
      "phoneNumber": "+1234567890",
      "ticketCategory": "VIP",
      "quantity": 1,
      "eventName": "Tech Conference 2024",
      "eventDate": "2024-12-25T00:00:00.000Z",
      "eventLocation": "San Francisco Convention Center",
      "batchId": "BATCH_1753858840239_ABC123",
      "uploadedBy": "system",
      "createdAt": "2024-12-25T10:00:00.000Z"
    }
  }
}
```

### 4. Get All QR Codes for an Event
**GET** `/event/:eventName`

Retrieves all tickets and their QR codes for a specific event.

**URL Parameters:**
- `eventName` - The name of the event

**Response:**
```json
{
  "success": true,
  "count": 2,
  "eventName": "Tech Conference 2024",
  "data": [
    {
      "bookingId": "BK1753858840239ABC123",
      "qrCodeUrl": "/uploads/qr-codes/ticket_BK1753858840239ABC123_1753858840239.png",
      "ticketInfo": {
        "name": "John Doe",
        "email": "john.doe@example.com",
        "phoneNumber": "+1234567890",
        "ticketCategory": "VIP",
        "quantity": 1,
        "eventName": "Tech Conference 2024",
        "eventDate": "2024-12-25T00:00:00.000Z",
        "eventLocation": "San Francisco Convention Center",
        "batchId": "BATCH_1753858840239_ABC123",
        "uploadedBy": "system",
        "createdAt": "2024-12-25T10:00:00.000Z"
      }
    },
    {
      "bookingId": "BK1753858840239DEF456",
      "qrCodeUrl": "/uploads/qr-codes/ticket_BK1753858840239DEF456_1753858840239.png",
      "ticketInfo": {
        "name": "Jane Smith",
        "email": "jane.smith@example.com",
        "phoneNumber": "+1987654321",
        "ticketCategory": "General",
        "quantity": 2,
        "eventName": "Tech Conference 2024",
        "eventDate": "2024-12-25T00:00:00.000Z",
        "eventLocation": "San Francisco Convention Center",
        "batchId": "BATCH_1753858840239_ABC123",
        "uploadedBy": "system",
        "createdAt": "2024-12-25T10:00:00.000Z"
      }
    }
  ]
}
```

### 5. Get QR Code Statistics
**GET** `/stats`

Retrieves overall statistics about tickets, events, and QR codes.

**Response:**
```json
{
  "success": true,
  "stats": {
    "totalTickets": 150,
    "totalEvents": 5,
    "totalQRCodes": 150,
    "recentTickets": [
      {
        "bookingId": "BK1753858840239ABC123",
        "name": "John Doe",
        "email": "john.doe@example.com",
        "eventName": "Tech Conference 2024",
        "createdAt": "2024-12-25T10:00:00.000Z"
      }
    ]
  }
}
```

### 6. Payment Confirmation Webhook
**POST** `/payment-confirmation`

Automatically generates QR codes when payment confirmation webhooks are received. This is the main endpoint for payment gateway integration.

**Request Body:**
```json
{
  "paymentId": "PAY_123456789",
  "paymentStatus": "confirmed",
  "amount": 99.99,
  "currency": "USD",
  "paymentMethod": "credit_card",
  "transactionId": "TXN_987654321",
  "customerDetails": {
    "name": "John Doe",
    "email": "john@example.com",
    "phoneNumber": "+1234567890",
    "ticketCategory": "VIP",
    "quantity": 1
  },
  "eventDetails": {
    "eventName": "Tech Conference 2024",
    "eventDate": "2024-12-25",
    "eventLocation": "San Francisco Convention Center"
  }
}
```

**Required Fields:**
- `paymentId` - Unique payment identifier
- `paymentStatus` - Payment status (must be 'confirmed', 'completed', or 'successful')

**Optional Fields:**
- `bookingId` - If updating existing ticket
- `customerDetails` + `eventDetails` - If creating new ticket
- `amount`, `currency`, `paymentMethod`, `transactionId` - Payment information

**Response:**
```json
{
  "success": true,
  "message": "Payment confirmed and QR code generated successfully",
  "data": {
    "paymentId": "PAY_123456789",
    "paymentStatus": "confirmed",
    "ticket": {
      "bookingId": "BK1753858840239ABC123",
      "qrCodeUrl": "/uploads/qr-codes/ticket_BK1753858840239ABC123_1753858840239.png",
      "qrCodeData": "{\"bookingId\":\"BK1753858840239ABC123\",...}",
      "ticketInfo": {
        "name": "John Doe",
        "email": "john@example.com",
        "phoneNumber": "+1234567890",
        "ticketCategory": "VIP",
        "quantity": 1,
        "eventName": "Tech Conference 2024",
        "eventDate": "2024-12-25T00:00:00.000Z",
        "eventLocation": "San Francisco Convention Center",
        "status": "generated"
      }
    },
    "isNewTicket": true,
    "paymentDetails": {
      "amount": 99.99,
      "currency": "USD",
      "paymentMethod": "credit_card",
      "transactionId": "TXN_987654321",
      "confirmedAt": "2024-12-25T10:00:00.000Z"
    }
  }
}
```

**Webhook Flow:**
1. Payment gateway sends confirmation to `/api/barcodes/payment-confirmation`
2. System validates payment status
3. If confirmed → QR code generated automatically
4. If new customer → ticket created + QR generated
5. If existing ticket → QR generated for existing ticket
6. Payment details stored with ticket

### 7. Delete QR Code
**DELETE** `/delete/:bookingId`

Deletes a specific QR code file for a given booking ID.

**URL Parameters:**
- `bookingId` - The unique booking identifier

**Response:**
```json
{
  "success": true,
  "message": "QR code deleted successfully",
  "data": {
    "bookingId": "BK1753858840239ABC123",
    "deletedFile": "ticket_BK1753858840239ABC123_1753858840239.png"
  }
}
```

## Frontend Integration Examples

### React Component Example
```jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const QRCodeGenerator = () => {
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [ticketInfo, setTicketInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const generateQRCode = async (ticketData) => {
    setLoading(true);
    try {
      const response = await axios.post('/api/barcodes/generate-new', ticketData);
      setQrCodeUrl(response.data.data.qrCodeUrl);
      setTicketInfo(response.data.data.ticketInfo);
    } catch (error) {
      console.error('Error generating QR code:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>QR Code Generator</h2>
      {loading && <p>Generating QR code...</p>}
      {qrCodeUrl && (
        <div>
          <img src={qrCodeUrl} alt="QR Code" />
          <h3>Ticket Information</h3>
          <p>Name: {ticketInfo?.name}</p>
          <p>Email: {ticketInfo?.email}</p>
          <p>Event: {ticketInfo?.eventName}</p>
        </div>
      )}
    </div>
  );
};

export default QRCodeGenerator;
```

### JavaScript/Node.js Example
```javascript
const axios = require('axios');

async function getTicketQR(bookingId) {
  try {
    const response = await axios.get(`/api/barcodes/ticket/${bookingId}`);
    console.log('QR Code URL:', response.data.data.qrCodeUrl);
    console.log('Ticket Info:', response.data.data.ticketInfo);
    return response.data.data;
  } catch (error) {
    console.error('Error fetching ticket QR:', error);
    throw error;
  }
}

async function getAllEventQRCodes(eventName) {
  try {
    const response = await axios.get(`/api/barcodes/event/${eventName}`);
    console.log(`Found ${response.data.count} tickets for ${eventName}`);
    return response.data.data;
  } catch (error) {
    console.error('Error fetching event QRs:', error);
    throw error;
  }
}

// Payment webhook integration example
async function handlePaymentConfirmation(paymentData) {
  try {
    const response = await axios.post('/api/barcodes/payment-confirmation', paymentData);
    console.log('Payment confirmed, QR code generated:', response.data.data.ticket.qrCodeUrl);
    return response.data.data;
  } catch (error) {
    console.error('Payment confirmation failed:', error);
    throw error;
  }
}

// Example payment data for webhook
const paymentWebhookData = {
  paymentId: 'PAY_123456789',
  paymentStatus: 'confirmed',
  amount: 99.99,
  currency: 'USD',
  paymentMethod: 'credit_card',
  transactionId: 'TXN_987654321',
  customerDetails: {
    name: 'John Doe',
    email: 'john@example.com',
    phoneNumber: '+1234567890',
    ticketCategory: 'VIP',
    quantity: 1
  },
  eventDetails: {
    eventName: 'Tech Conference 2024',
    eventDate: '2024-12-25',
    eventLocation: 'San Francisco Convention Center'
  }
};

## Error Handling

All endpoints return consistent error responses:

```json
{
  "error": "Error type",
  "message": "Detailed error message"
}
```

Common HTTP status codes:
- `200` - Success
- `400` - Bad Request (missing required fields)
- `404` - Not Found (ticket/event not found)
- `500` - Internal Server Error

## Testing

Use the provided test files to verify the endpoints:

### Basic Endpoint Testing
```bash
cd backend
node test-barcode-endpoints.js
```

### Payment Webhook Testing
```bash
cd backend
node test-payment-webhook.js
```

### Test Specific Webhook Scenarios
```bash
# Test new ticket creation from payment
node test-payment-webhook.js new-ticket

# Test payment confirmation for existing ticket
node test-payment-webhook.js existing-ticket

# Test pending payment (no QR generation)
node test-payment-webhook.js pending-payment
```

## Notes

- QR codes are generated as PNG files and stored in `/uploads/qr-codes/`
- QR codes contain JSON data with ticket information
- The API is separate from the main ticket processing system
- All endpoints are accessible without authentication for simplified testing
- QR code files are automatically cleaned up after 7 days (configurable in qrGenerator.js)
