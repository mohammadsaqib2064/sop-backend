const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - verify JWT token
const auth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    console.log('Auth middleware - Authorization header:', authHeader);
    
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      console.log('Auth middleware - No token provided');
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Auth middleware - Decoded token:', decoded);
    
    // Convert string ID to MongoDB ObjectId
    const userId = new mongoose.Types.ObjectId(decoded.id);
    console.log('Auth middleware - Converted userId:', userId);
    
    const user = await User.findById(userId).select('-password');
    console.log('Auth middleware - Found user:', user);
    
    if (!user) {
      console.log('Auth middleware - User not found in database');
      return res.status(401).json({
        success: false,
        message: 'Token is not valid.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({
      success: false,
      message: 'Token is not valid.'
    });
  }
};

module.exports = auth;
