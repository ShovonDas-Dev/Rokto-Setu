import type { IconType } from "react-icons";
import {
  LuLayoutDashboard,
  LuUsers,
  LuDroplet,
  LuHandCoins,
  LuUser,
  LuCirclePlus,
  LuHandHeart,
  LuList,
  LuClipboardList,
  LuShieldCheck,
  LuSearch,
  LuHeart,
} from "react-icons/lu";

export type DashboardNavItem = {
  label: string;
  href: string;
  icon: IconType;
};

export type DashboardNavSection = {
  title: string;
  items: DashboardNavItem[];
};

export const adminNav: DashboardNavSection[] = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard/admin/dashboard",
        icon: LuLayoutDashboard,
      },
    ],
  },
  {
    title: "Management",
    items: [
      { label: "People", href: "/dashboard/admin/all-users", icon: LuUsers },
      {
        label: "All Requests",
        href: "/dashboard/admin/all-requests",
        icon: LuClipboardList,
      },
      { label: "Funding", href: "/dashboard/admin/funding", icon: LuHandCoins },
    ],
  },
  {
    title: "Account",
    items: [{ label: "Profile", href: "/profile", icon: LuUser }],
  },
];

export const volunteerNav: DashboardNavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LuLayoutDashboard },
    ],
  },
  {
    title: "Management",
    items: [
      {
        label: "Volunteer Workspace",
        href: "/dashboard/volunteer",
        icon: LuLayoutDashboard,
      },
      {
        label: "All Blood Requests",
        href: "/dashboard/volunteer/all-blood-donation-request",
        icon: LuDroplet,
      },
      {
        label: "Funding",
        href: "/dashboard/volunteer/funding",
        icon: LuHandCoins,
      },
    ],
  },
  {
    title: "Discover",
    items: [
      { label: "Find a donor", href: "/search", icon: LuSearch },
      { label: "Open requests", href: "/donation-requests", icon: LuHeart },
    ],
  },
  {
    title: "Account",
    items: [{ label: "Profile", href: "/profile", icon: LuUser }],
  },
];

export const donorNav: DashboardNavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard/donor", icon: LuLayoutDashboard },
    ],
  },
  {
    title: "My Requests",
    items: [
      {
        label: "My Req",
        href: "/dashboard/donor/my-donation-requests",
        icon: LuList,
      },
      {
        label: "Create Request",
        href: "/dashboard/donor/create-donation-request",
        icon: LuCirclePlus,
      },
      {
        label: "Donations",
        href: "/dashboard/donor/donations",
        icon: LuHandHeart,
      },
    ],
  },
  {
    title: "Account",
    items: [{ label: "Profile", href: "/profile", icon: LuUser }],
  },
];

export function getNavForRole(role: "admin" | "volunteer" | "donor") {
  if (role === "admin") return adminNav;
  if (role === "volunteer") return volunteerNav;
  return donorNav;
}

export const roleMeta: Record<
  "admin" | "volunteer" | "donor",
  { label: string; description: string; icon: IconType }
> = {
  admin: {
    label: "Admin",
    description: "Manage users, requests, and funding",
    icon: LuShieldCheck,
  },
  volunteer: {
    label: "Volunteer",
    description: "Monitor and update donation requests",
    icon: LuDroplet,
  },
  donor: {
    label: "Donor",
    description: "Create and track your donation requests",
    icon: LuDroplet,
  },
};
