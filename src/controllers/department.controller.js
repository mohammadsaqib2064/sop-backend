const Department = require('../models/Department');

// Get all departments - All roles
const getAllDepartments = async (req, res) => {
  try {
    const departments = await Department.find({}).sort({ name: 1 });
    
    res.json({
      success: true,
      data: departments
    });
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching departments'
    });
  }
};

// Create department - Admin only
const createDepartment = async (req, res) => {
  try {
    const { name, icon } = req.body;

    // Check if department already exists
    const existingDept = await Department.findOne({ name });
    if (existingDept) {
      return res.status(400).json({
        success: false,
        message: 'Department already exists'
      });
    }

    const department = await Department.create({
      name: name.trim(),
      icon: icon.trim()
    });

    res.status(201).json({
      success: true,
      message: 'Department created successfully',
      data: department
    });
  } catch (error) {
    console.error('Create department error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating department'
    });
  }
};

module.exports = {
  getAllDepartments,
  createDepartment
};
