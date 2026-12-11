import { ApplicationConflictException } from "../../../../../shared/app/app.exceptions.js";

export class RoutePlanningInputChangedException extends ApplicationConflictException {
  constructor() {
    super(
      "The route planning inputs changed. Review a new proposal before accepting.",
      "operational-workspace.route.planning-input-changed",
    );
  }
}
