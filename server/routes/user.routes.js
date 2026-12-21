import express from "express";
import userController from "../controllers/user.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.patch("/theme", authenticate, userController.updateTheme);

export default router;
