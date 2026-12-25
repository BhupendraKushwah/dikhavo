import { lazy } from "react";
import { ROLES } from "@/constants/roles.constant";
import { PATHS } from "@/constants/routePaths";

const AuthHandler = lazy(() => import("../AuthHandler"));
const DashboardLayout = lazy(() => import("@/layouts/DashboardLayout"));
const OwnerDashboard = lazy(() => import("@/pages/owner/Dashboard"));
const Team = lazy(() => import("@/pages/team/Team"));
const ManagerDashboard = lazy(() => import("@/pages/manager/Dashboard"));
const StaffDashboard = lazy(() => import("@/pages/staff/Dashboard"));
const SetupPage = lazy(() => import("@/components/onboarding/SetupPage.jsx"));
const Categories = lazy(() => import("../pages/owner/categories/Categories"));
const Items = lazy(() => import("../pages/shop/items/Items"));
const ShopProfile = lazy(() => import("../pages/shop/ShopProfile"));

const PrivateRoutes = [
  {
    element: <AuthHandler requireAuth />,
    children: [
      {
        element: <DashboardLayout />,
        children: [{ path: PATHS.PROFILE, element: <>Profile</> }],
      },
    ],
  },

  // OWNER
  {
    element: <AuthHandler requireAuth allowedRoles={[ROLES.OWNER]} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            path: "/setup",
            element: <SetupPage />,
          },
          { path: PATHS.OWNER.DASHBOARD, element: <OwnerDashboard /> },
          { path: PATHS.OWNER.SHOP, element: <ShopProfile /> },
          { path: PATHS.OWNER.CATEGORIES, element: <Categories /> },
          { path: PATHS.OWNER.ITEMS, element: <Items /> },
          { path: PATHS.OWNER.QR, element: <>QR Code</> },
          { path: PATHS.OWNER.USERS, element: <Team /> },
          { path: PATHS.OWNER.REPORTS, element: <>Analytics</> },
        ],
      },
    ],
  },

  // MANAGER
  {
    element: <AuthHandler requireAuth allowedRoles={[ROLES.MANAGER]} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: PATHS.MANAGER.DASHBOARD, element: <ManagerDashboard /> },
          { path: PATHS.MANAGER.CATEGORIES, element: <>Categories</> },
          { path: PATHS.MANAGER.ITEMS, element: <Items /> },
          { path: PATHS.MANAGER.QR, element: <>QR Code</> },
          { path: PATHS.MANAGER.USERS, element: <Team /> },
          { path: PATHS.MANAGER.REPORTS, element: <>Analytics</> },
        ],
      },
    ],
  },

  // STAFF
  {
    element: <AuthHandler requireAuth allowedRoles={[ROLES.STAFF]} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: PATHS.STAFF.DASHBOARD, element: <StaffDashboard /> },
          { path: PATHS.STAFF.ITEMS, element: <>Items</> },
        ],
      },
    ],
  },
];

export default PrivateRoutes;
