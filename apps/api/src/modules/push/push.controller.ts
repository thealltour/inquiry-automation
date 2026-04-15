import type { IncomingMessage, ServerResponse } from "node:http";
import type { RouteContext } from "../../app/route-types";
import { sendJson } from "../../app/http-util";
import type {
  RegisterPushDeviceRequestDto,
  RegisterPushDeviceResponseDto,
} from "../../common/dto/common.dto";

/** TODO: repository — push_devices upsert by device_token */
export function registerDevice(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): void {
  const _body = ctx.body as RegisterPushDeviceRequestDto;
  const payload: RegisterPushDeviceResponseDto = { ok: true };
  sendJson(res, 200, payload);
}
