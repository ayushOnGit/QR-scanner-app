const mongoose = require('mongoose');

const emailSchema = new mongoose.Schema({
  from: {
    type: String,
    required: [true, 'Sender email is required'],
    lowercase: true,
    trim: true
  },
  to: {
    type: String,
    required: [true, 'Recipient email is required'],
    lowercase: true,
    trim: true
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    maxlength: [200, 'Subject cannot exceed 200 characters']
  },
  content: {
    type: String,
    required: [true, 'Content is required'],
    trim: true
  },
  readBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  deletedBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    deletedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isDraft: {
    type: Boolean,
    default: false
  },
  attachments: [{
    filename: String,
    path: String,
    size: Number,
    mimetype: String
  }],
  labels: [{
    type: String,
    trim: true
  }],
  priority: {
    type: String,
    enum: ['low', 'normal', 'high'],
    default: 'normal'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
emailSchema.index({ from: 1, createdAt: -1 });
emailSchema.index({ to: 1, createdAt: -1 });
emailSchema.index({ subject: 'text', content: 'text' });

// Virtual for email preview
emailSchema.virtual('preview').get(function() {
  return this.content.substring(0, 100) + (this.content.length > 100 ? '...' : '');
});

// Method to mark as read by user
emailSchema.methods.markAsRead = function(userId) {
  const existingRead = this.readBy.find(read => read.userId.toString() === userId.toString());
  if (!existingRead) {
    this.readBy.push({ userId, readAt: new Date() });
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to mark as unread by user
emailSchema.methods.markAsUnread = function(userId) {
  this.readBy = this.readBy.filter(read => read.userId.toString() !== userId.toString());
  return this.save();
};

// Method to delete for user
emailSchema.methods.deleteForUser = function(userId) {
  const existingDelete = this.deletedBy.find(del => del.userId.toString() === userId.toString());
  if (!existingDelete) {
    this.deletedBy.push({ userId, deletedAt: new Date() });
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to check if user has read the email
emailSchema.methods.isReadByUser = function(userId) {
  return this.readBy.some(read => read.userId.toString() === userId.toString());
};

// Method to check if user has deleted the email
emailSchema.methods.isDeletedByUser = function(userId) {
  return this.deletedBy.some(del => del.userId.toString() === userId.toString());
};

// Static method to get inbox for user
emailSchema.statics.getInbox = function(userEmail) {
  return this.find({
    to: userEmail,
    'deletedBy.userId': { $ne: userEmail }
  }).sort({ createdAt: -1 });
};

// Static method to get sent emails for user
emailSchema.statics.getSent = function(userEmail) {
  return this.find({
    from: userEmail,
    'deletedBy.userId': { $ne: userEmail }
  }).sort({ createdAt: -1 });
};

// Static method to search emails
emailSchema.statics.searchEmails = function(userEmail, query) {
  const searchRegex = new RegExp(query, 'i');
  return this.find({
    $or: [
      { from: userEmail },
      { to: userEmail }
    ],
    'deletedBy.userId': { $ne: userEmail },
    $or: [
      { subject: searchRegex },
      { content: searchRegex },
      { from: searchRegex },
      { to: searchRegex }
    ]
  }).sort({ createdAt: -1 });
};

// Ensure virtual fields are serialized
emailSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    // Convert ObjectIds to strings for JSON serialization
    if (ret.readBy) {
      ret.readBy = ret.readBy.map(read => ({
        userId: read.userId.toString(),
        readAt: read.readAt
      }));
    }
    if (ret.deletedBy) {
      ret.deletedBy = ret.deletedBy.map(del => ({
        userId: del.userId.toString(),
        deletedAt: del.deletedAt
      }));
    }
    return ret;
  }
});

module.exports = mongoose.model('Email', emailSchema); 