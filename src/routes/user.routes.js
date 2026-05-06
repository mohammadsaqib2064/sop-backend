const express = require('express');
const { getAllUsers, approveUser, changeUserRole, deleteUser } = require('../controllers/user.controller');
const auth = require('../middleware/auth');
const checkRole = require('../middleware/roles');

const router = express.Router();

// Apply auth middleware to all routes
router.use(auth);

// @route   GET /api/users
// @desc    Get all users
// @access   Admin only
router.get('/', checkRole('admin'), getAllUsers);

// @route   PATCH /api/users/:id/approve
// @desc    Approve a user
// @access   Admin only
router.patch('/:id/approve', checkRole('admin'), approveUser);

// @route   PATCH /api/users/:id/role
// @desc    Change user role
// @access   Admin only
router.patch('/:id/role', checkRole('admin'), changeUserRole);

// @route   DELETE /api/users/:id
// @desc    Delete user
// @access   Admin only
router.delete('/:id', checkRole('admin'), deleteUser);

module.exports = router;
