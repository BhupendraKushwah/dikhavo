const filepath = "server/controllers/shop.controller.js";
import mongoose, { Types } from "mongoose";
import Toasty from "../constants/toasty.constant.js";
import HttpStatus from "../constants/http-status.constant.js";
import { categoryDAO, itemDAO, shopDAO, userDAO } from "../dao/index.js";
import { hashPassword } from "../utils/password.utils.js";
import handleError from "../utils/error.utils.js";
import { verifyEmailVerificationToken } from "../utils/token.utils.js";
import { deleteImage, uploadImage } from "../utils/cloudinary.utils.js";
import { logActivity } from "./common.controller.js";

const LOW_STOCK_THRESHOLD = 5;
const { ObjectId } = Types;

const FIELDS = [
  "categoryId",
  "name",
  "description",
  "images",
  "priceType",
  "price",
  "mrp",
  "unit",
  "variants",
  "attributes",
  "foodType",
  "tags",
  "stock",
  "isAvailable",
  "isFeatured",
  "order",
];

const createShop = async (req, res) => {
  const { body } = req;
  let user;
  let shop;

  let session;
  try {
    const {
      ownerName,
      shopName,
      shopType,
      shopAddress,
      city,
      pincode,
      mobile,
      password,
      verificationToken,
    } = body;

    const email = body.email?.trim().toLowerCase();

    const requiredFields = [
      ownerName,
      shopName,
      shopType,
      shopAddress,
      city,
      pincode,
      mobile,
      email,
      password,
    ];

    if (requiredFields.some((field) => !String(field ?? "").trim())) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.SHOP.REQUIRED_FIELDS_MISSING,
      });
    }

    if (!verificationToken) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.EMAIL.VERIFICATION_REQUIRED,
      });
    }

    let decoded;

    try {
      decoded = verifyEmailVerificationToken(verificationToken);
    } catch {
      return res.status(HttpStatus.UNAUTHORIZED).json({
        success: false,
        message: Toasty.EMAIL.VERIFICATION_TOKEN_INVALID,
      });
    }

    if (decoded.purpose !== "EMAIL_VERIFICATION" || decoded.email !== email) {
      return res.status(HttpStatus.UNAUTHORIZED).json({
        success: false,
        message: Toasty.EMAIL.VERIFICATION_TOKEN_INVALID,
      });
    }

    const isEmailExists = await userDAO.emailExists(email);

    if (isEmailExists) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.SHOP.EMAIL_ALREADY_EXISTS,
      });
    }

    const normalizedMobile = String(mobile).trim();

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

    const allowedShopTypes = ["RESTAURANT", "RETAIL", "SERVICE", "OTHER"];

    if (!allowedShopTypes.includes(shopType)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.SHOP.INVALID_SHOP_TYPE,
      });
    }

    const hashedPassword = await hashPassword(password);
    const normalizedOwnerName = ownerName.trim();
    const nameParts = normalizedOwnerName.split(/\s+/);

    const shopObj = {
      shopName: shopName.trim(),
      shopType,
      address: shopAddress.trim(),
      city: city.trim(),
      pincode: String(pincode).trim(),
      mobile: normalizedMobile,
      onboarding: {
        completed: false,
        completedAt: null,
      },

      isPublished: false,
      isActive: true,
    };

    const userObj = {
      firstName: nameParts[0],
      lastName: nameParts.slice(1).join(" "),
      fullName: normalizedOwnerName,
      email,
      password: hashedPassword,
      contact: normalizedMobile,
      role: "OWNER",
      isActive: true,
      theme: "system",
    };
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      shop = await shopDAO.create(shopObj, { session });
      user = await userDAO.create(
        {
          ...userObj,
          shopId: shop._id,
        },
        { session },
      );
      await logActivity({
        req,
        session,
        shopId: shop._id,
        userId: user._id,
        action: "SHOP_CREATED",
        entityType: "SHOP",
        entityId: shop._id,
        description: `Created shop: ${shop.shopName}`,
        metadata: {
          shopName: shop.shopName,
          shopType: shop.shopType,
          ownerName: user.fullName,
          email: user.email,
        },
      });
    });

    const userResponse = user.toObject();
    delete userResponse.password;

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: Toasty.SHOP.CREATED_SUCCESS,
      data: {
        shop,
        user: userResponse,
      },
    });
  } catch (error) {
    handleError(res, filepath, "createShop", error, {
      body: {
        email: body.email,
        shopName: body.shopName,
      },
    });
  } finally {
    await session?.endSession();
  }
};

