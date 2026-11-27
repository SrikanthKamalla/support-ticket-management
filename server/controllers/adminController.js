const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const ApiResponse = require('../utils/apiResponse');
const { appEvents, EVENT_TYPES } = require('../events/eventEmitter');

const ALLOWED_SORT_FIELDS = ['createdAt', 'updatedAt', 'priority', 'status', 'title'];
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get all tickets (Admin)
// @route   GET /api/admin/tickets
// @access  Private (Admin)
const getAllTickets = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};

    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.userId) filter.user = req.query.userId;

    // Search
    if (req.query.search) {
      const safeSearch = escapeRegex(req.query.search.trim());
      filter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    // Sort
    let sort = { createdAt: -1 };
    if (req.query.sortBy && ALLOWED_SORT_FIELDS.includes(req.query.sortBy)) {
      const order = req.query.order === 'asc' ? 1 : -1;
      sort = { [req.query.sortBy]: order };
    }

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email')
        .populate('assignedTo', 'name email'),
      Ticket.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, tickets, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single ticket detail (Admin)
// @route   GET /api/admin/tickets/:id
// @access  Private (Admin)
const getTicketDetail = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('user', 'name email')
      .populate('assignedTo', 'name email');

    if (!ticket) {
      return ApiResponse.notFound(res, 'Ticket not found');
    }

    const comments = await Comment.find({ ticket: ticket._id })
      .populate('user', 'name email role')
      .sort({ createdAt: 1 });

    return ApiResponse.success(res, { ticket, comments });
  } catch (error) {
    next(error);
  }
};

// @desc    Update ticket status/priority (Admin)
// @route   PUT /api/admin/tickets/:id
// @access  Private (Admin)
const updateTicket = async (req, res, next) => {
  try {
    let ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return ApiResponse.notFound(res, 'Ticket not found');
    }

    const { status, priority, assignedTo } = req.body;
    const oldStatus = ticket.status;
    const oldPriority = ticket.priority;

    // Update fields
    if (status) ticket.status = status;
    if (priority) ticket.priority = priority;
    if (assignedTo !== undefined) ticket.assignedTo = assignedTo;

    await ticket.save();

    // Populate for response
    ticket = await Ticket.findById(ticket._id)
      .populate('user', 'name email')
      .populate('assignedTo', 'name email');

    // Emit events
    if (status && status !== oldStatus) {
      appEvents.emit(EVENT_TYPES.STATUS_CHANGED, {
        ticket, user: req.user, oldStatus, newStatus: status,
      });
    }

    if (priority && priority !== oldPriority) {
      appEvents.emit(EVENT_TYPES.PRIORITY_CHANGED, {
        ticket, user: req.user, oldPriority, newPriority: priority,
      });
    }

    if (assignedTo) {
      appEvents.emit(EVENT_TYPES.TICKET_ASSIGNED, {
        ticket, user: req.user, assignedTo,
      });
    }

    return ApiResponse.success(res, ticket, 'Ticket updated successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard statistics (Admin)
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getDashboard = async (req, res, next) => {
  try {
    const [
      totalTickets,
      openTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      urgentTickets,
      highPriorityTickets,
      totalUsers,
      recentTickets,
      ticketsByCategory,
    ] = await Promise.all([
      Ticket.countDocuments(),
      Ticket.countDocuments({ status: 'open' }),
      Ticket.countDocuments({ status: 'in-progress' }),
      Ticket.countDocuments({ status: 'resolved' }),
      Ticket.countDocuments({ status: 'closed' }),
      Ticket.countDocuments({ priority: 'urgent' }),
      Ticket.countDocuments({ priority: 'high' }),
      User.countDocuments({ role: 'user' }),
      Ticket.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name email'),
      Ticket.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return ApiResponse.success(res, {
      stats: {
        totalTickets,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        closedTickets,
        urgentTickets,
        highPriorityTickets,
        totalUsers,
      },
      recentTickets,
      ticketsByCategory,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get activity logs (Admin)
// @route   GET /api/admin/activity
// @access  Private (Admin)
const getActivityLogs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.eventType) filter.eventType = req.query.eventType;
    if (req.query.ticketId) filter.ticket = req.query.ticketId;

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email')
        .populate('ticket', 'title'),
      ActivityLog.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, logs, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllTickets, getTicketDetail, updateTicket, getDashboard, getActivityLogs };
