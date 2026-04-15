import type { RouteDef } from "../../app/route-types";
import * as agentsController from "./agents.controller";

export const agentsRouteDefs: RouteDef[] = [
  {
    method: "POST",
    match: (pathname) => (pathname === "/agents/register" ? {} : null),
    handler: agentsController.register,
  },
  {
    method: "POST",
    match: (pathname) => (pathname === "/agents/heartbeat" ? {} : null),
    handler: agentsController.heartbeat,
  },
];