const createShopItems = async (req, res) => {
  const uploadedImages = [];
  let session;
  try {
    const { shop, files, user, body } = req;
    const payload = JSON.parse(body.payload);
    const data = Object.fromEntries(
      FIELDS.filter((f) => f in payload).map((f) => [f, payload[f]]),
    );
    if (data.foodType === "") data.foodType = undefined;
    if (data.categoryId === "") data.categoryId = null;
    if (data.priceType === "on_request") {
      data.price = undefined;
      data.mrp = undefined;
    }
    if (data.stock) {
      const { track, quantity } = data.stock;
      delete data.stock;
      if (track !== undefined) data["stock.track"] = track;
      if (quantity !== undefined) data["stock.quantity"] = quantity;
    }

    const validation = await checkItem(data, shop._id);
    if (!validation.success) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: validation.message,
      });
    }

    if (shop.shopType !== "RESTAURANT") delete data.foodType;

    const images = await Promise.all(
      (files || []).map(async (file) => {
        const image = await uploadImage(file.buffer, `shops/${shop._id}/items`);

        uploadedImages.push(image.publicId);

        return image;
      }),
    );

    data.images = [...(data.images || []), ...images];

    let item;
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      item = await itemDAO.create(
        {
          ...data,
          shopId: shop._id,
        },
        { session },
      );
      await logActivity({
        req,
        session,
        shopId: shop._id,
        userId: user._id,
        action: "ITEM_CREATED",
        entityType: "ITEM",
        entityId: item._id,
        description: `Created item: ${item.name}`,
        metadata: {
          name: item.name,
          categoryId: item.categoryId,
          price: item.price,
        },
      });
    });

    return res.status(HttpStatus.CREATED).json({
      success: true,
      item,
    });
  } catch (error) {
    // Delete uploaded images if DB operation fails
    await Promise.allSettled(uploadedImages.map(deleteImage));
    handleError(res, filepath, "createShopItems", error, {
      body: req.body,
    });
  } finally {
    await session?.endSession();
  }
};

const editItem = async (req, res) => {
  const uploadedImages = [];
  let removedImage;
  let session;
  try {
    const { shop, files, user, clientIp, body, params } = req;

    const { id } = params;

    if (!ObjectId.isValid(id)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_ID,
      });
    }

    if (String(user.shopId) !== String(shop._id)) {
      return res.status(HttpStatus.FORBIDDEN).json({
        success: false,
        message: Toasty.SHOP.ACCESS_DENIED,
      });
    }

    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const item = await itemDAO.findOne(
        {
          _id: new ObjectId(id),
          shopId: shop._id,
        },
        { session },
      );

      if (!item) {
        const error = new Error(Toasty.ITEMS.NOT_FOUND);
        error.statusCode = HttpStatus.NOT_FOUND;
        throw error;
      }

      const payload = JSON.parse(body.payload);
      const data = Object.fromEntries(
        FIELDS.filter((f) => f in payload).map((f) => [f, payload[f]]),
      );
      if (data.foodType === "") data.foodType = undefined;
      if (data.categoryId === "") data.categoryId = null;
      if (data.priceType === "on_request") {
        data.price = undefined;
        data.mrp = undefined;
      }

      if (Array.isArray(data.variants) && data.variants.length) {
        data.price = Math.min(...data.variants.map((v) => v.price));
        data.mrp = Math.min(...data.variants.map((v) => v.mrp));
      }

      if (data.stock) {
        const { track, quantity } = data.stock;
        delete data.stock;
        if (track !== undefined) data["stock.track"] = track;
        if (quantity !== undefined) data["stock.quantity"] = quantity;
      }

      const validation = await checkItem(data, shop._id, item, session);
      if (!validation.success) {
        const error = new Error(validation.message);
        error.statusCode = HttpStatus.BAD_REQUEST;
        throw error;
      }

      if (shop.shopType !== "RESTAURANT") delete data.foodType;

      if (data.name !== undefined) {
        const escapedName = data.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const isItemExist = await itemDAO.exists(
          {
            name: new RegExp(`^${escapedName}$`, "i"),
            shopId: shop._id,
            _id: { $ne: item._id },
          },
          { session },
        );

        if (isItemExist) {
          const error = new Error(Toasty.ITEMS.NAME_EXIST);
          error.statusCode = HttpStatus.CONFLICT;
          throw error;
        }
      }

      const retainedImageId = new Set(
        (data.images || []).map((img) => img.publicId),
      );

      removedImage = item.images.filter(
        (img) => !retainedImageId.has(img.publicId),
      );

      const images = await Promise.all(
        (files || []).map(async (file) => {
          const image = await uploadImage(
            file.buffer,
            `shops/${shop._id}/items`,
          );

          uploadedImages.push(image.publicId);

          return image;
        }),
      );

      data.images = [...data.images, ...images];

      await itemDAO.updateOne(
        {
          _id: item._id,
          shopId: shop._id,
        },
        {
          $set: data,
        },
        { session },
      );

      await logActivity({
        req,
        session,
        shopId: shop._id,
        userId: user._id,
        action: "ITEM_UPDATED",
        entityType: "ITEM",
        entityId: item._id,
        description: `Updated item details: ${data.name ?? item.name}`,
        metadata: {
          name: data.name ?? item.name,
          previousName: item.name,
          changes: data,
        },
      });
    });

    await Promise.allSettled(removedImage.map(deleteImage));

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.ITEMS.UPDATE_SUCCESS,
    });
  } catch (error) {
    await Promise.allSettled(uploadedImages.map(deleteImage));
    handleError(res, filepath, "editItem", error, {
      body: req.body,
      params: req.params,
      shopId: req.shop._id,
      userId: req.user._id,
    });
  } finally {
    await session?.endSession();
  }
};

