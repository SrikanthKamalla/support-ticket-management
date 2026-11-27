const express = require('express');
const router = express.Router();
const { createTicket, getMyTickets, getTicket, updateTicket, deleteTicket } = require('../controllers/ticketController');
const { addComment, getComments, deleteComment } = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const { validateTicket, validateTicketUpdate, validateComment, validatePagination } = require('../middleware/validate');

// Ticket routes
router.route('/')
  .post(protect, validateTicket, createTicket)
  .get(protect, validatePagination, getMyTickets);

router.route('/:id')
  .get(protect, getTicket)
  .put(protect, validateTicketUpdate, updateTicket)
  .delete(protect, deleteTicket);

// Comment routes (nested under tickets)
router.route('/:ticketId/comments')
  .post(protect, validateComment, addComment)
  .get(protect, getComments);

router.delete('/:ticketId/comments/:commentId', protect, deleteComment);

module.exports = router;
