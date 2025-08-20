# Payment Webhook Integration Guide

This guide explains how to integrate the QR code generation system with payment gateways using the payment confirmation webhook.

## 🎯 **What You Get**

When a payment is confirmed via webhook, the system automatically:
- ✅ **Generates QR codes** for tickets
- ✅ **Creates new tickets** if customer doesn't exist
- ✅ **Updates existing tickets** if booking ID provided
- ✅ **Stores payment details** for audit trail
- ✅ **Returns QR code URLs** immediately

## 🔗 **Webhook Endpoint**

```
POST /api/barcodes/payment-confirmation
```

**Base URL:** `http://your-domain.com/api/barcodes/payment-confirmation`

## 📋 **Required Webhook Data**

### **Minimum Required Fields**
```json
{
  "paymentId": "PAY_123456789",
  "paymentStatus": "confirmed"
}
```

### **Complete Webhook Payload**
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

## 🚀 **Integration Examples**

### **1. Stripe Integration**

```javascript
// In your Stripe webhook handler
app.post('/stripe-webhook', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    
    // Send to QR code system
    const qrResponse = await axios.post('http://your-domain.com/api/barcodes/payment-confirmation', {
      paymentId: paymentIntent.id,
      paymentStatus: 'confirmed',
      amount: paymentIntent.amount / 100, // Convert from cents
      currency: paymentIntent.currency,
      paymentMethod: paymentIntent.payment_method_types[0],
      transactionId: paymentIntent.id,
      customerDetails: {
        name: paymentIntent.metadata.customerName,
        email: paymentIntent.metadata.customerEmail,
        ticketCategory: paymentIntent.metadata.ticketCategory,
        quantity: parseInt(paymentIntent.metadata.quantity)
      },
      eventDetails: {
        eventName: paymentIntent.metadata.eventName,
        eventDate: paymentIntent.metadata.eventDate,
        eventLocation: paymentIntent.metadata.eventLocation
      }
    });

    console.log('QR Code generated:', qrResponse.data.data.ticket.qrCodeUrl);
  }

  res.json({ received: true });
});
```

### **2. PayPal Integration**

```javascript
// In your PayPal webhook handler
app.post('/paypal-webhook', async (req, res) => {
  const event = req.body;

  if (event.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
    const payment = event.resource;
    
    // Send to QR code system
    const qrResponse = await axios.post('http://your-domain.com/api/barcodes/payment-confirmation', {
      paymentId: payment.id,
      paymentStatus: 'confirmed',
      amount: parseFloat(payment.amount.value),
      currency: payment.amount.currency_code,
      paymentMethod: 'paypal',
      transactionId: payment.id,
      customerDetails: {
        name: payment.payer.name.given_name + ' ' + payment.payer.name.surname,
        email: payment.payer.email_address,
        ticketCategory: payment.custom_id, // Use custom_id for ticket category
        quantity: 1
      },
      eventDetails: {
        eventName: 'Tech Conference 2024', // From your system
        eventDate: '2024-12-25',
        eventLocation: 'San Francisco'
      }
    });

    console.log('QR Code generated:', qrResponse.data.data.ticket.qrCodeUrl);
  }

  res.json({ received: true });
});
```

### **3. Razorpay Integration**

```javascript
// In your Razorpay webhook handler
app.post('/razorpay-webhook', async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers['x-razorpay-signature'];

  try {
    // Verify webhook signature
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (signature !== expectedSignature) {
      return res.status(400).send('Invalid signature');
    }

    const event = req.body;

    if (event.event === 'payment.captured') {
      const payment = event.payload.payment.entity;
      
      // Send to QR code system
      const qrResponse = await axios.post('http://your-domain.com/api/barcodes/payment-confirmation', {
        paymentId: payment.id,
        paymentStatus: 'confirmed',
        amount: payment.amount / 100, // Convert from paise
        currency: payment.currency,
        paymentMethod: payment.method,
        transactionId: payment.id,
        customerDetails: {
          name: payment.notes.customerName,
          email: payment.notes.customerEmail,
          ticketCategory: payment.notes.ticketCategory,
          quantity: parseInt(payment.notes.quantity)
        },
        eventDetails: {
          eventName: payment.notes.eventName,
          eventDate: payment.notes.eventDate,
          eventLocation: payment.notes.eventLocation
        }
      });

      console.log('QR Code generated:', qrResponse.data.data.ticket.qrCodeUrl);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Webhook processing failed');
  }
});
```

