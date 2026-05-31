const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");

loadEnv();

const PORT = Number(process.env.PORT || 3000);
const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;
const SESSION_SECRET = process.env.SESSION_SECRET || "dev-only-change-me";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";

const rootDir = __dirname;
const publicDir = path.join(rootDir, "public");
const dataDir = path.join(rootDir, "data");
const uploadsDir = path.join(rootDir, "uploads");
const dbPath = path.join(dataDir, "db.json");

ensureStorage();

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml; charset=utf-8"
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, APP_URL);

    if (url.pathname === "/api/health") return sendJson(res, 200, { ok: true });
    if (url.pathname === "/auth/google") return startGoogleAuth(req, res);
    if (url.pathname === "/auth/google/callback") return handleGoogleCallback(req, res, url);
    if (url.pathname === "/api/session") return handleSession(req, res);
    if (url.pathname === "/api/logout" && req.method === "POST") return handleLogout(req, res);
    if (url.pathname === "/api/onboarding" && req.method === "POST") return requireUser(req, res, handleSaveOnboarding);
    if (url.pathname === "/api/business" && req.method === "PUT") return requireUser(req, res, handleSaveBusiness);
    if (url.pathname === "/api/posts" && req.method === "POST") return requireUser(req, res, handleCreatePost);
    if (url.pathname.startsWith("/api/posts/") && req.method === "DELETE") return requireUser(req, res, handleDeletePost);
    if (url.pathname === "/api/assets" && req.method === "POST") return requireUser(req, res, handleUploadAsset);
    if (url.pathname.startsWith("/api/assets/") && req.method === "DELETE") return requireUser(req, res, handleDeleteAsset);
    if (url.pathname.startsWith("/uploads/")) return serveUpload(req, res, url.pathname);
    if (url.pathname.startsWith("/api/")) return sendJson(res, 404, { error: "Not found" });

    return serveStatic(req, res, url.pathname);
  } catch (error) {
    console.error(error);
    return sendJson(res, 500, { error: "Internal server error" });
  }
});

server.listen(PORT, () => {
  console.log(`LaunchDesk running at ${APP_URL}`);
});

function loadEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

function ensureStorage() {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(uploadsDir, { recursive: true });
  if (!fs.existsSync(dbPath)) {
    writeDb({ users: [], sessions: {}, oauthStates: {} });
  }
}

function readDb() {
  return JSON.parse(fs.readFileSync(dbPath, "utf8"));
}

function writeDb(db) {
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
}

function nowIso() {
  return new Date().toISOString();
}

function sendJson(res, status, payload, headers = {}) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", ...headers });
  res.end(JSON.stringify(payload));
}

function redirect(res, location, headers = {}) {
  res.writeHead(302, { location, ...headers });
  res.end();
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  return Object.fromEntries(raw.split(";").filter(Boolean).map((part) => {
    const index = part.indexOf("=");
    return [decodeURIComponent(part.slice(0, index).trim()), decodeURIComponent(part.slice(index + 1).trim())];
  }));
}

function sign(value) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(value).digest("base64url");
}

function createSession(userId) {
  const db = readDb();
  const token = crypto.randomBytes(32).toString("base64url");
  db.sessions[token] = { userId, createdAt: nowIso() };
  writeDb(db);
  return `${token}.${sign(token)}`;
}

function verifySession(req) {
  const cookie = parseCookies(req).launchdesk_session;
  if (!cookie || !cookie.includes(".")) return null;
  const [token, signature] = cookie.split(".");
  if (!token || !signature || Buffer.byteLength(signature) !== Buffer.byteLength(sign(token))) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(sign(token)))) return null;
  const db = readDb();
  const session = db.sessions[token];
  if (!session) return null;
  const user = db.users.find((item) => item.id === session.userId);
  if (!user) return null;
  return { db, token, user };
}

function sessionCookie(value) {
  const secure = APP_URL.startsWith("https://") ? "; Secure" : "";
  return `launchdesk_session=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000${secure}`;
}

