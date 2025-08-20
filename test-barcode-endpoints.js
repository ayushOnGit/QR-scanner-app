const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api/barcodes';

// Test data
const testTicketData = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phoneNumber: '+1234567890',
  ticketCategory: 'VIP',
  quantity: 1,
  eventName: 'Tech Conference 2024',
  eventDate: '2024-12-25',
  eventLocation: 'San Francisco Convention Center'
};

async function testBarcodeEndpoints() {
  console.log('🧪 Testing Barcode Endpoints\n');

  try {
    // Test 1: Generate QR code for new booking
    console.log('1️⃣ Testing: Generate QR code for new booking');
    const newQRResponse = await axios.post(`${BASE_URL}/generate-new`, testTicketData);
    console.log('✅ Success:', newQRResponse.data.message);
    console.log('📱 QR Code URL:', newQRResponse.data.data.qrCodeUrl);
    console.log('🆔 Temporary Booking ID:', newQRResponse.data.data.bookingId);
    console.log('');

    // Test 2: Get statistics
    console.log('2️⃣ Testing: Get QR code statistics');
    const statsResponse = await axios.get(`${BASE_URL}/stats`);
    console.log('✅ Success:', statsResponse.data.stats);
    console.log('');

    // Test 3: Generate QR code using existing ticket data
    console.log('3️⃣ Testing: Generate QR code using ticket data');
    const existingQRResponse = await axios.post(`${BASE_URL}/generate`, {
      ticketData: testTicketData
    });
    console.log('✅ Success:', existingQRResponse.data.message);
    console.log('📱 QR Code URL:', existingQRResponse.data.data.qrCodeUrl);
    console.log('');

    // Test 4: Get all QR codes for an event (if any exist)
    console.log('4️⃣ Testing: Get QR codes for event');
    try {
      const eventQRResponse = await axios.get(`${BASE_URL}/event/Tech Conference 2024`);
      console.log('✅ Success:', `Found ${eventQRResponse.data.count} tickets for event`);
    } catch (error) {
      if (error.response?.status === 404) {
        console.log('ℹ️  No tickets found for this event (expected for new event)');
      } else {
        console.log('❌ Error:', error.response?.data?.message || error.message);
      }
    }
    console.log('');

    console.log('🎉 All tests completed successfully!');
    console.log('\n📋 Available Endpoints:');
    console.log('   POST /api/barcodes/generate-new - Generate QR for new booking');
    console.log('   POST /api/barcodes/generate - Generate QR for existing ticket');
    console.log('   GET  /api/barcodes/ticket/:bookingId - Get ticket info and QR');
    console.log('   GET  /api/barcodes/event/:eventName - Get all QRs for event');
    console.log('   GET  /api/barcodes/stats - Get QR statistics');
    console.log('   DELETE /api/barcodes/delete/:bookingId - Delete QR code');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data?.message || error.message);
    if (error.response?.data?.error) {
      console.error('Error details:', error.response.data);
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  testBarcodeEndpoints();
}

module.exports = { testBarcodeEndpoints };