async function checkItem(item, shopId, existingItem = null, session = null) {
  const existingData = existingItem?.toObject
    ? existingItem.toObject()
    : existingItem || {};

  const data = {
    ...existingData,
    ...item,
  };

  // Category validation
  if (
    data.categoryId &&
    !(await categoryDAO.exists(
      {
        _id: data.categoryId,
        isActive: true,
        shopId,
      },
      session ? { session } : {},
    ))
  ) {
    return {
      success: false,
      message: Toasty.CATEGORY.NOT_FOUND,
    };
  }

  // Price validation
  if (data.priceType === "on_request") {
    data.price = undefined;
    data.mrp = undefined;
  } else if (data.mrp != null && data.price != null && data.mrp < data.price) {
    return {
      success: false,
      message: "MRP must be greater than or equal to price",
    };
  }

  // Variant validation
  const variants = data.variants ?? [];

  if (
    variants.some(
      (variant) => variant.mrp != null && variant.mrp < variant.price,
    )
  ) {
    return {
      success: false,
      message: "Variant MRP must be greater than or equal to price",
    };
  }

  const labels = variants.map((variant) => variant.label?.trim().toLowerCase());

  if (new Set(labels).size !== labels.length) {
    return {
      success: false,
      message: "Variants have duplicate name",
    };
  }

  // Image validation
  if (
    data.images?.some(
      (image) =>
        !image.url ||
        (image.publicId && !image.publicId.startsWith(`shops/${shopId}/`)),
    )
  ) {
    return {
      success: false,
      message: "Invalid image",
    };
  }

  return {
    success: true,
    data: {
      price: data.price,
      mrp: data.mrp,
    },
  };
}

const createCategory = async (req, res) => {
  let session;
  let createdCategories;
  try {
    const { categories = [] } = req.body;
    if (!categories.length || categories.some((c) => !c.name?.trim())) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.CATEGORIES.REQUIRED_FIELDS_MISSING,
      });
    }
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const lastCategory = await categoryDAO.findOne(
        { shopId: req.shop._id },
        {
          sort: "-order",
          select: "order",
          lean: true,
          session,
        },
      );

      const categoryPayload = categories.map((c, idx) => ({
        shopId: req.shop._id,
        name: c.name,
        description: c.description,
        order: lastCategory ? lastCategory.order + (idx + 1) : idx + 1,
        isActive: true,
      }));

      createdCategories = await categoryDAO.bulkCreate(categoryPayload, {
        session,
        return: true,
      });
      await logActivity({
        req,
        session,
        shopId: req.shop._id,
        userId: req.user._id,
        action: "CATEGORY_CREATED",
        entityType: "CATEGORY",
        entityId: createdCategories[0]?._id,
        description: `Created ${createdCategories.length} categories`,
        metadata: {
          count: createdCategories.length,
          categories: createdCategories.map(({ _id, name }) => ({
            categoryId: _id,
            name,
          })),
        },
      });
    });

    res.status(HttpStatus.CREATED).send({
      success: true,
      message: Toasty.CATEGORIES.CREATED_SUCCESS,
      categories: createdCategories,
    });
  } catch (error) {
    handleError(res, filepath, "createCategory", error, {
      params: req.params,
      body: req.body,
    });
  } finally {
    await session?.endSession();
  }
};

