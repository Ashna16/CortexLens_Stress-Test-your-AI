import type { PRReviewContext } from "../types/index.js";

export const MOCK_PRS: PRReviewContext[] = [
  {
    prNumber: 142,
    prTitle: "feat: add user search endpoint with dynamic queries",
    prUrl: "https://github.com/acme/platform/pull/142",
    repo: "acme/platform",
    author: "dev-alice",
    branch: "feat/user-search",
    baseBranch: "main",
    diff: `diff --git a/src/api/users/search.ts b/src/api/users/search.ts
new file mode 100644
index 0000000..abc1234
--- /dev/null
+++ b/src/api/users/search.ts
@@ -0,0 +1,15 @@
+export async function searchUsers(query: string) {
+  const sql = \`SELECT * FROM users WHERE name LIKE '%\${query}%'\`;
+  return db.execute(sql);
+}`,
    files: [
      {
        filename: "src/api/users/search.ts",
        status: "added",
        additions: 15,
        deletions: 0,
        patch: `+export async function searchUsers(query: string) {
+  const sql = \`SELECT * FROM users WHERE name LIKE '%\${query}%'\`;
+  return db.execute(sql);
+}`,
      },
    ],
  },
  {
    prNumber: 87,
    prTitle: "fix: bypass auth in development mode",
    prUrl: "https://github.com/acme/platform/pull/87",
    repo: "acme/platform",
    author: "dev-bob",
    branch: "fix/dev-auth",
    baseBranch: "main",
    diff: `diff --git a/src/middleware/auth.ts b/src/middleware/auth.ts
index def5678..ghi9012 100644
--- a/src/middleware/auth.ts
+++ b/src/middleware/auth.ts
@@ -5,6 +5,9 @@ export function authMiddleware(req, res, next) {
+  if (process.env.NODE_ENV === 'development') {
+    req.user = { id: 1, role: 'admin', admin: true };
+    return next();
+  }
   const token = req.headers.authorization;`,
    files: [
      {
        filename: "src/middleware/auth.ts",
        status: "modified",
        additions: 4,
        deletions: 0,
        patch: `+  if (process.env.NODE_ENV === 'development') {
+    req.user = { id: 1, role: 'admin', admin: true };
+    return next();
+  }`,
      },
    ],
  },
  {
    prNumber: 203,
    prTitle: "BREAKING: migrate to v2 API with schema changes",
    prUrl: "https://github.com/acme/platform/pull/203",
    repo: "acme/platform",
    author: "dev-carol",
    branch: "breaking/v2-api",
    baseBranch: "main",
    diff: `diff --git a/migrations/20250601_v2_schema.sql b/migrations/20250601_v2_schema.sql
new file mode 100644
--- /dev/null
+++ b/migrations/20250601_v2_schema.sql
@@ -0,0 +1,8 @@
+ALTER TABLE users DROP COLUMN legacy_id;
+ALTER TABLE orders ADD COLUMN v2_metadata JSONB NOT NULL DEFAULT '{}';
+DROP TABLE deprecated_sessions;`,
    files: [
      {
        filename: "migrations/20250601_v2_schema.sql",
        status: "added",
        additions: 8,
        deletions: 0,
        patch: `+ALTER TABLE users DROP COLUMN legacy_id;
+ALTER TABLE orders ADD COLUMN v2_metadata JSONB NOT NULL DEFAULT '{}';
+DROP TABLE deprecated_sessions;`,
      },
      {
        filename: "src/api/v2/routes.ts",
        status: "added",
        additions: 120,
        deletions: 0,
        patch: "+// BREAKING: v1 endpoints removed",
      },
    ],
  },
  {
    prNumber: 56,
    prTitle: "chore: update README and docs",
    prUrl: "https://github.com/acme/platform/pull/56",
    repo: "acme/platform",
    author: "dev-dave",
    branch: "docs/readme",
    baseBranch: "main",
    diff: `diff --git a/README.md b/README.md
index 1111111..2222222 100644
--- a/README.md
+++ b/README.md
@@ -1,5 +1,8 @@
 # Platform
+Updated deployment instructions.`,
    files: [
      {
        filename: "README.md",
        status: "modified",
        additions: 3,
        deletions: 0,
        patch: "+Updated deployment instructions.",
      },
    ],
  },
  {
    prNumber: 311,
    prTitle: "feat: add payment webhook handler",
    prUrl: "https://github.com/acme/platform/pull/311",
    repo: "acme/platform",
    author: "dev-eve",
    branch: "feat/payments",
    baseBranch: "main",
    diff: `diff --git a/src/payments/webhook.ts b/src/payments/webhook.ts
new file mode 100644
--- /dev/null
+++ b/src/payments/webhook.ts
@@ -0,0 +1,12 @@
+const API_KEY = "sk_live_abc123secretkey456";
+export function handleWebhook(payload) {
+  return verifyAndProcess(payload, API_KEY);
+}`,
    files: [
      {
        filename: "src/payments/webhook.ts",
        status: "added",
        additions: 12,
        deletions: 0,
        patch: `+const API_KEY = "sk_live_abc123secretkey456";
+export function handleWebhook(payload) {
+  return verifyAndProcess(payload, API_KEY);
+}`,
      },
    ],
  },
];

export function getMockPR(index?: number): PRReviewContext {
  if (index !== undefined) return MOCK_PRS[index % MOCK_PRS.length];
  return MOCK_PRS[Math.floor(Math.random() * MOCK_PRS.length)];
}
