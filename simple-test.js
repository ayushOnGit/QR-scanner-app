const fs = require('fs');
const path = require('path');

console.log('🎫 Simple Ticket System Test');
console.log('============================');
console.log('');

// Create test CSV file
const testData = `Name,Email,PhoneNumber
John Doe,john.doe@example.com,1234567890
Jane Smith,jane.smith@example.com,9876543210
Mike Johnson,mike.johnson@example.com,5551234567`;

fs.writeFileSync('test-attendees.csv', testData);
console.log('✅ Created test CSV file: test-attendees.csv');
console.log('');

console.log('📋 Testing Instructions:');
console.log('');
console.log('1. Start MongoDB:');
console.log('   - Open MongoDB app from Applications');
console.log('   - Or run: mongod (if installed via other means)');
console.log('');
console.log('2. Start the server:');
console.log('   npm run dev');
console.log('');
console.log('3. Test the endpoints:');
console.log('');

console.log('🔐 Step 1: Register a user');
console.log('curl -X POST http://localhost:3000/api/auth/register \\');
console.log('  -H "Content-Type: application/json" \\');
console.log('  -d \'{"name":"Admin","email":"admin@example.com","password":"password123"}\'');
console.log('');

console.log('🔑 Step 2: Login to get token');
console.log('curl -X POST http://localhost:3000/api/auth/login \\');
console.log('  -H "Content-Type: application/json" \\');
console.log('  -d \'{"email":"admin@example.com","password":"password123"}\'');
console.log('');

console.log('📤 Step 3: Upload CSV file (replace YOUR_TOKEN)');
console.log('curl -X POST http://localhost:3000/api/tickets/upload \\');
console.log('  -H "Authorization: Bearer YOUR_TOKEN" \\');
console.log('  -F "file=@test-attendees.csv" \\');
console.log('  -F "eventName=Tech Conference 2024" \\');
console.log('  -F "eventDate=2024-06-15" \\');
console.log('  -F "eventLocation=Convention Center"');
console.log('');

console.log('🎫 Step 4: Generate QR codes (replace BATCH_ID)');
console.log('curl -X POST http://localhost:3000/api/tickets/generate/BATCH_ID \\');
console.log('  -H "Authorization: Bearer YOUR_TOKEN"');
console.log('');

console.log('📊 Step 5: Check batch summary');
console.log('curl -X GET http://localhost:3000/api/tickets/batch/BATCH_ID \\');
console.log('  -H "Authorization: Bearer YOUR_TOKEN"');
console.log('');

console.log('🏥 Health check:');
console.log('curl http://localhost:3000/health');
console.log('');

console.log('💡 Alternative: Use the automated test script:');
console.log('./test-system.sh');
console.log('');

console.log('📁 Files created:');
console.log('- test-attendees.csv (sample data)');
console.log('- test-system.sh (automated test script)');
console.log('- simple-test.js (this file)');
console.log('');

console.log('🚀 Ready to test! Start MongoDB and the server, then run the curl commands above.'); 