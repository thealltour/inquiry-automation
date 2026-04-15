import type { RouteDef } from "../../app/route-types";
import * as pushController from "./push.controller";

export const pushRouteDefs: RouteDef[] = [
  {
    method: "POST",
    match: (pathname) => (pathname === "/push/devices" ? {} : null),
    handler: pushController.registerDevice,
  },
];
