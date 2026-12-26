const filepath = "server/controllers/team.controller.js";

import handleError from "../utils/error.utils.js";
import Toasty from "../constants/toasty.constant.js";
import HttpStatus from "../constants/http-status.constant.js";
import { activityLogDAO, loginTokenDAO, userDAO } from "../dao/index.js";
import { hashPassword } from "../utils/password.utils.js";
import { isBoolean } from "../utils/common.utils.js";
import mongoose from "mongoose";

const USER_STATUS = {
  ACTIVE: true,
  INACTIVE: false,
};

const getTeams = async (req, res) => {
  try {
    const { limit = 15, page = 1, search, role, status } = req.query;
    const { user, shop } = req;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 15));

    const skip = (currentPage - 1) * pageLimit;

    const baseFilter = {
      shopId: shop._id,
      role: user.role === "MANAGER" ? "STAFF" : { $in: ["MANAGER", "STAFF"] },
    };

    const memberFilter = {};

    if (search?.trim()) {
      memberFilter.fullName = {
        $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    if (user.role !== "MANAGER" && role && role !== "ALL") {
      memberFilter.role = role;
    }

    if (status && status !== "ALL") {
      memberFilter.isActive = USER_STATUS[status];
    }

    const pipeline = [
      {
        $match: baseFilter,
      },
      {
        $facet: {
          members: [
            {
              $match: memberFilter,
            },
            {
              $sort: {
                createdAt: -1,
              },
            },
            {
              $skip: skip,
            },
            {
              $limit: pageLimit,
            },
            {
              $project: {
                password: 0,
              },
            },
          ],
          pagination: [
            {
              $match: memberFilter,
            },
            {
              $count: "total",
            },
          ],
          stats: [
            {
              $group: {
                _id: null,
                totalMembers: { $sum: 1 },
                activeMembers: {
                  $sum: {
                    $cond: ["$isActive", 1, 0],
                  },
                },
                managers: {
                  $sum: {
                    $cond: [{ $eq: ["$role", "MANAGER"] }, 1, 0],
                  },
                },
                staff: {
                  $sum: {
                    $cond: [{ $eq: ["$role", "STAFF"] }, 1, 0],
                  },
                },
              },
            },
            {
              $project: {
                _id: 0,
                totalMembers: 1,
                activeMembers: 1,
                managers: 1,
                staff: 1,
              },
            },
          ],
        },
      },
    ];

    const [result] = await userDAO.aggregate(pipeline);

    const stats = result.stats[0] || {
      totalMembers: 0,
      activeMembers: 0,
      managers: 0,
      staff: 0,
    };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.TEAM.FETCHED,
      data: {
        teams: result.members,
        stats,
      },
    });
  } catch (error) {
    handleError(res, filepath, "getTeams", error, {
      body: req.query,
    });
  }
};

const addMember = async (req, res) => {
  let session;
  try {
    const { firstName, lastName, contact, email, role, password } = req.body;

    if (!firstName || !lastName || !contact || !email || !role || !password) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.REQUIRED_FIELDS,
      });
    }
    if (!["STAFF", "MANAGER"].includes(role)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.TEAM.INVALID_ROLE,
      });
    }

    if (req.user.role === "MANAGER" && role !== "STAFF") {
      return res.status(HttpStatus.FORBIDDEN).json({
        success: false,
        message: Toasty.TEAM.UNAUTHORIZED_ACTION,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const isEmailExists = await userDAO.emailExists(normalizedEmail);

    if (isEmailExists) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.SHOP.EMAIL_ALREADY_EXISTS,
      });
    }

    const normalizedMobile = String(contact).trim();

    const isMobileExists = await userDAO.exists(
      { contact: normalizedMobile },
      { _id: 1 },
    );

    if (isMobileExists) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.SHOP.MOBILE_ALREADY_EXISTS,
      });
    }

    // Start transaction
    session = await mongoose.startSession();

    const hashedPassword = await hashPassword(password);

    const member = {
      shopId: req.shop._id,
      firstName: firstName,
      lastName: lastName,
      fullName: `${firstName} ${lastName}`,
      email: normalizedEmail,
      password: hashedPassword,
      contact: normalizedMobile,
      role: role,
      isActive: true,
      theme: "system",
    };

    let newMember;

    await session.withTransaction(async () => {
      newMember = await userDAO.create(member, { session });

      const activityLog = {
        shopId: req.shop._id,
        performedBy: req.user._id,
        action: "MEMBER_CREATED",
        entityType: "USER",
        entityId: newMember._id,
        description: `Created a new ${newMember.role.toLowerCase()} member: ${newMember.fullName}`,
        metadata: {
          memberName: newMember.fullName,
          memberEmail: newMember.email,
          memberContact: newMember.contact,
          memberRole: newMember.role,
        },
        ipAddress: req.clientIp,
        userAgent: req.get("user-agent"),
      };

      await activityLogDAO.create(activityLog, { session });
    });

    const userResponse = newMember.toObject();
    delete userResponse.password;

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: Toasty.TEAM.CREATED_SUCCESS,
      user: userResponse,
    });
  } catch (error) {
    handleError(res, filepath, "addMember", error, {
      body: { ...req.body, password: undefined },
    });
  } finally {
    await session?.endSession();
  }
};

