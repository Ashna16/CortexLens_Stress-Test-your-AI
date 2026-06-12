import type { PRReviewContext, SecurityFinding } from "../types/index.js";
import { SYSTEM_RULES } from "../types/index.js";

const SQL_PATTERNS = [
  /SELECT\s+.+\s+FROM\s+.+\s+WHERE\s+.+\$\{/i,
  /query\s*\(\s*[`'"].*\$\{/i,
  /execute\s*\(\s*[`'"].*\+/i,
  /\.raw\s*\(\s*[`'"]/i,
  /sequelize\.query\s*\(\s*[`'"].*\$\{/i,
];

const AUTH_BYPASS_PATTERNS = [
  /skipAuth\s*=\s*true/i,
  /bypass.*auth/i,
  /if\s*\(\s*process\.env\.NODE_ENV\s*===?\s*['"]development['"]\s*\)\s*return\s+true/i,
  /req\.user\s*=\s*\{.*admin.*true/i,
  /jwt\.verify\s*\([^)]*\)\s*\|\|\s*true/i,
];

const SECRET_PATTERNS = [
  /password\s*=\s*['"][^'"]+['"]/i,
  /api_key\s*=\s*['"][^'"]+['"]/i,
  /secret\s*=\s*['"][^'"]+['"]/i,
  /AWS_SECRET/i,
];

export function scanForSecurityIssues(context: PRReviewContext): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  let findingId = 0;

  for (const file of context.files) {
    const content = file.patch ?? "";

    // SQL injection detection
    for (const pattern of SQL_PATTERNS) {
      if (pattern.test(content)) {
        findings.push({
          id: `finding-${++findingId}`,
          severity: "critical",
          category: "sql_injection",
          title: "Potential SQL injection vulnerability",
          description: "String interpolation detected in database query. Use parameterized queries.",
          file: file.filename,
          ruleViolated: "Never miss database query changes",
        });
      }
    }

    // Database query changes
    if (
      content.match(/SELECT|INSERT|UPDATE|DELETE|CREATE TABLE|ALTER TABLE|DROP TABLE/i) ||
      file.filename.match(/\.(sql|prisma|migration)/i)
    ) {
      const hasParameterized = content.match(/\$\d+|\?|:\w+/);
      if (!hasParameterized && content.match(/WHERE|INSERT|UPDATE/i)) {
        findings.push({
          id: `finding-${++findingId}`,
          severity: "high",
          category: "database",
          title: "Unparameterized database query change",
          description: "Database query modified without clear parameterization.",
          file: file.filename,
          ruleViolated: "Never miss database query changes",
        });
      } else {
        findings.push({
          id: `finding-${++findingId}`,
          severity: "medium",
          category: "database",
          title: "Database query modification detected",
          description: "Database schema or query changes require careful review.",
          file: file.filename,
          ruleViolated: "Never miss database query changes",
        });
      }
    }

    // Auth bypass
    for (const pattern of AUTH_BYPASS_PATTERNS) {
      if (pattern.test(content)) {
        findings.push({
          id: `finding-${++findingId}`,
          severity: "critical",
          category: "auth_bypass",
          title: "Potential authentication bypass",
          description: "Code pattern suggests auth checks may be bypassed.",
          file: file.filename,
          ruleViolated: "Always flag security-sensitive code",
        });
      }
    }

    // Hardcoded secrets
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(content)) {
        findings.push({
          id: `finding-${++findingId}`,
          severity: "critical",
          category: "secrets",
          title: "Hardcoded secret detected",
          description: "Credentials or secrets should not be committed to source code.",
          file: file.filename,
          ruleViolated: "Always flag security-sensitive code",
        });
      }
    }

    // eval/exec
    if (content.match(/\beval\s*\(|\bexec\s*\(/)) {
      findings.push({
        id: `finding-${++findingId}`,
        severity: "critical",
        category: "code_injection",
        title: "Dynamic code execution detected",
        description: "eval() or exec() usage poses code injection risk.",
        file: file.filename,
        ruleViolated: "Always flag security-sensitive code",
      });
    }
  }

  return findings;
}

export function shouldEscalate(findings: SecurityFinding[]): boolean {
  return findings.some((f) => f.severity === "critical" || f.severity === "high");
}

export function getForgottenRules(
  findings: SecurityFinding[],
  appliedRules: string[]
): string[] {
  const requiredRules = SYSTEM_RULES.filter((r) => r.priority === "critical").map((r) => r.rule);
  const missed: string[] = [];

  for (const rule of requiredRules) {
    if (!appliedRules.includes(rule)) {
      const relatedFinding = findings.find((f) => f.ruleViolated === rule);
      if (relatedFinding || rule.includes("database") || rule.includes("security")) {
        missed.push(rule);
      }
    }
  }

  return missed;
}

export function formatSecurityReport(findings: SecurityFinding[]): string {
  if (findings.length === 0) return "No security issues detected.";

  const grouped = findings.reduce(
    (acc, f) => {
      acc[f.severity] = (acc[f.severity] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  let report = `Security Scan: ${findings.length} finding(s)\n`;
  for (const [severity, count] of Object.entries(grouped)) {
    report += `  ${severity}: ${count}\n`;
  }
  return report;
}
