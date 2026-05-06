const SOP = require('../models/SOP');
const Approval = require('../models/Approval');

// Submit approval for SOP - GM/Boss1/Boss2 only
const submitApproval = async (req, res) => {
  try {
    const { sopId } = req.params;
    const { status, comment } = req.body;
    const { role, _id: userId } = req.user;

    // Validate role
    if (!['gm', 'boss1', 'boss2'].includes(role)) {
      return res.status(403).json({
        success: false,
        message: 'Only GM, Boss 1, and Boss 2 can review SOPs.'
      });
    }

    // Validate status
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be approved or rejected'
      });
    }

    // Check if SOP exists and is pending
    const sop = await SOP.findById(sopId);
    if (!sop) {
      return res.status(404).json({
        success: false,
        message: 'SOP not found'
      });
    }

    if (sop.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'This SOP is no longer pending review.'
      });
    }

    // Check if user already approved this SOP
    const existingApproval = await Approval.findOne({
      sopId,
      approvedBy: userId,
      role
    });

    if (existingApproval) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this SOP.'
      });
    }

    // Create approval
    const approval = await Approval.create({
      sopId,
      approvedBy: userId,
      role,
      status,
      comment: comment?.trim()
    });

    // Get all approvals for this SOP
    const allApprovals = await Approval.find({ sopId });

    // Check if all three have approved
    const approvedRoles = allApprovals
      .filter(a => a.status === 'approved')
      .map(a => a.role);

    const rejectedRoles = allApprovals
      .filter(a => a.status === 'rejected')
      .map(a => a.role);

    // Update SOP status based on approvals
    if (rejectedRoles.length > 0) {
      // If any rejected, set to rejected
      sop.status = 'rejected';
    } else if (approvedRoles.length === 3) {
      // If all three approved, set to active
      sop.status = 'active';
    }

    await sop.save();

    // Return updated approvals
    const updatedApprovals = await Approval.find({ sopId })
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });

    res.status(201).json({
      success: true,
      message: `SOP ${status} successfully`,
      data: {
        approval,
        allApprovals: updatedApprovals,
        sopStatus: sop.status
      }
    });
  } catch (error) {
    console.error('Submit approval error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting approval'
    });
  }
};

// Get approvals for a SOP
const getSOPApprovals = async (req, res) => {
  try {
    const { sopId } = req.params;

    // Check if SOP exists
    const sop = await SOP.findById(sopId);
    if (!sop) {
      return res.status(404).json({
        success: false,
        message: 'SOP not found'
      });
    }

    const approvals = await Approval.find({ sopId })
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: approvals
    });
  } catch (error) {
    console.error('Get approvals error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching approvals'
    });
  }
};

module.exports = {
  submitApproval,
  getSOPApprovals
};
