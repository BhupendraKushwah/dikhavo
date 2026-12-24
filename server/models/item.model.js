// server/models/item.model.js : kisi bhi shop ka kisi bhi type ka item (food, kapde, kirana, service...)
// Idea: kuch fixed fields (name, price, images) + flexible parts (variants, attributes, tags)
import mongoose from "mongoose";

const { Schema } = mongoose;

const imageSchema = new Schema(
  { url: { type: String, required: true }, publicId: String },
  { _id: false },
);

// Size / quantity / portion: Half-Full, S-M-L, 500g-1kg
const variantSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 40 },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, min: 0 },
    sku: { type: String, trim: true, maxlength: 40 },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false },
);

// Shop apni marzi ke extra details: Brand, Color, Fabric, Spice level, Warranty, Duration...
const attributeSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 40 },
    value: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { _id: false },
);

const itemSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category" }, // optional: bina category wali shop bhi chalegi

    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: { type: String, trim: true, maxlength: 1000 },
    images: {
      type: [imageSchema],
      validate: [(a) => a.length <= 5, "Maximum 5 images"],
    },

    // Price kaise dikhana hai: Rs 220 / "from Rs 150" / "Price on request"
    priceType: {
      type: String,
      enum: ["fixed", "starting_from", "on_request"],
      default: "fixed",
    },
    price: {
      type: Number,
      min: 0,
      max: 10000000,
      required: [
        function () {
          return this.priceType !== "on_request" && !this.variants?.length; // variants hon to unki price chalegi
        },
        "Price is required",
      ],
    },
    mrp: {
      type: Number,
      min: 0,
      validate: {
        validator: function (v) {
          return v == null || this.price == null || v >= this.price;
        },
        message: "MRP must be greater than or equal to price",
      },
    },
    unit: { type: String, trim: true, lowercase: true, maxlength: 20 }, // plate, kg, piece, hour, service

    variants: {
      type: [variantSchema],
      validate: [(a) => a.length <= 20, "Maximum 20 variants"],
    },
    attributes: {
      type: [attributeSchema],
      validate: [(a) => a.length <= 15, "Maximum 15 details"],
    },

    foodType: { type: String, enum: ["veg", "non-veg", "egg"] }, // sirf food items ke liye, baaki me khali
    tags: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
      validate: [(a) => a.length <= 10, "Maximum 10 tags"],
    },

    stock: {
      track: { type: Boolean, default: false }, // kirana / kapde me ON, restaurant me OFF
      quantity: { type: Number, min: 0, default: 0 },
    },
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

itemSchema.index({ shopId: 1, categoryId: 1, order: 1 });
itemSchema.index({ shopId: 1, isAvailable: 1 });
// Shop ke andar search: Item.find({ shopId, $text: { $search: "kurta" } })
itemSchema.index(
  { shopId: 1, name: "text", description: "text", tags: "text" },
  { weights: { name: 10, tags: 5, description: 1 }, default_language: "none" },
);

// Customer ko dikhane wali values
itemSchema.virtual("inStock").get(function () {
  return this.isAvailable && (!this.stock?.track || this.stock.quantity > 0);
});
itemSchema.virtual("startingPrice").get(function () {
  if (this.variants?.length)
    return Math.min(...this.variants.map((v) => v.price));
  return this.price ?? null;
});
itemSchema.virtual("discountPercent").get(function () {
  return this.mrp && this.price && this.mrp > this.price
    ? Math.round((1 - this.price / this.mrp) * 100)
    : 0;
});

itemSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => {
    return ret;
  },
});

export default mongoose.model("Item", itemSchema);
