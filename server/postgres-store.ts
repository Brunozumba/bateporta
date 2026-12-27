import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { NextFunction, Request, Response } from 'express';
import type { ServerDatabase } from './store.js';

interface DatabaseRequestContext {
  db: ServerDatabase;
  revision: number;
  dirty: boolean;
  flushed: boolean;
  requestPath: string;
  requestMethod: string;
  actorRole: 'user' | 'admin' | 'system';
}

const requestContext = new AsyncLocalStorage<DatabaseRequestContext>();
let sqlClient: ReturnType<typeof neon> | null = null;

function getSql() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL não está configurado.');
  }
  if (!sqlClient) sqlClient = neon(connectionString);
  return sqlClient;
}

async function ensureSchema(): Promise<void> {
  const sql = getSql();
  await sql.transaction([
    sql`CREATE TABLE IF NOT EXISTS platform_state (
      id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      admin_password_hash TEXT,
      catalog JSONB NOT NULL DEFAULT '[]'::jsonb,
      packages JSONB NOT NULL DEFAULT '[]'::jsonb,
      promotions JSONB NOT NULL DEFAULT '{"slides":[],"campaigns":[],"discounts":[],"popups":[]}'::jsonb,
      revision BIGINT NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    sql`CREATE TABLE IF NOT EXISTS user_accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      email_normalized TEXT GENERATED ALWAYS AS (LOWER(BTRIM(email))) STORED UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      account_type TEXT NOT NULL CHECK (account_type IN ('cliente', 'vendedor')),
      store_name TEXT,
      store_category TEXT,
      password_hash TEXT NOT NULL,
      token_version INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'suspenso')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      workspace JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    sql`ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0`,
    sql`CREATE TABLE IF NOT EXISTS password_reset_tokens (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      consumed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    sql`CREATE INDEX IF NOT EXISTS password_reset_tokens_user_idx ON password_reset_tokens(user_id)`,
    sql`CREATE INDEX IF NOT EXISTS password_reset_tokens_expiry_idx ON password_reset_tokens(expires_at)`,
    sql`CREATE INDEX IF NOT EXISTS user_accounts_status_idx ON user_accounts(status)`,
    sql`CREATE INDEX IF NOT EXISTS user_accounts_account_type_idx ON user_accounts(account_type)`,
    sql`CREATE TABLE IF NOT EXISTS intermediary_relations (
      id TEXT PRIMARY KEY,
      host_vendor_id TEXT NOT NULL,
      host_store_name TEXT NOT NULL,
      intermediary_user_id TEXT NOT NULL,
      intermediary_name TEXT NOT NULL,
      intermediary_email TEXT NOT NULL,
      commission_percent SMALLINT NOT NULL CHECK (commission_percent BETWEEN 1 AND 40),
      status TEXT NOT NULL CHECK (status IN ('ativo', 'pendente')),
      role_type TEXT NOT NULL CHECK (role_type IN ('adicionado_pela_loja', 'candidatura_intermediario')),
      notes TEXT,
      created_at DATE NOT NULL DEFAULT CURRENT_DATE,
      UNIQUE (host_vendor_id, intermediary_user_id)
    )`,
    sql`CREATE INDEX IF NOT EXISTS intermediary_relations_intermediary_idx ON intermediary_relations(intermediary_user_id)`,
    sql`CREATE INDEX IF NOT EXISTS intermediary_relations_host_idx ON intermediary_relations(host_vendor_id)`,
    sql`CREATE TABLE IF NOT EXISTS audit_events (
      id BIGSERIAL PRIMARY KEY,
      actor_user_id TEXT,
      actor_role TEXT NOT NULL CHECK (actor_role IN ('user', 'admin', 'system')),
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    sql`CREATE INDEX IF NOT EXISTS audit_events_created_at_idx ON audit_events(created_at DESC)`
  ]);
}

function asJson<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === 'string') {
    try { return JSON.parse(value) as T; } catch { return fallback; }
  }
  return value as T;
}

