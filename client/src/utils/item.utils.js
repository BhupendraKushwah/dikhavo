export const LOW_STOCK_THRESHOLD = 5;

export const SCHEMA_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  DESCRIPTION_MAX: 1000,
  IMAGES_MAX: 5,
  PRICE_MAX: 10_000_000,
  UNIT_MAX: 20,
  VARIANTS_MAX: 20,
  VARIANT_LABEL_MAX: 40,
  SKU_MAX: 40,
  ATTRIBUTES_MAX: 15,
  ATTR_LABEL_MAX: 40,
  ATTR_VALUE_MAX: 100,
  TAGS_MAX: 10,
  TAG_MAX: 30,
};

export const SHOP_TYPE_META = {
  RESTAURANT: {
    label: "Restaurant",
    isFood: true,
    units: ["plate", "cup", "glass", "bowl", "piece", "box"],
    variantPresets: [
      { label: "Half / Full", items: ["Half", "Full"] },
      { label: "Regular / Large", items: ["Regular", "Large"] },
      { label: "S / M / L", items: ["Small", "Medium", "Large"] },
    ],
    attributeSuggestions: [
      { label: "Spice level", placeholder: "Medium, Mild, Hot" },
      { label: "Prep time", placeholder: "15 mins" },
      { label: "Serves", placeholder: "2 people" },
      { label: "Allergens", placeholder: "Dairy, Nuts" },
    ],
    namePlaceholder: "e.g., Paneer Tikka",
    descriptionPlaceholder:
      "Short note about flavor, ingredients, or serving...",
  },
  RETAIL: {
    label: "Kirana / Retail",
    isFood: false,
    units: ["kg", "g", "litre", "pack", "piece", "dozen"],
    variantPresets: [
      { label: "250g / 500g / 1kg", items: ["250g", "500g", "1kg"] },
      { label: "Pack of 2 / 4", items: ["Pack of 2", "Pack of 4"] },
      { label: "500ml / 1L", items: ["500ml", "1L"] },
    ],
    attributeSuggestions: [
      { label: "Brand", placeholder: "Tata, Amul, Fortune" },
      { label: "Shelf life", placeholder: "6 months" },
      { label: "Origin", placeholder: "Punjab" },
      { label: "Packaging", placeholder: "Sealed pouch" },
    ],
    namePlaceholder: "e.g., Basmati Rice",
    descriptionPlaceholder: "Brief product details customers should know...",
  },
  CLOTHING: {
    label: "Clothing",
    isFood: false,
    units: ["piece", "set", "pair"],
    variantPresets: [
      { label: "S / M / L / XL", items: ["S", "M", "L", "XL"] },
      { label: "Free Size", items: ["Free Size"] },
      { label: "M / L / XL / XXL", items: ["M", "L", "XL", "XXL"] },
    ],
    attributeSuggestions: [
      { label: "Fabric", placeholder: "100% Cotton" },
      { label: "Color", placeholder: "Ivory, Indigo" },
      { label: "Fit", placeholder: "Regular fit" },
      { label: "Wash care", placeholder: "Gentle machine wash" },
    ],
    namePlaceholder: "e.g., Cotton Kurta",
    descriptionPlaceholder: "Fabric feel, styling note, or occasion...",
  },
  SERVICE: {
    label: "Services",
    isFood: false,
    units: ["service", "hour", "session", "visit", "day"],
    variantPresets: [
      { label: "Basic / Standard / Pro", items: ["Basic", "Standard", "Pro"] },
      { label: "30m / 1hr", items: ["30 min", "1 hour"] },
    ],
    attributeSuggestions: [
      { label: "Duration", placeholder: "45 mins" },
      { label: "Warranty", placeholder: "30 days service warranty" },
      { label: "Mode", placeholder: "Home visit / In-store" },
      { label: "Includes", placeholder: "Inspection + cleanup" },
    ],
    namePlaceholder: "e.g., AC Deep Cleaning",
    descriptionPlaceholder: "What's included in this service...",
  },
  OTHER: {
    label: "General Shop",
    isFood: false,
    units: ["piece", "pack", "set", "box", "kg", "service"],
    variantPresets: [
      { label: "Small / Large", items: ["Small", "Large"] },
      { label: "Standard / Deluxe", items: ["Standard", "Deluxe"] },
    ],
    attributeSuggestions: [
      { label: "Brand", placeholder: "Brand name" },
      { label: "Warranty", placeholder: "1 year" },
      { label: "Material", placeholder: "Stainless steel" },
      { label: "Color", placeholder: "Matte black" },
    ],
    namePlaceholder: "e.g., Ceramic Mug",
    descriptionPlaceholder: "Short, helpful description for buyers...",
  },
};