const updateCategory = async (req, res) => {
  let session;
  try {
    const { categoryId } = req.params;
    const { name, description, image, isActive } = req.body;
    const updateData = {};

    if (!ObjectId.isValid(categoryId)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_ID,
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(HttpStatus.UNPROCESSABLE_ENTITY).json({
          success: false,
          message: Toasty.CATEGORIES.INVALID_NAME,
        });
      }

      updateData.name = name.trim();
    }

    if (description !== undefined) {
      updateData.description = description.trim();
    }

    if (image !== undefined) {
      updateData.image = image;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(HttpStatus.UNPROCESSABLE_ENTITY).json({
          success: false,
          message: Toasty.CATEGORIES.INVALID_ACTIVE_STATUS,
        });
      }

      updateData.isActive = isActive;
    }

    if (!Object.keys(updateData).length) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.CATEGORIES.UPDATE_FIELDS_REQUIRED,
      });
    }

    // Ensure the logged-in owner belongs to this shop.
    if (String(req.user.shopId) !== String(req.shop._id)) {
      return res.status(HttpStatus.FORBIDDEN).json({
        success: false,
        message: Toasty.SHOP.ACCESS_DENIED,
      });
    }
    let updatedCategory;

    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const category = await categoryDAO.findOne(
        {
          _id: new ObjectId(categoryId),
          shopId: req.shop._id,
        },
        { session },
      );

      if (!category) {
        const error = new Error(Toasty.CATEGORIES.NOT_FOUND);
        error.statusCode = HttpStatus.NOT_FOUND;
        throw error;
      }

      // Check duplicate name only when the name is being changed.
      if (updateData.name) {
        const existingCategory = await categoryDAO.findOne(
          {
            shopId: req.shop._id,
            _id: { $ne: category._id },
            name: updateData.name,
          },
          { session },
        );

        if (existingCategory) {
          const error = new Error(Toasty.CATEGORIES.NAME_ALREADY_EXISTS);
          error.statusCode = HttpStatus.CONFLICT;
          throw error;
        }
      }

      updatedCategory = await categoryDAO.updateById(category._id, updateData, {
        session,
        return: true,
      });

      await logActivity({
        req,
        session,
        shopId: req.shop._id,
        userId: req.user._id,
        action: "CATEGORY_UPDATED",
        entityType: "CATEGORY",
        entityId: category._id,
        description: `Updated category: ${updatedCategory.name}`,
        metadata: {
          previousName: category.name,
          name: updatedCategory.name,
          changes: updateData,
        },
      });
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.CATEGORIES.UPDATE_SUCCESS,
      category: updatedCategory,
    });
  } catch (error) {
    handleError(res, filepath, "updateCategory", error, {
      params: req.params,
      body: req.body,
    });
  } finally {
    await session?.endSession();
  }
};

const getCategories = async (req, res) => {
  try {
    const shopId = req.shop._id;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10),
    );

    const isActive = ["true", "false"].includes(req.query.isActive)
      ? req.query.isActive === "true"
      : undefined;

    const search = req.query.search?.trim();

    const filters = {};

    if (search) {
      filters.name = {
        $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    if (typeof isActive === "boolean") {
      filters.isActive = isActive;
    }

    const [result] = await categoryDAO.aggregate([
      {
        $match: { shopId },
      },
      {
        $facet: {
          categories: [
            { $match: filters },
            { $sort: { order: 1, _id: 1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $lookup: {
                from: "items",
                let: {
                  categoryId: "$_id",
                  shopId: "$shopId",
                },
                pipeline: [
                  {
                    $match: {
                      $expr: {
                        $and: [
                          { $eq: ["$categoryId", "$$categoryId"] },
                          { $eq: ["$shopId", "$$shopId"] },
                        ],
                      },
                    },
                  },
                  {
                    $count: "total",
                  },
                ],
                as: "itemCountData",
              },
            },
            {
              $addFields: {
                itemCount: {
                  $ifNull: [{ $arrayElemAt: ["$itemCountData.total", 0] }, 0],
                },
              },
            },
            {
              $project: {
                itemCountData: 0,
              },
            },
          ],
          total: [{ $match: filters }, { $count: "count" }],
          stats: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                active: {
                  $sum: { $cond: ["$isActive", 1, 0] },
                },
                inactive: {
                  $sum: { $cond: ["$isActive", 0, 1] },
                },
              },
            },
          ],
        },
      },
      {
        $project: {
          categories: 1,
          total: {
            $ifNull: [{ $arrayElemAt: ["$total.count", 0] }, 0],
          },
          stats: {
            $let: {
              vars: {
                stats: { $arrayElemAt: ["$stats", 0] },
              },
              in: {
                total: { $ifNull: ["$$stats.total", 0] },
                active: { $ifNull: ["$$stats.active", 0] },
                inactive: { $ifNull: ["$$stats.inactive", 0] },
              },
            },
          },
        },
      },
    ]);

    return res.status(HttpStatus.OK).send({
      success: true,
      categories: result.categories,
      total: result.total,
      page,
      limit,
      stats: result.stats,
    });
  } catch (error) {
    handleError(res, filepath, "getCategories", error, {
      params: req.params,
      body: req.body,
    });
  }
};

