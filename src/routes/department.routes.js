const express = require('express');
const { getAllDepartments, createDepartment } = require('../controllers/department.controller');
const auth = require('../middleware/auth');
const checkRole = require('../middleware/roles');

const router = express.Router();

// @route   GET /api/departments
// @desc    Get all departments
// @access   All roles
router.get('/', getAllDepartments);

// @route   POST /api/departments
// @desc    Create department
// @access   Admin only
router.post('/', auth, checkRole('admin'), createDepartment);

module.exports = router;
