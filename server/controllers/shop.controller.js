const filepath = "server/controllers/shop.controller.js";
import mongoose, { Types } from "mongoose";
import Toasty from "../constants/toasty.constant.js";
import HttpStatus from "../constants/http-status.constant.js";
import { categoryDAO, itemDAO, shopDAO, userDAO } from "../dao/index.js";
import { hashPassword } from "../utils/password.utils.js";
import handleError from "../utils/error.utils.js";
import { verifyEmailVerificationToken } from "../utils/token.utils.js";

const { ObjectId } = Types;

const createShop = async (req, res) => {
  const { body } = req;
  let user;
  let shop;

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

    shop = await shopDAO.create(shopObj);
    user = await userDAO.create({
      ...userObj,
      shopId: shop._id,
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
    if (user?._id) await userDAO.deleteById(user._id);
    if (shop?._id) await shopDAO.deleteById(shop._id);

    handleError(res, filepath, "createShop", error, {
      body: {
        email: body.email,
        shopName: body.shopName,
      },
    });
  }
};

const createShopItems = async (req, res) => {
  try {
    console.log(req.params, req.body);
  } catch (error) {}
};

const createCategory = async (req, res) => {
  try {
    const { categories = [] } = req.body;
    if (!categories.length || categories.some((c) => !c.name?.trim())) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.CATEGORIES.REQUIRED_FIELDS_MISSING,
      });
    }

    if (categories.some((c) => !c.image?.trim())) {
      // Need to implement after client req
    }

    const lastCategory = await categoryDAO.findOne(
      { shopId: req.shop._id },
      {
        sort: "-order",
        select: "order",
        lean: true,
      },
    );

    const categoryPayload = categories.map((c, idx) => ({
      shopId: req.shop._id,
      name: c.name,
      description: c.description,
      order: lastCategory ? lastCategory.order + (idx + 1) : idx + 1,
      isActive: true,
    }));

    const createdCategories = await categoryDAO.bulkCreate(categoryPayload, {
      return: true,
    });

    res.status(HttpStatus.CREATED).send({
      success: true,
      message: Toasty.CATEGORIES.CREATED_SUCCESS,
      data: createdCategories,
    });
  } catch (error) {
    handleError(res, filepath, "createCategory", error, {
      params: req.params,
      body: req.body,
    });
  }
};

const updateCategory = async (req, res) => {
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

    const category = await categoryDAO.findOne({
      _id: new ObjectId(categoryId),
      shopId: req.shop._id,
    });

    if (!category) {
      return res.status(HttpStatus.NOT_FOUND).json({
        success: false,
        message: Toasty.CATEGORIES.NOT_FOUND,
      });
    }

    // Check duplicate name only when the name is being changed.
    if (updateData.name) {
      const existingCategory = await categoryDAO.findOne({
        shopId: req.shop._id,
        _id: { $ne: category._id },
        name: updateData.name,
      });

      if (existingCategory) {
        return res.status(HttpStatus.CONFLICT).json({
          success: false,
          message: Toasty.CATEGORIES.NAME_ALREADY_EXISTS,
        });
      }
    }

    const data = await categoryDAO.updateById(category._id, updateData, {
      return: true,
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.CATEGORIES.UPDATE_SUCCESS,
      data,
    });
  } catch (error) {
    handleError(res, filepath, "updateCategory", error, {
      params: req.params,
      body: req.body,
    });
  }
};

const getCategories = async (req, res) => {
  try {
    const filter = { shopId: req.shop._id };
    if (["true", "false"].includes(req.query.isActive)) {
      filter.isActive = req.query.isActive === "true";
    }
    const categories = await categoryDAO.findAll(filter, { lean: true });

    return res.status(HttpStatus.OK).send({
      success: true,
      data: categories,
    });
  } catch (error) {
    handleError(res, filepath, "getCategories", error, {
      params: req.params,
      body: req.body,
    });
  }
};

const updateCategoryOrder = async (req, res) => {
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

    const categories = await categoryDAO.findAll({
      shopId,
      _id: { $in: categoryIds.map((id) => new ObjectId(id)) },
    });

    if (categories.length !== categoryIds.length) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.CATEGORIES.INVALID_CATEGORY_IDS,
      });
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

    await categoryDAO.bulkWrite(bulkOperations);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.CATEGORIES.ORDER_UPDATE_SUCCESS,
    });
  } catch (error) {
    handleError(res, filepath, "updateCategoryOrder", error, {
      body: req.body,
    });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    if (!ObjectId.isValid(categoryId)) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: Toasty.COMMON.INVALID_ID,
      });
    }

    const category = await categoryDAO.findOne({
      _id: new ObjectId(categoryId),
      shopId: req.shop._id,
    });

    if (!category) {
      return res.status(HttpStatus.NOT_FOUND).json({
        success: false,
        message: Toasty.CATEGORIES.NOT_FOUND,
      });
    }

    // Check whether category has associated items.
    const hasItems = await itemDAO.exists({
      shopId: req.shop._id,
      categoryId: category._id,
    });

    if (hasItems) {
      return res.status(HttpStatus.CONFLICT).json({
        success: false,
        message: Toasty.CATEGORIES.HAS_ITEMS,
      });
    }

    await categoryDAO.deleteById(category._id);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: Toasty.CATEGORIES.DELETE_SUCCESS,
    });
  } catch (error) {
    handleError(res, filepath, "deleteCategory", error, {
      params: req.params,
    });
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

export default {
  createShop,
  createShopItems,
  createCategory,
  updateCategory,
  getCategories,
  updateCategoryOrder,
  deleteCategory,
  publishShop,
};
