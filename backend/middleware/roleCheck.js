const { userHasPermission } = require('../services/rbac');

const checkRole = (role) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Access denied. Not authenticated.' });
      }

      if (req.user.role === role) {
        return next();
      }

      // Compatibility path: allow permission-driven admin access while legacy role column remains in place.
      if (role === 'admin') {
        const hasAdminAccess = await userHasPermission(req.user, 'admin.access');
        if (hasAdminAccess) {
          return next();
        }
      }

      return res.status(403).json({ message: 'Access denied. Insufficient permissions.' });
    } catch (error) {
      console.error('Role check error:', error);
      return res.status(500).json({ message: 'Authorization check failed.' });
    }
  };
};

module.exports = checkRole;