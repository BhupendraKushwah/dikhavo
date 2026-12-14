import mongoose from "mongoose";

const shopSchema = new mongoose.Schema(
  {
    shopName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    shopType: {
      type: String,
      enum: ["RESTAURANT", "RETAIL", "SERVICE", "OTHER"],
      default: "RESTAURANT",
    },

    address: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    city: {
      type: String,
      trim: true,
      maxlength: 50,
      index: true,
    },

    pincode: {
      type: String,
      trim: true,
      maxlength: 10,
    },

    mobile: {
      type: String,
      trim: true,
      maxlength: 15,
    },

    // Onboarding status
    onboarding: {
      completed: {
        type: Boolean,
        default: false,
      },
      completedAt: {
        type: Date,
        default: null,
      },
    },

    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const Shop = mongoose.model("Shop", shopSchema);

export default Shop;