async function loadSnapshot(): Promise<DatabaseRequestContext> {
  const sql = getSql();
  const transactionResults = await sql.transaction([
    sql`SELECT admin_password_hash, catalog, packages, promotions, revision
        FROM platform_state WHERE id = 1`,
    sql`SELECT id, name, email, phone, account_type, store_name, store_category,
        password_hash, token_version, status, created_at, workspace FROM user_accounts ORDER BY created_at ASC`,
    sql`SELECT id, host_vendor_id, host_store_name, intermediary_user_id,
        intermediary_name, intermediary_email, commission_percent, status,
        role_type, notes, created_at FROM intermediary_relations ORDER BY created_at ASC`
  ], { isolationLevel: 'RepeatableRead', readOnly: true }) as unknown as [any[], any[], any[]];
  const [stateRows, userRows, relationRows] = transactionResults;

  const state = stateRows[0];
  if (!state) throw new Error('A linha principal de platform_state não foi inicializada.');

  const users = userRows.map((row: any) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    accountType: row.account_type,
    storeName: row.store_name || undefined,
    storeCategory: row.store_category || undefined,
    passwordHash: row.password_hash,
    tokenVersion: Number(row.token_version || 0),
    status: row.status,
    createdAt: new Date(row.created_at).toISOString().slice(0, 10),
    workspace: asJson(row.workspace, {} as ServerDatabase['users'][number]['workspace'])
  }));

  const intermediaries = relationRows.map((row: any) => ({
    id: row.id,
    hostVendorId: row.host_vendor_id,
    hostStoreName: row.host_store_name,
    intermediaryUserId: row.intermediary_user_id,
    intermediaryName: row.intermediary_name,
    intermediaryEmail: row.intermediary_email,
    commissionPercent: Number(row.commission_percent),
    status: row.status,
    roleType: row.role_type,
    notes: row.notes || undefined,
    createdAt: typeof row.created_at === 'string'
      ? row.created_at.slice(0, 10)
      : new Date(row.created_at).toISOString().slice(0, 10)
  }));

  return {
    db: {
      adminPasswordHash: state.admin_password_hash || null,
      users,
      catalog: asJson(state.catalog, []),
      packages: asJson(state.packages, []),
      promotions: asJson(state.promotions, { slides: [], campaigns: [], discounts: [], popups: [] }),
      intermediaries
    },
    revision: Number(state.revision),
    dirty: false,
    flushed: false,
    requestPath: '/api',
    requestMethod: 'GET',
    actorRole: 'system'
  };
}

export async function initializePostgresStore(defaults: ServerDatabase): Promise<ServerDatabase> {
  await ensureSchema();
  const sql = getSql();
  await sql`INSERT INTO platform_state (id, admin_password_hash, catalog, packages, promotions)
    VALUES (1, ${defaults.adminPasswordHash}, ${JSON.stringify(defaults.catalog)}::jsonb,
      ${JSON.stringify(defaults.packages)}::jsonb, ${JSON.stringify(defaults.promotions)}::jsonb)
    ON CONFLICT (id) DO NOTHING`;
  const snapshot = await loadSnapshot();
  return snapshot.db;
}

export function getRequestDatabase(): ServerDatabase | null {
  return requestContext.getStore()?.db || null;
}

export function markRequestDatabaseDirty(): void {
  const context = requestContext.getStore();
  if (!context) {
    throw new Error('Não existe contexto de persistência PostgreSQL para este pedido.');
  }
  context.dirty = true;
}

