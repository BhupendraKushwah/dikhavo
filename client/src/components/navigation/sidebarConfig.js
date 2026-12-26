import { ROLES } from "@/constants/roles.constant";
import { PATHS } from "@/constants/routePaths";

export const SIDEBAR = {
  [ROLES.OWNER]: [
    {
      title: "OVERVIEW",
      items: [
        {
          label: "Dashboard",
          to: PATHS.OWNER.DASHBOARD,
          icon: "ph-squares-four",
        },
        {
          label: "Analytics",
          to: PATHS.OWNER.REPORTS,
          icon: "ph-chart-bar",
        },
      ],
    },
    {
      title: "CATALOG",
      items: [
        {
          label: "Categories",
          to: PATHS.OWNER.CATEGORIES,
          icon: "ph-tag",
        },
        {
          label: "Items",
          to: PATHS.OWNER.ITEMS,
          icon: "ph-package",
        },
      ],
    },
    {
      title: "STORE",
      items: [
        {
          label: "Shop Profile",
          to: PATHS.OWNER.SHOP,
          icon: "ph-storefront",
        },
        {
          label: "QR Code",
          to: PATHS.OWNER.QR,
          icon: "ph-qr-code",
        },
      ],
    },
    {
      title: "MANAGEMENT",
      items: [
        {
          label: "Team",
          to: PATHS.OWNER.USERS,
          icon: "ph-users",
        },
      ],
    },
  ],

  [ROLES.MANAGER]: [
    {
      title: "OVERVIEW",
      items: [
        {
          label: "Dashboard",
          to: PATHS.MANAGER.DASHBOARD,
          icon: "ph-squares-four",
        },
        {
          label: "Analytics",
          to: PATHS.MANAGER.REPORTS,
          icon: "ph-chart-bar",
        },
      ],
    },
    {
      title: "CATALOG",
      items: [
        {
          label: "Categories",
          to: PATHS.MANAGER.CATEGORIES,
          icon: "ph-tag",
        },
        {
          label: "Items",
          to: PATHS.MANAGER.ITEMS,
          icon: "ph-package",
        },
      ],
    },
    {
      title: "STORE",
      items: [
        {
          label: "QR Code",
          to: PATHS.MANAGER.QR,
          icon: "ph-qr-code",
        },
      ],
    },
    {
      title: "MANAGEMENT",
      items: [
        {
          label: "Team",
          to: PATHS.MANAGER.USERS,
          icon: "ph-users",
        },
      ],
    },
  ],

  [ROLES.STAFF]: [
    {
      title: "OVERVIEW",
      items: [
        {
          label: "Dashboard",
          to: PATHS.STAFF.DASHBOARD,
          icon: "ph-squares-four",
        },
      ],
    },
    {
      title: "CATALOG",
      items: [
        {
          label: "Items",
          to: PATHS.STAFF.ITEMS,
          icon: "ph-package",
        },
      ],
    },
  ],
};
