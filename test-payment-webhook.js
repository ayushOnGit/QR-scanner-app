const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api/barcodes';

// Test payment confirmation webhook data
const testPaymentData = {
  // Scenario 1: New ticket creation from payment
  newTicketPayment: {
    paymentId: 'PAY_123456789',
    paymentStatus: 'confirmed',
    amount: 99.99,
    currency: 'USD',
    paymentMethod: 'credit_card',
    transactionId: 'TXN_987654321',
    customerDetails: {
      name: 'Alice Johnson',
      email: 'alice.johnson@example.com',
      phoneNumber: '+15551234567',
      ticketCategory: 'VIP',
      quantity: 2
    },
    eventDetails: {
      eventName: 'Tech Summit 2024',
      eventDate: '2024-12-25',
      eventLocation: 'San Francisco Convention Center'
    }
  },

  // Scenario 2: Payment confirmation for existing ticket
  existingTicketPayment: {
    paymentId: 'PAY_987654321',
    bookingId: 'BK1753858840239ABC123', // Replace with actual booking ID from your system
    paymentStatus: 'confirmed',
    amount: 49.99,
    currency: 'USD',
    paymentMethod: 'paypal',
    transactionId: 'TXN_123456789'
  },

  // Scenario 3: Payment not yet confirmed
  pendingPayment: {
    paymentId: 'PAY_555666777',
    paymentStatus: 'pending',
    amount: 29.99,
    currency: 'USD',
    paymentMethod: 'debit_card',
    transactionId: 'TXN_555666777',
    customerDetails: {
      name: 'Bob Smith',
      email: 'bob.smith@example.com',
      phoneNumber: '+15559876543',
      ticketCategory: 'General',
      quantity: 1
    },
    eventDetails: {
      eventName: 'Music Festival 2024',
      eventDate: '2024-12-31',
      eventLocation: 'Central Park'
    }
  }
};

async function testPaymentConfirmationWebhook() {
  console.log('🧪 Testing Payment Confirmation Webhook\n');

  try {
    // Test 1: New ticket creation from payment confirmation
    console.log('1️⃣ Testing: New ticket creation from payment confirmation');
    const newTicketResponse = await axios.post(`${BASE_URL}/payment-confirmation`, testPaymentData.newTicketPayment);
    console.log('✅ Success:', newTicketResponse.data.message);
    console.log('🎫 New Booking ID:', newTicketResponse.data.data.ticket.bookingId);
    console.log('📱 QR Code URL:', newTicketResponse.data.data.ticket.qrCodeUrl);
    console.log('💰 Payment Amount:', `${newTicketResponse.data.data.paymentDetails.amount} ${newTicketResponse.data.data.paymentDetails.currency}`);
    console.log('');

    // Test 2: Payment confirmation for existing ticket (if you have one)
    console.log('2️⃣ Testing: Payment confirmation for existing ticket');
    try {
      const existingTicketResponse = await axios.post(`${BASE_URL}/payment-confirmation`, testPaymentData.existingTicketPayment);
      console.log('✅ Success:', existingTicketResponse.data.message);
      console.log('🎫 Existing Booking ID:', existingTicketResponse.data.data.ticket.bookingId);
      console.log('📱 QR Code URL:', existingTicketResponse.data.data.ticket.qrCodeUrl);
    } catch (error) {
      if (error.response?.status === 404) {
        console.log('ℹ️  No existing ticket found (expected if no tickets in system)');
        console.log('💡 Create a ticket first using the upload endpoint, then test with its booking ID');
      } else {
        console.log('❌ Error:', error.response?.data?.message || error.message);
      }
    }
    console.log('');

    // Test 3: Payment not yet confirmed (should not generate QR)
    console.log('3️⃣ Testing: Payment not yet confirmed (should not generate QR)');
    const pendingPaymentResponse = await axios.post(`${BASE_URL}/payment-confirmation`, testPaymentData.pendingPayment);
    console.log('✅ Success:', pendingPaymentResponse.data.message);
    console.log('💡 Action:', pendingPaymentResponse.data.action);
    console.log('');

    // Test 4: Get statistics to see the new ticket
    console.log('4️⃣ Testing: Get updated statistics');
    const statsResponse = await axios.get(`${BASE_URL}/stats`);
    console.log('✅ Success:', `Total Tickets: ${statsResponse.data.stats.totalTickets}`);
    console.log('📊 Total QR Codes:', statsResponse.data.stats.totalQRCodes);
    console.log('');

    console.log('🎉 Payment webhook tests completed successfully!');
    console.log('\n📋 Webhook Endpoint:');
    console.log('   POST /api/barcodes/payment-confirmation');
    console.log('\n📝 Webhook Payload Structure:');
    console.log('   - paymentId: Required payment identifier');
    console.log('   - paymentStatus: Payment status (confirmed/completed/successful)');
    console.log('   - amount: Payment amount');
    console.log('   - currency: Payment currency (default: USD)');
    console.log('   - customerDetails: Customer information for new tickets');
    console.log('   - eventDetails: Event information for new tickets');
    console.log('   - bookingId: Existing ticket ID (optional)');
    console.log('\n🚀 What Happens:');
    console.log('   1. Payment webhook received');
    console.log('   2. If payment confirmed → QR code generated automatically');
    console.log('   3. If new customer → ticket created + QR generated');
    console.log('   4. If existing ticket → QR generated for existing ticket');
    console.log('   5. Payment details stored with ticket');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data?.message || error.message);
    if (error.response?.data?.error) {
      console.error('Error details:', error.response.data);
    }
  }
}

// Test specific webhook scenarios
async function testSpecificWebhookScenario(scenario) {
  console.log(`🧪 Testing Specific Webhook Scenario: ${scenario}\n`);

  try {
    let testData;
    switch (scenario) {
      case 'new-ticket':
        testData = testPaymentData.newTicketPayment;
        break;
      case 'existing-ticket':
        testData = testPaymentData.existingTicketPayment;
        break;
      case 'pending-payment':
        testData = testPaymentData.pendingPayment;
        break;
      default:
        console.log('❌ Invalid scenario. Use: new-ticket, existing-ticket, or pending-payment');
        return;
    }

    const response = await axios.post(`${BASE_URL}/payment-confirmation`, testData);
    console.log('✅ Success:', response.data.message);
    console.log('📊 Response Data:', JSON.stringify(response.data, null, 2));

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data?.message || error.message);
    if (error.response?.data?.error) {
      console.error('Error details:', error.response.data);
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const scenario = process.argv[2];
  if (scenario) {
    testSpecificWebhookScenario(scenario);
  } else {
    testPaymentConfirmationWebhook();
  }
}

module.exports = { 
  testPaymentConfirmationWebhook, 
  testSpecificWebhookScenario,
  testPaymentData 
};
