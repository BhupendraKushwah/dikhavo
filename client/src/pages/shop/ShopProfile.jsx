import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { QRSpinner } from "@/components/common/Loader";
import CustomInputField from "@/components/common/custom-fields/CustomInputField";
import axios from "@/services/api/axios";
import useAuth from "@/context/auth/useAuth";
import toasty from "@/utils/toasty.utils";

const SHOP_TYPES = {
  RESTAURANT: "Restaurant",
  RETAIL: "Retail shop",
  SERVICE: "Service",
  OTHER: "Other",
};

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const ShopProfile = () => {
  const { user, shop, updateAuth } = useAuth();
  const canEdit = user?.role === "OWNER";

  const [saving, setSaving] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, dirtyFields },
  } = useForm({
    mode: "onTouched",
    defaultValues: shop,
  });

  const ownerName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "—";

  const onSubmit = async (values) => {
    const cleaned = {
      shopName: values.shopName.trim(),
      shopType: values.shopType,
      mobile: values.mobile.replace(/[^\d]/g, ""),
      address: values.address.trim(),
      city: values.city.trim(),
      pincode: values.pincode.trim(),
    };

    const payload = Object.fromEntries(
      Object.entries(cleaned).filter(([key]) => dirtyFields[key]),
    );

    if (!Object.keys(payload).length) return;

    try {
      setSaving(true);

      const { data } = await axios.patch("/shop/profile", payload);

      if (!data.success) {
        throw new Error(data.message || "Unable to update profile.");
      }

      const updatedShop = data.shop || {
        ...shop,
        ...payload,
        updatedAt: new Date().toISOString(),
      };

      updateAuth({ user, shop: updatedShop });
      reset(updatedShop);
      toasty.success(data.message || "Business profile updated successfully.");
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to update business profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (shop) {
      reset(shop);
    }
  }, [shop, reset]);
  return (
    <div className="min-h-full bg-background pb-8 text-text-primary">
      <div className="mx-auto max-w-8xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Business Profile
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Manage your business identity and information.
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${
              shop.isActive
                ? "bg-green-50 text-green-700"
                : "bg-gray-100 text-gray-500"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                shop.isActive ? "bg-green-500" : "bg-gray-400"
              }`}
            />
            {shop.isActive ? "Active" : "Inactive"}
          </div>
        </header>

        {/* Business hero */}
        <section className="relative isolate overflow-hidden rounded-3xl border border-rose-border bg-surface p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-12 -top-24 -z-10 size-64 rounded-full bg-rose-light/70 blur-3xl" />

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-white shadow-sm">
              {getInitials(shop.shopName) || (
                <i className="ph ph-storefront text-3xl" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-bold tracking-tight">
                {shop.shopName}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-text-muted">
                <span>{SHOP_TYPES[shop.shopType] || "Business"}</span>
                <span className="size-1 rounded-full bg-field" />
                <span>{shop.city?.toUpperCase() || "Location not added"}</span>
              </div>

              <p className="mt-3 text-sm text-text-muted">
                Your business profile is your digital identity.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:w-56 sm:grid-cols-1">
              <HeroMeta
                icon="ph-calendar-blank"
                label="Created on"
                value={formatDate(shop.createdAt)}
              />
              <HeroMeta
                icon="ph-clock-counter-clockwise"
                label="Last updated"
                value={formatDate(shop.updatedAt)}
              />
            </div>
          </div>
        </section>

        {/* Bento form */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Business details */}
            <BentoCard
              className="lg:col-span-12"
              icon="ph-storefront"
              title="Business details"
              description="Basic information about your business."
              accent="purple"
            >
              <div className="grid gap-4 md:grid-cols-2">
                <CustomInputField
                  control={control}
                  name="shopName"
                  label="Business name"
                  placeholder="Enter business name"
                  rules={{
                    required: "Business name is required.",
                    validate: (value) =>
                      (value.trim().length >= 2 && value.trim().length <= 80) ||
                      "Name must be 2 to 80 characters.",
                  }}
                />

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Business type</label>

                  <div className="relative">
                    <select
                      {...register("shopType", {
                        required: "Select a business type.",
                      })}
                      className="h-11 w-full appearance-none rounded-xl border border-rose-border bg-background px-3 pr-10 text-sm outline-none transition focus:border-focus focus:ring-2 focus:ring-focus/10"
                    >
                      {Object.entries(SHOP_TYPES).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>

                    <i className="ph ph-caret-down pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
                  </div>

                  {errors.shopType && (
                    <p className="text-xs text-red-500">
                      {errors.shopType.message}
                    </p>
                  )}
                </div>
              </div>
            </BentoCard>

            {/* Contact */}
            <BentoCard
              className="lg:col-span-4"
              icon="ph-phone"
              title="Contact information"
              description="How customers can reach you."
              accent="coral"
            >
              <CustomInputField
                control={control}
                name="mobile"
                label="Phone number"
                placeholder="Include country code"
                type="tel"
                rules={{
                  required: "Phone number is required.",
                  validate: (value) => {
                    const digits = value.replace(/\D/g, "");

                    return (
                      (digits.length >= 7 && digits.length <= 15) ||
                      "Enter a valid phone number."
                    );
                  },
                }}
              />
            </BentoCard>

            {/* Location */}
            <BentoCard
              className="lg:col-span-8"
              icon="ph-map-pin"
              title="Business location"
              description="Where customers can find your business."
              accent="coral"
            >
              <div className="space-y-4">
                <CustomInputField
                  control={control}
                  name="address"
                  label="Street address"
                  placeholder="Building, street, area"
                  rules={{
                    required: "Address is required.",
                    validate: (value) =>
                      (value.trim().length >= 5 &&
                        value.trim().length <= 200) ||
                      "Address must be 5 to 200 characters.",
                  }}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <CustomInputField
                    control={control}
                    name="city"
                    label="City"
                    placeholder="Enter city"
                    rules={{
                      required: "City is required.",
                      validate: (value) =>
                        !!value.trim() || "City is required.",
                    }}
                  />

                  <CustomInputField
                    control={control}
                    name="pincode"
                    label="Postal code"
                    placeholder="Enter postal code"
                    rules={{
                      required: "Postal code is required.",
                      validate: (value) =>
                        /^[a-zA-Z0-9 -]{3,12}$/.test(value.trim()) ||
                        "Enter a valid postal code.",
                    }}
                  />
                </div>
              </div>
            </BentoCard>

            {/* Owner */}
            <BentoCard
              className="lg:col-span-6"
              icon="ph-user-circle"
              title="Owner information"
              description="Primary business owner details."
              accent="purple"
            >
              <div className="space-y-4">
                <ReadOnlyField
                  label="Owner name"
                  value={ownerName}
                  icon="ph-user"
                />

                <ReadOnlyField
                  label="Email address"
                  value={user?.email || user?.emailId || "—"}
                  icon="ph-envelope-simple"
                />
              </div>
            </BentoCard>

            {/* Account */}
            <BentoCard
              className="lg:col-span-6"
              icon="ph-shield-check"
              title="Account information"
              description="Your business account activity."
              accent="purple"
            >
              <div className="space-y-3">
                <AccountMeta
                  icon="ph-calendar-blank"
                  label="Account created"
                  value={formatDate(shop.createdAt)}
                />

                <AccountMeta
                  icon="ph-clock-counter-clockwise"
                  label="Last updated"
                  value={formatDate(shop.updatedAt)}
                />
              </div>
            </BentoCard>
          </div>

          {/* Save bar */}
          {canEdit && (
            <div className="mt-5 flex flex-col-reverse items-center justify-between gap-3 rounded-2xl border border-rose-border bg-surface p-4 sm:flex-row sm:px-5">
              <p className="text-xs text-text-muted">
                <i className="ph ph-info mr-1" />
                Your changes will be reflected in your business profile.
              </p>

              <button
                type="submit"
                disabled={!isDirty || saving}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {saving ? (
                  <QRSpinner size={20} tone="light" label={"Saving..."} />
                ) : (
                  <>
                    <i className="ph ph-floppy-disk text-lg" /> Save changes
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

/* -------------------------------- Components -------------------------------- */

const BentoCard = ({
  icon,
  title,
  description,
  children,
  className = "",
  accent = "purple",
}) => {
  const iconStyle =
    accent === "coral"
      ? "bg-rose-light text-accent"
      : "bg-purple-50 text-primary";

  return (
    <section
      className={`min-w-0 rounded-2xl border border-rose-border/80 bg-surface p-5 transition-shadow duration-200 hover:shadow-sm sm:p-6 ${className}`}
    >
      <div className="mb-5 flex items-start gap-3">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
        >
          <i className={`ph ${icon} text-xl`} />
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-bold tracking-tight">{title}</h3>
          <p className="mt-1 text-xs text-text-muted">{description}</p>
        </div>
      </div>

      {children}
    </section>
  );
};

const HeroMeta = ({ icon, label, value }) => (
  <div className="flex items-center gap-2.5 rounded-xl bg-background/70 p-3">
    <i className={`ph ${icon} text-xl text-primary`} />

    <div className="min-w-0">
      <p className="text-[10px] text-text-muted">{label}</p>
      <p className="truncate text-xs font-semibold">{value}</p>
    </div>
  </div>
);

const ReadOnlyField = ({ label, value, icon }) => (
  <div className="space-y-1.5">
    <label className="text-xs font-medium text-text-muted">{label}</label>

    <div className="flex min-h-11 items-center gap-3 rounded-xl border border-rose-border bg-background px-3">
      <i className={`ph ${icon} text-lg text-text-muted`} />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">
        {value}
      </span>
      <i className="ph ph-lock-simple text-sm text-text-muted" />
    </div>
  </div>
);

const AccountMeta = ({ icon, label, value }) => (
  <div className="flex items-center gap-3 rounded-xl bg-background p-3.5">
    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-light text-primary">
      <i className={`ph ${icon} text-lg`} />
    </div>

    <div className="min-w-0">
      <p className="text-xs text-text-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  </div>
);

export default ShopProfile;
