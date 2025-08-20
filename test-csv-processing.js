const csv = require('csv-parser');
const fs = require('fs');

console.log('🔍 Testing CSV Processing');
console.log('=========================');
console.log('');

// Test CSV parsing
const results = [];
const headers = [];

fs.createReadStream('simple-csv.csv')
  .pipe(csv())
  .on('headers', (headerList) => {
    console.log('Headers found:', headerList);
    headers.push(...headerList);
  })
  .on('data', (data) => {
    console.log('Row data:', data);
    results.push(data);
  })
  .on('end', () => {
    console.log('');
    console.log('✅ CSV processing completed');
    console.log('Total rows:', results.length);
    console.log('Headers:', headers);
    console.log('Results:', results);
  })
  .on('error', (error) => {
    console.error('❌ CSV processing error:', error);
  }); 