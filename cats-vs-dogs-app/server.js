const http = require("http");
const os = require("os");

const PORT = process.env.PORT || 3000;
const APP_VERSION = process.env.APP_VERSION || "v1";
const APP_TITLE = process.env.APP_TITLE || "Cats vs Dogs";
const WELCOME_MSG = process.env.WELCOME_MSG || "Vote for your favorite pet!";
const DB_USER = process.env.DB_USER || "not-configured";

let votes = { cats: 0, dogs: 0 };
let requestCount = 0;

function renderHtml() {
  const bannerColor = APP_VERSION === "v2" ? "#0f766e" : "#1d4ed8";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${APP_TITLE} (${APP_VERSION})</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 2rem; display: flex; justify-content: center; }
    .card { background: #fff; border-radius: 16px; box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08); max-width: 560px; width: 100%; overflow: hidden; }
    .header { background: ${bannerColor}; color: #fff; padding: 1.5rem 2rem; }
    .header h1 { margin: 0; font-size: 1.75rem; }
    .header p { margin: 0.4rem 0 0; opacity: 0.9; }
    .body { padding: 2rem; }
    .votes { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin: 1.5rem 0; }
    button { border: none; border-radius: 12px; padding: 1.25rem; font-size: 1.1rem; font-weight: 600; cursor: pointer; transition: transform 0.1s; }
    button:active { transform: scale(0.98); }
    .cat-btn { background: #fef3c7; color: #92400e; }
    .dog-btn { background: #dbeafe; color: #1e40af; }
    .count { display: block; font-size: 2rem; margin-top: 0.5rem; }
    .meta { background: #f1f5f9; border-radius: 8px; padding: 0.9rem 1rem; font-size: 0.875rem; color: #334155; line-height: 1.6; }
    .badge { display: inline-block; background: rgba(255,255,255,0.2); padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.8rem; margin-left: 0.5rem; vertical-align: middle; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>${APP_TITLE} <span class="badge">${APP_VERSION}</span></h1>
      <p>${WELCOME_MSG}</p>
    </div>
    <div class="body">
      <div class="votes">
        <button class="cat-btn" onclick="vote('cats')">
          Cats
          <span class="count" id="cats-count">${votes.cats}</span>
        </button>
        <button class="dog-btn" onclick="vote('dogs')">
          Dogs
          <span class="count" id="dogs-count">${votes.dogs}</span>
        </button>
      </div>
      <div class="meta">
        <div><strong>Pod Hostname:</strong> ${os.hostname()}</div>
        <div><strong>Version:</strong> ${APP_VERSION}</div>
        <div><strong>DB User:</strong> ${DB_USER}</div>
      </div>
    </div>
  </div>
  <script>
    async function vote(pet) {
      const res = await fetch('/vote/' + pet, { method: 'POST' });
      const data = await res.json();
      document.getElementById('cats-count').textContent = data.cats;
      document.getElementById('dogs-count').textContent = data.dogs;
    }
  </script>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  requestCount++;

  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ status: "ok", version: APP_VERSION }));
  }

  if (req.url === "/metrics") {
    const mem = process.memoryUsage();
    const cpu = process.cpuUsage();
    const metrics = [
      "# HELP app_requests_total Total HTTP requests",
      "# TYPE app_requests_total counter",
      `app_requests_total ${requestCount}`,
      "# HELP app_votes_total Total votes by pet",
      "# TYPE app_votes_total gauge",
      `app_votes_total{pet="cats"} ${votes.cats}`,
      `app_votes_total{pet="dogs"} ${votes.dogs}`,
      "# HELP app_memory_rss_bytes Resident Set Size memory in bytes",
      "# TYPE app_memory_rss_bytes gauge",
      `app_memory_rss_bytes ${mem.rss}`,
      "# HELP app_cpu_user_seconds_total Total user CPU time in seconds",
      "# TYPE app_cpu_user_seconds_total counter",
      `app_cpu_user_seconds_total ${(cpu.user / 1e6).toFixed(6)}`,
    ].join("\n");
    res.writeHead(200, { "Content-Type": "text/plain; version=0.0.4" });
    return res.end(metrics + "\n");
  }

  if (req.method === "POST" && (req.url === "/vote/cats" || req.url === "/vote/dogs")) {
    const pet = req.url.endsWith("cats") ? "cats" : "dogs";
    votes[pet]++;
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(votes));
  }

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(renderHtml());
});

server.listen(PORT, () => {
  console.log(`Cats vs Dogs (${APP_VERSION}) listening on port ${PORT}`);
});
