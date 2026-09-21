const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

const register = async (req, res) => {
  try {
    const { name, password, role, department } = req.body;

    if (!name || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name and password are required'
      });
    }

    const safeName = String(name).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const existingUser = await User.findOne({
      name: { $regex: `^${safeName}$`, $options: 'i' }
    });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this name'
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      password,
      role: role || 'worker',
      department: role === 'worker' ? department : undefined
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Waiting for admin approval.',
      data: {
        id: user._id,
        name: user.name,
        role: user.role,
        isApproved: user.isApproved
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration'
    });
  }
};

const login = async (req, res) => {
  try {
    const { name, password } = req.body;

    if (!name || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name and password are required'
      });
    }

    const safeName = String(name).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const user = await User.findOne({
      name: { $regex: `^${safeName}$`, $options: 'i' }
    });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid name or password'
      });
    }

    if (!user.isApproved) {
      return res.status(401).json({
        success: false,
        message: 'Your account is pending admin approval.'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid name or password'
      });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          role: user.role,
          department: user.department,
          isApproved: user.isApproved
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
};

module.exports = {
  register,
  login
};
