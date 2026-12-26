import type {
  ServiceDefinition,
  UntypedServiceImplementation,
} from "@grpc/grpc-js";
import { Injectable } from "@nestjs/common";

import type { ServiceScope } from "../../modules/access-control/app/scopes/service-scope.enum.js";

export interface GrpcServiceRegistration {
  readonly scope: ServiceScope;
  readonly service: ServiceDefinition;
  readonly implementation: UntypedServiceImplementation;
}

/** Collects gRPC services contributed by bounded contexts for the global server. */
@Injectable()
export class GrpcServiceRegistry {
  private readonly registrations: GrpcServiceRegistration[] = [];

  register(
    service: ServiceDefinition,
    implementation: UntypedServiceImplementation,
    scope: ServiceScope,
  ): void {
    this.registrations.push({ service, implementation, scope });
  }

  getAll(): readonly GrpcServiceRegistration[] {
    return this.registrations;
  }
}