const updateCategoryOrder = async (req, res) => {
  let session;
  try {
    const { categoryIds } = req.body;

    if (
      !Array.isArray(categoryIds) ||
      !categoryIds.length ||
      categoryIds.some((id) => !ObjectId.isValid(id)) ||
      new Set(categoryIds.map(String)).size !== categoryIds.length
    ) {
      return res.status(HttpStatus.UNPROCESSABLE_ENTITY).json({
        success: false,
        message: Toasty.CATEGORIES.INVALID_CATEGORY_IDS,
      });
    }

    const shopId = req.shop._id;

    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const categories = await categoryDAO.findAll(
        {
          shopId,
          _id: { $in: categoryIds.map((id) => new ObjectId(id)) },
        },
        { session },
      );

      if (categories.length !== categoryIds.length) {
        const error = new Error(Toasty.CATEGORIES.INVALID_CATEGORY_IDS);
        error.statusCode = HttpStatus.BAD_REQUEST;
        throw error;
      }

      const bulkOperations = categoryIds.map((id, index) => ({
        updateOne: {
          filter: {
            _id: new ObjectId(id),
            shopId,
          },
          update: {
            $set: { order: index + 1 },
          },
        },
      }));

      await categoryDAO.bulkWrite(bulkOperations, { session });
      await logActivity({
        req,
        session,
        shopId,
        userId: req.user._id,
        action: "CATEGORY_REORDERED",
        entityType: "CATEGORY",
        entityId: categoryIds[0],
        description: `Reordered ${categoryIds.length} categories`,
        metadata: {
          categoryIds,
        },
      });
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.CATEGORIES.ORDER_UPDATE_SUCCESS,
    });
  } catch (error) {
    handleError(res, filepath, "updateCategoryOrder", error, {
      body: req.body,
    });
  } finally {
    await session?.endSession();
  }
};

const deleteCategory = async (req, res) => {
  let session;
  try {
    const { categoryId } = req.params;

    if (!ObjectId.isValid(categoryId)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_ID,
      });
    }

    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const category = await categoryDAO.findOne(
        {
          _id: new ObjectId(categoryId),
          shopId: req.shop._id,
        },
        { session },
      );

      if (!category) {
        const error = new Error(Toasty.CATEGORIES.NOT_FOUND);
        error.statusCode = HttpStatus.NOT_FOUND;
        throw error;
      }

      // Check whether category has associated items.
      const hasItems = await itemDAO.exists(
        {
          shopId: req.shop._id,
          categoryId: category._id,
        },
        { session },
      );

      if (hasItems) {
        const error = new Error(Toasty.CATEGORIES.HAS_ITEMS);
        error.statusCode = HttpStatus.CONFLICT;
        throw error;
      }

      await categoryDAO.deleteById(category._id, { session });
      await logActivity({
        req,
        session,
        shopId: req.shop._id,
        userId: req.user._id,
        action: "CATEGORY_DELETED",
        entityType: "CATEGORY",
        entityId: category._id,
        description: `Deleted category: ${category.name}`,
        metadata: {
          name: category.name,
        },
      });
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.CATEGORIES.DELETE_SUCCESS,
    });
  } catch (error) {
    handleError(res, filepath, "deleteCategory", error, {
      params: req.params,
    });
  } finally {
    await session?.endSession();
  }
};

