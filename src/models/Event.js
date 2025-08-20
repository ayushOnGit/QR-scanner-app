const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true
  },
  eventName: {
    type: String,
    required: [true, 'Event name is required'],
    trim: true
  },
  eventDate: {
    type: Date,
    required: [true, 'Event date is required']
  },
  eventLocation: {
    type: String,
    required: [true, 'Event location is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled'],
    default: 'active'
  },
  createdBy: {
    type: String,
    required: true,
    default: 'system'
  },
  totalTickets: {
    type: Number,
    default: 0
  },
  ticketsSent: {
    type: Number,
    default: 0
  },
  ticketsGenerated: {
    type: Number,
    default: 0
  },
  lastUploadDate: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Indexes for better query performance
eventSchema.index({ eventId: 1 });
eventSchema.index({ eventName: 1 });
eventSchema.index({ eventDate: 1 });
eventSchema.index({ status: 1 });
eventSchema.index({ createdAt: -1 });

// Virtual for event display
eventSchema.virtual('displayInfo').get(function() {
  return {
    eventId: this.eventId,
    eventName: this.eventName,
    eventDate: this.eventDate,
    eventLocation: this.eventLocation,
    status: this.status,
    totalTickets: this.totalTickets,
    ticketsSent: this.ticketsSent,
    ticketsGenerated: this.ticketsGenerated,
    lastUploadDate: this.lastUploadDate
  };
});

// Method to update ticket statistics
eventSchema.methods.updateTicketStats = function() {
  return mongoose.model('Ticket').aggregate([
    { $match: { 'eventDetails.eventName': this.eventName } },
    {
      $group: {
        _id: null,
        totalTickets: { $sum: 1 },
        ticketsSent: { $sum: { $cond: [{ $eq: ['$status', 'sent'] }, 1, 0] } },
        ticketsGenerated: { $sum: { $cond: [{ $in: ['$status', ['generated', 'sent']] }, 1, 0] } }
      }
    }
  ]).then(stats => {
    if (stats.length > 0) {
      this.totalTickets = stats[0].totalTickets;
      this.ticketsSent = stats[0].ticketsSent;
      this.ticketsGenerated = stats[0].ticketsGenerated;
    }
    return this.save();
  });
};

// Static method to generate event ID
eventSchema.statics.generateEventId = function() {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `EV${timestamp}${random}`;
};

// Static method to get active events
eventSchema.statics.getActiveEvents = function() {
  return this.find({ status: 'active' }).sort({ eventDate: 1 });
};

// Static method to get events by status
eventSchema.statics.getByStatus = function(status) {
  return this.find({ status }).sort({ eventDate: 1 });
};

// Ensure virtual fields are serialized
eventSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    return ret;
  }
});

module.exports = mongoose.model('Event', eventSchema); 