"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Briefcase, FileCheck2, FilePen, Image as ImageIcon, Inbox, Wrench, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  projectsTotal: Briefcase,
  projectsPublished: FileCheck2,
  projectsDraft: FilePen,
  servicesTotal: Wrench,
  unread: Inbox,
  mediaCount: ImageIcon,
};

const LINKS: Record<string, string> = {
  projectsTotal: "/admin/projects",
  projectsPublished: "/admin/projects?status=published",
  projectsDraft: "/admin/projects?status=draft",
  servicesTotal: "/admin/services",
  unread: "/admin/messages?status=NEW",
  mediaCount: "/admin/media",
};

/** Real counts from the database (no invented analytics). */
export function DashboardCards({ counts }: { counts: Record<string, number> }) {
  const t = useTranslations("admin.dashboard");
  const reduce = useReducedMotion();
  const keys = Object.keys(ICONS);
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {keys.map((key, i) => {
        const Icon = ICONS[key]!;
        const highlight = key === "unread" && (counts[key] ?? 0) > 0;
        return (
          <motion.li
            key={key}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.05, ease: "easeOut" }}
          >
            <Link
              href={LINKS[key]!}
              className={cn(
                "flex items-center gap-4 rounded-xl border bg-card p-5 shadow-xs transition-colors hover:border-primary/40",
                highlight && "border-sky-500/40 bg-sky-500/5",
              )}
            >
              <span className={cn("flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary", highlight && "bg-sky-500/15 text-sky-600")}>
                <Icon className="size-6" />
              </span>
              <span>
                <span className="block font-heading text-3xl font-bold tabular-nums">{counts[key] ?? 0}</span>
                <span className="text-sm text-muted-foreground">{t(`counts.${key}`)}</span>
              </span>
            </Link>
          </motion.li>
        );
      })}
    </ul>
  );
}
