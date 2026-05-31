import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "node:path";
import { mkdirSync, readFileSync, writeFileSync, existsSync, createReadStream } from "node:fs";
import { fileURLToPath } from "node:url";
import { MongoClient, ObjectId } from "mongodb";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import jwt from "jsonwebtoken";
import { parseLinkedIn } from "./lib/linkedinParser.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Temp folders (created automatically if missing) ───────────────────────────
const TEMP_DIR    = path.join(__dirname, "temp");
const AVATARS_DIR = path.join(TEMP_DIR, "avatars");
mkdirSync(TEMP_DIR,    { recursive: true });
mkdirSync(AVATARS_DIR, { recursive: true });

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// ── MongoDB connection ────────────────────────────────────────────────────────
const client = new MongoClient(process.env.MONGODB_URI);
let col;        // users_data  collection
let profileCol; // users_profile collection (one doc per user)
let projectCol; // projects collection
let usersCol;      // users collection (display metadata, replaces Supabase profiles)
let postsCol;      // posts collection (social feed)
let messagesCol;   // direct messages between users

async function connect() {
  await client.connect();
  const db     = client.db("myjourney");
  col          = db.collection("users_data");
  profileCol   = db.collection("users_profile");
  projectCol   = db.collection("projects");
  usersCol     = db.collection("users");
  postsCol     = db.collection("posts");
  messagesCol  = db.collection("messages");

  await profileCol.createIndex({ userId: 1 }, { unique: true });
  await projectCol.createIndex({ userId: 1 });
  await usersCol.createIndex({ supabaseId: 1 }, { unique: true });
  await postsCol.createIndex({ createdAt: -1 });
  await messagesCol.createIndex({ fromId: 1, toId: 1 });
  await messagesCol.createIndex({ createdAt: 1 });

  console.log("✅ Connected to MongoDB (myjourney)");
}

// ── Timestamp helpers ─────────────────────────────────────────────────────────
const now        = () => new Date();
const withCreate = (doc)    => ({ ...doc, createdAt: now(), updatedAt: now() });
const withUpdate = (fields) => ({ ...fields, updatedAt: now() });

// ── JWT middleware ────────────────────────────────────────────────────────────
// Verifies the Supabase-issued JWT from Authorization: Bearer <token>.
// Sets req.authUserId = payload.sub (the Supabase user UUID).
// SUPABASE_JWT_SECRET comes from Supabase dashboard → Settings → API → JWT Secret.
function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const token = auth.slice(7);
  try {
    const secret = process.env.SUPABASE_JWT_SECRET;
    const payload = secret
      ? jwt.verify(token, secret)
      : jwt.decode(token); // local dev fallback — no secret configured
    if (!payload?.sub) throw new Error("missing sub");
    req.authUserId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired session" });
  }
}

// ── Shape helpers (Mongo → frontend shape) ────────────────────────────────────
function journeyShape(j) {
  return {
    id:         j._id.toString(),
    user_id:    j.userId,
    title:      j.title,
    published:  j.published ?? false,
    created_at: j.createdAt,
  };
}

function stepShape(s) {
  return {
    id:          s._id.toString(),
    journey_id:  s.journeyId,
    year:        s.year,
    title:       s.title,
    description: s.description ?? "",
    emoji:       s.emoji,
    color:       s.color,
    mediaUrl:    s.mediaUrl ?? "",
    link:        s.link ?? "",
    createdAt:   s.createdAt,
    updatedAt:   s.updatedAt,
  };
}

function projectShape(p) {
  return {
    id:          p._id.toString(),
    userId:      p.userId,
    title:       p.title       ?? "Untitled Project",
    description: p.description ?? "",
    cover_emoji: p.cover_emoji ?? "🚀",
    tags:        p.tags        ?? [],
    language:    p.language    ?? "",
    stars:       p.stars       ?? 0,
    github_url:  p.github_url  ?? "",
    live_url:    p.live_url    ?? "",
    readme:      p.readme      ?? "",
    status:      p.status      ?? "in_progress",
    created_at:  p.createdAt,
    updated_at:  p.updatedAt,
  };
}

