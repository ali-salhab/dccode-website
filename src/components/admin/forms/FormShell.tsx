"use client";

import type { ReactNode } from "react";
import { FormProvider, type FieldValues } from "react-hook-form";
import type { ZodType } from "zod";
import type { ContentStatus } from "@/lib/constants";
import type { ActionResult, MediaAdminDTO } from "@/lib/types";
import { FormLangProvider, MediaPreviewProvider } from "../form/context";
import { LangTabs } from "../form/fields";
import { FormActions } from "../form/composite";
import { useEntityForm } from "../form/useEntityForm";

/** Provides validation, media previews, the AR/EN tab switch and the save bar to a form. */
export function FormShell<TResult = unknown>({
  schema,
  defaultValues,
  previews,
  submit,
  onSuccess,
  initialStatus,
  previewHref,
  showLangTabs = true,
  headerExtra,
  children,
}: {
  schema: ZodType;
  defaultValues: FieldValues;
  previews: Record<string, MediaAdminDTO>;
  submit: (values: FieldValues) => Promise<ActionResult<TResult>>;
  onSuccess?: (res: ActionResult<TResult> & { ok: true }) => void;
  initialStatus?: ContentStatus;
  previewHref?: string;
  showLangTabs?: boolean;
  headerExtra?: ReactNode;
  children: ReactNode;
}) {
  const { form, onSubmit, submitting } = useEntityForm<FieldValues, TResult>({ schema, defaultValues, submit, onSuccess });
  return (
    <FormProvider {...form}>
      <MediaPreviewProvider initial={previews}>
        <FormLangProvider>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void onSubmit();
            }}
          >
            {(showLangTabs || headerExtra) && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                {showLangTabs ? <LangTabs /> : <span />}
                {headerExtra}
              </div>
            )}
            {children}
            <FormActions submitting={submitting} initialStatus={initialStatus} previewHref={previewHref} onSubmit={() => void onSubmit()} />
          </form>
        </FormLangProvider>
      </MediaPreviewProvider>
    </FormProvider>
  );
}
