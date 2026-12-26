export class AuthenticateServiceCommand {
  constructor(
    readonly clientId: string,
    readonly clientSecret: string,
  ) {}
}
