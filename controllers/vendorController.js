const Vendor = require('../models/Vendor');
const ActivityLog = require('../models/ActivityLog');

// @route GET /api/vendors
const getVendors = async (req, res) => {
  try {
    const { search, status, category } = req.query;
    let query = {};
    if (status && status !== 'all') query.status = status;
    if (category) query.category = { $regex: category, $options: 'i' };
    if (search) {
      query.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { gstNumber: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    const vendors = await Vendor.find(query).populate('createdBy', 'firstName lastName').sort('-createdAt');
    const counts = {
      all: await Vendor.countDocuments(),
      active: await Vendor.countDocuments({ status: 'active' }),
      pending: await Vendor.countDocuments({ status: 'pending' }),
      blocked: await Vendor.countDocuments({ status: 'blocked' }),
    };
    res.json({ success: true, count: vendors.length, counts, vendors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/vendors/:id
const getVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id).populate('createdBy', 'firstName lastName');
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    res.json({ success: true, vendor });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/vendors
const createVendor = async (req, res) => {
  try {
    const vendor = await Vendor.create({ ...req.body, createdBy: req.user._id });
    await ActivityLog.create({
      type: 'vendor',
      message: `Vendor added: ${vendor.companyName} — pending verification`,
      performedBy: req.user._id,
      performedByName: `${req.user.firstName} ${req.user.lastName}`,
      entityId: vendor._id,
      entityType: 'Vendor',
    });
    res.status(201).json({ success: true, vendor });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route PUT /api/vendors/:id
const updateVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    res.json({ success: true, vendor });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route DELETE /api/vendors/:id
const deleteVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndDelete(req.params.id);
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    await ActivityLog.create({
      type: 'vendor',
      message: `Vendor removed: ${vendor.companyName}`,
      performedBy: req.user._id,
      performedByName: `${req.user.firstName} ${req.user.lastName}`,
    });
    res.json({ success: true, message: 'Vendor removed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getVendors, getVendor, createVendor, updateVendor, deleteVendor };