## 🔄 **Webhook Response**

### **Success Response**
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
        "status": "generated"
      }
    },
    "isNewTicket": true,
    "paymentDetails": {
      "amount": 99.99,
      "currency": "USD",
      "confirmedAt": "2024-12-25T10:00:00.000Z"
    }
  }
}
```

### **Error Response**
```json
{
  "error": "Missing required fields",
  "message": "paymentId and paymentStatus are required"
}
```

## 🧪 **Testing Your Integration**

### **1. Test with cURL**
```bash
curl -X POST http://localhost:3000/api/barcodes/payment-confirmation \
  -H "Content-Type: application/json" \
  -d '{
    "paymentId": "TEST_PAY_123",
    "paymentStatus": "confirmed",
    "amount": 49.99,
    "currency": "USD",
    "customerDetails": {
      "name": "Test User",
      "email": "test@example.com",
      "ticketCategory": "General",
      "quantity": 1
    },
    "eventDetails": {
      "eventName": "Test Event",
      "eventDate": "2024-12-25",
      "eventLocation": "Test Location"
    }
  }'
```

### **2. Test with Node.js**
```bash
cd backend
node test-payment-webhook.js
```

### **3. Test Specific Scenarios**
```bash
# Test new ticket creation
node test-payment-webhook.js new-ticket

# Test existing ticket update
node test-payment-webhook.js existing-ticket

# Test pending payment (no QR generation)
node test-payment-webhook.js pending-payment
```

## 🔒 **Security Considerations**

### **1. Webhook Verification**
- Always verify webhook signatures
- Use HTTPS for webhook endpoints
- Validate webhook data before processing

### **2. Rate Limiting**
- Implement rate limiting on webhook endpoints
- Monitor webhook frequency
- Set up alerts for unusual activity

### **3. Error Handling**
- Log all webhook attempts
- Implement retry logic for failed webhooks
- Set up monitoring and alerting

## 📊 **Monitoring & Logging**

### **1. Webhook Logs**
The system automatically logs:
- Payment confirmations received
- QR codes generated
- New tickets created
- Payment details stored

### **2. Check Logs**
```bash
# View server logs
tail -f server.out

# Check for payment confirmations
grep "Payment confirmed" server.out

# Check for new tickets
grep "New ticket created from payment" server.out
```

## 🚀 **Production Deployment**

### **1. Environment Variables**
```env
# Set your domain
FRONTEND_URL=https://your-domain.com
NODE_ENV=production

# Database connection
MONGODB_URI=your-mongodb-connection-string
```

### **2. Webhook URL**
```
https://your-domain.com/api/barcodes/payment-confirmation
```

### **3. SSL Certificate**
- Ensure HTTPS is enabled
- Use valid SSL certificates
- Configure proper security headers

## 💡 **Best Practices**

1. **Always verify webhook signatures** from payment gateways
2. **Implement idempotency** to handle duplicate webhooks
3. **Log all webhook attempts** for debugging
4. **Set up monitoring** for webhook failures
5. **Test thoroughly** in staging environment
6. **Handle edge cases** like partial payments, refunds
7. **Implement retry logic** for failed webhooks

## 🆘 **Troubleshooting**

### **Common Issues**

1. **Webhook not received**
   - Check webhook URL configuration
   - Verify webhook is enabled in payment gateway
   - Check server logs for errors

2. **QR code not generated**
   - Verify payment status is 'confirmed'
   - Check required fields are present
   - Review server logs for validation errors

3. **Ticket not created**
   - Ensure customerDetails and eventDetails are provided
   - Check database connection
   - Verify Ticket model is properly configured

### **Get Help**
- Check server logs: `tail -f server.out`
- Test endpoints manually with cURL
- Use test files: `node test-payment-webhook.js`
- Review API documentation in `BARCODE_API_README.md`

This integration gives you a complete, automated system where QR codes are generated immediately upon payment confirmation! 🎉
