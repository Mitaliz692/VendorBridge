const ActivityLog = require('../models/ActivityLog');

// @route GET /api/activity
const getActivityLogs = async (req, res) => {
  try {
    const { type, limit = 50, page = 1 } = req.query;
    let query = {};
    if (type && type !== 'all') query.type = type;
    const total = await ActivityLog.countDocuments(query);
    const logs = await ActivityLog.find(query)
      .populate('performedBy', 'firstName lastName avatar role')
      .sort('-timestamp')
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    res.json({ success: true, total, count: logs.length, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getActivityLogs };
