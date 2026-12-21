import ActivityLogDAO from "./activityLog.dao.js";
import CategoryDAO from "./category.dao.js";
import ItemDAO from "./item.dao.js";
import LoginTokenDAO from "./loginToken.dao.js";
import OtpDAO from "./otp.dao.js";
import ShopDAO from "./shop.dao.js";
import UserDAO from "./user.dao.js";

const userDAO = new UserDAO();
const shopDAO = new ShopDAO();
const loginTokenDAO = new LoginTokenDAO();
const categoryDAO = new CategoryDAO();
const itemDAO = new ItemDAO();
const activityLogDAO = new ActivityLogDAO();
const otpDAO = new OtpDAO();

export {
  userDAO,
  shopDAO,
  loginTokenDAO,
  categoryDAO,
  itemDAO,
  otpDAO,
  activityLogDAO,
};
