"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { clearContentCache } from "@/server/actions/singletons";
import { useRunAction } from "./common";

export function ClearCacheButton() {
  const t = useTranslations("admin.settings");
  const { run, pending } = useRunAction();
  return (
    <Button variant="outline" disabled={pending} onClick={() => run(() => clearContentCache(), { success: t("cacheCleared") })} title={t("clearCacheHint")}>
      <RefreshCw /> {t("clearCache")}
    </Button>
  );
}

export function SettingsTabs({ labels, general, contact }: { labels: { general: string; contact: string }; general: ReactNode; contact: ReactNode }) {
  return (
    <Tabs defaultValue="general">
      <TabsList className="mb-6">
        <TabsTrigger value="general">{labels.general}</TabsTrigger>
        <TabsTrigger value="contact">{labels.contact}</TabsTrigger>
      </TabsList>
      <TabsContent value="general">{general}</TabsContent>
      <TabsContent value="contact">{contact}</TabsContent>
    </Tabs>
  );
}