const updateMember = async (req, res) => {
  let session;
  try {
    const { id } = req.params;

    const { firstName, lastName, contact, email, role } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_ID,
      });
    }

    const memberData = {
      firstName: String(firstName ?? "").trim(),
      lastName: String(lastName ?? "").trim(),
      contact: String(contact ?? "").trim(),
      email: String(email ?? "")
        .trim()
        .toLowerCase(),
      role: String(role ?? "")
        .trim()
        .toUpperCase(),
    };

    const { firstName: memberFirstName, lastName: memberLastName } = memberData;

    if (
      !memberFirstName ||
      !memberLastName ||
      !memberData.contact ||
      !memberData.email ||
      !memberData.role
    ) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.REQUIRED_FIELDS,
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(memberData.email)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_EMAIL,
      });
    }

    const mobileRegex = /^[6-9]\d{9}$/;

    if (!mobileRegex.test(memberData.contact)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_CONTACT,
      });
    }

    if (!["STAFF", "MANAGER"].includes(memberData.role)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.TEAM.INVALID_ROLE,
      });
    }

    if (req.user.role === "MANAGER" && memberData.role !== "STAFF") {
      return res.status(HttpStatus.FORBIDDEN).json({
        success: false,
        message: Toasty.TEAM.UNAUTHORIZED_ACTION,
      });
    }

    const memberFilter = {
      _id: id,
      shopId: req.shop._id,
    };

    // Manager can only target STAFF members
    if (req.user.role === "MANAGER") {
      memberFilter.role = "STAFF";
    }

    const memberExists = await userDAO.exists(memberFilter, {
      _id: 1,
    });

    if (!memberExists) {
      return res.status(HttpStatus.NOT_FOUND).json({
        success: false,
        message: Toasty.TEAM.MEMBER_NOT_FOUND,
      });
    }

    const isEmailExists = await userDAO.emailExists(memberData.email, id);
    if (isEmailExists) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.SHOP.EMAIL_ALREADY_EXISTS,
      });
    }

    const isMobileExists = await userDAO.exists(
      {
        contact: memberData.contact,
        _id: { $ne: id },
      },
      { _id: 1 },
    );

    if (isMobileExists) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.SHOP.MOBILE_ALREADY_EXISTS,
      });
    }

    memberData.fullName = `${memberFirstName} ${memberLastName}`;

    // Start transaction
    session = await mongoose.startSession();

    const updateFilter = {
      _id: id,
      shopId: req.shop._id,
    };

    if (req.user.role === "MANAGER") {
      updateFilter.role = "STAFF";
    }

    await session.withTransaction(async () => {
      const updateResult = await userDAO.updateOne(
        updateFilter,
        { $set: memberData },
        { session },
      );

      if (!updateResult.matchedCount) {
        throw new Error("MEMBER_UPDATE_NOT_MATCHED");
      }

      const activityLog = {
        shopId: req.shop._id,
        performedBy: req.user._id,
        action: "MEMBER_UPDATED",
        entityType: "USER",
        entityId: id,
        description: `Updated member details: ${memberData.fullName}`,
        metadata: {
          memberName: memberData.fullName,
          memberEmail: memberData.email,
          memberContact: memberData.contact,
          memberRole: memberData.role,
        },
        ipAddress: req.clientIp,
        userAgent: req.get("user-agent"),
      };

      await activityLogDAO.create(activityLog, { session });
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.TEAM.UPDATE_SUCCESS,
      user: memberData,
    });
  } catch (error) {
    handleError(res, filepath, "updateMember", error, {
      body: req.body,
    });
  } finally {
    await session?.endSession();
  }
};

