import { generateKeyPairSync, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { Buffer } from "node:buffer";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { env } from "node:process";
import { parseArgs } from "node:util";

const { values: options } = parseArgs({
  options: { verbose: { type: "boolean", default: false } },
});

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const composeFile = resolve(
  repositoryRoot,
  "infrastructure/testing/core-platform-smoke.compose.yml",
);
const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "prime256v1",
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const runId = randomUUID().replaceAll("-", "");
const projectName = `logistics-platform-smoke-${runId}`;
const smokeEnvironment = {
  ...env,
  SMOKE_JWT_PRIVATE_KEY: Buffer.from(privateKey).toString("base64"),
  SMOKE_JWT_PUBLIC_KEY: Buffer.from(publicKey).toString("base64"),
  SMOKE_TENANT_ID: randomUUID(),
  SMOKE_AI_SERVICE_CLIENT_SECRET: randomUUID(),
  SMOKE_ADMIN_PASSWORD: `Smoke-${randomUUID()}-A`,
  SMOKE_VERBOSE: String(options.verbose),
};
const compose = ["compose", "--project-name", projectName, "--file", composeFile];

function composeCommand(arguments_) {
  return spawnSync("docker", [...compose, ...arguments_], {
    cwd: repositoryRoot,
    env: smokeEnvironment,
    stdio: "inherit",
  });
}

function runCompose(...arguments_) {
  const result = composeCommand(arguments_);
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`docker compose ${arguments_.join(" ")} exited with ${result.status}.`);
  }
}

try {
  runCompose("build");
  runCompose(
    "up",
    "--detach",
    "--wait",
    "--wait-timeout",
    "180",
    "core-platform-api",
    "core-platform-background-processing",
    "ai-platform-background-processing",
  );
  runCompose("run", "--rm", "--no-deps", "core-platform-smoke");
} catch (error) {
  composeCommand(["logs", "--no-color", "--tail", "100"]);
  throw error;
} finally {
  composeCommand(["down", "--volumes", "--remove-orphans", "--rmi", "local"]);
}