function userShape(u) {
  return {
    id:           u._id.toString(),
    supabaseId:   u.supabaseId,
    email:        u.email        ?? "",
    full_name:    u.full_name    ?? "",
    initials:     u.initials     ?? "",
    avatar_color: u.avatar_color ?? "bg-slate-200 text-slate-800",
    headline:     u.headline     ?? "",
    tags:         u.tags         ?? [],
  };
}

function postShape(p, requestingUserId) {
  return {
    id:           p._id.toString(),
    author:       p.author,
    content:      p.content,
    step:         p.step ?? null,
    created_at:   p.createdAt,
    likes:        p.likedBy?.length ?? 0,
    liked_by_me:  requestingUserId ? (p.likedBy ?? []).includes(requestingUserId) : false,
    comments:     p.commentsCount ?? 0,
  };
}

async function journeyWithSteps(j) {
  const steps = await col
    .find({ type: "journey_step", journeyId: j._id.toString() })
    .sort({ year: 1 })
    .toArray();
  return { ...journeyShape(j), journey_steps: steps.map(stepShape) };
}

// ── JPEG extraction from PDF binary ──────────────────────────────────────────
function extractLargestJpeg(pdfBuffer) {
  const SOI     = Buffer.from([0xff, 0xd8, 0xff]);
  const EOI     = Buffer.from([0xff, 0xd9]);
  const results = [];
  let pos = 0;

  while (pos < pdfBuffer.length - 3) {
    const start = pdfBuffer.indexOf(SOI, pos);
    if (start === -1) break;
    const end = pdfBuffer.indexOf(EOI, start + 3);
    if (end === -1) break;
    const jpeg = pdfBuffer.slice(start, end + 2);
    if (jpeg.length > 5000) results.push(jpeg);
    pos = end + 2;
  }

  if (results.length === 0) return null;
  results.sort((a, b) => b.length - a.length);
  return results[0];
}