const publishShop = async (req, res) => {
  let session;

  try {
    const shopId = req.shop?._id;
    const { categories = [], items = [] } = req.body;

    if (!shopId || !Types.ObjectId.isValid(shopId)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_REQUEST,
      });
    }

    if (!Array.isArray(categories) || !Array.isArray(items)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_REQUEST,
      });
    }

    if (!categories.length) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.ONBOARDING.CATEGORIES_REQUIRED,
      });
    }

    if (!items.length) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.ONBOARDING.ITEMS_REQUIRED,
      });
    }

    // Validate categories
    const categoryNames = categories.map((category) =>
      typeof category === "string" ? category.trim() : category?.name?.trim(),
    );

    if (
      categoryNames.some((name) => !name || name.length < 2 || name.length > 60)
    ) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.CATEGORIES.INVALID_NAME,
      });
    }

    const normalizedCategoryNames = categoryNames.map((name) =>
      name.toLowerCase(),
    );

    if (new Set(normalizedCategoryNames).size !== categoryNames.length) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.CATEGORIES.NAME_ALREADY_EXISTS,
      });
    }

    // Validate items
    const normalizedItems = items.map((item) => ({
      name: item?.name?.trim(),
      price: item?.price,
      categoryName: item?.categoryName?.trim(),
    }));

    const invalidItem = normalizedItems.some(
      ({ name, price }) =>
        !name ||
        name.length < 2 ||
        name.length > 120 ||
        price === "" ||
        price === null ||
        price === undefined ||
        !Number.isFinite(Number(price)) ||
        Number(price) < 0 ||
        Number(price) > 10_000_000,
    );

    if (invalidItem) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.ONBOARDING.INVALID_ITEMS,
      });
    }

    const normalizedItemNames = normalizedItems.map(({ name }) =>
      name.toLowerCase(),
    );

    if (new Set(normalizedItemNames).size !== normalizedItemNames.length) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.ONBOARDING.DUPLICATE_ITEM_NAMES,
      });
    }

    // Validate item category associations
    const categoryNameSet = new Set(normalizedCategoryNames);

    const invalidCategory = normalizedItems.some(
      ({ categoryName }) =>
        categoryName && !categoryNameSet.has(categoryName.toLowerCase()),
    );

    if (invalidCategory) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.ONBOARDING.INVALID_ITEM_CATEGORY,
      });
    }

    // Start transaction
    session = await mongoose.startSession();

    let result;

    await session.withTransaction(async () => {
      // Find active shop
      const shop = await shopDAO.findOne(
        {
          _id: shopId,
          isActive: true,
        },
        { session },
      );

      if (!shop) {
        const error = new Error(Toasty.SHOP.NOT_FOUND);
        error.statusCode = HttpStatus.NOT_FOUND;
        throw error;
      }

      if (shop.isPublished) {
        const error = new Error(Toasty.ONBOARDING.ALREADY_PUBLISHED);
        error.statusCode = HttpStatus.CONFLICT;
        throw error;
      }

      // Create categories
      const categoryDocuments = categoryNames.map((name, index) => ({
        shopId,
        name,
        order: index,
        isActive: true,
      }));

      const createdCategories = await categoryDAO.bulkCreate(
        categoryDocuments,
        { session },
      );

      // Map category names to IDs
      const categoryMap = new Map(
        createdCategories.map((category) => [
          category.name.toLowerCase(),
          category._id,
        ]),
      );

      // Prepare items
      const itemDocuments = normalizedItems.map((item, index) => {
        const categoryId = item.categoryName
          ? categoryMap.get(item.categoryName.toLowerCase())
          : undefined;

        return {
          shopId,
          ...(categoryId && { categoryId }),
          name: item.name,
          price: Number(item.price),
          priceType: "fixed",
          isAvailable: true,
          order: index + 1,
        };
      });

      // Create items
      const createdItems = await itemDAO.bulkCreate(itemDocuments, {
        session,
      });

      // Update shop publishing status
      const publishResult = await shopDAO.updateOne(
        {
          _id: shopId,
          isActive: true,
          isPublished: false,
        },
        {
          $set: {
            isPublished: true,
            "onboarding.completed": true,
            "onboarding.completedAt": new Date(),
          },
        },
        { session },
      );

      if (!publishResult.modifiedCount) {
        const error = new Error(Toasty.ONBOARDING.PUBLISH_FAILED);
        error.statusCode = HttpStatus.CONFLICT;
        throw error;
      }
      // Fetch updated shop
      const updatedShop = await shopDAO.findOne({ _id: shopId }, { session });

      result = {
        shop: updatedShop,
        categories: createdCategories,
        items: createdItems,
      };
      await logActivity({
        req,
        session,
        shopId,
        userId: req.user._id,
        action: "SHOP_PUBLISHED",
        entityType: "SHOP",
        entityId: shopId,
        description: `Published shop: ${shop.shopName}`,
        metadata: {
          shopName: shop.shopName,
          categoryCount: createdCategories.length,
          itemCount: createdItems.length,
        },
      });
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.ONBOARDING.PUBLISH_SUCCESS,
      data: result,
    });
  } catch (error) {
    handleError(res, filepath, "publishShop", error, {
      body: {
        ...req.body,
        shopId: req.shop?._id,
      },
    });
  } finally {
    await session?.endSession();
  }
};

const updateShopProfile = async (req, res) => {
  let session;
  try {
    const { user, body } = req;

    if (!user?.shopId) {
      return res.status(404).json({
        success: false,
        message: Toasty.SHOP.NOT_FOUND,
      });
    }

    const allowedFields = [
      "shopName",
      "shopType",
      "mobile",
      "address",
      "city",
      "pincode",
    ];

    const payload = {};

    for (const field of allowedFields) {
      if (body[field] === undefined) continue;

      const value = body[field];

      payload[field] =
        typeof value === "string"
          ? field === "mobile"
            ? value.replace(/\D/g, "")
            : value.trim()
          : value;
    }

    if (!Object.keys(payload).length) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.SHOP.NO_CHANGES,
      });
    }

    let shop;
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      shop = await shopDAO.updateById(user.shopId, payload, { session });

      if (!shop) {
        const error = new Error(Toasty.SHOP.NOT_FOUND);
        error.statusCode = HttpStatus.NOT_FOUND;
        throw error;
      }
      if (payload.mobile !== undefined) {
        await userDAO.updateById(
          user._id,
          {
            contact: payload.mobile,
          },
          { session },
        );
      }

      await logActivity({
        req,
        session,
        shopId: user.shopId,
        userId: user._id,
        action: "SHOP_UPDATED",
        entityType: "SHOP",
        entityId: user.shopId,
        description: "Updated shop profile",
        metadata: {
          changes: payload,
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: Toasty.SHOP.UPDATE_SUCCESS,
      shop,
    });
  } catch (error) {
    handleError(res, filepath, "updateShopProfile", error, {
      body: req.body,
      shopId: req.user?.shopId,
    });
  } finally {
    await session?.endSession();
  }
};

