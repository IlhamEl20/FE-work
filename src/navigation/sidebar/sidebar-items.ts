import {
  CheckSquare,
  FolderOpen,
  Kanban,
  Lock,
  type LucideIcon,
  MessageCircle,
  ScrollText,
  UserRound,
  Users,
} from "lucide-react";

export type NavBadge = "new" | "updated" | "soon";

export interface NavSubItem {
  id: string;
  title: string;
  url: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
  requiredPermissions?: readonly string[];
}

interface NavItemBase {
  id: string;
  title: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
  requiredPermissions?: readonly string[];
}

export interface NavMainLinkItem extends NavItemBase {
  url: string;
  subItems?: never;
}

export interface NavMainParentItem extends NavItemBase {
  subItems: NavSubItem[];
}

export type NavMainItem = NavMainLinkItem | NavMainParentItem;

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Workspace",
    items: [
      {
        id: "file-manager",
        title: "File Manager",
        url: "/dashboard/file-manager",
        icon: FolderOpen,
        requiredPermissions: ["files.read"],
      },
      {
        id: "whatsapp",
        title: "WhatsApp",
        url: "/dashboard/whatsapp",
        icon: MessageCircle,
        requiredPermissions: ["whatsapp.manage"],
      },
      {
        id: "users",
        title: "Users",
        url: "/dashboard/users",
        icon: Users,
        requiredPermissions: ["users.read", "users.manage"],
      },
      {
        id: "roles",
        title: "Roles",
        url: "/dashboard/roles",
        icon: Lock,
        requiredPermissions: ["rbac.read", "rbac.manage"],
      },
      {
        id: "activity-log",
        title: "Activity Log",
        url: "/dashboard/activity-log",
        icon: ScrollText,
        requiredPermissions: ["activity_logs.read"],
      },
      {
        id: "profile",
        title: "Profile",
        url: "/dashboard/profile",
        icon: UserRound,
      },
    ],
  },
  {
    id: 2,
    label: "Coming soon",
    items: [
      {
        id: "kanban",
        title: "Kanban",
        url: "/dashboard/coming-soon",
        icon: Kanban,
        badge: "soon",
        disabled: true,
      },
      {
        id: "tasks",
        title: "Tasks",
        url: "/dashboard/coming-soon",
        icon: CheckSquare,
        badge: "soon",
        disabled: true,
      },
    ],
  },
];
