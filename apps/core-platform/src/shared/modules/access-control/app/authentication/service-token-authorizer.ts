import type { ServiceScope } from "../scopes/service-scope.enum.js";

export abstract class ServiceTokenAuthorizer {
  abstract authorize(token: string, scope: ServiceScope): Promise<void>;
}
