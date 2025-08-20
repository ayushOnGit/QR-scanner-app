// Jest setup file
require('dotenv').config({ path: '.env.test' });

// Global test utilities
global.testUtils = {
  // Helper to create test user data
  createTestUser: (overrides = {}) => ({
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    ...overrides
  }),

  // Helper to create test email data
  createTestEmail: (overrides = {}) => ({
    to: 'recipient@example.com',
    subject: 'Test Email',
    content: 'This is a test email content',
    ...overrides
  }),

  // Helper to generate JWT token for testing
  generateTestToken: (userId = 'test-user-id', email = 'test@example.com') => {
    const jwt = require('jsonwebtoken');
    return jwt.sign(
      { userId, email },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  }
};

// Suppress console.log during tests unless explicitly needed
if (process.env.NODE_ENV === 'test') {
  console.log = jest.fn();
} 