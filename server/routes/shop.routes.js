import express from "express";
import shopController from "../controllers/shop.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import authorizeRoles from "../middlewares/role.middleware.js";
import validateShop from "../middlewares/shop.middleware.js";
import { ROLES } from "../constants/roles.constant.js";
import upload from "../middlewares/upload.middleware.js";

const router = express.Router();

/* -------------------------------------------------------------------------- */
/*                                PUBLIC ROUTES                               */
/* -------------------------------------------------------------------------- */
router.post("/register", shopController.createShop);

/* -------------------------------------------------------------------------- */
/*                         AUTHENTICATED + SHOP VALIDATED                     */
/* -------------------------------------------------------------------------- */
router.use(authenticate, validateShop);

/* ------------------------------ Profile ----------------------------------- */
router.patch("/profile", authorizeRoles(ROLES.OWNER), shopController.updateShopProfile,);
router.post("/onboarding/publish", authorizeRoles(ROLES.OWNER), shopController.publishShop,);

/* ------------------------------ Categories -------------------------------- */
router.get("/categories", authorizeRoles(ROLES.OWNER, ROLES.MANAGER, ROLES.STAFF), shopController.getCategories,);
router.post("/categories", authorizeRoles(ROLES.OWNER), shopController.createCategory,);
router.patch("/categories/reorder", authorizeRoles(ROLES.OWNER), shopController.updateCategoryOrder,);
router.patch("/categories/:categoryId", authorizeRoles(ROLES.OWNER), shopController.updateCategory,);
router.patch("/categories/:categoryId/status", authorizeRoles(ROLES.OWNER), shopController.updateCategoryStatus,);
router.delete("/categories/:categoryId", authorizeRoles(ROLES.OWNER), shopController.deleteCategory,);

/* -------------------------------- Items ----------------------------------- */
router.post("/items",authorizeRoles(ROLES.OWNER, ROLES.MANAGER),upload.array("images", 5), shopController.createShopItems);
router.put("/item/:id",authorizeRoles(ROLES.OWNER, ROLES.MANAGER),upload.array("images", 5), shopController.editItem);
router.delete("/item/:id",authorizeRoles(ROLES.OWNER),shopController.deleteItem);
router.patch("/item/:itemId/availability",authorizeRoles(ROLES.OWNER,ROLES.MANAGER,ROLES.STAFF),shopController.updateItemAvailability);
router.get("/items/summary",authorizeRoles(ROLES.OWNER, ROLES.MANAGER,ROLES.STAFF),shopController.getItemsSummary);

export default router;
