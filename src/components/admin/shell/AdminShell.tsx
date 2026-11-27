"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, ExternalLink, Globe, KeyRound, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { can } from "@/lib/auth/permissions";
import type { Role } from "@/lib/constants";
import { logout, setAdminLocale } from "@/server/actions/auth";
import { BrandEmblem } from "@/components/site/Logo";
import { ADMIN_NAV } from "../nav-config";
import { useAdminTheme, type ThemeChoice } from "../theme";
import { AdminBreadcrumbs } from "./AdminBreadcrumbs";

type ShellUser = { name: string; email: string; role: Role };

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  user,
  unread,
  companyName,
  defaultOpen,
  children,
}: {
  user: ShellUser;
  unread: number;
  companyName: string;
  defaultOpen: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations("admin");
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const dir = locale === "ar" ? "rtl" : "ltr";
  const { theme, setTheme } = useAdminTheme();
  const [pending, startTransition] = useTransition();

  const groups = ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(user.role, i.permission)) })).filter(
    (g) => g.items.length > 0,
  );
  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const switchLocale = () =>
    startTransition(async () => {
      await setAdminLocale(locale === "ar" ? "en" : "ar");
      router.refresh();
    });

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <Sidebar side={dir === "rtl" ? "right" : "left"} collapsible="icon" dir={dir}>
        <SidebarHeader>
          <Link href="/admin" className="flex items-center gap-3 rounded-md p-2">
            <BrandEmblem className="size-8 shrink-0 text-sidebar-foreground" />
            <span className="min-w-0 group-data-[collapsible=icon]:hidden">
              <span className="block truncate text-sm font-bold">{companyName}</span>
              <span className="block text-xs text-sidebar-foreground/60">{t("shell.cms")}</span>
            </span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          {groups.map((group) => (
            <SidebarGroup key={group.key}>
              <SidebarGroupLabel>{t(`nav.groups.${group.key}`)}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={isActive(pathname, item.href)} tooltip={t(`nav.${item.key}`)}>
                        <Link href={item.href}>
                          <item.icon />
                          <span>{t(`nav.${item.key}`)}</span>
                        </Link>
                      </SidebarMenuButton>
                      {item.badge === "unread" && unread > 0 && <SidebarMenuBadge>{unread}</SidebarMenuBadge>}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip={t("shell.viewSite")}>
                <a href={`/${locale}`} target="_blank" rel="noopener noreferrer">
                  <ExternalLink />
                  <span>{t("shell.viewSite")}</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur md:px-5">
          <SidebarTrigger aria-label={t("shell.toggleSidebar")} />
          <Separator orientation="vertical" className="mx-1 h-5" />
          <AdminBreadcrumbs />
          <div className="ms-auto flex items-center gap-1">
            <Button variant="ghost" size="icon" asChild aria-label={t("shell.notifications")}>
              <Link href="/admin/messages?status=NEW" className="relative">
                <Bell />
                {unread > 0 && (
                  <span className="absolute -end-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-4 text-white">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={switchLocale} disabled={pending} aria-label={t("shell.switchLanguage")}>
              <Globe />
              <span className="hidden sm:inline" lang={locale === "ar" ? "en" : "ar"}>
                {locale === "ar" ? "English" : "العربية"}
              </span>
            </Button>
            <DropdownMenu dir={dir}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t("shell.theme")}>
                  <Sun className="dark:hidden" />
                  <Moon className="hidden dark:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemeChoice)}>
                  <DropdownMenuRadioItem value="light">
                    <Sun /> {t("shell.light")}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark">
                    <Moon /> {t("shell.dark")}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="system">
                    <Monitor /> {t("shell.system")}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu dir={dir}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 px-2" aria-label={t("shell.account")}>
                  <Avatar className="size-7">
                    <AvatarFallback className="bg-primary text-xs text-primary-foreground">{initials || "U"}</AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-32 truncate text-sm lg:inline">{user.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground" dir="ltr">
                    {user.email}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{t(`roles.${user.role}`)}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/admin/account">
                    <UserRound /> {t("shell.profile")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/admin/account#password">
                    <KeyRound /> {t("shell.changePassword")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => startTransition(() => logout())}>
                  <LogOut /> {t("shell.logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <div className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6 lg:p-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
