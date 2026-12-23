import express from "express";
import path from "node:path";
import http from "node:http";
import https from "node:https";
import { fileURLToPath } from "node:url";
import { PORT } from "./config.js";
import { list, size } from "./store.js";
import { startPolling, pollOnce, onNewEntries } from "./poller.js";
import * as push from "./push.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/health", (_req, res) => {
  res.json({ ok: true, entries: size(), subscribers: push.subscriberCount() });
});

app.get("/api/push-key", (_req, res) => {
  const key = push.getPublicKey();
  if (!key) return res.status(503).json({ error: "push non configuré" });
  res.json({ publicKey: key });
});

app.post("/api/subscribe", (req, res) => {
  const subscription = req.body;
  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: "abonnement invalide" });
  }
  const count = push.addSubscription(subscription);
  console.log(`[push] abonnés: ${count}`);
  res.json({ ok: true, subscribers: count });
});

app.post("/api/unsubscribe", (req, res) => {
  const removed = push.removeSubscription(req.body);
  res.json({ ok: true, subscribers: removed });
});

app.post("/api/test-push", async (_req, res) => {
  const result = await push.sendTestMessage();
  if (result.skipped) {
    return res.status(503).json({ error: "push non configuré" });
  }
  console.log(`[push] test: ${result.sent} envoyé(s), ${result.dropped} supprimé(s), abonnés: ${result.subscribers}`);
  res.json(result);
});

// Variante GET protégée par un jeton dérivé (sha256 de "deathswatch-test" + clé VAPID
// privée) : permet de déclencher un push de test depuis un simple lien, sans exposer
// la clé VAPID elle-même dans les URL/logs.
import { createHash } from "node:crypto";
app.get("/api/test-push", async (req, res) => {
  const expected = process.env.VAPID_PRIVATE_KEY
    ? createHash("sha256").update("deathswatch-test" + process.env.VAPID_PRIVATE_KEY).digest("hex")
    : null;
  if (!expected || req.query.key !== expected) {
    return res.status(403).json({ error: "clé invalide" });
  }
  const result = await push.sendTestMessage();
  if (result.skipped) {
    return res.status(503).json({ error: "push non configuré" });
  }
  console.log(`[push] test (GET): ${result.sent} envoyé(s), ${result.dropped} supprimé(s), abonnés: ${result.subscribers}`);
  res.json(result);
});

app.get("/api/deaths", (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const minScore = Number(req.query.minScore) || 0;
  res.json({ items: list({ limit, minScore }) });
});

app.get("/api/stream", (req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(`retry: 10000\n\n`);
  res.write(`event: hello\ndata: ${JSON.stringify({ entries: size() })}\n\n`);

  const send = (entries) => {
    for (const entry of entries) {
      res.write(`event: death\ndata: ${JSON.stringify(entry)}\n\n`);
    }
  };

  const unsubscribe = onNewEntries(send);
  const heartbeat = setInterval(() => res.write(": ping\n\n"), 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
});

app.post("/api/poll", async (_req, res) => {
  try {
    res.json(await pollOnce());
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`Deathswatch backend listening on http://localhost:${PORT}`);
  startPolling();

  // Auto-réveil : le plan gratuit Render endort le service après 15 minutes
  // sans visite, ce qui vide la mémoire (abonnements push perdus, notifications
  // ratées). On se ping soi-même toutes les 5 minutes via l'URL publique pour
  // rester éveillé en permanence. cron-job.org reste en secours.
  const SELF_URL = process.env.RENDER_EXTERNAL_URL;
  if (SELF_URL) {
    setInterval(() => {
      try {
        const mod = SELF_URL.startsWith("https") ? https : http;
        const req = mod.get(SELF_URL + "/health", (res) => res.resume());
        req.on("error", () => {});
        req.setTimeout(30000, () => req.destroy());
      } catch {}
    }, 5 * 60 * 1000);
    console.log(`[keepalive] auto-ping toutes les 5 min vers ${SELF_URL}/health`);
  }

  // Anti-rejeu : après un redémarrage (mémoire vidée), les dépêches encore
  // présentes dans les flux sont ré-ajoutées à la liste mais NE DOIVENT PAS
  // être re-notifiées si elles datent de plus de 3 heures.
  const PUSH_MAX_AGE_MS = 3 * 3600 * 1000;
  // Une seule notification par personnalité, même si 6 journaux l'annoncent.
  const pushedNames = new Set();
  // v9 : le premier cycle de scrutation après un démarrage rejoue les dépêches
  // déjà présentes dans les flux. Ce rejeu ne doit JAMAIS notifier (sinon
  // doublons après chaque redéploiement). Les dépêches réellement nouvelles,
  // vues à partir du 2e cycle, partent normalement.
  const BOOT_QUIET_MS = 4 * 60 * 1000;
  const bootAt = Date.now();

  onNewEntries((entries) => {
    for (const entry of entries) {
      if (Date.now() - bootAt < BOOT_QUIET_MS) {
        console.log(`[push] rejeu au démarrage, silencieux : ${entry.title?.slice(0, 60)}`);
        continue;
      }
      const age = Date.now() - new Date(entry.publishedAt).getTime();
      if (age > PUSH_MAX_AGE_MS) {
        console.log(`[push] ignoré (dépêche de ${Math.round(age / 3600000)} h) : ${entry.title?.slice(0, 60)}`);
        continue;
      }
      const nameKey = (entry.deceased || entry.title || "").toLowerCase().trim();
      if (pushedNames.has(nameKey)) continue;
      pushedNames.add(nameKey);
      push
        .sendToAll(entry).then((r) => {
        if (r.sent || r.dropped) {
          console.log(`[push] ${r.sent} envoyé(s), ${r.dropped} abonnement(s) supprimé(s)`);
        }
      }).catch((e) => console.error("[push] exception:", e.message));
    }
  });
});
