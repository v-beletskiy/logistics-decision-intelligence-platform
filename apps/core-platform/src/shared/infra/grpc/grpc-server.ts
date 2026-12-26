import {
  Server,
  ServerCredentials,
  status,
  type ServerUnaryCall,
  type UntypedServiceImplementation,
  type sendUnaryData,
} from "@grpc/grpc-js";
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from "@nestjs/common";

import { readFileSync } from "node:fs";

import { AuthenticationException } from "../../modules/access-control/app/authentication/authentication.exceptions.js";
import { ServiceTokenAuthorizer } from "../../modules/access-control/app/authentication/service-token-authorizer.js";
import type { ServiceScope } from "../../modules/access-control/app/scopes/service-scope.enum.js";
import { APP_CONFIG, type ApiAppConfig } from "../config/app-config.js";
import { toGrpcStatus } from "./grpc-error-mapper.js";
import { GrpcServiceRegistry } from "./grpc-service-registry.js";

@Injectable()
export class GrpcServer
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(GrpcServer.name);
  private readonly server = new Server();

  constructor(
    @Inject(APP_CONFIG) private readonly config: Pick<ApiAppConfig, "grpc">,
    private readonly registry: GrpcServiceRegistry,
    private readonly tokens: ServiceTokenAuthorizer,
  ) {}

  onApplicationBootstrap(): void {
    for (const registration of this.registry.getAll()) {
      this.server.addService(
        registration.service,
        this.withAuthAndErrorMapping(
          registration.implementation,
          registration.scope,
        ),
      );
    }

    this.server.bindAsync(
      `${this.config.grpc.host}:${this.config.grpc.port}`,
      this.credentials(),
      (error, port) => {
        if (error) {
          this.logger.error("Failed to start the gRPC server.", error.stack);
          return;
        }
        this.logger.log(
          `gRPC server listening on ${this.config.grpc.host}:${port}.`,
        );
      },
    );
  }

  onApplicationShutdown(): void {
    this.server.forceShutdown();
  }

  private credentials(): ServerCredentials {
    const { tls } = this.config.grpc;
    if (!tls) return ServerCredentials.createInsecure();
    return ServerCredentials.createSsl(null, [
      {
        cert_chain: readFileSync(tls.certPath),
        private_key: readFileSync(tls.keyPath),
      },
    ]);
  }

  private withAuthAndErrorMapping(
    implementation: UntypedServiceImplementation,
    scope: ServiceScope,
  ): UntypedServiceImplementation {
    const wrapped: UntypedServiceImplementation = {};
    for (const [name, handler] of Object.entries(implementation)) {
      wrapped[name] = async (
        call: ServerUnaryCall<unknown, unknown>,
        callback: sendUnaryData<unknown>,
      ) => {
        try {
          const values = call.metadata.get("authorization");
          const authorization = values[0];
          const bearer =
            typeof authorization === "string"
              ? /^Bearer ([^\s]+)$/i.exec(authorization)
              : null;
          if (values.length !== 1 || !bearer?.[1]) {
            throw new AuthenticationException();
          }
          await this.tokens.authorize(bearer[1], scope);
          await (handler as (...args: unknown[]) => unknown)(call, callback);
        } catch (error: unknown) {
          this.completeWithError(callback, error);
        }
      };
    }
    return wrapped;
  }

  private completeWithError(
    callback: sendUnaryData<unknown>,
    error: unknown,
  ): void {
    const mapped = toGrpcStatus(error);
    if (mapped.code === status.INTERNAL) {
      this.logger.error(
        "Unhandled gRPC handler error.",
        error instanceof Error ? error.stack : undefined,
      );
    }
    callback(mapped, null);
  }
}
