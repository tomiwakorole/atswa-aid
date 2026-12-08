import path from "node:path";
import express from "express";
import { api } from "./server/api.js";
import { seedIfEmpty } from "./server/seed.js";

const isProd = process.env.NODE_ENV === "production";
const portFlag = process.argv.indexOf("--port");
const argPort = process.argv.find((arg) => arg.startsWith("--port="))
  ?? (portFlag !== -1 ? `--port=${process.argv[portFlag + 1]}` : undefined);
const port = Number(process.env.PORT || (argPort ? argPort.split("=")[1] : 0) || 3000);

seedIfEmpty();

const app = express();
app.disable("x-powered-by");
app.use("/api", api);

if (isProd) {
  const dist = path.resolve("dist");
  app.use(express.static(dist, { index: false, maxAge: "1h" }));
  app.use((_req, res) => res.sendFile(path.join(dist, "index.html")));
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
}

app.listen(port, "0.0.0.0", () => {
  console.log(`ATSWA AID running on http://localhost:${port}`);
});
