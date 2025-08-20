const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Mock email storage (replace with database in production)
const emails = [];

// Middleware to authenticate user
const authenticateUser = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Get all emails for user (inbox)
router.get('/inbox', authenticateUser, (req, res) => {
  try {
    const userEmails = emails.filter(email => 
      email.to === req.user.email && !email.deletedBy.includes(req.user.userId)
    );

    // Sort by date (newest first)
    userEmails.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      emails: userEmails.map(email => ({
        id: email.id,
        from: email.from,
        to: email.to,
        subject: email.subject,
        preview: email.content.substring(0, 100),
        isRead: email.readBy.includes(req.user.userId),
        createdAt: email.createdAt
      }))
    });
  } catch (error) {
    console.error('Get inbox error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get sent emails
router.get('/sent', authenticateUser, (req, res) => {
  try {
    const sentEmails = emails.filter(email => 
      email.from === req.user.email && !email.deletedBy.includes(req.user.userId)
    );

    // Sort by date (newest first)
    sentEmails.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      emails: sentEmails.map(email => ({
        id: email.id,
        from: email.from,
        to: email.to,
        subject: email.subject,
        preview: email.content.substring(0, 100),
        createdAt: email.createdAt
      }))
    });
  } catch (error) {
    console.error('Get sent emails error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get specific email
router.get('/:id', authenticateUser, (req, res) => {
  try {
    const email = emails.find(e => e.id === req.params.id);
    
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    // Check if user has access to this email
    if (email.to !== req.user.email && email.from !== req.user.email) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Mark as read if recipient
    if (email.to === req.user.email && !email.readBy.includes(req.user.userId)) {
      email.readBy.push(req.user.userId);
    }

    res.json({
      email: {
        id: email.id,
        from: email.from,
        to: email.to,
        subject: email.subject,
        content: email.content,
        isRead: email.readBy.includes(req.user.userId),
        createdAt: email.createdAt
      }
    });
  } catch (error) {
    console.error('Get email error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send email
router.post('/send', [
  authenticateUser,
  body('to').isEmail().normalizeEmail(),
  body('subject').trim().isLength({ min: 1, max: 200 }),
  body('content').trim().isLength({ min: 1 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { to, subject, content } = req.body;

    // Create email object
    const email = {
      id: Date.now().toString(),
      from: req.user.email,
      to,
      subject,
      content,
      readBy: [],
      deletedBy: [],
      createdAt: new Date()
    };

    emails.push(email);

    res.status(201).json({
      message: 'Email sent successfully',
      email: {
        id: email.id,
        from: email.from,
        to: email.to,
        subject: email.subject,
        createdAt: email.createdAt
      }
    });
  } catch (error) {
    console.error('Send email error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark email as read/unread
router.patch('/:id/read', authenticateUser, (req, res) => {
  try {
    const email = emails.find(e => e.id === req.params.id);
    
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    // Check if user has access to this email
    if (email.to !== req.user.email && email.from !== req.user.email) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { isRead } = req.body;
    const userId = req.user.userId;

    if (isRead) {
      if (!email.readBy.includes(userId)) {
        email.readBy.push(userId);
      }
    } else {
      email.readBy = email.readBy.filter(id => id !== userId);
    }

    res.json({
      message: `Email marked as ${isRead ? 'read' : 'unread'}`,
      isRead
    });
  } catch (error) {
    console.error('Mark email read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete email
router.delete('/:id', authenticateUser, (req, res) => {
  try {
    const email = emails.find(e => e.id === req.params.id);
    
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    // Check if user has access to this email
    if (email.to !== req.user.email && email.from !== req.user.email) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const userId = req.user.userId;
    
    if (!email.deletedBy.includes(userId)) {
      email.deletedBy.push(userId);
    }

    res.json({ message: 'Email deleted successfully' });
  } catch (error) {
    console.error('Delete email error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search emails
router.get('/search/:query', authenticateUser, (req, res) => {
  try {
    const query = req.params.query.toLowerCase();
    
    const userEmails = emails.filter(email => 
      (email.to === req.user.email || email.from === req.user.email) &&
      !email.deletedBy.includes(req.user.userId) &&
      (email.subject.toLowerCase().includes(query) ||
       email.content.toLowerCase().includes(query) ||
       email.from.toLowerCase().includes(query) ||
       email.to.toLowerCase().includes(query))
    );

    // Sort by date (newest first)
    userEmails.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      emails: userEmails.map(email => ({
        id: email.id,
        from: email.from,
        to: email.to,
        subject: email.subject,
        preview: email.content.substring(0, 100),
        isRead: email.readBy.includes(req.user.userId),
        createdAt: email.createdAt
      }))
    });
  } catch (error) {
    console.error('Search emails error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router; 