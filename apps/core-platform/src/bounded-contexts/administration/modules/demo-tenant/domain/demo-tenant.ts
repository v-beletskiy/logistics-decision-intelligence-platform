import { randomUUIDv7 } from "node:crypto";

const LIFETIME_MS = 24 * 60 * 60 * 1_000;

/** A temporary tenant that one visitor explores without signing up. */
export class DemoTenant {
  private constructor(
    readonly tenantId: string,
    /** The visitor. They have no account, so they cannot sign in again. */
    readonly userId: string,
    readonly createdAt: Date,
    /** Its data may be deleted from this moment on. */
    readonly expiresAt: Date,
  ) {}

  static create(createdAt: Date): DemoTenant {
    return new DemoTenant(
      randomUUIDv7(),
      randomUUIDv7(),
      createdAt,
      new Date(createdAt.getTime() + LIFETIME_MS),
    );
  }
}
