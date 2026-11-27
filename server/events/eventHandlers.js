const { appEvents, EVENT_TYPES } = require('./eventEmitter');
const ActivityLog = require('../models/ActivityLog');

const registerEventHandlers = () => {
  // Ticket Created
  appEvents.on(EVENT_TYPES.TICKET_CREATED, async ({ ticket, user }) => {
    try {
      await ActivityLog.create({
        eventType: EVENT_TYPES.TICKET_CREATED,
        ticket: ticket._id,
        user: user._id,
        message: `New ticket created: "${ticket.title}"`,
        details: { title: ticket.title, category: ticket.category, priority: ticket.priority },
      });
      console.log(`[EVENT] Ticket created: ${ticket.title}`);
    } catch (error) {
      console.error('[EVENT ERROR] TICKET_CREATED:', error.message);
    }
  });

  // Ticket Updated
  appEvents.on(EVENT_TYPES.TICKET_UPDATED, async ({ ticket, user, changes }) => {
    try {
      await ActivityLog.create({
        eventType: EVENT_TYPES.TICKET_UPDATED,
        ticket: ticket._id,
        user: user._id,
        message: `Ticket updated: "${ticket.title}"`,
        details: { changes },
      });
      console.log(`[EVENT] Ticket updated: ${ticket.title}`);
    } catch (error) {
      console.error('[EVENT ERROR] TICKET_UPDATED:', error.message);
    }
  });

  // Ticket Deleted
  appEvents.on(EVENT_TYPES.TICKET_DELETED, async ({ ticketId, title, user }) => {
    try {
      await ActivityLog.create({
        eventType: EVENT_TYPES.TICKET_DELETED,
        ticket: ticketId,
        user: user._id,
        message: `Ticket deleted: "${title}"`,
        details: { title },
      });
      console.log(`[EVENT] Ticket deleted: ${title}`);
    } catch (error) {
      console.error('[EVENT ERROR] TICKET_DELETED:', error.message);
    }
  });

  // Status Changed
  appEvents.on(EVENT_TYPES.STATUS_CHANGED, async ({ ticket, user, oldStatus, newStatus }) => {
    try {
      await ActivityLog.create({
        eventType: EVENT_TYPES.STATUS_CHANGED,
        ticket: ticket._id,
        user: user._id,
        message: `Status changed from "${oldStatus}" to "${newStatus}": "${ticket.title}"`,
        details: { oldStatus, newStatus },
      });
      console.log(`[EVENT] Status changed: ${oldStatus} -> ${newStatus}`);

      // If resolved, also emit TICKET_RESOLVED
      if (newStatus === 'resolved') {
        appEvents.emit(EVENT_TYPES.TICKET_RESOLVED, { ticket, user });
      }
    } catch (error) {
      console.error('[EVENT ERROR] STATUS_CHANGED:', error.message);
    }
  });

  // Priority Changed
  appEvents.on(EVENT_TYPES.PRIORITY_CHANGED, async ({ ticket, user, oldPriority, newPriority }) => {
    try {
      await ActivityLog.create({
        eventType: EVENT_TYPES.PRIORITY_CHANGED,
        ticket: ticket._id,
        user: user._id,
        message: `Priority changed from "${oldPriority}" to "${newPriority}": "${ticket.title}"`,
        details: { oldPriority, newPriority },
      });
      console.log(`[EVENT] Priority changed: ${oldPriority} -> ${newPriority}`);
    } catch (error) {
      console.error('[EVENT ERROR] PRIORITY_CHANGED:', error.message);
    }
  });

  // Comment Added
  appEvents.on(EVENT_TYPES.COMMENT_ADDED, async ({ comment, ticket, user }) => {
    try {
      await ActivityLog.create({
        eventType: EVENT_TYPES.COMMENT_ADDED,
        ticket: ticket._id,
        user: user._id,
        message: `Comment added to ticket: "${ticket.title}"`,
        details: { commentId: comment._id, text: comment.text.substring(0, 100) },
      });
      console.log(`[EVENT] Comment added to: ${ticket.title}`);
    } catch (error) {
      console.error('[EVENT ERROR] COMMENT_ADDED:', error.message);
    }
  });

  // Ticket Resolved
  appEvents.on(EVENT_TYPES.TICKET_RESOLVED, async ({ ticket, user }) => {
    try {
      await ActivityLog.create({
        eventType: EVENT_TYPES.TICKET_RESOLVED,
        ticket: ticket._id,
        user: user._id,
        message: `Ticket resolved: "${ticket.title}"`,
        details: { resolvedAt: new Date() },
      });
      console.log(`[EVENT] Ticket resolved: ${ticket.title}`);
    } catch (error) {
      console.error('[EVENT ERROR] TICKET_RESOLVED:', error.message);
    }
  });

  // Ticket Assigned
  appEvents.on(EVENT_TYPES.TICKET_ASSIGNED, async ({ ticket, user, assignedTo }) => {
    try {
      await ActivityLog.create({
        eventType: EVENT_TYPES.TICKET_ASSIGNED,
        ticket: ticket._id,
        user: user._id,
        message: `Ticket assigned: "${ticket.title}"`,
        details: { assignedTo },
      });
      console.log(`[EVENT] Ticket assigned: ${ticket.title}`);
    } catch (error) {
      console.error('[EVENT ERROR] TICKET_ASSIGNED:', error.message);
    }
  });

  // User Registered
  appEvents.on(EVENT_TYPES.USER_REGISTERED, async ({ user }) => {
    try {
      await ActivityLog.create({
        eventType: EVENT_TYPES.USER_REGISTERED,
        user: user._id,
        message: `New user registered: ${user.name} (${user.email})`,
        details: { name: user.name, email: user.email, role: user.role },
      });
      console.log(`[EVENT] User registered: ${user.email}`);
    } catch (error) {
      console.error('[EVENT ERROR] USER_REGISTERED:', error.message);
    }
  });

  console.log('[EVENTS] All event handlers registered successfully');
};

module.exports = registerEventHandlers;
