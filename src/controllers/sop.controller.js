const mongoose = require('mongoose');
const SOP = require('../models/SOP');
const Department = require('../models/Department');
const Approval = require('../models/Approval');

// Get all SOPs based on role
const getAllSOPs = async (req, res) => {
  try {
    console.log('GetAllSOPs - req.user:', req.user);
    
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    const { role, department } = req.user;
    console.log('GetAllSOPs - role:', role, 'department:', department);
    
    let query = {};

    // Filter based on role
    if (['admin', 'gm', 'boss1', 'boss2'].includes(role)) {
      // Management can see all SOPs
      if (department) {
        // Find department by name first to get ObjectId
        const userDept = await Department.findOne({ name: department });
        if (userDept) {
          query.departmentId = userDept._id;
        }
      }
    } else if (role === 'worker') {
      // Employees can only see active SOPs from their department
      const userDept = await Department.findOne({ name: department });
      if (userDept) {
        query = {
          status: 'active',
          departmentId: userDept._id
        };
      } else {
        // If no department found, return empty result
        return res.json({
          success: true,
          data: []
        });
      }
    } else {
      // If role is not recognized, return empty result
      return res.json({
        success: true,
        data: []
      });
    }

    // Apply status filters if provided
    if (req.query.status) {
      if (['admin', 'gm', 'boss1', 'boss2'].includes(role)) {
        query.status = req.query.status;
      } else {
        // Employees can only filter by active status
        query.status = 'active';
      }
    }

    // Apply department filter if provided
    if (req.query.department) {
      // Check if it's a valid ObjectId
      if (mongoose.Types.ObjectId.isValid(req.query.department)) {
        query.departmentId = new mongoose.Types.ObjectId(req.query.department);
      } else {
        // Find department by name
        const dept = await Department.findOne({ name: req.query.department });
        if (dept) {
          query.departmentId = dept._id;
        }
      }
    }

    console.log('GetAllSOPs - Final query:', query);

    const sops = await SOP.find(query)
      .populate('departmentId', 'name icon')
      .populate('createdBy', 'name')
      .sort({ sopNumber: 1 });

    console.log('GetAllSOPs - Found sops:', sops.length);

    res.json({
      success: true,
      data: sops
    });
  } catch (error) {
    console.error('Get SOPs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching SOPs',
      error: error.message
    });
  }
};

// Get single SOP
const getSOPById = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, department } = req.user;

    const sop = await SOP.findById(id)
      .populate('departmentId', 'name icon')
      .populate('createdBy', 'name');

    if (!sop) {
      return res.status(404).json({
        success: false,
        message: 'SOP not found'
      });
    }

    // Check visibility based on role
    if (['admin', 'gm', 'boss1', 'boss2'].includes(role)) {
      // Management can see all SOPs
      return res.json({
        success: true,
        data: sop
      });
    } else if (role === 'worker') {
      // Employees can only see active SOPs from their department
      const userDept = await Department.findOne({ name: department });
      if (sop.status !== 'active' || sop.departmentId._id.toString() !== userDept?._id?.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You cannot view this SOP.'
        });
      }

      return res.json({
        success: true,
        data: sop
      });
    } else {
      // If role is not recognized
      return res.status(403).json({
        success: false,
        message: 'Access denied. Invalid role.'
      });
    }
  } catch (error) {
    console.error('Get SOP error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching SOP'
    });
  }
};

// Create SOP - Admin only
const createSOP = async (req, res) => {
  try {
    const { title, description, departmentId, steps } = req.body;

    // Validate department exists
    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department'
      });
    }

    const sop = await SOP.create({
      title: title.trim(),
      description: description.trim(),
      departmentId,
      steps: steps || [],
      createdBy: req.user._id,
      status: 'pending' // Auto set to pending
    });

    const populatedSOP = await SOP.findById(sop._id)
      .populate('departmentId', 'name icon')
      .populate('createdBy', 'name');

    res.status(201).json({
      success: true,
      message: 'SOP created successfully and sent for approval',
      data: populatedSOP
    });
  } catch (error) {
    console.error('Create SOP error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating SOP'
    });
  }
};

// Update SOP - Admin only
const updateSOP = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, departmentId, steps, status } = req.body;

    const sop = await SOP.findById(id);
    if (!sop) {
      return res.status(404).json({
        success: false,
        message: 'SOP not found'
      });
    }

    // Validate department if provided
    if (departmentId) {
      const department = await Department.findById(departmentId);
      if (!department) {
        return res.status(400).json({
          success: false,
          message: 'Invalid department'
        });
      }
    }

    const previousStatus = sop.status;
    const hasContentUpdates =
      title !== undefined ||
      description !== undefined ||
      departmentId !== undefined ||
      steps !== undefined;

    // Update fields
    if (title !== undefined) sop.title = String(title).trim();
    if (description !== undefined) sop.description = String(description).trim();
    if (departmentId !== undefined) sop.departmentId = departmentId;
    if (steps !== undefined) sop.steps = steps;

    // Business rule:
    // - Any admin content edit (pending/active/rejected) resets approval cycle.
    // - SOP remains or becomes pending and all existing approvals are cleared,
    //   so GM/Boss1/Boss2 can vote again from scratch.
    if (hasContentUpdates) {
      sop.status = 'pending';
      await Approval.deleteMany({ sopId: id });
    } else if (status) {
      // Allow explicit status update only when no content edit is happening.
      sop.status = status;
    }

    await sop.save();

    const updatedSOP = await SOP.findById(sop._id)
      .populate('departmentId', 'name icon')
      .populate('createdBy', 'name');

    res.json({
      success: true,
      message: 'SOP updated successfully',
      data: updatedSOP
    });
  } catch (error) {
    console.error('Update SOP error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating SOP'
    });
  }
};

// Delete SOP - Admin only
const deleteSOP = async (req, res) => {
  try {
    const { id } = req.params;

    const sop = await SOP.findById(id);
    if (!sop) {
      return res.status(404).json({
        success: false,
        message: 'SOP not found'
      });
    }

    // Delete associated approvals
    await Approval.deleteMany({ sopId: id });

    // Delete SOP
    await SOP.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'SOP deleted successfully'
    });
  } catch (error) {
    console.error('Delete SOP error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting SOP'
    });
  }
};

module.exports = {
  getAllSOPs,
  getSOPById,
  createSOP,
  updateSOP,
  deleteSOP
};