export const SECTIONS = {
  BASICS: "basics",
  OPTIONS: "options",
  MORE: "more",
};

export const SECTION_FIELDS = {
  [SECTIONS.BASICS]: [
    "name",
    "categoryId",
    "foodType",
    "priceType",
    "price",
    "mrp",
    "unit",
    "description",
    "images",
  ],
  [SECTIONS.OPTIONS]: ["variants", "attributes"],
  [SECTIONS.MORE]: [
    "tags",
    "stock",
    "stockQuantity",
    "order",
    "isAvailable",
    "isFeatured",
  ],
};

export const formatRupee = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);

export const formatPrice = (item) => {
  if (item?.price == null || Number.isNaN(Number(item.price))) return "—";
  const base = formatRupee(Number(item.price));
  return item.unit ? `${base} / ${item.unit}` : base;
};

export const getStartingPrice = (item) => {
  if (item?.priceType === "on_request") return null;
  if (item?.variants?.length) {
    const nums = item.variants
      .map((v) => Number(v.price))
      .filter((n) => Number.isFinite(n) && n >= 0);
    if (nums.length) return Math.min(...nums);
  }
  const p = Number(item?.price);
  if (
    item?.price !== "" &&
    item?.price != null &&
    Number.isFinite(p) &&
    p >= 0
  ) {
    return p;
  }
  return null;
};

export const getDiscountPercent = (price, mrp) => {
  const p = Number(price);
  const m = Number(mrp);
  if (
    price === "" ||
    price == null ||
    mrp === "" ||
    mrp == null ||
    !Number.isFinite(p) ||
    !Number.isFinite(m) ||
    p <= 0 ||
    m <= p
  ) {
    return 0;
  }
  return Math.round((1 - p / m) * 100);
};

export const createEmptyFormValues = (shopType = "OTHER") => {
  const meta = SHOP_TYPE_META[shopType] || SHOP_TYPE_META.OTHER;
  return {
    name: "",
    categoryId: "",
    description: "",
    images: [],
    priceType: "fixed",
    price: "",
    mrp: "",
    unit: "",
    variants: [],
    attributes: [],
    foodType: meta.isFood ? "veg" : "",
    tags: [],
    stock: {
      track: shopType === "RETAIL" || shopType === "CLOTHING",
      quantity: "0",
    },
    isAvailable: true,
    isFeatured: false,
    order: "0",
  };
};

export const itemToFormValues = (item) => ({
  name: item?.name || "",
  categoryId: item?.categoryId || "",
  description: item?.description || "",
  images: item?.images ? item.images.map((img) => ({ ...img })) : [],
  priceType: item?.priceType || "fixed",
  price: item?.price != null ? String(item.price) : "",
  mrp: item?.mrp != null ? String(item.mrp) : "",
  unit: item?.unit || "",
  variants: (item?.variants || []).map((v) => ({
    label: v.label,
    price: v.price != null ? String(v.price) : "",
    mrp: v.mrp != null ? String(v.mrp) : "",
    sku: v.sku || "",
    isAvailable: v.isAvailable !== false,
  })),
  attributes: (item?.attributes || []).map((a) => ({
    label: a.label,
    value: a.value,
  })),
  foodType: item?.foodType || "",
  tags: item?.tags ? [...item.tags] : [],
  stock: {
    track: Boolean(item?.stock?.track),
    quantity: String(item?.stock?.quantity ?? 0),
  },
  isAvailable: item?.isAvailable !== false,
  isFeatured: Boolean(item?.isFeatured),
  order: String(item?.order ?? 0),
});

