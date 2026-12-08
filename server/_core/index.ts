import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { createServer } from "http";
import { ENV, sessionConfiguration } from "./env";
import { rateLimit, sameOriginGuard, securityHeaders } from "./security";
import { collectOwnerSourceFiles } from "./sourceArchive";
import { applicationReadiness } from "./readiness";

async function startServer() {
  try {
    sessionConfiguration();
  } catch (err) {
    console.warn(
      "[Server] Account session signing disabled until MANUS_JWT_SECRET or JWT_SECRET (32+ chars) is configured:",
      err instanceof Error ? err.message : String(err)
    );
  }
  const app = express();
  app.set("trust proxy", 1);
  app.use(securityHeaders());
  app.use(sameOriginGuard());
  const server = createServer(app);

  app.get(["/health", "/healthz"], (_req, res) => {
    res.status(200).json({ ok: true });
  });

  // Authenticated private source export, not a public static archive.
  app.get("/api/download-zip", rateLimit({ name: "owner-source-zip", limit: 3, windowMs: 60_000 }), async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    const secret = process.env.MANUS_JWT_SECRET?.trim() || process.env.JWT_SECRET?.trim();
    if (!secret || secret.length < 32 || secret === "firmament-guardian-default-jwt-secret-key") {
      res.status(503).json({ error: "Configure a private session signing secret before exporting source." });
      return;
    }
    const { sdk } = await import("./sdk");
    const owner = await sdk.authenticateRequest(req).catch(() => null);
    if (!owner || owner.role !== "admin" || owner.isCron || (ENV.ownerOpenId && owner.openId !== ENV.ownerOpenId)) {
      res.status(403).json({ error: "Project owner access required." });
      return;
    }
    try {
      const root = process.cwd();
      const files = collectOwnerSourceFiles(root);
      if (!files.length || !fs.existsSync(path.join(root, "client", "src", "App.tsx"))) {
        res.status(503).json({ error: "Source files are unavailable in this deployment." });
        return;
      }
      const { ZipArchive } = await import("archiver");
      const archive = new ZipArchive({ zlib: { level: 5 } });
      res.attachment("the-absolute-astrology-" + new Date().toISOString().slice(0, 10) + ".zip");
      archive.on("error", (error: Error) => {
        if (!res.headersSent) res.status(500).json({ error: "Source export failed." });
        else res.destroy(error);
      });
      res.on("close", () => { if (!res.writableFinished) archive.abort(); });
      archive.pipe(res);
      for (const file of files) archive.file(path.join(root, file), { name: file });
      await archive.finalize();
    } catch (error) {
      if (!res.headersSent) res.status(500).json({ error: "Source export failed." });
      else res.destroy(error instanceof Error ? error : undefined);
    }
  });

  // Readiness reports configuration, not an unverified claim that external services work.
  app.get("/ready", (_req, res) => {
    const readiness = applicationReadiness(process.env);
    res.status(readiness.ready ? 200 : 503).json(readiness);
  });

  app.get("/api/runtime-config", (_req, res) => {
    res.json({
      apiUrl: process.env.MANUS_API_URL ?? "",
      browserKey: process.env.MANUS_API_BROWSER_KEY ?? "",
      appId: ENV.appId,
      oauthPortalUrl: process.env.MANUS_OAUTH_PORTAL_URL ?? process.env.VITE_OAUTH_PORTAL_URL ?? "",
    });
  });

  app.get("/api/maps/javascript", async (req, res) => {
    const apiUrl = process.env.MANUS_API_URL ?? "";
    const browserKey = process.env.MANUS_API_BROWSER_KEY ?? "";
    const requestedOrigin = typeof req.query.origin === "string" ? req.query.origin : "";
    let origin: URL;
    try {
      origin = new URL(requestedOrigin);
      if (origin.protocol !== "https:" && origin.protocol !== "http:") throw new Error("Unsupported origin protocol");
    } catch {
      res.status(400).json({ error: "A valid application origin is required" });
      return;
    }
    if (!apiUrl || !browserKey) {
      res.status(503).json({ error: "Maps runtime configuration is unavailable" });
      return;
    }
    const mapsUrl = new URL(`${apiUrl.replace(/\/+$/, "")}/v1/maps/proxy/maps/api/js`);
    mapsUrl.searchParams.set("key", browserKey);
    mapsUrl.searchParams.set("v", "weekly");
    mapsUrl.searchParams.set("libraries", "marker,places,geocoding,geometry");
    try {
      const mapsResponse = await fetch(mapsUrl, {
        headers: {
          Origin: origin.origin,
          Referer: `${origin.origin}/`,
        },
      });
      const body = await mapsResponse.text();
      res.status(mapsResponse.status).set("Content-Type", "application/javascript; charset=utf-8").send(body);
    } catch (error) {
      console.error("Google Maps script proxy failed", error);
      res.status(502).json({ error: "Google Maps script proxy failed" });
    }
  });

  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.post("/api/background-music", express.raw({ type: "*/*", limit: "80mb" }), (req, res) => {
    if (process.env.NODE_ENV === "production") {
      res.status(403).json({ error: "Direct filesystem uploads are disabled in production; use authenticated persistent object storage." });
      return;
    }
    try {
      const targetDir = path.resolve(process.cwd(), "client", "public", "assets");
      fs.mkdirSync(targetDir, { recursive: true });
      const targetPath = path.join(targetDir, "firmament-inner-peace-528hz.mp3");
      fs.writeFileSync(targetPath, req.body);
      res.json({ ok: true, path: "/assets/firmament-inner-peace-528hz.mp3" });
    } catch (error) {
      console.error("Failed to save background music", error);
      res.status(500).json({ error: "Failed to save background music" });
    }
  });

  // Separate API router readiness from frontend Vite/static readiness so port 3000
  // binds immediately and GET / responds without waiting for heavy astrology modules.
  const apiRouter = express.Router();
  let apiBootPromise: Promise<void> | null = null;
  const ensureApiBoot = (): Promise<void> => {
    if (apiBootPromise) return apiBootPromise;
    apiBootPromise = (async () => {
      const [
        { createExpressMiddleware },
        { chartQueryServerTransport },
        { registerStorageProxy },
        { registerOAuthRoutes },
        { appRouter },
        { createContext },
      ] = await Promise.all([
        import("@trpc/server/adapters/express"),
        import("../../shared/trpcTransport"),
        import("./storageProxy"),
        import("./oauth"),
        import("../routers"),
        import("./context"),
      ]);


      registerStorageProxy(apiRouter as unknown as express.Express);
      registerOAuthRoutes(apiRouter as unknown as express.Express);
      apiRouter.use(
        "/api/trpc",
        createExpressMiddleware({
          ...chartQueryServerTransport,
          router: appRouter,
          createContext,
        })
      );
    })();
    return apiBootPromise;
  };

  const frontendRouter = express.Router();
  let resolveFrontendReady!: () => void;
  let rejectFrontendReady!: (err: unknown) => void;
  const frontendReady = new Promise<void>((resolve, reject) => {
    resolveFrontendReady = resolve;
    rejectFrontendReady = reject;
  });

  const isBackendRoute = (reqPath: string) =>
    reqPath.startsWith("/api/") ||
    reqPath === "/the-absolute-astrology.zip" ||
    reqPath === "/download-project.zip";

  app.use(async (req, res, next) => {
    if (isBackendRoute(req.path)) {
      try {
        await ensureApiBoot();
        apiRouter(req, res, next);
      } catch (err) {
        next(err);
      }
      return;
    }
    try {
      await frontendReady;
      frontendRouter(req, res, next);
    } catch (err) {
      next(err);
    }
  });

  app.use("/api", (req, res) => {
    res.status(404).json({ error: `No API route ${req.method} ${req.originalUrl}` });
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("[Server] Unhandled Express route error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // On Render or Cloud Run, process.env.PORT is dynamically assigned (e.g. 10000).
  // In the local development sandbox, Nginx ingress uses 8080 and proxies into 3000.
  const port = parseInt(
    process.env.APP_PORT ||
      (process.env.NODE_ENV === "production" && process.env.PORT
        ? process.env.PORT
        : process.env.PORT && process.env.PORT !== "8080"
          ? process.env.PORT
          : "3000"),
    10
  );

  // Bind the HTTP port FIRST before initializing Vite or compiling heavy server modules.
  await new Promise<void>((resolve, reject) => {
    const onError = (err: Error) => {
      console.error("[Server] HTTP server error:", err);
      reject(err);
    };
    server.once("error", onError);
    server.listen(port, "0.0.0.0", () => {
      server.off("error", onError);
      server.on("error", err => {
        console.error("[Server] HTTP server error:", err);
      });
      console.log(`Server running on http://0.0.0.0:${port}/`);
      resolve();
    });
  });

  // Boot Vite / static frontend first so GET / serves in ~1s without tsx contention.
  try {
    const { serveStatic, setupVite } = await import("./vite");
    if (process.env.NODE_ENV === "development") {
      await setupVite(frontendRouter as unknown as express.Express, server);
    } else {
      serveStatic(frontendRouter as unknown as express.Express);
    }
    resolveFrontendReady();
  } catch (err) {
    rejectFrontendReady(err);
    server.close();
    throw err;
  }

  // Warm the API router in the background right after the frontend is live.
  setImmediate(() => {
    ensureApiBoot().catch(err => {
      console.error("[Server] API router boot failed:", err);
    });
  });
}

process.on("unhandledRejection", reason => {
  console.error("[Server] Unhandled promise rejection:", reason);
});

process.on("uncaughtException", error => {
  console.error("[Server] Uncaught exception:", error);
});

startServer().catch(error => {
  console.error("Server startup failed:", error);
  process.exitCode = 1;
});
