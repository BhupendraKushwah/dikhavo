import express from "express";
import teamController from "../controllers/team.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { ROLES } from "../constants/roles.constant.js";
import authorizeRoles from "../middlewares/role.middleware.js";

const router = express.Router();

router.post(
  "/members",
  authenticate,
  authorizeRoles(ROLES.OWNER, ROLES.MANAGER),
  teamController.addMember,
);

router.get(
  "/members",
  authenticate,
  authorizeRoles(ROLES.OWNER, ROLES.MANAGER),
  teamController.getTeams,
);

router.patch(
  "/members/:id",
  authenticate,
  authorizeRoles(ROLES.OWNER, ROLES.MANAGER),
  teamController.updateMember,
);

router.patch(
  "/members/:id/status",
  authenticate,
  authorizeRoles(ROLES.OWNER, ROLES.MANAGER),
  teamController.updateMemberStatus,
);

router.delete(
  "/members/:id",
  authenticate,
  authorizeRoles(ROLES.OWNER, ROLES.MANAGER),
  teamController.deleteMember,
);

export default router;
