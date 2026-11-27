"use client";

import { DirectionProvider } from "@/components/ui/direction";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { AdminThemeProvider, useAdminTheme } from "./theme";

function ThemedToaster({ dir }: { dir: "rtl" | "ltr" }) {
  const { resolved } = useAdminTheme();
  return <Toaster theme={resolved} position={dir === "rtl" ? "bottom-left" : "bottom-right"} richColors closeButton dir={dir} />;
}

export function AdminProviders({ dir, children }: { dir: "rtl" | "ltr"; children: React.ReactNode }) {
  return (
    <AdminThemeProvider>
      <DirectionProvider dir={dir}>
        <TooltipProvider delayDuration={300}>
          {children}
          <ThemedToaster dir={dir} />
        </TooltipProvider>
      </DirectionProvider>
    </AdminThemeProvider>
  );
}
