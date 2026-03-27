const { userHasPermission } = require('../services/rbac');

const authorize = (permissionKey) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Access denied. Not authenticated.' });
      }

      const hasPermission = await userHasPermission(req.user, permissionKey);
      if (!hasPermission) {
        return res.status(403).json({ message: 'Access denied. Missing permission.' });
      }

      return next();
    } catch (error) {
      console.error('Authorization error:', error);
      return res.status(500).json({ message: 'Authorization check failed.' });
    }
  };
};

module.exports = authorize;
