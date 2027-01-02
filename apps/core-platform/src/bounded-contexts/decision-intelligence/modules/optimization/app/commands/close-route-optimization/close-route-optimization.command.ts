export class CloseRouteOptimizationCommand {
  constructor(
    readonly tenantId: string,
    readonly routeId: string,
  ) {}
}