// ── Error wrapper ─────────────────────────────────────────────────────────────
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// ── Multer — LinkedIn resume uploads ─────────────────────────────────────────
const storage = multer.diskStorage({
  destination: TEMP_DIR,
  filename: (req, file, cb) => {
    const ts   = Date.now();
    const safe = file.originalname.replace(/\s+/g, "_");
    cb(null, `${req.params.userId}-${ts}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only PDF and Word documents (.pdf, .doc, .docx) are accepted"));
  },
});

// ── Multer — avatar image upload ──────────────────────────────────────────────
const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: AVATARS_DIR,
    filename:    (req, _file, cb) => cb(null, `${req.params.userId}.jpg`),
  }),
  limits:     { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are accepted"));
  },
});

// ════════════════════════════════════════════════════════════════════════════
//  USERS / AUTH SYNC ROUTES
// ════════════════════════════════════════════════════════════════════════════

// POST /api/users/sync
// Called by the frontend on every Supabase auth state change (login / token refresh).
// Upserts user display metadata so discover + posts can work without Supabase.
app.post(
  "/api/users/sync",
  authenticate,
  handle(async (req, res) => {
    const { email, full_name, initials, avatar_color, headline, tags } = req.body;

    const update = {
      email:        email        ?? "",
      full_name:    full_name    ?? "",
      initials:     initials     ?? "",
      avatar_color: avatar_color ?? "bg-slate-200 text-slate-800",
      headline:     headline     ?? "",
      tags:         tags         ?? [],
      updatedAt:    now(),
    };

    await usersCol.updateOne(
      { supabaseId: req.authUserId },
      { $set: update, $setOnInsert: { supabaseId: req.authUserId, createdAt: now() } },
      { upsert: true }
    );

    const doc = await usersCol.findOne({ supabaseId: req.authUserId });
    res.json(userShape(doc));
  })
);

// PATCH /api/users/display
// Update the current user's display fields (full_name, initials, avatar_color, headline, tags).
app.patch(
  "/api/users/display",
  authenticate,
  handle(async (req, res) => {
    const ALLOWED = ["full_name", "initials", "avatar_color", "headline", "tags"];
    const fields  = {};
    for (const k of ALLOWED) if (req.body[k] !== undefined) fields[k] = req.body[k];

    await usersCol.updateOne(
      { supabaseId: req.authUserId },
      {
        $set:         { ...fields, updatedAt: now() },
        $setOnInsert: { supabaseId: req.authUserId, createdAt: now() },
      },
      { upsert: true }
    );

    const doc = await usersCol.findOne({ supabaseId: req.authUserId });
    res.json(userShape(doc));
  })
);

// GET /api/users/search?q=
// Public: discover other students. No auth required for reading.
app.get(
  "/api/users/search",
  handle(async (req, res) => {
    const q      = (req.query.q ?? "").trim();
    const filter = q
      ? {
          $or: [
            { full_name:    { $regex: q, $options: "i" } },
            { headline:     { $regex: q, $options: "i" } },
            { tags:         { $regex: q, $options: "i" } },
          ],
        }
      : {};

    const docs = await usersCol.find(filter).limit(20).toArray();
    res.json(docs.map(userShape));
  })
);

// ════════════════════════════════════════════════════════════════════════════
//  POSTS ROUTES
// ════════════════════════════════════════════════════════════════════════════

// GET /api/posts?userId=<supabaseId>
// Read-only: no auth required. Pass ?userId= to get liked_by_me per post.
app.get(
  "/api/posts",
  handle(async (req, res) => {
    const requestingUserId = req.query.userId ?? null;
    const docs = await postsCol
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();
    res.json(docs.map((p) => postShape(p, requestingUserId)));
  })
);

// POST /api/posts
// Create a new post. Uses JWT to set authorId — client cannot spoof it.
app.post(
  "/api/posts",
  authenticate,
  handle(async (req, res) => {
    const { content, step } = req.body;
    if (!content?.trim() && !step) return res.status(400).json({ error: "content or step is required" });

    // Fetch author display info from users collection
    const authorDoc = await usersCol.findOne({ supabaseId: req.authUserId });
    const author = authorDoc
      ? { id: req.authUserId, full_name: authorDoc.full_name, initials: authorDoc.initials, avatar_color: authorDoc.avatar_color }
      : { id: req.authUserId, full_name: "", initials: "?", avatar_color: "bg-slate-200 text-slate-800" };

    const doc = withCreate({
      authorId:      req.authUserId,
      author,
      content:       content?.trim() ?? "",
      step:          step ?? null,
      likedBy:       [],
      commentsCount: 0,
    });

    const { insertedId } = await postsCol.insertOne(doc);
    res.json(postShape({ ...doc, _id: insertedId }, req.authUserId));
  })
);

// POST /api/posts/:id/like
// Toggle like. Uses JWT — client cannot spoof the liker.
app.post(
  "/api/posts/:id/like",
  authenticate,
  handle(async (req, res) => {
    const post = await postsCol.findOne({ _id: new ObjectId(req.params.id) });
    if (!post) return res.status(404).json({ error: "Post not found" });

    const already = (post.likedBy ?? []).includes(req.authUserId);
    if (already) {
      await postsCol.updateOne(
        { _id: post._id },
        { $pull: { likedBy: req.authUserId }, $set: { updatedAt: now() } }
      );
    } else {
      await postsCol.updateOne(
        { _id: post._id },
        { $addToSet: { likedBy: req.authUserId }, $set: { updatedAt: now() } }
      );
    }

    const updated = await postsCol.findOne({ _id: post._id });
    res.json(postShape(updated, req.authUserId));
  })
);

// DELETE /api/posts/:id
// Only the author can delete their own post.
app.delete(
  "/api/posts/:id",
  authenticate,
  handle(async (req, res) => {
    const post = await postsCol.findOne({ _id: new ObjectId(req.params.id) });
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (post.authorId !== req.authUserId) return res.status(403).json({ error: "Forbidden" });

    await postsCol.deleteOne({ _id: post._id });
    res.json({ ok: true });
  })
);

// ════════════════════════════════════════════════════════════════════════════
//  PROFILE ROUTES
// ════════════════════════════════════════════════════════════════════════════

// GET /api/users/:userId/profile  — public read (viewing another user's basic profile)
app.get(
  "/api/users/:userId/profile",
  handle(async (req, res) => {
    const doc = await col.findOne({ type: "profile", userId: req.params.userId });
    if (!doc) return res.json(null);
    const { _id, type, userId, createdAt, updatedAt, ...fields } = doc;
    res.json({ id: _id.toString(), ...fields });
  })
);

// POST /api/users/:userId/profile  — upsert own profile (auth required)
app.post(
  "/api/users/:userId/profile",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const existing = await col.findOne({ type: "profile", userId: req.params.userId });
    if (existing) {
      await col.updateOne({ _id: existing._id }, { $set: withUpdate({ ...req.body }) });
      const updated = await col.findOne({ _id: existing._id });
      const { _id, type, userId, createdAt, updatedAt, ...fields } = updated;
      return res.json({ id: _id.toString(), ...fields });
    }

    const doc = withCreate({ type: "profile", userId: req.params.userId, ...req.body });
    const { insertedId } = await col.insertOne(doc);
    const { _id, type, userId, createdAt, updatedAt, ...fields } = doc;
    res.json({ id: insertedId.toString(), ...fields });
  })
);

// ════════════════════════════════════════════════════════════════════════════
//  RESUME UPLOAD ROUTES
// ════════════════════════════════════════════════════════════════════════════

// POST /api/users/:userId/resume
app.post(
  "/api/users/:userId/resume",
  authenticate,
  (req, res, next) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  },
  upload.single("resume"),
  handle(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const doc = withCreate({
      type:         "resume_upload",
      userId:       req.params.userId,
      filename:     req.file.filename,
      originalName: req.file.originalname,
      mimetype:     req.file.mimetype,
      size:         req.file.size,
      tempPath:     req.file.path,
      status:       "pending",
    });

    const { insertedId } = await col.insertOne(doc);

    console.log(`📄 Resume uploaded: ${req.file.filename} (${(req.file.size / 1024).toFixed(1)} KB)`);

    res.json({
      id:           insertedId.toString(),
      filename:     req.file.filename,
      originalName: req.file.originalname,
      size:         req.file.size,
      status:       "pending",
      uploadedAt:   doc.createdAt,
    });
  })
);

// POST /api/users/:userId/resume/:resumeId/parse
app.post(
  "/api/users/:userId/resume/:resumeId/parse",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const upload = await col.findOne({ _id: new ObjectId(req.params.resumeId) });
    if (!upload) return res.status(404).json({ error: "Resume record not found" });
    if (upload.mimetype !== "application/pdf") {
      return res.status(400).json({ error: "Only PDF parsing is supported currently" });
    }

    const buffer   = readFileSync(upload.tempPath);
    const pdfData  = await pdfParse(buffer);
    const rawText  = pdfData.text;

    const avatarJpeg = extractLargestJpeg(buffer);
    let avatar_url   = null;
    if (avatarJpeg) {
      const avatarPath = path.join(AVATARS_DIR, `${req.params.userId}.jpg`);
      writeFileSync(avatarPath, avatarJpeg);
      avatar_url = `/api/users/${req.params.userId}/avatar`;
      console.log(`🖼️  Avatar extracted (${avatarJpeg.length} bytes) for ${req.params.userId}`);
    }

    const parsed = parseLinkedIn(rawText);

    const profileDoc = {
      ...parsed,
      ...(avatar_url ? { avatar_url } : {}),
      userId:      req.params.userId,
      source_file: upload.filename,
      parsed_at:   now(),
      updatedAt:   now(),
    };
    await profileCol.updateOne(
      { userId: req.params.userId },
      { $set: profileDoc, $setOnInsert: { createdAt: now() } },
      { upsert: true }
    );

    await col.updateOne(
      { _id: new ObjectId(req.params.resumeId) },
      { $set: withUpdate({ status: "processed" }) }
    );

    console.log(`📋 Resume parsed for user ${req.params.userId}: ${upload.originalName}`);
    res.json({ ok: true, parsed });
  })
);

// GET /api/users/:userId/profile/linkedin
app.get(
  "/api/users/:userId/profile/linkedin",
  handle(async (req, res) => {
    const doc = await profileCol.findOne({ userId: req.params.userId });
    if (!doc) return res.json(null);
    const { _id, userId, ...rest } = doc;
    res.json({ id: _id.toString(), userId, ...rest });
  })
);

// POST /api/users/:userId/profile/photo-from-url
app.post(
  "/api/users/:userId/profile/photo-from-url",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const { url } = req.body;
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "Missing url in request body" });
    }
    if (!url.startsWith("https://")) {
      return res.status(400).json({ error: "Only https:// URLs are accepted" });
    }

    let photoBuffer;
    try {
      const photoRes = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
            "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept:  "image/*,*/*;q=0.8",
          Referer: "https://www.linkedin.com/",
        },
      });
      if (!photoRes.ok) {
        return res.status(502).json({ error: `Could not download image (HTTP ${photoRes.status})` });
      }
      const contentType = photoRes.headers.get("content-type") ?? "";
      if (!contentType.startsWith("image/")) {
        return res.status(400).json({ error: "URL does not point to an image" });
      }
      photoBuffer = Buffer.from(await photoRes.arrayBuffer());
    } catch (e) {
      return res.status(502).json({ error: `Download failed: ${e.message}` });
    }

    const avatarPath = path.join(AVATARS_DIR, `${req.params.userId}.jpg`);
    writeFileSync(avatarPath, photoBuffer);

    const avatar_url = `/api/users/${req.params.userId}/avatar`;
    await profileCol.updateOne(
      { userId: req.params.userId },
      {
        $set:         { avatar_url, updatedAt: now() },
        $setOnInsert: { createdAt: now() },
      },
      { upsert: true }
    );

    console.log(`🔗 Photo downloaded from URL for ${req.params.userId} (${photoBuffer.length} bytes)`);
    res.json({ ok: true, avatar_url });
  })
);

// GET /api/users/:userId/avatar
app.get(
  "/api/users/:userId/avatar",
  handle(async (req, res) => {
    const avatarPath = path.join(AVATARS_DIR, `${req.params.userId}.jpg`);
    if (!existsSync(avatarPath)) return res.status(404).json({ error: "No avatar found" });
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=3600");
    createReadStream(avatarPath).pipe(res);
  })
);

// POST /api/users/:userId/avatar
app.post(
  "/api/users/:userId/avatar",
  authenticate,
  (req, res, next) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  },
  (req, res, next) => avatarUpload.single("avatar")(req, res, next),
  handle(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No image file provided" });

    const avatar_url = `/api/users/${req.params.userId}/avatar`;

    await profileCol.updateOne(
      { userId: req.params.userId },
      {
        $set:         { avatar_url, updatedAt: now() },
        $setOnInsert: { createdAt: now() },
      },
      { upsert: true }
    );

    console.log(`🖼️  Avatar uploaded for ${req.params.userId} (${req.file.size} bytes)`);
    res.json({ ok: true, avatar_url });
  })
);

// DELETE /api/users/:userId/avatar
app.delete(
  "/api/users/:userId/avatar",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const avatarPath = path.join(AVATARS_DIR, `${req.params.userId}.jpg`);
    if (existsSync(avatarPath)) {
      const { unlinkSync } = await import("node:fs");
      unlinkSync(avatarPath);
    }
    await profileCol.updateOne(
      { userId: req.params.userId },
      { $set: { avatar_url: null, updatedAt: now() } }
    );
    res.json({ ok: true });
  })
);

// PATCH /api/users/:userId/profile/linkedin
app.patch(
  "/api/users/:userId/profile/linkedin",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await profileCol.updateOne(
      { userId: req.params.userId },
      {
        $set:         { ...req.body, updatedAt: now() },
        $setOnInsert: { createdAt: now() },
      },
      { upsert: true }
    );
    const doc = await profileCol.findOne({ userId: req.params.userId });
    const { _id, userId, ...rest } = doc;
    res.json({ id: _id.toString(), userId, ...rest });
  })
);

// GET /api/users/:userId/resume
app.get(
  "/api/users/:userId/resume",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const docs = await col
      .find({ type: "resume_upload", userId: req.params.userId })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(
      docs.map((d) => ({
        id:           d._id.toString(),
        originalName: d.originalName,
        size:         d.size,
        status:       d.status,
        uploadedAt:   d.createdAt,
      }))
    );
  })
);

// ════════════════════════════════════════════════════════════════════════════
//  JOURNEY ROUTES
// ════════════════════════════════════════════════════════════════════════════

app.get(
  "/api/users/:userId/journeys",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const journeys = await col
      .find({ type: "journey", userId: req.params.userId })
      .sort({ createdAt: 1 })
      .toArray();
    const result = await Promise.all(journeys.map(journeyWithSteps));
    res.json(result);
  })
);

app.post(
  "/api/users/:userId/journeys",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const doc = withCreate({
      type:      "journey",
      userId:    req.params.userId,
      title:     req.body.title ?? "New Journey",
      published: false,
    });
    const { insertedId } = await col.insertOne(doc);
    res.json(journeyShape({ ...doc, _id: insertedId }));
  })
);

app.put(
  "/api/journeys/:id",
  authenticate,
  handle(async (req, res) => {
    const journey = await col.findOne({ _id: new ObjectId(req.params.id) });
    if (!journey) return res.status(404).json({ error: "Journey not found" });
    if (journey.userId !== req.authUserId) return res.status(403).json({ error: "Forbidden" });

    const { title, published } = req.body;
    const set = withUpdate({
      ...(title     !== undefined && { title }),
      ...(published !== undefined && { published }),
    });
    await col.updateOne({ _id: journey._id }, { $set: set });
    res.json({ ok: true });
  })
);

app.delete(
  "/api/journeys/:id",
  authenticate,
  handle(async (req, res) => {
    const journey = await col.findOne({ _id: new ObjectId(req.params.id) });
    if (!journey) return res.status(404).json({ error: "Journey not found" });
    if (journey.userId !== req.authUserId) return res.status(403).json({ error: "Forbidden" });

    await col.deleteOne({ _id: journey._id });
    await col.deleteMany({ type: "journey_step", journeyId: req.params.id });
    res.json({ ok: true });
  })
);

// ════════════════════════════════════════════════════════════════════════════
//  STEP ROUTES
// ════════════════════════════════════════════════════════════════════════════

app.post(
  "/api/journeys/:journeyId/steps",
  authenticate,
  handle(async (req, res) => {
    const journey = await col.findOne({ _id: new ObjectId(req.params.journeyId) });
    if (!journey) return res.status(404).json({ error: "Journey not found" });
    if (journey.userId !== req.authUserId) return res.status(403).json({ error: "Forbidden" });

    const { year, title, description, emoji, color, mediaUrl, link } = req.body;
    const doc = withCreate({
      type:        "journey_step",
      journeyId:   req.params.journeyId,
      year,
      title,
      description: description ?? "",
      emoji,
      color,
      mediaUrl:    mediaUrl ?? "",
      link:        link ?? "",
    });
    const { insertedId } = await col.insertOne(doc);
    res.json(stepShape({ ...doc, _id: insertedId }));
  })
);

app.put(
  "/api/steps/:id",
  authenticate,
  handle(async (req, res) => {
    const step = await col.findOne({ _id: new ObjectId(req.params.id) });
    if (!step) return res.status(404).json({ error: "Step not found" });

    // Verify ownership via the parent journey
    const journey = await col.findOne({ _id: new ObjectId(step.journeyId) });
    if (!journey || journey.userId !== req.authUserId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const allowed = ["year", "title", "description", "emoji", "color", "mediaUrl", "link"];
    const fields  = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) fields[key] = req.body[key];
    }
    await col.updateOne({ _id: step._id }, { $set: withUpdate(fields) });
    res.json({ ok: true });
  })
);

app.delete(
  "/api/steps/:id",
  authenticate,
  handle(async (req, res) => {
    const step = await col.findOne({ _id: new ObjectId(req.params.id) });
    if (!step) return res.status(404).json({ error: "Step not found" });

    const journey = await col.findOne({ _id: new ObjectId(step.journeyId) });
    if (!journey || journey.userId !== req.authUserId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await col.deleteOne({ _id: step._id });
    res.json({ ok: true });
  })
);

// ════════════════════════════════════════════════════════════════════════════
//  FRIEND ROUTES
// ════════════════════════════════════════════════════════════════════════════

app.get(
  "/api/users/:userId/friends",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const docs = await col
      .find({ type: "friendship", userId: req.params.userId })
      .sort({ createdAt: 1 })
      .toArray();
    res.json(
      docs.map((d) => ({
        id:           d.friendId,
        full_name:    d.full_name,
        initials:     d.initials,
        avatar_color: d.avatar_color,
        headline:     d.headline ?? "",
      }))
    );
  })
);

// GET /api/users/:userId/public — public display info for invite / profile pages
app.get(
  "/api/users/:userId/public",
  handle(async (req, res) => {
    const doc = await usersCol.findOne({ supabaseId: req.params.userId });
    if (!doc) return res.status(404).json({ error: "User not found" });
    res.json(userShape(doc));
  })
);

// POST /api/friends/add/:targetId — create a mutual friendship (auth required)
app.post(
  "/api/friends/add/:targetId",
  authenticate,
  handle(async (req, res) => {
    const me       = req.authUserId;
    const targetId = req.params.targetId;
    if (me === targetId) return res.status(400).json({ error: "Cannot add yourself" });

    const [meDoc, targetDoc] = await Promise.all([
      usersCol.findOne({ supabaseId: me }),
      usersCol.findOne({ supabaseId: targetId }),
    ]);
    if (!targetDoc) return res.status(404).json({ error: "User not found" });

    // Upsert both sides so duplicates are safe
    const meInfo = meDoc
      ? { full_name: meDoc.full_name, initials: meDoc.initials, avatar_color: meDoc.avatar_color, headline: meDoc.headline ?? "" }
      : { full_name: "", initials: "?", avatar_color: "bg-slate-200 text-slate-800", headline: "" };
    const targetInfo = {
      full_name:    targetDoc.full_name,
      initials:     targetDoc.initials,
      avatar_color: targetDoc.avatar_color,
      headline:     targetDoc.headline ?? "",
    };

    await Promise.all([
      // me → target
      col.updateOne(
        { type: "friendship", userId: me, friendId: targetId },
        { $setOnInsert: withCreate({ type: "friendship", userId: me, friendId: targetId, ...targetInfo }) },
        { upsert: true }
      ),
      // target → me
      col.updateOne(
        { type: "friendship", userId: targetId, friendId: me },
        { $setOnInsert: withCreate({ type: "friendship", userId: targetId, friendId: me, ...meInfo }) },
        { upsert: true }
      ),
    ]);

    res.json({ ok: true });
  })
);

// Public: anyone can view published journeys of a user (friends page)
app.get(
  "/api/users/:userId/public-journeys",
  handle(async (req, res) => {
    const journeys = await col
      .find({ type: "journey", userId: req.params.userId, published: true })
      .sort({ createdAt: 1 })
      .toArray();
    const result = await Promise.all(journeys.map(journeyWithSteps));
    res.json(result);
  })
);

// ════════════════════════════════════════════════════════════════════════════
//  PROJECT ROUTES
// ════════════════════════════════════════════════════════════════════════════

// POST /api/github/fetch — public proxy, no auth needed
app.post(
  "/api/github/fetch",
  handle(async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "Missing url" });

    const match = url.match(/github\.com\/([^/\s]+)\/([^/\s?#]+)/);
    if (!match) return res.status(400).json({ error: "Not a valid GitHub repository URL" });

    const [, owner, repoRaw] = match;
    const repo = repoRaw.replace(/\.git$/, "");

    const ghHeaders = {
      Accept:               "application/vnd.github+json",
      "User-Agent":         "StudentHub/1.0",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
        : {}),
    };

    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: ghHeaders,
    });

    if (!repoRes.ok) {
      if (repoRes.status === 404) return res.status(404).json({ error: "Repository not found or is private" });
      if (repoRes.status === 403) return res.status(429).json({ error: "GitHub rate limit reached — try again in a minute" });
      return res.status(502).json({ error: `GitHub API error: ${repoRes.status}` });
    }

    const repoData = await repoRes.json();

    let readme = "";
    try {
      const readmeRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/readme`,
        { headers: ghHeaders }
      );
      if (readmeRes.ok) {
        const readmeJson = await readmeRes.json();
        readme = Buffer.from(readmeJson.content, "base64").toString("utf-8").slice(0, 5000);
      }
    } catch {
      // silently skip
    }

    res.json({
      title:       repoData.name,
      description: repoData.description ?? "",
      language:    repoData.language     ?? "",
      stars:       repoData.stargazers_count ?? 0,
      tags:        repoData.topics       ?? [],
      github_url:  repoData.html_url,
      readme,
    });
  })
);

