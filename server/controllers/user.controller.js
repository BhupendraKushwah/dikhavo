const filepath = "server/controllers/auth.controller.js";

import handleError from "../utils/error.utils.js";
import Toasty from "../constants/toasty.constant.js";
import HttpStatus from "../constants/http-status.constant.js";
import { userDAO } from "../dao/index.js";

const updateTheme = async (req, res) => {
  try {
    const { theme } = req.body;

    if (!["light", "dark", "system"].includes(theme)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.THEME.INVALID_THEME,
      });
    }

    await userDAO.updateOne({ _id: req.userId }, { $set: { theme } });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.THEME.THEME_UPDATED,
      theme,
    });
  } catch (error) {
    handleError(res, filepath, "updateTheme", error, {
      body: req.body,
    });
  }
};

export default {
  updateTheme,
};
