import type { DomainEvent } from "../../../../../shared/domain/domain-event.js";

export interface RouteDomainEvent extends DomainEvent {}

export interface RouteCreatedDomainEvent extends RouteDomainEvent {
  readonly type: "RouteCreatedDomainEvent";
}

export interface RouteStartedDomainEvent extends RouteDomainEvent {
  readonly type: "RouteStartedDomainEvent";
}

export interface RouteCompletedDomainEvent extends RouteDomainEvent {
  readonly type: "RouteCompletedDomainEvent";
}

export interface RouteCancelledDomainEvent extends RouteDomainEvent {
  readonly type: "RouteCancelledDomainEvent";
}

export interface RoutePlanAppliedDomainEvent extends RouteDomainEvent {
  readonly type: "RoutePlanAppliedDomainEvent";
}

export type RouteEvent =
  | RoutePlanAppliedDomainEvent
  | RouteCreatedDomainEvent
  | RouteStartedDomainEvent
  | RouteCompletedDomainEvent
  | RouteCancelledDomainEvent;