const updateCategoryStatus = async (req, res) => {
  let session;
  try {
    const { categoryId } = req.params;
    const { isActive } = req.body;
    const shopId = req.shop._id;

    if (typeof isActive !== "boolean") {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.CATEGORY.INVALID_STATUS,
      });
    }
    let category;
    let notFound = false;
    let unchanged = false;

    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const existingCategory = await categoryDAO.findOne(
        { _id: categoryId, shopId },
        { session },
      );

      if (!existingCategory) {
        notFound = true;
        return;
      }

      if (existingCategory.isActive === isActive) {
        unchanged = true;
        return;
      }

      category = await categoryDAO.findOneAndUpdate(
        {
          _id: categoryId,
          shopId,
          isActive: existingCategory.isActive,
        },
        { $set: { isActive } },
        {
          session,
          new: true,
          runValidators: true,
        },
      );

      if (category) {
        await logActivity({
          req,
          session,
          shopId,
          userId: req.user._id,
          action: isActive ? "CATEGORY_ACTIVATED" : "CATEGORY_DEACTIVATED",
          entityType: "CATEGORY",
          entityId: category._id,
          description: `${isActive ? "Activated" : "Deactivated"} category: ${category.name}`,
          metadata: {
            name: category.name,
            previousStatus: existingCategory.isActive,
            newStatus: isActive,
          },
        });
      }
    });

    if (notFound) {
      const error = new Error(Toasty.CATEGORY.NOT_FOUND);
      error.statusCode = HttpStatus.CONFLICT;
      throw error;
    }

    if (unchanged) {
      return res.status(HttpStatus.OK).json({
        success: true,
        message: isActive
          ? Toasty.CATEGORY.ACTIVATED
          : Toasty.CATEGORY.DEACTIVATED,
      });
    }

    return res.status(HttpStatus.OK).json({
      success: true,
      message: isActive
        ? Toasty.CATEGORY.ACTIVATED
        : Toasty.CATEGORY.DEACTIVATED,
      category,
    });
  } catch (error) {
    handleError(res, filepath, "updateCategoryStatus", error, {
      params: req.params,
      body: req.body,
      shopId: req.shop._id,
    });
  } finally {
    await session?.endSession();
  }
};

const getItemsSummary = async (req, res) => {
  try {
    const shopId = req.shop._id;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "all");

    // Base filter: all items belonging to this shop.
    const baseFilter = { shopId };

    // Filters used only for listing and pagination.
    const itemFilter = {};

    if (search) {
      const searchRegex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );

      itemFilter.$or = [
        { name: searchRegex },
        { description: searchRegex },
        { tags: searchRegex },
      ];
    }

    if (category !== "all" && mongoose.Types.ObjectId.isValid(category)) {
      itemFilter.categoryId = new mongoose.Types.ObjectId(category);
    }

    const [itemResult, categoryResult] = await Promise.all([
      itemDAO.aggregate([
        {
          $match: baseFilter,
        },
        {
          $facet: {
            // Filtered and paginated items.
            items: [
              { $match: itemFilter },
              {
                $lookup: {
                  from: "categories",
                  localField: "categoryId",
                  foreignField: "_id",
                  as: "category",
                  pipeline: [{ $project: { _id: 1, name: 1 } }],
                },
              },
              { $sort: { order: 1, _id: 1 } },
              { $skip: (page - 1) * limit },
              { $limit: limit },
              {
                $unwind: {
                  path: "$category",
                  preserveNullAndEmptyArrays: true, // left join jaisa behave kare
                },
              },
              {
                $project: {
                  name: 1,
                  categoryId: 1,
                  categoryName: "$category.name",
                  foodType: 1,
                  images: 1,
                  description: 1,
                  priceType: 1,
                  price: 1,
                  mrp: 1,
                  unit: 1,
                  variants: 1,
                  isAvailable: 1,
                  isFeatured: 1,
                  stock: 1,
                  tags: 1,
                  order: 1,
                },
              },
            ],

            // Total count after search/category filters.
            total: [{ $match: itemFilter }, { $count: "count" }],

            // Stats across all items of this shop.
            stats: [
              {
                $group: {
                  _id: null,

                  total: { $sum: 1 },

                  live: {
                    $sum: {
                      $cond: [{ $eq: ["$isAvailable", true] }, 1, 0],
                    },
                  },

                  hidden: {
                    $sum: {
                      $cond: [{ $ne: ["$isAvailable", true] }, 1, 0],
                    },
                  },

                  lowStock: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $eq: ["$stock.track", true] },
                            {
                              $lte: [
                                { $ifNull: ["$stock.quantity", 0] },
                                LOW_STOCK_THRESHOLD,
                              ],
                            },
                          ],
                        },
                        1,
                        0,
                      ],
                    },
                  },
                },
              },
              {
                $project: {
                  _id: 0,
                  total: 1,
                  live: 1,
                  hidden: 1,
                  lowStock: 1,
                },
              },
            ],
          },
        },
      ]),

      categoryDAO.aggregate([
        {
          $match: { shopId },
        },
        {
          $facet: {
            categories: [
              { $sort: { order: 1, _id: 1 } },
              {
                $project: {
                  _id: 1,
                  name: 1,
                  isActive: 1,
                  order: 1,
                },
              },
            ],
          },
        },
      ]),
    ]);

    const itemData = itemResult[0] || {};
    const categoryData = categoryResult[0] || {};

    const stats = itemData.stats?.[0] || {
      total: 0,
      live: 0,
      hidden: 0,
      lowStock: 0,
    };

    return res.status(200).json({
      success: true,
      message: "Items summary fetched successfully.",
      data: {
        items: itemData.items || [],
        categories: categoryData.categories || [],
        stats,
        total: itemData.total?.[0]?.count || 0,
        page,
        limit,
        totalPages: Math.ceil((itemData.total?.[0]?.count || 0) / limit),
      },
    });
  } catch (error) {
    handleError(res, filepath, "getItemsSummary", error, {
      params: req.params,
      query: req.query,
    });
  }
};

