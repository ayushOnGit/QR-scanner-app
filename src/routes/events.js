const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');

// GET all events
router.get('/', async (req, res) => {
  try {
    const events = await Event.find().sort({ createdAt: -1 });
    res.json(events);
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// GET event by ID
router.get('/:eventId', async (req, res) => {
  try {
    const event = await Event.findOne({ eventId: req.params.eventId });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json(event);
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({ error: 'Failed to fetch event' });
  }
});

// POST create new event
router.post('/', async (req, res) => {
  try {
    const { eventName, eventDate, eventLocation, description } = req.body;
    
    if (!eventName || !eventDate || !eventLocation) {
      return res.status(400).json({ error: 'Event name, date, and location are required' });
    }

    const eventId = Event.generateEventId();
    const event = new Event({
      eventId,
      eventName,
      eventDate: new Date(eventDate),
      eventLocation,
      description: description || '',
      createdBy: 'system'
    });

    await event.save();
    res.status(201).json(event);
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

// PUT update event
router.put('/:eventId', async (req, res) => {
  try {
    const { eventName, eventDate, eventLocation, description, status } = req.body;
    
    const event = await Event.findOne({ eventId: req.params.eventId });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (eventName) event.eventName = eventName;
    if (eventDate) event.eventDate = new Date(eventDate);
    if (eventLocation) event.eventLocation = eventLocation;
    if (description !== undefined) event.description = description;
    if (status) event.status = status;

    await event.save();
    res.json(event);
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ error: 'Failed to update event' });
  }
});

// DELETE event
router.delete('/:eventId', async (req, res) => {
  try {
    const event = await Event.findOne({ eventId: req.params.eventId });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Check if event has tickets
    const ticketCount = await Ticket.countDocuments({ 'eventDetails.eventName': event.eventName });
    if (ticketCount > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete event with existing tickets. Please delete tickets first.' 
      });
    }

    await Event.deleteOne({ eventId: req.params.eventId });
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

// GET tickets for specific event
router.get('/:eventId/tickets', async (req, res) => {
  try {
    const event = await Event.findOne({ eventId: req.params.eventId });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const tickets = await Ticket.find({ 'eventDetails.eventName': event.eventName })
      .sort({ createdAt: -1 });

    res.json({
      event: event,
      tickets: tickets,
      count: tickets.length
    });
  } catch (error) {
    console.error('Get event tickets error:', error);
    res.status(500).json({ error: 'Failed to fetch event tickets' });
  }
});

// GET event statistics
router.get('/:eventId/stats', async (req, res) => {
  try {
    const event = await Event.findOne({ eventId: req.params.eventId });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Update event stats
    await event.updateTicketStats();

    const stats = await Ticket.aggregate([
      { $match: { 'eventDetails.eventName': event.eventName } },
      {
        $group: {
          _id: null,
          totalTickets: { $sum: 1 },
          ticketsSent: { $sum: { $cond: [{ $eq: ['$status', 'sent'] }, 1, 0] } },
          ticketsGenerated: { $sum: { $cond: [{ $in: ['$status', ['generated', 'sent']] }, 1, 0] } },
          ticketsPending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
          ticketsFailed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } }
        }
      }
    ]);

    const eventStats = stats.length > 0 ? stats[0] : {
      totalTickets: 0,
      ticketsSent: 0,
      ticketsGenerated: 0,
      ticketsPending: 0,
      ticketsFailed: 0
    };

    res.json({
      event: event,
      stats: eventStats
    });
  } catch (error) {
    console.error('Get event stats error:', error);
    res.status(500).json({ error: 'Failed to fetch event statistics' });
  }
});

module.exports = router; 