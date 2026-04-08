const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/orderController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// Stripe webhook (raw body – registered before express.json in index.js)
router.post('/webhook', express.raw({ type: 'application/json' }), ctrl.stripeWebhook);

// Authenticated
router.post('/checkout',           authenticate, ctrl.createCheckoutSession);
router.get('/my',                  authenticate, ctrl.getMyOrders);
router.get('/:id',                 authenticate, ctrl.getOrder);

// Admin
router.get('/admin/all',           authenticate, requireAdmin, ctrl.adminGetOrders);
router.get('/admin/stats',         authenticate, requireAdmin, ctrl.adminStats);
router.put('/admin/:id/status',    authenticate, requireAdmin, ctrl.adminUpdateOrder);

module.exports = router;
