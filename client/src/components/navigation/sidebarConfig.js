import { ROLES } from "@/constants/roles.constant";
import { PATHS } from "@/constants/routePaths";

export const SIDEBAR = {
  [ROLES.OWNER]: [
    { label: "Dashboard", to: PATHS.OWNER.DASHBOARD, icon: "ph-squares-four" },
    { label: "Shop Profile", to: PATHS.OWNER.SHOP, icon: "ph-storefront" },
    { label: "Categories", to: PATHS.OWNER.CATEGORIES, icon: "ph-tag" },
    { label: "Items", to: PATHS.OWNER.ITEMS, icon: "ph-fork-knife" },
    { label: "QR Code", to: PATHS.OWNER.QR, icon: "ph-qr-code" },
    { label: "Team", to: PATHS.OWNER.USERS, icon: "ph-users" },
    { label: "Analytics", to: PATHS.OWNER.REPORTS, icon: "ph-chart-bar" },
  ],
  [ROLES.MANAGER]: [
    {
      label: "Dashboard",
      to: PATHS.MANAGER.DASHBOARD,
      icon: "ph-squares-four",
    },
    { label: "Categories", to: PATHS.MANAGER.CATEGORIES, icon: "ph-tag" },
    { label: "Items", to: PATHS.MANAGER.ITEMS, icon: "ph-fork-knife" },
    { label: "QR Code", to: PATHS.MANAGER.QR, icon: "ph-qr-code" },
    { label: "Team", to: PATHS.MANAGER.USERS, icon: "ph-users" },
    { label: "Analytics", to: PATHS.MANAGER.REPORTS, icon: "ph-chart-bar" },
  ],
  [ROLES.STAFF]: [
    { label: "Dashboard", to: PATHS.STAFF.DASHBOARD, icon: "ph-squares-four" },
    { label: "Items", to: PATHS.STAFF.ITEMS, icon: "ph-fork-knife" },
  ],
};
