const Comment = require('../models/Comment');
const Ticket = require('../models/Ticket');
const ApiResponse = require('../utils/apiResponse');
const { appEvents, EVENT_TYPES } = require('../events/eventEmitter');

// @desc    Add comment to ticket
// @route   POST /api/tickets/:ticketId/comments
// @access  Private
const addComment = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.ticketId);

    if (!ticket) {
      return ApiResponse.notFound(res, 'Ticket not found');
    }

    // Users can only comment on their own tickets; admins can comment on any
    if (ticket.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return ApiResponse.forbidden(res, 'Not authorized to comment on this ticket');
    }

    const comment = await Comment.create({
      text: req.body.text,
      ticket: ticket._id,
      user: req.user._id,
    });

    await comment.populate('user', 'name email role');

    // Emit event
    appEvents.emit(EVENT_TYPES.COMMENT_ADDED, { comment, ticket, user: req.user });

    return ApiResponse.created(res, comment, 'Comment added successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get comments for a ticket
// @route   GET /api/tickets/:ticketId/comments
// @access  Private
const getComments = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.ticketId);

    if (!ticket) {
      return ApiResponse.notFound(res, 'Ticket not found');
    }

    // Check access
    if (ticket.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return ApiResponse.forbidden(res, 'Not authorized to view comments on this ticket');
    }

    const comments = await Comment.find({ ticket: req.params.ticketId })
      .populate('user', 'name email role')
      .sort({ createdAt: 1 });

    return ApiResponse.success(res, comments);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete comment
// @route   DELETE /api/tickets/:ticketId/comments/:commentId
// @access  Private (Owner or Admin)
const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.commentId);

    if (!comment) {
      return ApiResponse.notFound(res, 'Comment not found');
    }

    // Check ownership or admin
    if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return ApiResponse.forbidden(res, 'Not authorized to delete this comment');
    }

    await Comment.findByIdAndDelete(req.params.commentId);

    return ApiResponse.success(res, null, 'Comment deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { addComment, getComments, deleteComment };
