import express from "express";
import authRoute from "./auth.routes.js";
import shopRoute from "./shop.routes.js";
import userRoute from "./user.route.js";

const router = express.Router();

router.use("/auth", authRoute);
router.use("/shop", shopRoute);
router.use("/user", userRoute);

export default router;