export const validateItemForm = (values) => {
  const errors = {};
  const trimmedName = values.name.trim();

  if (!trimmedName) {
    errors.name = "Item name is required.";
  } else if (trimmedName.length < SCHEMA_LIMITS.NAME_MIN) {
    errors.name = `Use at least ${SCHEMA_LIMITS.NAME_MIN} characters.`;
  } else if (trimmedName.length > SCHEMA_LIMITS.NAME_MAX) {
    errors.name = `Keep it under ${SCHEMA_LIMITS.NAME_MAX} characters.`;
  }

  if (values.description.length > SCHEMA_LIMITS.DESCRIPTION_MAX) {
    errors.description = `Maximum ${SCHEMA_LIMITS.DESCRIPTION_MAX} characters allowed.`;
  }

  if (values.images.length > SCHEMA_LIMITS.IMAGES_MAX) {
    errors.images = `Maximum ${SCHEMA_LIMITS.IMAGES_MAX} photos allowed.`;
  }

  const hasVariants = values.variants.length > 0;
  const priceNum = values.price.trim() === "" ? null : Number(values.price);
  const mrpNum = values.mrp.trim() === "" ? null : Number(values.mrp);

  if (values.priceType !== "on_request" && !hasVariants) {
    if (priceNum === null) {
      errors.price = "Enter a price or add variants.";
    } else if (!Number.isFinite(priceNum) || priceNum < 0) {
      errors.price = "Price must be 0 or higher.";
    } else if (priceNum > SCHEMA_LIMITS.PRICE_MAX) {
      errors.price = "Price exceeds allowed limit.";
    }
  } else if (
    priceNum !== null &&
    (!Number.isFinite(priceNum) || priceNum < 0)
  ) {
    errors.price = "Price must be 0 or higher.";
  }

  if (mrpNum !== null) {
    if (!Number.isFinite(mrpNum) || mrpNum < 0) {
      errors.mrp = "MRP must be 0 or higher.";
    } else if (
      priceNum !== null &&
      Number.isFinite(priceNum) &&
      mrpNum < priceNum
    ) {
      errors.mrp = "MRP must be ≥ price.";
    } else if (mrpNum > SCHEMA_LIMITS.PRICE_MAX) {
      errors.mrp = "MRP exceeds allowed limit.";
    }
  }

  if (values.unit.trim().length > SCHEMA_LIMITS.UNIT_MAX) {
    errors.unit = `Max ${SCHEMA_LIMITS.UNIT_MAX} characters.`;
  }

  if (values.variants.length > SCHEMA_LIMITS.VARIANTS_MAX) {
    errors.variants = `Maximum ${SCHEMA_LIMITS.VARIANTS_MAX} variants allowed.`;
  }

  const variantRowErrors = {};
  values.variants.forEach((v, idx) => {
    const rowErr = {};
    if (!v.label.trim()) {
      rowErr.label = "Label required";
    } else if (v.label.trim().length > SCHEMA_LIMITS.VARIANT_LABEL_MAX) {
      rowErr.label = `Max ${SCHEMA_LIMITS.VARIANT_LABEL_MAX} chars`;
    }
    const vp = String(v.price ?? "").trim() === "" ? null : Number(v.price);
    if (vp === null || !Number.isFinite(vp) || vp < 0) {
      rowErr.price = "Valid price required";
    } else if (vp > SCHEMA_LIMITS.PRICE_MAX) {
      rowErr.price = "Price exceeds allowed limit.";
    }
    const vm = String(v.mrp ?? "").trim() === "" ? null : Number(v.mrp);
    if (vm !== null) {
      if (!Number.isFinite(vm) || vm < 0) {
        rowErr.mrp = "Valid MRP required";
      } else if (vp !== null && Number.isFinite(vp) && vm < vp) {
        rowErr.mrp = "MRP ≥ price";
      } else if (vm > SCHEMA_LIMITS.PRICE_MAX) {
        rowErr.mrp = "MRP exceeds allowed limit.";
      }
    }
    if (Object.keys(rowErr).length) {
      variantRowErrors[idx] = rowErr;
    }
  });
  if (Object.keys(variantRowErrors).length) {
    errors.variantRows = variantRowErrors;
    errors.variants = errors.variants || "Fix highlighted variant fields.";
  }
  if (values.attributes.length > SCHEMA_LIMITS.ATTRIBUTES_MAX) {
    errors.attributes = `Maximum ${SCHEMA_LIMITS.ATTRIBUTES_MAX} details allowed.`;
  }
  const attrRowErrors = {};
  values.attributes.forEach((a, idx) => {
    const rowErr = {};
    if (!a.label.trim()) rowErr.label = "Label required";
    if (!a.value.trim()) rowErr.value = "Value required";
    if (Object.keys(rowErr).length) attrRowErrors[idx] = rowErr;
  });
  if (Object.keys(attrRowErrors).length) {
    errors.attributeRows = attrRowErrors;
    errors.attributes =
      errors.attributes || "Complete or remove empty details.";
  }

  if (values.tags.length > SCHEMA_LIMITS.TAGS_MAX) {
    errors.tags = `Maximum ${SCHEMA_LIMITS.TAGS_MAX} tags allowed.`;
  }

  if (values.stock.track) {
    const q = Number(values.stock.quantity);
    if (
      String(values.stock.quantity).trim() === "" ||
      !Number.isFinite(q) ||
      q < 0
    ) {
      errors.stockQuantity = "Enter 0 or higher.";
    }
  }

  if (values.order.trim() !== "" && !Number.isFinite(Number(values.order))) {
    errors.order = "Must be a valid number.";
  }

  return errors;
};

