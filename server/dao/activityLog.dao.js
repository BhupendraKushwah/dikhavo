import BaseDAO from "./BaseDAO.js";
import ActivityLog from "../models/activityLog.model.js";

class ActivityLogDAO extends BaseDAO {
  constructor() {
    super(ActivityLog);
  }
}

export default ActivityLogDAO;