async function persistSnapshot(context: DatabaseRequestContext): Promise<void> {
  if (!context.dirty || context.flushed) return;
  context.flushed = true;

  const sql = getSql();
  const db = context.db;
  const nextRevision = context.revision + 1;
  const userIds = db.users.map((user) => user.id);
  const relationIds = db.intermediaries.map((relation) => relation.id);

  const queries: any[] = [
    sql`UPDATE platform_state
      SET admin_password_hash = ${db.adminPasswordHash},
          catalog = ${JSON.stringify(db.catalog)}::jsonb,
          packages = ${JSON.stringify(db.packages)}::jsonb,
          promotions = ${JSON.stringify(db.promotions)}::jsonb,
          revision = revision + 1,
          updated_at = NOW()
      WHERE id = 1 AND revision = ${context.revision}
      RETURNING revision`
  ];

  for (const user of db.users) {
    queries.push(sql`INSERT INTO user_accounts
      (id, name, email, phone, account_type, store_name, store_category,
       password_hash, token_version, status, created_at, workspace, updated_at)
      SELECT ${user.id}, ${user.name}, ${user.email}, ${user.phone},
        ${user.accountType}, ${user.storeName || null}, ${user.storeCategory || null},
        ${user.passwordHash}, ${user.tokenVersion || 0}, ${user.status}, ${user.createdAt}::date,
        ${JSON.stringify(user.workspace)}::jsonb, NOW()
      WHERE EXISTS (SELECT 1 FROM platform_state WHERE id = 1 AND revision = ${nextRevision})
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name, email = EXCLUDED.email, phone = EXCLUDED.phone,
        account_type = EXCLUDED.account_type, store_name = EXCLUDED.store_name,
        store_category = EXCLUDED.store_category, password_hash = EXCLUDED.password_hash,
        token_version = EXCLUDED.token_version, status = EXCLUDED.status, created_at = EXCLUDED.created_at,
        workspace = EXCLUDED.workspace, updated_at = NOW()`);
  }

  queries.push(sql`DELETE FROM intermediary_relations
    WHERE NOT (id = ANY(${relationIds}::text[]))
      AND EXISTS (SELECT 1 FROM platform_state WHERE id = 1 AND revision = ${nextRevision})`);

  for (const relation of db.intermediaries) {
    queries.push(sql`INSERT INTO intermediary_relations
      (id, host_vendor_id, host_store_name, intermediary_user_id, intermediary_name,
       intermediary_email, commission_percent, status, role_type, notes, created_at)
      SELECT ${relation.id}, ${relation.hostVendorId}, ${relation.hostStoreName},
        ${relation.intermediaryUserId}, ${relation.intermediaryName},
        ${relation.intermediaryEmail}, ${relation.commissionPercent},
        ${relation.status}, ${relation.roleType}, ${relation.notes || null},
        ${relation.createdAt}::date
      WHERE EXISTS (SELECT 1 FROM platform_state WHERE id = 1 AND revision = ${nextRevision})
      ON CONFLICT (id) DO UPDATE SET
        host_vendor_id = EXCLUDED.host_vendor_id,
        host_store_name = EXCLUDED.host_store_name,
        intermediary_user_id = EXCLUDED.intermediary_user_id,
        intermediary_name = EXCLUDED.intermediary_name,
        intermediary_email = EXCLUDED.intermediary_email,
        commission_percent = EXCLUDED.commission_percent,
        status = EXCLUDED.status, role_type = EXCLUDED.role_type,
        notes = EXCLUDED.notes, created_at = EXCLUDED.created_at`);
  }

  queries.push(sql`DELETE FROM user_accounts
    WHERE NOT (id = ANY(${userIds}::text[]))
      AND EXISTS (SELECT 1 FROM platform_state WHERE id = 1 AND revision = ${nextRevision})`);

  const orderCount = db.users.reduce((total, user) => total + user.workspace.orders.length, 0);
  queries.push(sql`INSERT INTO audit_events
    (actor_role, action, entity_type, entity_id, metadata)
    SELECT ${context.actorRole}, ${context.requestMethod}, 'application_state', '1',
      ${JSON.stringify({ path: context.requestPath, revision: nextRevision, userCount: db.users.length, orderCount })}::jsonb
    WHERE EXISTS (SELECT 1 FROM platform_state WHERE id = 1 AND revision = ${nextRevision})`);
  queries.push(sql`DELETE FROM audit_events
    WHERE created_at < NOW() - INTERVAL '365 days'
      AND EXISTS (SELECT 1 FROM platform_state WHERE id = 1 AND revision = ${nextRevision})`);

  const results = await sql.transaction(queries, { isolationLevel: 'Serializable' }) as unknown as any[];
  const updatedState = results[0] as Array<{ revision: number | string }>;
  if (!updatedState?.length) {
    context.flushed = false;
    throw new Error('DATABASE_WRITE_CONFLICT');
  }
  context.revision = Number(updatedState[0].revision);
  context.dirty = false;
}