const deleteItem = async (req, res) => {
  let session;
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_ID,
      });
    }
    let item;

    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      item = await itemDAO.findOne(
        {
          _id: new ObjectId(id),
          shopId: req.shop._id,
        },
        { session },
      );

      if (!item) {
        const error = new Error(Toasty.ITEMS.NOT_FOUND);
        error.statusCode = HttpStatus.NOT_FOUND;
        throw error;
      }

      await itemDAO.deleteById(item._id, { session });
      await logActivity({
        req,
        session,
        shopId: req.shop._id,
        userId: req.user._id,
        action: "ITEM_DELETED",
        entityType: "ITEM",
        entityId: item._id,
        description: `Deleted item: ${item.name}`,
        metadata: {
          name: item.name,
        },
      });
    });

    if (item.images.length) await Promise.all(item.images.map(deleteImage));

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.ITEMS.DELETE_SUCCESS,
    });
  } catch (error) {
    console.log(error);
    handleError(res, filepath, "deleteItem", error, {
      params: req.params,
      shopId: req.shop._id,
    });
  } finally {
    await session?.endSession();
  }
};

const updateItemAvailability = async (req, res) => {
  let session;
  try {
    const { itemId } = req.params;
    const { isAvailable } = req.body;

    const shopId = req.shop._id;

    if (typeof isAvailable !== "boolean") {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.ITEMS.INVALID_STATUS,
      });
    }

    let item;
    let notFound = false;
    let unchanged = false;

    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const existingItem = await itemDAO.findOne(
        { _id: itemId, shopId },
        { session },
      );

      if (!existingItem) {
        notFound = true;
        return;
      }

      if (existingItem.isAvailable === isAvailable) {
        unchanged = true;
        return;
      }

      item = await itemDAO.findOneAndUpdate(
        {
          _id: itemId,
          shopId,
          isAvailable: existingItem.isAvailable,
        },
        { $set: { isAvailable } },
        {
          session,
          new: true,
          runValidators: true,
        },
      );

      if (item) {
        await logActivity({
          req,
          session,
          shopId,
          userId: req.user._id,
          action: isAvailable ? "ITEM_AVAILABLE" : "ITEM_UNAVAILABLE",
          entityType: "ITEM",
          entityId: item._id,
          description: `${isAvailable ? "Marked available" : "Marked unavailable"}: ${item.name}`,
          metadata: {
            name: item.name,
            previousStatus: existingItem.isAvailable,
            newStatus: isAvailable,
          },
        });
      }
    });

    if (notFound) {
      return res.status(HttpStatus.NOT_FOUND).json({
        success: false,
        message: Toasty.ITEMS.NOT_FOUND,
      });
    }

    if (unchanged) {
      return res.status(HttpStatus.OK).json({
        success: true,
        message: isAvailable
          ? Toasty.ITEMS.AVAILABLE
          : Toasty.ITEMS.UNAVAILABLE,
      });
    }

    if (!item) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.ITEMS.INVALID_STATUS,
      });
    }

    return res.status(HttpStatus.OK).json({
      success: true,
      message: isAvailable ? Toasty.ITEMS.AVAILABLE : Toasty.ITEMS.UNAVAILABLE,
      item,
    });
  } catch (error) {
    handleError(res, filepath, "updateItemAvailability", error, {
      params: req.params,
      shopId: req.shop._id,
    });
  } finally {
    await session?.endSession();
  }
};

export default {
  createShop,
  createShopItems,
  editItem,
  createCategory,
  updateCategory,
  getCategories,
  updateCategoryOrder,
  deleteCategory,
  publishShop,
  updateShopProfile,
  updateCategoryStatus,
  getItemsSummary,
  deleteItem,
  updateItemAvailability,
};
