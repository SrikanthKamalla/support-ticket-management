const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      required: true,
      enum: [
        'TICKET_CREATED',
        'TICKET_UPDATED',
        'TICKET_DELETED',
        'STATUS_CHANGED',
        'PRIORITY_CHANGED',
        'COMMENT_ADDED',
        'TICKET_RESOLVED',
        'TICKET_ASSIGNED',
        'USER_REGISTERED',
      ],
    },
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    message: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

activityLogSchema.index({ ticket: 1, createdAt: -1 });
activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ eventType: 1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
