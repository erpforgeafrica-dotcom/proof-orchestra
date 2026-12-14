#!/usr/bin/env node
/* Read-only DB bridge over SSH for MCP/local use. Rejects anything but SELECT/SHOW/DESCRIBE.
   Reads SQL from stdin. Requires AUDIT_SSH_HOST/PORT/USER/KEY, AUDIT_DB, AUDIT_DB_CNF. */
const cp = require('child_process');
const fs = require('fs');
let sql = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', c => sql += c);
process.stdin.on('end', () => {
  const first = sql.trim().split(/\s+/)[0]?.toUpperCase();
  if (!['SELECT', 'SHOW', 'DESCRIBE', 'DESC', 'EXPLAIN'].includes(first)) {
    console.error('DENIED: only SELECT/SHOW/DESCRIBE/EXPLAIN are allowed');
    process.exit(2);
  }
  const { AUDIT_SSH_HOST, AUDIT_SSH_PORT = '22', AUDIT_SSH_USER, AUDIT_SSH_KEY, AUDIT_DB, AUDIT_DB_CNF } = process.env;
  if (!AUDIT_SSH_HOST || !AUDIT_SSH_USER || !AUDIT_DB) {
    console.error('Missing AUDIT_SSH_HOST / AUDIT_SSH_USER / AUDIT_DB');
    process.exit(2);
  }
  const ssh = ['ssh', '-p', AUDIT_SSH_PORT, '-i', AUDIT_SSH_KEY || '/dev/null', '-o', 'BatchMode=yes',
    `${AUDIT_SSH_USER}@${AUDIT_SSH_HOST}`,
    `mysql --defaults-file=${AUDIT_DB_CNF || '~/.my.cnf'} ${AUDIT_DB} -N -B`].join(' ');
  try {
    process.stdout.write(cp.execSync(ssh, { input: sql, encoding: 'utf8' }));
  } catch (e) {
    console.error(String(e.stderr || e.message));
    process.exit(1);
  }
});
