"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type DefaultValues, type FieldValues, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { ZodType } from "zod";
import type { ActionResult } from "@/lib/types";
import { useErrorText } from "../common";
import { useUnsavedChanges } from "./context";

/**
 * Shared form logic: Zod validation on the client (same schema as the server),
 * server action submission, field-error mapping, toasts and dirty tracking.
 */
export function useEntityForm<TValues extends FieldValues, TResult = unknown>({
  schema,
  defaultValues,
  submit,
  onSuccess,
}: {
  schema: ZodType;
  defaultValues: DefaultValues<TValues>;
  submit: (values: TValues) => Promise<ActionResult<TResult>>;
  onSuccess?: (result: ActionResult<TResult> & { ok: true }) => void;
}) {
  const t = useTranslations("admin.common");
  const errorText = useErrorText();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<TValues>({
    resolver: zodResolver(schema as never) as unknown as Resolver<TValues>,
    defaultValues,
    mode: "onBlur",
  });
  useUnsavedChanges(form.formState.isDirty && !submitting);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setSubmitting(true);
      try {
        const res = await submit(values);
        if (res.ok) {
          form.reset(form.getValues());
          toast.success(t("saved"));
          onSuccess?.(res as ActionResult<TResult> & { ok: true });
          router.refresh();
        } else {
          if (res.fieldErrors) {
            for (const [path, message] of Object.entries(res.fieldErrors)) form.setError(path as never, { type: "server", message });
          }
          toast.error(errorText(res.error));
        }
      } catch (err) {
        console.error(err);
        toast.error(errorText("network"));
      } finally {
        setSubmitting(false);
      }
    },
    () => toast.error(t("fixErrors")),
  );

  return { form, onSubmit, submitting };
}
