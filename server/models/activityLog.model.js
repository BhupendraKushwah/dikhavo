import mongoose from "mongoose";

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
      enum: [
        "ITEM_CREATED",
        "ITEM_UPDATED",
        "ITEM_DELETED",
        "ITEM_AVAILABILITY_CHANGED",

        "CATEGORY_CREATED",
        "CATEGORY_UPDATED",
        "CATEGORY_DELETED",

        "MEMBER_CREATED",
        "MEMBER_UPDATED",
        "MEMBER_DEACTIVATED",
        "MEMBER_ACTIVATED",
        "MEMBER_DELETED",

        "SHOP_UPDATED",
        "SHOP_STATUS_CHANGED",
        "QR_CREATED",
      ],
    },

    entityType: {
      type: String,
      enum: ["ITEM", "CATEGORY", "USER", "SHOP", "QR"],
    },

    entityId: {
      type: mongoose.Schema.Types.ObjectId,
    },

    description: {
      type: String,
      required: true,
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
activityLogSchema.index({ shopId: 1, performedBy: 1, createdAt: -1 });

const ActivityLog = mongoose.model("ActivityLog", activityLogSchema);

export default ActivityLog;
