import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";

// Never reuse a developer's queue or read REDIS_URL from the environment.
export async function startRedis() {
  const socket = createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));

  const password = randomUUID();
  const child = spawn("redis-server", ["-"], {
    stdio: ["pipe", "pipe", "inherit"],
  });
  const exited = once(child, "exit");
  const stop = async () => {
    child.kill();
    await exited;
  };
  try {
    await once(child, "spawn");
    child.stdin.end(
      [
        "bind 127.0.0.1",
        "port " + port,
        "requirepass " + password,
        'save ""',
        "appendonly no",
        "dbfilename " + randomUUID() + ".rdb",
        "",
      ].join("\n"),
    );
    const ready = new Promise((resolve) => {
      child.stdout.on("data", (chunk) => {
        if (chunk.toString().includes("Ready to accept connections")) resolve();
      });
    });
    let timer;
    try {
      await Promise.race([
        ready,
        exited.then(() => {
          throw new Error("Redis exited during startup");
        }),
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("Redis startup timed out")),
            10000,
          );
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
    return { url: `redis://:${password}@127.0.0.1:${port}`, stop };
  } catch (error) {
    await stop().catch(() => {});
    throw error;
  }
}