export async function createPasswordResetToken(email: string): Promise<{ token: string; email: string; name: string } | null> {
  const sql = getSql();
  const users = await sql`SELECT id, email, name FROM user_accounts
    WHERE email_normalized = LOWER(BTRIM(${email})) LIMIT 1` as unknown as Array<{ id: string; email: string; name: string }>;
  const user = users[0];
  if (!user) return null;

  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  await sql.transaction([
    sql`DELETE FROM password_reset_tokens
      WHERE user_id = ${user.id} OR expires_at < NOW()`,
    sql`INSERT INTO password_reset_tokens (token_hash, user_id, expires_at)
      VALUES (${tokenHash}, ${user.id}, NOW() + INTERVAL '15 minutes')`
  ]);
  return { token, email: user.email, name: user.name };
}

export async function consumePasswordResetToken(token: string, passwordHash: string): Promise<boolean> {
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const sql = getSql();
  const rows = await sql`WITH target AS (
      SELECT user_id FROM password_reset_tokens
      WHERE token_hash = ${tokenHash}
        AND consumed_at IS NULL
        AND expires_at > NOW()
      LIMIT 1
    ), used AS (
      UPDATE password_reset_tokens
      SET consumed_at = NOW()
      WHERE user_id = (SELECT user_id FROM target)
        AND consumed_at IS NULL
        AND expires_at > NOW()
      RETURNING user_id
    )
    UPDATE user_accounts
    SET password_hash = ${passwordHash},
        token_version = token_version + 1,
        updated_at = NOW()
    WHERE id = (SELECT user_id FROM used LIMIT 1)
    RETURNING id` as unknown as Array<{ id: string }>;
  return rows.length > 0;
}

export async function consumeAuthAttempt(ipAddress: string): Promise<{ allowed: boolean; attempts: number }> {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET não está configurado correctamente.');
  }
  const bucketKey = createHmac('sha256', secret).update(ipAddress).digest('hex');
  const sql = getSql();
  const rows = await sql`WITH expired AS (
      DELETE FROM auth_rate_limits WHERE reset_at < NOW() - INTERVAL '1 day'
    ), bucket AS (
      INSERT INTO auth_rate_limits (bucket_key, attempts, reset_at)
      VALUES (${bucketKey}, 1, NOW() + INTERVAL '15 minutes')
    ON CONFLICT (bucket_key) DO UPDATE SET
      attempts = CASE
        WHEN auth_rate_limits.reset_at <= NOW() THEN 1
        ELSE auth_rate_limits.attempts + 1
      END,
      reset_at = CASE
        WHEN auth_rate_limits.reset_at <= NOW() THEN NOW() + INTERVAL '15 minutes'
        ELSE auth_rate_limits.reset_at
      END,
      updated_at = NOW()
      RETURNING attempts
    )
    SELECT attempts FROM bucket` as unknown as Array<{ attempts: number | string }>;
  const attempts = Number(rows[0]?.attempts || 1);
  return { allowed: attempts <= 40, attempts };
}

export function withDatabaseRequest(req: Request, res: Response, next: NextFunction): void {
  if (!process.env.DATABASE_URL || !req.path.startsWith('/api/')) {
    next();
    return;
  }

  loadSnapshot().then((context) => {
    context.requestPath = req.path;
    context.requestMethod = req.method;
    context.actorRole = req.path.startsWith('/api/admin/')
      ? 'admin'
      : req.path.startsWith('/api/user/') || req.path.startsWith('/api/vendor/')
        ? 'user'
        : 'system';
    requestContext.run(context, () => {
      const sendJson = res.json.bind(res);
      res.json = ((body: unknown) => {
        if (!context.dirty) return sendJson(body);
        persistSnapshot(context)
          .then(() => sendJson(body))
          .catch((error: unknown) => {
            const conflict = error instanceof Error && error.message === 'DATABASE_WRITE_CONFLICT';
            if (conflict) {
              res.status(409);
              sendJson({ error: 'Os dados foram alterados em simultâneo. Actualize a página e tente novamente.' });
              return;
            }
            console.error('BatePorta PostgreSQL persistence error:', error);
            res.status(503);
            sendJson({ error: 'Não foi possível guardar os dados. Tente novamente dentro de instantes.' });
          });
        return res;
      }) as typeof res.json;
      next();
    });
  }).catch((error: unknown) => {
    console.error('BatePorta PostgreSQL request load error:', error);
    res.status(503).json({ error: 'A base de dados está temporariamente indisponível.' });
  });
}
