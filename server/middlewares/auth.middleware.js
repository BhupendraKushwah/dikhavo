const filepath = "server/middlewares/auth.middleware.js";
import { Types } from "mongoose";
import handleError from "../utils/error.utils.js";
import HttpStatus from "../constants/http-status.constant.js";
import { generateAccessToken, verifyToken } from "../utils/token.utils.js";
import { loginTokenDAO, shopDAO, userDAO } from "../dao/index.js";
import Toasty from "../constants/toasty.constant.js";

const { ObjectId } = Types;

export const authenticate = async (req, res, next) => {
  let newLoginToken;
  try {
    const { authorization } = req.headers;
    const { useragent, clientIp } = req;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(HttpStatus.UNAUTHORIZED).send({
        success: false,
        message: Toasty.AUTH.ACCESS_TOKEN_MISSING,
      });
    }

    const token = authorization.split(" ")[1];
    useragent["clientIp"] = clientIp;

    if (!token) {
      return res.status(HttpStatus.UNAUTHORIZED).send({
        success: false,
        message: Toasty.AUTH.ACCESS_TOKEN_MISSING,
      });
    }

    const { isTokenValid, decoded, error } = verifyToken(token);

    if (!decoded?.token) {
      return res.status(HttpStatus.UNAUTHORIZED).json({
        success: false,
        message: Toasty.AUTH.INVALID_ACCESS_TOKEN,
      });
    }

    const loginTokenInfo = await loginTokenDAO.findOne(
      { accessToken: decoded.token },
      { lean: 1 },
    );

    if (!loginTokenInfo) {
      return res.status(HttpStatus.UNAUTHORIZED).json({
        success: false,
        message: Toasty.AUTH.INVALID_ACCESS_TOKEN,
      });
    }

    const userId = loginTokenInfo.userId;

    const shopUser = await userDAO.findById(new ObjectId(userId));
    if (!shopUser?.isActive) {
      return res.status(HttpStatus.FORBIDDEN).send({
        success: false,
        message:
          shopUser.role === "OWNER"
            ? Toasty.AUTH.OWNER_NOT_ACTIVE
            : Toasty.AUTH.USER_NOT_ACTIVE,
      });
    }

    const shop = await shopDAO.findOne({ _id: shopUser.shopId });

    if (!shop?.isActive) {
      return res.status(HttpStatus.FORBIDDEN).send({
        success: false,
        message: Toasty.AUTH.SHOP_NOT_ACTIVE,
      });
    }

    if (!isTokenValid) {
      if (error?.name !== "TokenExpiredError") {
        return res.status(HttpStatus.UNAUTHORIZED).json({
          success: false,
          message: Toasty.AUTH.INVALID_ACCESS_TOKEN,
        });
      }
      if (!loginTokenInfo.refreshToken) {
        await loginTokenDAO.deleteById(loginTokenInfo?._id);
        return res.status(HttpStatus.UNAUTHORIZED).json({
          message: Toasty.AUTH.TOKEN_EXPIRED,
        });
      }

      const refreshToken = req.cookies?.refresh_token;
      const { isTokenValid: isRefreshTokenValid, decoded: decodeRefreshToken } =
        verifyToken(refreshToken);

      if (
        !isRefreshTokenValid ||
        loginTokenInfo.refreshToken !== decodeRefreshToken.token
      ) {
        await loginTokenDAO.deleteById(loginTokenInfo?._id);
        return res.status(HttpStatus.UNAUTHORIZED).json({
          message: Toasty.AUTH.INVALID_REFRESH_TOKEN,
        });
      }

      const {
        createdLogintoken,
        accessToken,
        refreshToken: newRefreshToken,
      } = await generateAccessToken(loginTokenInfo?.userId, useragent, true);

      if (process.env.NODE_ENV === "development")
        console.log(`TOKEN Updated----> ${accessToken}`);

      res.setHeader("Authorization", `Bearer ${accessToken}`);

      newLoginToken = createdLogintoken;
      if (newRefreshToken) {
        res.cookie("refresh_token", newRefreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "Strict",
          maxAge: 365 * 24 * 60 * 60 * 1000, // 365 days
        });
      } else {
        res.clearCookie("refresh_token", { path: "/" });
      }
      await loginTokenDAO.deleteById(loginTokenInfo?._id); // delete old login token
    }

    req.user = shopUser;
    req.userId = shopUser._id;
    req.shop = shop;

    return next();
  } catch (error) {
    if (newLoginToken?._id) await loginTokenDAO.deleteById(newLoginToken?._id);
    handleError(res, filepath, "authenticate", error, { body: req.body });
  }
};
