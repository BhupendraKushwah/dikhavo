import { activityLogDAO } from "../dao/index.js";

export const logActivity = async ({
  req,
  session,
  shopId,
  userId,
  action,
  entityType,
  entityId,
  description,
  metadata = {},
}) => {
  return activityLogDAO.create(
    {
      shopId,
      performedBy: userId,
      action,
      entityType,
      entityId,
      description,
      metadata,
      ipAddress: req.clientIp || req.ip,
      userAgent: req.get("user-agent"),
    },
    { session },
  );
};
