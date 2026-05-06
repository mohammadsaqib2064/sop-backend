const express = require('express');
const { submitApproval, getSOPApprovals } = require('../controllers/approval.controller');
const auth = require('../middleware/auth');
const checkRole = require('../middleware/roles');

const router = express.Router();

// Apply auth middleware to all routes
router.use(auth);

// @route   POST /api/approvals/:sopId
// @desc    Submit approval for SOP
// @access   GM, Boss1, Boss2 only
router.post('/:sopId', checkRole('gm', 'boss1', 'boss2'), submitApproval);

// @route   GET /api/approvals/:sopId
// @desc    Get approvals for a SOP
// @access   Authenticated users
router.get('/:sopId', getSOPApprovals);

module.exports = router;
