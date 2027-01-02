export interface AccessTokenResponse {
  readonly accessToken: string;
  /** In seconds. */
  readonly expiresIn: number;
}
