"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LOCALES, ROLES } from "@/lib/constants";
import { passwordChangeInput, profileInput, userCreateInput, userUpdateInput } from "@/lib/validation/content";
import { changePassword, updateProfile } from "@/server/actions/auth";
import { createUser, updateUser } from "@/server/actions/users";
import type { AdminUserDTO } from "@/lib/types";
import { FormSection, SelectField, SwitchField, TextField } from "../form/fields";
import { FormShell } from "./FormShell";

export function UserForm({ user, isSelf }: { user: AdminUserDTO | null; isSelf?: boolean }) {
  const t = useTranslations("admin.users");
  const router = useRouter();
  const defaults = user
    ? { name: user.name, email: user.email, role: user.role, active: user.active, password: "" }
    : { name: "", email: "", role: "EDITOR", active: true, password: "" };
  return (
    <FormShell
      schema={user ? userUpdateInput : userCreateInput}
      defaultValues={defaults}
      previews={{}}
      showLangTabs={false}
      submit={(v) => (user ? updateUser(user.id, v) : createUser(v))}
      onSuccess={(res) => {
        const id = (res.data as { id?: string } | undefined)?.id;
        if (!user && id) router.replace(`/admin/users/${id}`);
      }}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <FormSection title={t("account")}>
          <TextField name="name" label={t("name")} maxLength={120} required />
          <TextField name="email" label={t("email")} type="email" dir="ltr" maxLength={254} required />
          <TextField
            name="password"
            label={user ? t("newPassword") : t("password")}
            type="password"
            maxLength={128}
            required={!user}
            hint={user ? t("passwordKeep") : t("passwordRules")}
          />
        </FormSection>
        <FormSection title={t("access")} description={t("rolesHint")}>
          <SelectField name="role" label={t("role")} options={ROLES.map((r) => ({ value: r, label: t(`roleNames.${r}`) }))} hint={isSelf ? t("selfRoleHint") : undefined} />
          <SwitchField name="active" label={t("active")} description={t("activeHint")} disabled={isSelf} />
        </FormSection>
      </div>
    </FormShell>
  );
}

export function ProfileForm({ name, locale }: { name: string; locale: "ar" | "en" }) {
  const t = useTranslations("admin.account");
  return (
    <FormShell schema={profileInput} defaultValues={{ name, locale }} previews={{}} showLangTabs={false} submit={(v) => updateProfile(v)}>
      <FormSection title={t("profile")}>
        <TextField name="name" label={t("name")} maxLength={120} required />
        <SelectField name="locale" label={t("language")} options={LOCALES.map((l) => ({ value: l, label: l === "ar" ? "العربية" : "English" }))} />
      </FormSection>
    </FormShell>
  );
}

export function PasswordForm() {
  const t = useTranslations("admin.account");
  return (
    <FormShell
      schema={passwordChangeInput}
      defaultValues={{ currentPassword: "", newPassword: "", confirmPassword: "" }}
      previews={{}}
      showLangTabs={false}
      submit={(v) => changePassword(v)}
    >
      <FormSection title={t("password")} description={t("passwordHint")}>
        <TextField name="currentPassword" label={t("currentPassword")} type="password" maxLength={200} required />
        <TextField name="newPassword" label={t("newPassword")} type="password" maxLength={128} required />
        <TextField name="confirmPassword" label={t("confirmPassword")} type="password" maxLength={128} required />
      </FormSection>
    </FormShell>
  );
}