export const formValuesToItemPayload = (values, existing) => {
  const cleanedVariants = values.variants.map((v) => ({
    label: v.label.trim(),
    price: Number(v.price),
    mrp:
      v.mrp !== undefined && v.mrp !== null && String(v.mrp).trim() !== ""
        ? Number(v.mrp)
        : null,
    sku: v.sku?.trim() || undefined,
    isAvailable: v.isAvailable !== false,
  }));

  const cleanedAttributes = values.attributes.map((a) => ({
    label: a.label.trim(),
    value: a.value.trim(),
  }));

  const priceNum =
    values.priceType === "on_request" || values.price.trim() === ""
      ? cleanedVariants.length
        ? Math.min(...cleanedVariants.map((v) => v.price))
        : null
      : Number(values.price);

  const mrpNum =
    values.priceType === "on_request" || values.mrp.trim() === ""
      ? null
      : Number(values.mrp);

  return {
    id: existing?.id || `item-${Date.now()}`,
    categoryId: values.categoryId || null,
    name: values.name.trim(),
    description: values.description.trim() || undefined,
    images: values.images.slice(0, SCHEMA_LIMITS.IMAGES_MAX),
    priceType: values.priceType,
    price: priceNum,
    mrp: mrpNum,
    unit: values.unit.trim().toLowerCase() || undefined,
    variants: cleanedVariants,
    attributes: cleanedAttributes,
    foodType: values.foodType ? values.foodType : null,
    tags: values.tags.slice(0, SCHEMA_LIMITS.TAGS_MAX),
    stock: {
      track: values.stock.track,
      quantity: values.stock.track
        ? Math.max(0, Number(values.stock.quantity || 0))
        : 0,
    },
    isAvailable: values.isAvailable,
    isFeatured: values.isFeatured,
    order: values.order.trim() === "" ? 0 : Number(values.order),
    updatedAt: new Date().toISOString(),
    createdAt: existing?.createdAt || new Date().toISOString(),
  };
};
