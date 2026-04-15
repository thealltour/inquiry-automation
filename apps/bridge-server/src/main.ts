import { loadConfig } from "./config";
import { log } from "./logger";
import { createBridgeHttpServer } from "./server";

const config = loadConfig();
log(`starting port=${config.port} token=${config.bridgeToken ? "on" : "off"} executeTimeoutMs=${config.defaultExecuteTimeoutMs}`);

const { listen } = createBridgeHttpServer(config);
listen(config.port, "0.0.0.0", () => {
  log(`listening http://0.0.0.0:${config.port} POST /execute GET /health GET /sessions ws /ws`);
});
