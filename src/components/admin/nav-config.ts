import {
  Award,
  BarChart3,
  Building2,
  Eye,
  FileText,
  FolderTree,
  Handshake,
  History,
  Image as ImageIcon,
  Images,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  MessageSquareQuote,
  Navigation,
  PanelBottom,
  SearchCheck,
  Settings,
  Sparkles,
  Users,
  Wrench,
  Briefcase,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";

export type AdminNavItem = { href: string; key: string; icon: LucideIcon; permission: Permission; badge?: "unread" };
export type AdminNavGroup = { key: string; items: AdminNavItem[] };

/** Sidebar structure. Labels live in messages (admin.nav.*); items are filtered by permission. */
export const ADMIN_NAV: AdminNavGroup[] = [
  { key: "overview", items: [{ href: "/admin", key: "dashboard", icon: LayoutDashboard, permission: "dashboard:view" }] },
  {
    key: "homepage",
    items: [
      { href: "/admin/sections", key: "sections", icon: LayoutGrid, permission: "content:edit" },
      { href: "/admin/hero", key: "hero", icon: Sparkles, permission: "content:edit" },
    ],
  },
  {
    key: "content",
    items: [
      { href: "/admin/about", key: "about", icon: Building2, permission: "content:edit" },
      { href: "/admin/vision-mission", key: "visionMission", icon: Eye, permission: "content:edit" },
      { href: "/admin/services", key: "services", icon: Wrench, permission: "content:edit" },
      { href: "/admin/projects", key: "projects", icon: Briefcase, permission: "content:edit" },
      { href: "/admin/categories", key: "categories", icon: FolderTree, permission: "content:edit" },
      { href: "/admin/works", key: "works", icon: Images, permission: "content:edit" },
      { href: "/admin/statistics", key: "statistics", icon: BarChart3, permission: "content:edit" },
      { href: "/admin/clients", key: "clients", icon: Handshake, permission: "content:edit" },
      { href: "/admin/certificates", key: "certificates", icon: Award, permission: "content:edit" },
      { href: "/admin/management", key: "management", icon: MessageSquareQuote, permission: "content:edit" },
      { href: "/admin/pages", key: "pages", icon: FileText, permission: "content:edit" },
    ],
  },
  {
    key: "media",
    items: [
      { href: "/admin/media", key: "media", icon: ImageIcon, permission: "media:upload" },
      { href: "/admin/messages", key: "messages", icon: Inbox, permission: "messages:manage", badge: "unread" },
    ],
  },
  {
    key: "site",
    items: [
      { href: "/admin/navigation", key: "navigation", icon: Navigation, permission: "navigation:manage" },
      { href: "/admin/footer", key: "footer", icon: PanelBottom, permission: "navigation:manage" },
      { href: "/admin/seo", key: "seo", icon: SearchCheck, permission: "seo:manage" },
      { href: "/admin/settings", key: "settings", icon: Settings, permission: "settings:manage" },
    ],
  },
  {
    key: "administration",
    items: [
      { href: "/admin/users", key: "users", icon: Users, permission: "users:manage" },
      { href: "/admin/activity", key: "activity", icon: History, permission: "audit:view" },
    ],
  },
];
