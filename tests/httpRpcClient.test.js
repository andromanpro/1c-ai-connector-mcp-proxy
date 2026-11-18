import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import test from "node:test";
import { postJsonRpc, RpcHttpError } from "../src/httpRpcClient.js";

async function withResponse(handler, run, timeoutMs = 1000) {
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    await run({
      url: `http://127.0.0.1:${server.address().port}`,
      user: "fixture",
      pass: "fixture",
      timeoutMs,
    });
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

test("the deadline covers the body after headers arrive", async () => {
  let headersSent = false;
  await withResponse((_request, response) => {
    response.writeHead(200, { "content-type": "application/json" });
    response.write('{"result":');
    headersSent = true;
    const completion = setTimeout(() => response.end("true}"), 500);
    response.on("close", () => clearTimeout(completion));
  }, async (config) => {
    await assert.rejects(postJsonRpc(config, "test"),
      (error) => error instanceof RpcHttpError
        && error.kind === "network" && /timed out/.test(error.message));
    assert.ok(headersSent);
  }, 150);
});

test("a truncated body is a network error", async () => {
  await withResponse((_request, response) => {
    response.writeHead(200, { "content-length": "20" });
    response.write('{"result":');
    const disconnect = setTimeout(() => response.destroy(), 40);
    response.on("close", () => clearTimeout(disconnect));
  }, async (config) => {
    await assert.rejects(postJsonRpc(config, "test"),
      (error) => error instanceof RpcHttpError && error.kind === "network");
  });
});

test("a complete body retains the JSON result", async () => {
  await withResponse((_request, response) => {
    response.end(JSON.stringify({ result: { ok: true } }));
  }, async (config) => {
    assert.deepEqual(await postJsonRpc(config, "test"), { ok: true });
  });
});
