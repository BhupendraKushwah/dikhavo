import HttpStatus from "../constants/http-status.constant.js";
import Toasty from "../constants/toasty.constant.js";
import { ROLES } from "../constants/roles.constant.js";

const VALID_ROLES = new Set(Object.values(ROLES));

const authorizeRoles = (...roles) => {
  if (roles.length === 0) {
    throw new Error("authorizeRoles: at least one role is required");
  }
  const invalid = roles.filter((r) => !VALID_ROLES.has(r));
  if (invalid.length > 0) {
    throw new Error(`authorizeRoles: invalid role(s): ${invalid.join(", ")}`);
  }

  const allowed = new Set(roles);

  return (req, res, next) => {
    if (!req.user) {
      return res.status(HttpStatus.UNAUTHORIZED).json({
        success: false,
        message: Toasty.AUTH.UNAUTHORIZED_ACCESS,
      });
    }

    if (!allowed.has(req.user.role)) {
      return res.status(HttpStatus.FORBIDDEN).json({
        success: false,
        message: Toasty.AUTH.FORBIDDEN,
      });
    }

    next();
  };
};

export default authorizeRoles;
