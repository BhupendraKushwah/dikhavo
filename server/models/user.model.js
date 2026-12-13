import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    lastName: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
    },
    fullName: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    shopId: {
      type: mongoose.Types.ObjectId,
      ref: "Shop", // ← add reference
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    contact: {
      type: String,
      trim: true,
    },
    theme: {
      type: String,
      enum: ["light", "dark", "system"],
      default: "system",
    },
    role: {
      type: String,
      enum: ["OWNER", "MANAGER", "STAFF"],
      default: "STAFF",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Indexes
userSchema.index({ fullName: 1 });
userSchema.index({ firstName: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ shopId: 1, email: 1 }, { unique: true }); // optional: unique per shop

const User = mongoose.model("User", userSchema);

export default User;
