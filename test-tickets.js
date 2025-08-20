const fs = require('fs');
const path = require('path');

// Test data
const testData = `Name,Email,PhoneNumber
John Doe,john.doe@example.com,1234567890
Jane Smith,jane.smith@example.com,9876543210
Mike Johnson,mike.johnson@example.com,5551234567
Sarah Wilson,sarah.wilson@example.com,4449876543
David Brown,david.brown@example.com,3335557777`;

// Create test CSV file
fs.writeFileSync('test-attendees.csv', testData);

console.log('✅ Test CSV file created: test-attendees.csv');
console.log('\n📋 Test Instructions:');
console.log('1. Start MongoDB: brew services start mongodb-community');
console.log('2. Start the server: npm run dev');
console.log('3. Use the following curl commands to test:');
console.log('\n🔐 Step 1: Register a user');
console.log('curl -X POST http://localhost:3000/api/auth/register \\');
console.log('  -H "Content-Type: application/json" \\');
console.log('  -d \'{"name":"Admin","email":"admin@example.com","password":"password123"}\'');
console.log('\n🔑 Step 2: Login to get token');
console.log('curl -X POST http://localhost:3000/api/auth/login \\');
console.log('  -H "Content-Type: application/json" \\');
console.log('  -d \'{"email":"admin@example.com","password":"password123"}\'');
console.log('\n📤 Step 3: Upload CSV file (replace YOUR_TOKEN with the token from step 2)');
console.log('curl -X POST http://localhost:3000/api/tickets/upload \\');
console.log('  -H "Authorization: Bearer YOUR_TOKEN" \\');
console.log('  -F "file=@test-attendees.csv" \\');
console.log('  -F "eventName=Tech Conference 2024" \\');
console.log('  -F "eventDate=2024-06-15" \\');
console.log('  -F "eventLocation=Convention Center"');
console.log('\n🎫 Step 4: Generate QR codes and send emails (replace BATCH_ID with the batch ID from step 3)');
console.log('curl -X POST http://localhost:3000/api/tickets/generate/BATCH_ID \\');
console.log('  -H "Authorization: Bearer YOUR_TOKEN"');
console.log('\n📊 Step 5: Check batch summary');
console.log('curl -X GET http://localhost:3000/api/tickets/batch/BATCH_ID \\');
console.log('  -H "Authorization: Bearer YOUR_TOKEN"');
console.log('\n📋 Step 6: Get all tickets');
console.log('curl -X GET http://localhost:3000/api/tickets \\');
console.log('  -H "Authorization: Bearer YOUR_TOKEN"');
console.log('\n🏥 Health check:');
console.log('curl http://localhost:3000/health'); 