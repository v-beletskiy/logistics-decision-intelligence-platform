export type DriverStatus = "AVAILABLE" | "UNAVAILABLE" | "SUSPENDED";

export interface Driver {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
}
