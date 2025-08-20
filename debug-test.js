const fs = require('fs');
const path = require('path');

console.log('🔍 Debug Test for File Processing');
console.log('==================================');
console.log('');

// Check if test file exists
const testFile = 'test-attendees.csv';
if (fs.existsSync(testFile)) {
  console.log('✅ Test file exists:', testFile);
  console.log('File size:', fs.statSync(testFile).size, 'bytes');
  console.log('File content:');
  console.log(fs.readFileSync(testFile, 'utf8'));
} else {
  console.log('❌ Test file not found:', testFile);
}

console.log('');
console.log('📁 Checking directories:');
console.log('uploads/temp exists:', fs.existsSync('uploads/temp'));
console.log('uploads/qr-codes exists:', fs.existsSync('uploads/qr-codes'));

console.log('');
console.log('🧪 Testing curl command:');
console.log('curl -X POST http://localhost:3000/api/tickets/upload \\');
console.log('  -H "Authorization: Bearer YOUR_TOKEN" \\');
console.log('  -F "file=@test-attendees.csv" \\');
console.log('  -F "eventName=Tech Conference 2024" \\');
console.log('  -F "eventDate=2024-06-15" \\');
console.log('  -F "eventLocation=Convention Center"');

console.log('');
console.log('🔧 To debug further:');
console.log('1. Check server logs for detailed error messages');
console.log('2. Test with a simpler CSV file');
console.log('3. Check if all dependencies are installed correctly'); 