async function readBody(req, maxBytes = 10 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function readJson(req) {
  const body = await readBody(req);
  return body ? JSON.parse(body) : {};
}

function requireUser(req, res, handler) {
  const context = verifySession(req);
  if (!context) return sendJson(res, 401, { error: "Authentication required" });
  return handler(req, res, context);
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    onboarded: user.onboarded,
    business: user.business,
    products: user.products,
    goals: user.goals,
    posts: user.posts,
    assets: user.assets,
    createdAt: user.createdAt
  };
}

function startGoogleAuth(req, res) {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return redirect(res, "/?auth=missing-google-config");
  }

  const db = readDb();
  const state = crypto.randomBytes(24).toString("base64url");
  db.oauthStates[state] = { createdAt: nowIso() };
  writeDb(db);

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", GOOGLE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", `${APP_URL}/auth/google/callback`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");
  redirect(res, authUrl.toString());
}

async function handleGoogleCallback(req, res, url) {
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const db = readDb();

  if (!code || !state || !db.oauthStates[state]) {
    return redirect(res, "/?auth=invalid");
  }

  delete db.oauthStates[state];
  writeDb(db);

  const tokenPayload = await postForm("https://oauth2.googleapis.com/token", {
    code,
    client_id: GOOGLE_CLIENT_ID,
    client_secret: GOOGLE_CLIENT_SECRET,
    redirect_uri: `${APP_URL}/auth/google/callback`,
    grant_type: "authorization_code"
  });

  const profile = await getJson("https://www.googleapis.com/oauth2/v3/userinfo", tokenPayload.access_token);
  const user = upsertUser(profile);
  const session = createSession(user.id);
  redirect(res, user.onboarded ? "/app" : "/onboarding", { "set-cookie": sessionCookie(session) });
}

function upsertUser(profile) {
  const db = readDb();
  let user = db.users.find((item) => item.googleId === profile.sub || item.email === profile.email);
  if (!user) {
    user = {
      id: crypto.randomUUID(),
      googleId: profile.sub,
      email: profile.email,
      name: profile.name || profile.email,
      avatar: profile.picture || "",
      onboarded: false,
      business: {
        name: "",
        category: "",
        description: "",
        audience: "",
        website: "",
        location: ""
      },
      products: [],
      goals: [],
      posts: [],
      assets: [],
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    db.users.push(user);
  } else {
    user.googleId = profile.sub;
    user.email = profile.email;
    user.name = profile.name || user.name;
    user.avatar = profile.picture || user.avatar;
    user.updatedAt = nowIso();
  }
  writeDb(db);
  return user;
}

function postForm(target, fields) {
  const body = new URLSearchParams(fields).toString();
  return new Promise((resolve, reject) => {
    const request = https.request(target, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "content-length": Buffer.byteLength(body)
      }
    }, (response) => collectJson(response, resolve, reject));
    request.on("error", reject);
    request.write(body);
    request.end();
  });
}

function getJson(target, bearer) {
  return new Promise((resolve, reject) => {
    https.get(target, { headers: { authorization: `Bearer ${bearer}` } }, (response) => collectJson(response, resolve, reject))
      .on("error", reject);
  });
}

function collectJson(response, resolve, reject) {
  const chunks = [];
  response.on("data", (chunk) => chunks.push(chunk));
  response.on("end", () => {
    const raw = Buffer.concat(chunks).toString("utf8");
    const parsed = raw ? JSON.parse(raw) : {};
    if (response.statusCode >= 400) reject(new Error(parsed.error_description || parsed.error || "OAuth request failed"));
    else resolve(parsed);
  });
}

function handleSession(req, res) {
  const context = verifySession(req);
  if (!context) return sendJson(res, 200, { user: null, googleConfigured: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) });
  sendJson(res, 200, { user: publicUser(context.user), googleConfigured: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) });
}

function handleLogout(req, res) {
  const context = verifySession(req);
  if (context) {
    delete context.db.sessions[context.token];
    writeDb(context.db);
  }
  sendJson(res, 200, { ok: true }, { "set-cookie": "launchdesk_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0" });
}

