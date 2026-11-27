import "server-only";
import { hash, verify } from "@node-rs/argon2";

/** OWASP-recommended Argon2id parameters (19 MiB, t=2, p=1). Argon2id is the library default. */
const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1, outputLen: 32 } as const;

export async function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

let dummyHash: Promise<string> | null = null;

/**
 * Verifies a password. When the user does not exist we still verify against a
 * dummy hash so response timing does not reveal which emails are registered.
 */
export async function verifyPassword(passwordHash: string | null | undefined, password: string): Promise<boolean> {
  try {
    if (!passwordHash) {
      dummyHash ??= hash("dummy-password-for-timing", OPTIONS);
      await verify(await dummyHash, password);
      return false;
    }
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}
