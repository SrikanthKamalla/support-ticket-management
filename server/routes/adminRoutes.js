const express = require('express');
const router = express.Router();
const { getAllTickets, getTicketDetail, updateTicket, getDashboard, getActivityLogs } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const { validateAdminTicketUpdate, validatePagination } = require('../middleware/validate');

// All admin routes require authentication + admin role
router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/activity', validatePagination, getActivityLogs);

router.route('/tickets')
  .get(validatePagination, getAllTickets);

router.route('/tickets/:id')
  .get(getTicketDetail)
  .put(validateAdminTicketUpdate, updateTicket);

module.exports = router;