const updateMemberStatus = async (req, res) => {
  let session;
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_ID,
      });
    }
    if (!isBoolean(isActive)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.TEAM.INVALID_STATUS,
      });
    }

    if (String(id) === String(req.user._id)) {
      return res.status(HttpStatus.FORBIDDEN).json({
        success: false,
        message: Toasty.TEAM.UNAUTHORIZED_ACTION,
      });
    }

    const memberFilter = {
      _id: id,
      shopId: req.shop._id,
      role:
        req.user.role === "MANAGER" ? "STAFF" : { $in: ["STAFF", "MANAGER"] },
    };

    const memberExists = await userDAO.findOne(memberFilter, {
      select: { password: 0 },
    });

    if (!memberExists) {
      return res.status(HttpStatus.NOT_FOUND).json({
        success: false,
        message: Toasty.TEAM.MEMBER_NOT_FOUND,
      });
    }

    if (memberExists.isActive === isActive) {
      return res.status(HttpStatus.OK).json({
        success: true,
        message: Toasty.TEAM.UPDATE_SUCCESS,
        user: {
          _id: memberExists._id,
          isActive: memberExists.isActive,
        },
      });
    }

    session = await mongoose.startSession();

    const updateFilter = {
      ...memberFilter,
      isActive: memberExists.isActive,
    };

    await session.withTransaction(async () => {
      const updateResult = await userDAO.updateOne(
        updateFilter,
        { $set: { isActive } },
        { session },
      );

      if (!updateResult.matchedCount) {
        throw new Error("MEMBER_UPDATE_NOT_MATCHED");
      }

      const activityLog = {
        shopId: req.shop._id,
        performedBy: req.user._id,
        action: isActive ? "MEMBER_ACTIVATED" : "MEMBER_DEACTIVATED",
        entityType: "USER",
        entityId: id,
        description: `${isActive ? "Activated" : "Deactivated"} team member: ${memberExists.fullName}`,
        metadata: {
          memberName: memberExists.fullName,
          previousStatus: memberExists.isActive,
          currentStatus: isActive,
        },
        ipAddress: req.clientIp,
        userAgent: req.get("user-agent"),
      };

      await activityLogDAO.create(activityLog, { session });
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.TEAM.UPDATE_SUCCESS,
      user: {
        _id: memberExists._id,
        isActive,
      },
    });
  } catch (error) {
    handleError(res, filepath, "updateMemberStatus", error, {
      body: req.body,
    });
  } finally {
    await session?.endSession();
  }
};

const deleteMember = async (req, res) => {
  let session;
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_ID,
      });
    }

    if (String(id) === String(req.user._id)) {
      return res.status(HttpStatus.FORBIDDEN).json({
        success: false,
        message: Toasty.TEAM.UNAUTHORIZED_ACTION,
      });
    }

    const memberFilter = {
      _id: id,
      shopId: req.shop._id,
      role:
        req.user.role === "MANAGER" ? "STAFF" : { $in: ["STAFF", "MANAGER"] },
    };

    const memberExists = await userDAO.findOne(memberFilter, {
      select: { password: 0 },
    });

    if (!memberExists) {
      return res.status(HttpStatus.NOT_FOUND).json({
        success: false,
        message: Toasty.TEAM.MEMBER_NOT_FOUND,
      });
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const updateResult = await userDAO.deleteOne(memberFilter, { session });

      if (!updateResult.deletedCount) {
        throw new Error("MEMBER_DELETE_NOT_MATCHED");
      }

      const activityLog = {
        shopId: req.shop._id,
        performedBy: req.user._id,
        action: "MEMBER_DELETED",
        entityType: "USER",
        entityId: id,
        description: `Deleted team member: ${memberExists.fullName}`,
        metadata: {
          memberName: memberExists.fullName,
        },
        ipAddress: req.clientIp,
        userAgent: req.get("user-agent"),
      };

      await activityLogDAO.create(activityLog, { session });
      await loginTokenDAO.deleteMany({ userId: memberExists._id }, { session });
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.TEAM.DELETE_SUCCESS,
    });
  } catch (error) {
    if (error.message === "MEMBER_DELETE_NOT_MATCHED") {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.TEAM.DELETE_FAILED,
      });
    }

    handleError(res, filepath, "deleteMember", error, {
      params: req.params,
    });
  } finally {
    await session?.endSession();
  }
};

export default {
  getTeams,
  addMember,
  updateMember,
  updateMemberStatus,
  deleteMember,
};
