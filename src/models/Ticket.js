const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    trim: true
  },
  phoneNumber: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  ticketCategory: {
    type: String,
    required: false,
    trim: true,
    default: 'General'
  },
  quantity: {
    type: Number,
    required: false,
    min: 1,
    default: 1
  },
  qrCode: {
    data: {
      type: String,
      required: false
    },
    imageUrl: {
      type: String,
      default: null
    }
  },
  status: {
    type: String,
    enum: ['pending', 'generated', 'sent', 'failed'],
    default: 'pending'
  },
  emailSent: {
    type: Boolean,
    default: false
  },
  emailSentAt: {
    type: Date,
    default: null
  },
  emailError: {
    type: String,
    default: null
  },
  // Check-in fields
  checkedIn: {
    type: Boolean,
    default: false
  },
  checkedInAt: {
    type: Date,
    default: null
  },
  checkedInBy: {
    type: String,
    default: null
  },
  eventDetails: {
    eventName: {
      type: String,
      default: 'General Event'
    },
    eventDate: {
      type: Date,
      default: null
    },
    eventLocation: {
      type: String,
      default: null
    }
  },
  batchId: {
    type: String,
    required: true,
    index: true
  },
  uploadedBy: {
    type: String,
    required: true,
    default: 'system'
  },
  // Payment details for webhook integration
  paymentDetails: {
    paymentId: {
      type: String,
      default: null
    },
    amount: {
      type: Number,
      default: null
    },
    currency: {
      type: String,
      default: 'USD'
    },
    paymentMethod: {
      type: String,
      default: null
    },
    transactionId: {
      type: String,
      default: null
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'successful', 'failed', 'cancelled'],
      default: null
    },
    confirmedAt: {
      type: Date,
      default: null
    },
    webhookReceivedAt: {
      type: Date,
      default: null
    }
  }
}, {
  timestamps: true
});

// Indexes for better query performance
ticketSchema.index({ email: 1 }); // For duplicate detection
ticketSchema.index({ batchId: 1 }); // For batch operations
ticketSchema.index({ status: 1 }); // For status filtering
ticketSchema.index({ createdAt: -1 }); // For sorting

// Virtual for ticket display
ticketSchema.virtual('displayInfo').get(function() {
  return {
    bookingId: this.bookingId,
    name: this.name,
    email: this.email,
    phoneNumber: this.phoneNumber,
    ticketCategory: this.ticketCategory,
    quantity: this.quantity,
    status: this.status,
    checkedIn: this.checkedIn,
    checkedInAt: this.checkedInAt,
    eventName: this.eventDetails.eventName,
    eventDate: this.eventDetails.eventDate,
    eventLocation: this.eventDetails.eventLocation
  };
});

// Method to mark as generated
ticketSchema.methods.markAsGenerated = function() {
  this.status = 'generated';
  return this.save();
};

// Method to mark as sent
ticketSchema.methods.markAsSent = function() {
  this.status = 'sent';
  this.emailSent = true;
  this.emailSentAt = new Date();
  return this.save();
};

// Method to mark as failed
ticketSchema.methods.markAsFailed = function(error) {
  this.status = 'failed';
  this.emailError = error;
  return this.save();
};

// Static method to generate booking ID
ticketSchema.statics.generateBookingId = function() {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `BK${timestamp}${random}`;
};

// Static method to get tickets by batch
ticketSchema.statics.getByBatch = function(batchId) {
  return this.find({ batchId }).sort({ createdAt: -1 });
};

// Static method to get tickets by status
ticketSchema.statics.getByStatus = function(status) {
  return this.find({ status }).sort({ createdAt: -1 });
};

// Static method to get pending tickets
ticketSchema.statics.getPendingTickets = function() {
  return this.find({ status: 'pending' }).sort({ createdAt: -1 });
};

// Static method to get failed tickets
ticketSchema.statics.getFailedTickets = function() {
  return this.find({ status: 'failed' }).sort({ createdAt: -1 });
};

// Ensure virtual fields are serialized
ticketSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    return ret;
  }
});

module.exports = mongoose.model('Ticket', ticketSchema); 