app.get(
  "/api/users/:userId/projects",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const docs = await projectCol
      .find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .toArray();
    res.json(docs.map(projectShape));
  })
);

app.post(
  "/api/users/:userId/projects",
  authenticate,
  handle(async (req, res) => {
    if (req.authUserId !== req.params.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const ALLOWED = ["title", "description", "cover_emoji", "tags", "language", "stars", "github_url", "live_url", "readme", "status"];
    const fields  = {};
    for (const k of ALLOWED) if (req.body[k] !== undefined) fields[k] = req.body[k];

    const doc = withCreate({
      userId:      req.params.userId,
      cover_emoji: "🚀",
      tags:        [],
      status:      "in_progress",
      ...fields,
    });
    const { insertedId } = await projectCol.insertOne(doc);
    res.json(projectShape({ ...doc, _id: insertedId }));
  })
);

app.patch(
  "/api/projects/:id",
  authenticate,
  handle(async (req, res) => {
    const project = await projectCol.findOne({ _id: new ObjectId(req.params.id) });
    if (!project) return res.status(404).json({ error: "Project not found" });
    if (project.userId !== req.authUserId) return res.status(403).json({ error: "Forbidden" });

    const ALLOWED = ["title", "description", "cover_emoji", "tags", "language", "stars", "github_url", "live_url", "readme", "status"];
    const fields  = {};
    for (const k of ALLOWED) if (req.body[k] !== undefined) fields[k] = req.body[k];

    await projectCol.updateOne({ _id: project._id }, { $set: withUpdate(fields) });
    const doc = await projectCol.findOne({ _id: project._id });
    res.json(projectShape(doc));
  })
);

app.delete(
  "/api/projects/:id",
  authenticate,
  handle(async (req, res) => {
    const project = await projectCol.findOne({ _id: new ObjectId(req.params.id) });
    if (!project) return res.status(404).json({ error: "Project not found" });
    if (project.userId !== req.authUserId) return res.status(403).json({ error: "Forbidden" });

    await projectCol.deleteOne({ _id: project._id });
    res.json({ ok: true });
  })
);

// ════════════════════════════════════════════════════════════════════════════
//  MESSAGES ROUTES
// ════════════════════════════════════════════════════════════════════════════

// GET /api/messages/:friendId — fetch conversation between me and friendId
app.get(
  "/api/messages/:friendId",
  authenticate,
  handle(async (req, res) => {
    const me     = req.authUserId;
    const friend = req.params.friendId;
    const docs   = await messagesCol
      .find({
        $or: [
          { fromId: me,     toId: friend },
          { fromId: friend, toId: me     },
        ],
      })
      .sort({ createdAt: 1 })
      .toArray();

    res.json(
      docs.map((d) => ({
        id:         d._id.toString(),
        fromId:     d.fromId,
        content:    d.content,
        mine:       d.fromId === me,
        created_at: d.createdAt,
      }))
    );
  })
);

// POST /api/messages/:friendId — send a message to friendId
app.post(
  "/api/messages/:friendId",
  authenticate,
  handle(async (req, res) => {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: "content required" });

    const doc = withCreate({
      fromId:  req.authUserId,
      toId:    req.params.friendId,
      content: content.trim(),
    });
    const { insertedId } = await messagesCol.insertOne(doc);
    res.json({
      id:         insertedId.toString(),
      fromId:     doc.fromId,
      content:    doc.content,
      mine:       true,
      created_at: doc.createdAt,
    });
  })
);

// ════════════════════════════════════════════════════════════════════════════
//  CONFIG (public — returns runtime settings the frontend needs)
// ════════════════════════════════════════════════════════════════════════════
app.get("/api/config", (_req, res) => {
  res.json({ baseUrl: process.env.APP_BASE_URL ?? null });
});

// ════════════════════════════════════════════════════════════════════════════
//  HEALTH CHECK
// ════════════════════════════════════════════════════════════════════════════
app.get("/api/health", (_req, res) => res.json({ ok: true, ts: new Date() }));

// ── Start ─────────────────────────────────────────────────────────────────────
connect()
  .then(() => {
    const PORT = process.env.PORT ?? 3001;
    app.listen(PORT, () =>
      console.log(`🚀 Server listening on http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error("❌ Failed to connect to MongoDB:", err.message);
    process.exit(1);
  });
