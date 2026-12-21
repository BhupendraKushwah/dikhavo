import express from "express";
import shopController from "../controllers/shop.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import authorizeRoles from "../middlewares/role.middleware.js";
import validateShop from "../middlewares/shop.middleware.js";
import { ROLES } from "../constants/roles.constant.js";

const router = express.Router();

// Public
router.post("/register", shopController.createShop);

// Sab neeche ke routes authenticated
router.use(authenticate, validateShop);

// OWNER + MANAGER
router.get(
  "/categories",
  authorizeRoles(ROLES.OWNER, ROLES.MANAGER, ROLES.STAFF),
  shopController.getCategories,
);

// OWNER only
router.post(
  "/categories",
  authorizeRoles(ROLES.OWNER),
  shopController.createCategory,
);

router.patch(
  "/profile",
  authorizeRoles(ROLES.OWNER),
  shopController.updateShopProfile,
);

router.post(
  "/onboarding/publish",
  authorizeRoles(ROLES.OWNER),
  shopController.publishShop,
);

router.patch(
  "/categories/reorder",
  authorizeRoles(ROLES.OWNER),
  shopController.updateCategoryOrder,
);

router.patch(
  "/categories/:categoryId/status",
  authenticate,
  shopController.updateCategoryStatus,
);
router.patch(
  "/categories/:categoryId",
  authorizeRoles(ROLES.OWNER),
  shopController.updateCategory,
);
router.delete(
  "/categories/:categoryId",
  authorizeRoles(ROLES.OWNER),
  shopController.deleteCategory,
);

router.post(
  "/items",
  authorizeRoles(ROLES.OWNER, ROLES.MANAGER),
  shopController.createShopItems,
);

export default router;
