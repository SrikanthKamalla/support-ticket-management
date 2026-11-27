const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const ApiResponse = require('../utils/apiResponse');
const { appEvents, EVENT_TYPES } = require('../events/eventEmitter');

// @desc    Create a ticket
// @route   POST /api/tickets
// @access  Private (User)
const createTicket = async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body;

    const ticket = await Ticket.create({
      title,
      description,
      category,
      priority,
      user: req.user._id,
    });

    // Emit event
    appEvents.emit(EVENT_TYPES.TICKET_CREATED, { ticket, user: req.user });

    return ApiResponse.created(res, ticket, 'Ticket created successfully');
  } catch (error) {
    next(error);
  }
};

const ALLOWED_SORT_FIELDS = ['createdAt', 'updatedAt', 'priority', 'status', 'title'];
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get all tickets for current user
// @route   GET /api/tickets
// @access  Private (User)
const getMyTickets = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = { user: req.user._id };

    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.category) filter.category = req.query.category;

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
      Ticket.find(filter).sort(sort).skip(skip).limit(limit).populate('user', 'name email'),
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

// @desc    Get single ticket
// @route   GET /api/tickets/:id
// @access  Private (Owner)
const getTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('user', 'name email')
      .populate('assignedTo', 'name email');

    if (!ticket) {
      return ApiResponse.notFound(res, 'Ticket not found');
    }

    // Check ownership
    if (ticket.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return ApiResponse.forbidden(res, 'Not authorized to view this ticket');
    }

    // Get comments
    const comments = await Comment.find({ ticket: ticket._id })
      .populate('user', 'name email role')
      .sort({ createdAt: 1 });

    return ApiResponse.success(res, { ticket, comments });
  } catch (error) {
    next(error);
  }
};

// @desc    Update ticket
// @route   PUT /api/tickets/:id
// @access  Private (Owner)
const updateTicket = async (req, res, next) => {
  try {
    let ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return ApiResponse.notFound(res, 'Ticket not found');
    }

    // Check ownership
    if (ticket.user.toString() !== req.user._id.toString()) {
      return ApiResponse.forbidden(res, 'Not authorized to update this ticket');
    }

    // Only allow editing if ticket is open or in-progress
    if (['resolved', 'closed'].includes(ticket.status)) {
      return ApiResponse.error(res, 'Cannot edit a resolved or closed ticket', 400);
    }

    const { title, description, category, priority } = req.body;
    const changes = {};

    if (title && title !== ticket.title) changes.title = { from: ticket.title, to: title };
    if (description && description !== ticket.description) changes.description = 'updated';
    if (category && category !== ticket.category) changes.category = { from: ticket.category, to: category };
    if (priority && priority !== ticket.priority) changes.priority = { from: ticket.priority, to: priority };

    ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { title, description, category, priority },
      { new: true, runValidators: true }
    );

    // Emit event
    appEvents.emit(EVENT_TYPES.TICKET_UPDATED, { ticket, user: req.user, changes });

    return ApiResponse.success(res, ticket, 'Ticket updated successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Delete ticket
// @route   DELETE /api/tickets/:id
// @access  Private (Owner)
const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return ApiResponse.notFound(res, 'Ticket not found');
    }

    // Check ownership
    if (ticket.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return ApiResponse.forbidden(res, 'Not authorized to delete this ticket');
    }

    const title = ticket.title;
    const ticketId = ticket._id;

    // Delete associated comments
    await Comment.deleteMany({ ticket: ticketId });

    // Delete ticket
    await Ticket.findByIdAndDelete(ticketId);

    // Emit event
    appEvents.emit(EVENT_TYPES.TICKET_DELETED, { ticketId, title, user: req.user });

    return ApiResponse.success(res, null, 'Ticket deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { createTicket, getMyTickets, getTicket, updateTicket, deleteTicket };
