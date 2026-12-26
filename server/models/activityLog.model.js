import mongoose from "mongoose";
export const ACTIVITY_ACTIONS = Object.freeze({
  // Authentication & Security
  USER_LOGIN: "USER_LOGIN",
  PASSWORD_RESET: "PASSWORD_RESET",

  // Shop
  SHOP_CREATED: "SHOP_CREATED",
  SHOP_UPDATED: "SHOP_UPDATED",
  SHOP_PUBLISHED: "SHOP_PUBLISHED",
  SHOP_STATUS_CHANGED: "SHOP_STATUS_CHANGED",

  // Items
  ITEM_CREATED: "ITEM_CREATED",
  ITEM_UPDATED: "ITEM_UPDATED",
  ITEM_DELETED: "ITEM_DELETED",
  ITEM_AVAILABILITY_CHANGED: "ITEM_AVAILABILITY_CHANGED",
  ITEM_AVAILABLE: "ITEM_AVAILABLE",
  ITEM_UNAVAILABLE: "ITEM_UNAVAILABLE",

  // Categories
  CATEGORY_CREATED: "CATEGORY_CREATED",
  CATEGORY_UPDATED: "CATEGORY_UPDATED",
  CATEGORY_DELETED: "CATEGORY_DELETED",
  CATEGORY_REORDERED: "CATEGORY_REORDERED",
  CATEGORY_ACTIVATED: "CATEGORY_ACTIVATED",
  CATEGORY_DEACTIVATED: "CATEGORY_DEACTIVATED",

  // Team Members
  MEMBER_CREATED: "MEMBER_CREATED",
  MEMBER_UPDATED: "MEMBER_UPDATED",
  MEMBER_DEACTIVATED: "MEMBER_DEACTIVATED",
  MEMBER_ACTIVATED: "MEMBER_ACTIVATED",
  MEMBER_DELETED: "MEMBER_DELETED",

  // QR
  QR_CREATED: "QR_CREATED",
});

export const ACTIVITY_ENTITY_TYPES = Object.freeze({
  ITEM: "ITEM",
  CATEGORY: "CATEGORY",
  USER: "USER",
  SHOP: "SHOP",
  QR: "QR",
});

const activityLogSchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    action: {
      type: String,
      required: true,
      enum: Object.values(ACTIVITY_ACTIONS),
    },

    entityType: {
      type: String,
      required: true,
      enum: Object.values(ACTIVITY_ENTITY_TYPES),
    },

    entityId: {
      type: mongoose.Schema.Types.ObjectId,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    ipAddress: String,
    userAgent: String,
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

activityLogSchema.index({ shopId: 1, createdAt: -1 });

activityLogSchema.index({
  shopId: 1,
  performedBy: 1,
  createdAt: -1,
});

const ActivityLog = mongoose.model("ActivityLog", activityLogSchema);

export default ActivityLog;
