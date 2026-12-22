// Screen tests in one command: bun run test:e2e
// 1. Builds the application and serves it with the production server.
// 2. Runs the tests in e2e/ in WebKit, the engine of Safari.
// Against an application that is already running: E2E_URL=http://127.0.0.1:3000 bun run test:e2e
const PORT = 3100;

async function main() {
  if (process.env.E2E_URL) return runTests(process.env.E2E_URL);

  const built = await Bun.spawn(["bun", "run", "build"], { stdout: "ignore", stderr: "inherit" })
    .exited;
  if (built !== 0) return built;

  const server = Bun.spawn(["bun", "run", "server.ts"], {
    env: { ...process.env, PORT: String(PORT) },
    stdout: "ignore",
    stderr: "inherit",
  });
  const origin = `http://127.0.0.1:${PORT}`;
  try {
    await waitFor(`${origin}/healthz`, () => server.exitCode !== null);
    return await runTests(origin);
  } finally {
    server.kill();
    await server.exited;
  }
}

function runTests(origin: string) {
  return Bun.spawn(["bun", "test", "e2e", "--timeout", "180000"], {
    env: { ...process.env, E2E_URL: origin },
    stdout: "inherit",
    stderr: "inherit",
  }).exited;
}

async function waitFor(href: string, stopped: () => boolean, ms = 20_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if (stopped()) throw new Error(`The server stopped. Is port ${PORT} already in use?`);
    try {
      if ((await fetch(href)).ok) return;
    } catch {
      // The server is still starting
    }
    await Bun.sleep(200);
  }
  throw new Error(`The server did not respond within ${ms / 1000} s: ${href}`);
}

process.exit(await main());

export {};
