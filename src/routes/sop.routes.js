const express = require('express');
const { getAllSOPs, getSOPById, createSOP, updateSOP, deleteSOP } = require('../controllers/sop.controller');
const auth = require('../middleware/auth');
const checkRole = require('../middleware/roles');

const router = express.Router();

// Apply auth middleware to all routes
router.use(auth);

// @route   GET /api/sops
// @desc    Get all SOPs based on role
// @access   Authenticated users
router.get('/', getAllSOPs);

// @route   GET /api/sops/:id
// @desc    Get single SOP
// @access   Authenticated users with visibility check
router.get('/:id', getSOPById);

// @route   POST /api/sops
// @desc    Create SOP
// @access   Admin only
router.post('/', checkRole('admin'), createSOP);

// @route   PATCH /api/sops/:id
// @desc    Update SOP
// @access   Admin only
router.patch('/:id', checkRole('admin'), updateSOP);

// @route   DELETE /api/sops/:id
// @desc    Delete SOP
// @access   Admin only
router.delete('/:id', checkRole('admin'), deleteSOP);

module.exports = router;
