const Toasty = {
  DAO: {
    COLLECTION_NOT_FOUND: "Collection is required for BaseDAO",
  },
  COMMON: {
    INVALID_ID: "Invalid ID.",
    INTERNAL_SERVER_ERROR: "Internal server error.",
    REQUIRED_FIELDS: "All required fields must be provided.",
    INVALID_REQUEST: "Invalid request.",
    INVALID_EMAIL: "Please enter a valid email address.",
    INVALID_CONTACT: "Please enter a valid mobile number.",
  },

  RATE_LIMIT: {
    GLOBAL_LIMIT_EXCEEDED: "Too many requests. Try again later.",
    AUTH_LIMIT_EXCEEDED: "Too many attempts. Try again in 15 minutes.",
    PUBLIC_LIMIT_EXCEEDED: "Too many requests. Please slow down.",
  },

  AUTH: {
    ALL_FIELDS_REQUIRED: "All fields are required.",
    INVALID_CREDENTIALS: "Invalid email or password.",
    ACCESS_TOKEN_MISSING: "Access token is required.",
    INVALID_ACCESS_TOKEN: "Invalid access token.",
    TOKEN_EXPIRED: "Session expired. Please login again.",
    INVALID_TOKEN: "Invalid or expired reset token.",
    INVALID_REFRESH_TOKEN: "Invalid or expired session. Please login again.",
    USER_NOT_FOUND: "User not found.",
    USER_FETCHED: "User session fetched successfully.",
    USER_NOT_ACTIVE: "Your account is inactive. Please contact the shop owner.",
    OWNER_NOT_ACTIVE:
      "Your account is inactive. Please contact the administrator.",
    SHOP_NOT_ACTIVE: "This shop is inactive. Please contact the administrator.",
    LOGIN_SUCCESS: "Login successfully.",
    FORBIDDEN: "You don't have permission to perform this action",
    UNAUTHORIZED_ACCESS: "You are not authorized to access this resource.",
  },

  SHOP: {
    ACCESS_DENIED: "You do not have access to this shop.",
    REQUIRED_FIELDS_MISSING: "All required shop fields must be provided.",
    EMAIL_ALREADY_EXISTS: "Email address is already registered.",
    MOBILE_ALREADY_EXISTS: "Mobile number is already registered.",
    INVALID_SHOP_TYPE: "Invalid shop type.",
    NOT_FOUND: "Shop not found.",
    NOT_ACTIVE: "This shop is inactive. Please contact the administrator.",
    CREATED_SUCCESS: "Shop created successfully.",
    UPDATE_SUCCESS: "Shop updated successfully.",
    NO_CHANGES: "No changes provided.",
  },

  CATEGORY: {
    INVALID_STATUS: "Invalid category status.",
    NOT_FOUND: "Category not found.",
    ACTIVATED: "Category activated successfully.",
    DEACTIVATED: "Category hidden successfully.",
  },

  ONBOARDING: {
    CATEGORIES_REQUIRED: "At least one category is required.",
    ITEMS_REQUIRED: "At least one item is required.",
    INVALID_CATEGORIES: "Please provide valid categories.",
    INVALID_ITEMS: "Please provide valid items.",
    DUPLICATE_ITEM_NAMES: "Duplicate item names are not allowed.",
    INVALID_ITEM_CATEGORY: "An item contains an invalid category.",
    ALREADY_PUBLISHED: "Shop is already published.",
    PUBLISH_SUCCESS: "Your shop is now published.",
    PUBLISH_FAILED: "Unable to publish shop. Please try again.",
  },

  USER: {
    FORBIDDEN: "You do not have permission to perform this action.",
    NOT_OWNER: "Only the shop owner can perform this action.",
    NOT_ACTIVE: "This user is inactive.",
    NOT_FOUND: "User not found.",
  },

  CATEGORIES: {
    REQUIRED_FIELDS_MISSING: "At least one valid category is required.",
    INVALID_NAME: "Category name must be at least 2 characters.",
    NAME_ALREADY_EXISTS: "Category name already exists.",
    INVALID_ACTIVE_STATUS: "Invalid category active status.",
    UPDATE_FIELDS_REQUIRED: "At least one field is required to update.",
    INVALID_IDS: "Invalid category IDs.",
    INVALID_CATEGORY_IDS: "One or more categories are invalid.",
    NOT_FOUND: "Category not found.",
    HAS_ITEMS: "Cannot delete a category that contains items.",

    CREATED_SUCCESS: "Categories created successfully.",
    UPDATE_SUCCESS: "Category updated successfully.",
    DELETE_SUCCESS: "Category deleted successfully.",
    ORDER_UPDATE_SUCCESS: "Category order updated successfully.",
  },

  ITEMS: {
    REQUIRED_FIELDS_MISSING: "All required item fields must be provided.",
    NOT_FOUND: "Item not found.",
    CREATED_SUCCESS: "Items created successfully.",
    UPDATE_SUCCESS: "Item updated successfully.",
    DELETE_SUCCESS: "Item deleted successfully.",
    ORDER_UPDATE_SUCCESS: "Item order updated successfully.",
    INVALID_STATUS: "Invalid item status.",
    AVAILABLE: "Item marked as available successfully.",
    UNAVAILABLE: "Item marked as unavailable successfully.",
    NAME_EXIST: "Item name already exist.",
  },
  OTP: {
    SENT_SUCCESS: "Verification code sent successfully.",
    VERIFIED_SUCCESS: "OTP verified successfully.",

    INVALID: "Invalid verification code. Please try again.",
    EXPIRED: "Verification code has expired. Please request a new one.",
    VERIFICATION_FAILED: "OTP verification failed. Please try again.",

    RESEND_WAIT: "Please wait before requesting another OTP.",
    RESEND_LIMIT_EXCEEDED:
      "Maximum OTP resend attempts reached. Please try again later.",
    ATTEMPTS_EXCEEDED:
      "Maximum verification attempts reached. Please request a new OTP.",

    REQUIRED: "Verification code is required.",
    EMAIL_REQUIRED: "Email address is required.",

    FORGOT_OTP_SENT: "If an account exists, a code has been sent.",
  },
  PASSWORD: {
    PASSWORD_MISMATCH: "Password and confirm password do not match.",
    WEAK_PASSWORD:
      "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.",
    PASSWORD_SAME_AS_OLD:
      "New password cannot be the same as your current password.",
    PASSWORD_RESET_SUCCESS: "Your password has been reset successfully.",
  },
  EMAIL: {
    INVALID: "Please provide a valid email address.",
    ALREADY_EXISTS: "Email address is already registered.",
    SENT_SUCCESS: "Email sent successfully.",
    SEND_FAILED: "Unable to send email. Please try again.",

    VERIFICATION_REQUIRED: "Please verify your email before registering.",
    VERIFICATION_TOKEN_INVALID:
      "Email verification is invalid or has expired. Please verify your email again.",
  },
  THEME: {
    INVALID_THEME: "Invalid theme preference.",
    THEME_UPDATED: "Theme preference updated",
  },
  TEAM: {
    INVALID_ROLE: "Invalid member role.",
    CREATED_SUCCESS: "Team member created successfully.",
    UPDATE_SUCCESS: "Team member updated successfully.",
    DELETE_SUCCESS: "Team member deleted successfully.",
    STATUS_UPDATE_SUCCESS: "Member status updated successfully.",
    STATUS_UPDATE_FAILED:
      "Member status could not be updated. Please try again.",
    INVALID_STATUS: "Please provide a valid member status.",
    UNAUTHORIZED_ACTION: "You don't have permission to perform this action.",
    FETCHED: "Team members fetched successfully",
    MEMBER_NOT_FOUND: "Team member not found.",
  },
};

export default Toasty;
