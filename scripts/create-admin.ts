/**
 * Creates (or resets) a CMS administrator. There is no public registration and
 * no default password: credentials come from environment variables or are
 * prompted interactively with hidden input.
 *
 *   pnpm admin:create                          # interactive
 *   ADMIN_EMAIL=… ADMIN_NAME=… ADMIN_PASSWORD=… pnpm admin:create
 *   pnpm admin:create --role=ADMIN             # SUPER_ADMIN (default), ADMIN, EDITOR
 *   pnpm admin:create --reset-password         # change the password of an existing account
 *
 * In production (Docker): docker compose exec app node scripts/create-admin.cjs
 */
import readline from "node:readline";
import { Writable } from "node:stream";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db/connect";
import { Session, User } from "../src/lib/db/models";
import { hashPassword } from "../src/lib/auth/password";
import { ROLES, type Role } from "../src/lib/constants";
import { emailSchema, passwordSchema } from "../src/lib/validation/common";

const argv = process.argv.slice(2);
const flag = (name: string) => argv.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const roleArg = flag("role")?.split("=")[1]?.toUpperCase();
const reset = Boolean(flag("reset-password"));

function ask(question: string, hidden = false): Promise<string> {
  if (!process.stdin.isTTY) throw new Error("No TTY available: set ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD instead.");
  let muted = false;
  const output = new Writable({
    write(chunk, _enc, cb) {
      if (!muted) process.stdout.write(chunk);
      cb();
    },
  });
  const rl = readline.createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
    muted = hidden;
  });
}

async function main() {
  const role: Role = roleArg && (ROLES as readonly string[]).includes(roleArg) ? (roleArg as Role) : "SUPER_ADMIN";
  const email = emailSchema.parse(process.env.ADMIN_EMAIL || (await ask("Email: ")));
  const name = reset ? "" : (process.env.ADMIN_NAME || (await ask("Full name: "))).slice(0, 120);
  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    password = await ask("Password (min 10 chars, letters + numbers): ", true);
    const confirm = await ask("Confirm password: ", true);
    if (password !== confirm) throw new Error("Passwords do not match.");
  }
  const parsedPassword = passwordSchema.safeParse(password);
  if (!parsedPassword.success) throw new Error("Password must be at least 10 characters and contain letters and numbers.");

  await connectDB();
  const existing = await User.findOne({ email });
  if (existing && !reset) throw new Error(`A user with ${email} already exists. Use --reset-password to change its password.`);
  if (!existing && reset) throw new Error(`No user with ${email}.`);

  const passwordHash = await hashPassword(parsedPassword.data);
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.passwordChangedAt = new Date();
    existing.failedLoginCount = 0;
    existing.lockedUntil = null;
    existing.active = true;
    await existing.save();
    await Session.deleteMany({ user: existing._id });
    console.log(`Password reset for ${email}; all sessions revoked.`);
  } else {
    if (name.length < 2) throw new Error("Name is required.");
    await User.create({ name, email, role, active: true, passwordHash, passwordChangedAt: new Date() });
    console.log(`Created ${role} account for ${email}.`);
  }
}

main()
  .catch((err) => {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