async function handleSaveOnboarding(req, res, context) {
  const payload = await readJson(req);
  context.user.business = sanitizeBusiness(payload.business || {});
  context.user.products = sanitizeList(payload.products, 12);
  context.user.goals = sanitizeList(payload.goals, 12);
  context.user.onboarded = true;
  context.user.updatedAt = nowIso();
  writeDb(context.db);
  sendJson(res, 200, { user: publicUser(context.user) });
}

async function handleSaveBusiness(req, res, context) {
  const payload = await readJson(req);
  context.user.business = sanitizeBusiness(payload.business || {});
  context.user.updatedAt = nowIso();
  writeDb(context.db);
  sendJson(res, 200, { user: publicUser(context.user) });
}

async function handleCreatePost(req, res, context) {
  const payload = await readJson(req);
  const post = {
    id: crypto.randomUUID(),
    title: cleanText(payload.title, 120) || "Untitled post",
    channel: cleanText(payload.channel, 40) || "Social",
    status: cleanText(payload.status, 30) || "Draft",
    body: cleanText(payload.body, 1500),
    createdAt: nowIso()
  };
  context.user.posts.unshift(post);
  context.user.updatedAt = nowIso();
  writeDb(context.db);
  sendJson(res, 201, { post, user: publicUser(context.user) });
}

function handleDeletePost(req, res, context) {
  const postId = req.url.split("/").pop();
  context.user.posts = context.user.posts.filter((post) => post.id !== postId);
  context.user.updatedAt = nowIso();
  writeDb(context.db);
  sendJson(res, 200, { user: publicUser(context.user) });
}

async function handleUploadAsset(req, res, context) {
  const payload = await readJson(req, 12 * 1024 * 1024);
  const match = String(payload.dataUrl || "").match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
  if (!match) return sendJson(res, 400, { error: "Upload a PNG, JPG, or WebP image." });

  const extension = match[1].split("/")[1].replace("jpeg", "jpg");
  const id = crypto.randomUUID();
  const filename = `${id}.${extension}`;
  fs.writeFileSync(path.join(uploadsDir, filename), Buffer.from(match[2], "base64"));

  const asset = {
    id,
    name: cleanText(payload.name, 100) || filename,
    url: `/uploads/${filename}`,
    type: match[1],
    createdAt: nowIso()
  };
  context.user.assets.unshift(asset);
  context.user.updatedAt = nowIso();
  writeDb(context.db);
  sendJson(res, 201, { asset, user: publicUser(context.user) });
}

function handleDeleteAsset(req, res, context) {
  const assetId = req.url.split("/").pop();
  const asset = context.user.assets.find((item) => item.id === assetId);
  context.user.assets = context.user.assets.filter((item) => item.id !== assetId);
  if (asset && asset.url.startsWith("/uploads/")) {
    const filepath = path.join(uploadsDir, path.basename(asset.url));
    if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
  }
  context.user.updatedAt = nowIso();
  writeDb(context.db);
  sendJson(res, 200, { user: publicUser(context.user) });
}

function sanitizeBusiness(input) {
  return {
    name: cleanText(input.name, 120),
    category: cleanText(input.category, 80),
    description: cleanText(input.description, 800),
    audience: cleanText(input.audience, 160),
    website: cleanText(input.website, 160),
    location: cleanText(input.location, 120)
  };
}

function sanitizeList(input, limit) {
  return Array.isArray(input)
    ? input.map((item) => cleanText(item, 120)).filter(Boolean).slice(0, limit)
    : [];
}

function cleanText(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function serveUpload(req, res, pathname) {
  const filename = path.basename(pathname);
  const filePath = path.join(uploadsDir, filename);
  if (!filePath.startsWith(uploadsDir) || !fs.existsSync(filePath)) return notFound(res);
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "content-type": mimeTypes[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}

function serveStatic(req, res, pathname) {
  const cleanPath = pathname === "/" ? "/index.html" : pathname;
  let filePath = path.join(publicDir, cleanPath);
  if (!filePath.startsWith(publicDir)) return notFound(res);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(publicDir, "index.html");
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "content-type": mimeTypes[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}

function notFound(res) {
  res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
  res.end("Not found");
}
