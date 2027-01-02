import { ServiceScope } from "../scopes/service-scope.enum.js";
import { IdentityType } from "./identity-type.enum.js";
import type { ServiceIdentity } from "./identity.js";

// Used for non-human actors that enter an application use case.

export type SystemPrincipal = Readonly<Omit<ServiceIdentity, "tenantId">>;

export enum SystemPrincipalId {
  DecisionIntelligenceOptimization = "decision-intelligence:optimization",
  OperationalWorkspaceDemoData = "operational-workspace:demo-data",
}

/** Stable, non-secret identities reserved for trusted in-process principals. */
export const SYSTEM_PRINCIPALS = Object.freeze({
  decisionIntelligenceOptimization: Object.freeze({
    id: SystemPrincipalId.DecisionIntelligenceOptimization,
    type: IdentityType.Service,
    scopes: Object.freeze([ServiceScope.RouteAnalysisRead]),
  }),
  operationalWorkspaceDemoData: Object.freeze({
    id: SystemPrincipalId.OperationalWorkspaceDemoData,
    type: IdentityType.Service,
    scopes: Object.freeze([ServiceScope.DemoDataSeed]),
  }),
}) satisfies Readonly<Record<string, SystemPrincipal>>;
