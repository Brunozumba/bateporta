import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AppState,
  CatalogProduct,
  IntermediaryRelation,
  Order,
  PackageRequest,
  PromotionsConfig,
  ServicePackage,
  UserAccountType,
} from '../src/types.js';
import { CATALOG_PRODUCTS } from '../src/data/catalog.js';
import { BATEPORTA_PACKAGES } from '../src/data/packages.js';
import { INITIAL_STATE } from '../src/data/initialData.js';
import { getRequestDatabase, markRequestDatabaseDirty } from './postgres-store.js';

export interface StoredUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  accountType: UserAccountType;
  storeName?: string;
  storeCategory?: string;
  passwordHash: string;
  tokenVersion?: number;
  status: 'ativo' | 'suspenso';
  createdAt: string;
  workspace: AppState;
}

export interface ServerDatabase {
  adminPasswordHash: string | null;
  users: StoredUserRecord[];
  catalog: CatalogProduct[];
  packages: ServicePackage[];
  promotions: PromotionsConfig;
  intermediaries: IntermediaryRelation[];
}

export interface AuthTokenPayload {
  sub: string;
  role: 'user' | 'admin';
  accountType?: UserAccountType;
  email?: string;
  name?: string;
  tokenVersion?: number;
  exp: number;
}

const configuredSessionSecret = process.env.SESSION_SECRET?.trim() || '';

if (process.env.NODE_ENV === 'production' && configuredSessionSecret.length < 32) {
  throw new Error(
    'SESSION_SECRET tem de estar configurado em produção com pelo menos 32 caracteres. ' +
      'A aplicação não pode gerar um segredo aleatório em cada arranque.'
  );
}

const configuredAdminPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
if (process.env.NODE_ENV === 'production' && configuredAdminPasscode.length > 0 && configuredAdminPasscode.length < 16) {
  throw new Error('ADMIN_PASSCODE deve ter pelo menos 16 caracteres em produção.');
}

const SESSION_SECRET =
  configuredSessionSecret.length >= 16
    ? configuredSessionSecret
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.resolve(DATA_DIR, 'pateportas-db.json');

export const DEFAULT_PROMOTIONS: PromotionsConfig = {
  slides: [
    {
      id: 'slide-1',
      badge: 'BatePorta Angola · Matrimónio Tradicional & Cerimónias',
      headline: 'Celebre a união das famílias com distinção,',
      highlightText: 'do Pedido ao Casamento.',
      subtitle:
        'Plataforma angolana de excelência para planear Apresentação, Pedido, Alambamento e Casamento: documentação oficial, assistente de eventos, boutique de dote e produção integral.',
      ctaLabel: 'Iniciar Registo Familiar',
      ctaSection: 'painel',
      image: '/src/assets/images/hero_angolan_celebration_1797244814976.jpg',
      active: true,
    },
    {
      id: 'slide-2',
      badge: 'Campanha Alambamento Real · Até 15% de Desconto',
      headline: 'Complete toda a Lista do Dote em Kwanzas',
      highlightText: 'com entrega nas 18 províncias.',
      subtitle:
        'Panos Samakaka de gala, baús de enxoval, fato do pai e bebidas tradicionais com curadoria BatePorta e cupão BATE10 ativo na boutique.',
      ctaLabel: 'Explorar Boutique Oficial',
      ctaSection: 'loja',
      image: '/src/assets/images/product_alambamento_enxoval_1797244815830.jpg',
      active: true,
    },
    {
      id: 'slide-3',
      badge: 'Assessoria Completa & Planos de Dote Sob Medida',
      headline: 'Anexe a carta da família e receba',
      highlightText: 'proposta fechada em Kwanzas.',
      subtitle:
        'A nossa equipa coordena Apresentação, Pedido, Alambamento e Casamento — desde o protocolo dos mais-velhos até ao banquete final.',
      ctaLabel: 'Solicitar Pacote BatePorta',
      ctaSection: 'pacotes',
      image: '/src/assets/images/product_catering_decor_1797244818628.jpg',
      active: true,
    },
  ],
  campaigns: [
    {
      id: 'camp-1',
      title: 'Campanha Alambamento Real 2026',
      description:
        'Desconto imediato de 10% em kits de Alambamento, panos Samakaka e alianças usando o código BATE10 no cesto de compras.',
      ribbonText: 'Campanha Alambamento Real · Use o cupão BATE10 para 10% de desconto na Boutique',
      discountLabel: '10% OFF · BATE10',
      targetSection: 'loja',
      active: true,
    },
    {
      id: 'camp-2',
      title: 'Especial Pacotes Completos & Diáspora',
      description:
        'Entregas sem custos em Luanda acima de 500.000 Kz e assessoria prioritária para casais residentes em Angola e na diáspora.',
      ribbonText: 'Agenda 2026/2027 · Planos completos com compra e entrega integral do dote',
      discountLabel: 'Entrega Grátis Luanda',
      targetSection: 'pacotes',
      active: true,
    },
  ],
  discounts: [
    {
      id: 'disc-1',
      code: 'BATE10',
      description: '10% de desconto em artigos de Alambamento e Casamento na Boutique BatePorta',
      discountPercent: 10,
      minOrderKz: 100000,
      expiresAt: '2027-12-31',
      active: true,
    },
    {
      id: 'disc-2',
      code: 'NOIVOS15',
      description: '15% de desconto especial para encomendas superiores a 600.000 Kz',
      discountPercent: 15,
      minOrderKz: 600000,
      expiresAt: '2027-12-31',
      active: true,
    },
  ],
  popups: [
    {
      id: 'pop-1',
      title: 'Campanha Especial de Alambamento & Casamento',
      message:
        'Aproveite 10% de desconto imediato na Boutique BatePorta em conjuntos de dote, panos Samakaka e alianças em Ouro 18k. Válido para todas as 18 províncias de Angola.',
      couponCode: 'BATE10',
      ctaLabel: 'Aproveitar na Boutique',
      ctaSection: 'loja',
      delaySeconds: 12,
      active: true,
    },
  ],
};

function ensureConfinedPath(targetPath: string, baseDir: string): string {
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(targetPath);
  if (resolved !== normalizedBase && !resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error('Invalid storage path outside allowed directory.');
  }
  return resolved;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function verifyPlainSecretConstantTime(input: string, secret: string): boolean {
  const hashA = crypto.createHash('sha256').update(input).digest();
  const hashB = crypto.createHash('sha256').update(secret).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function signToken(payload: Omit<AuthTokenPayload, 'exp'>, ttlHours = 24): string {
  const fullPayload: AuthTokenPayload = {
    ...payload,
    exp: Date.now() + ttlHours * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyToken(token: string): AuthTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(providedSig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    if (parsed.role !== 'user' && parsed.role !== 'admin') return null;
    return parsed;
  } catch {
    return null;
  }
}

function addDaysIso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function cloneInitialWorkspace(userName: string, province = 'Luanda'): AppState {
  const cloned = JSON.parse(JSON.stringify(INITIAL_STATE)) as AppState;
  cloned.profile.groomName = userName;
  cloned.profile.province = province;

  // Anchor key ceremony and task dates dynamically so countdowns & reminder alerts are immediately relevant
  cloned.profile.phases.apresentacao.date = addDaysIso(-45);
  cloned.profile.phases.pedido.date = addDaysIso(-18);
  cloned.profile.phases.alambamento.date = addDaysIso(24);
  cloned.profile.phases.casamento.date = addDaysIso(78);

  const taskOffsets: Record<string, number> = {
    'task-1': -52,
    'task-2': -46,
    'task-3': -22,
    'task-4': -18,
    'task-5': -2, // Overdue alert so user sees overdue notification immediately
    'task-6': 3, // Approaching due date within reminder window
    'task-7': 14,
    'task-8': 32,
    'task-9': 48,
    'task-10': 64,
  };

  cloned.tasks = cloned.tasks.map((t) => ({
    ...t,
    dueDate: taskOffsets[t.id] !== undefined ? addDaysIso(taskOffsets[t.id]) : t.dueDate,
  }));

  return cloned;
}

export function createDefaultDb(): ServerDatabase {
  return {
    adminPasswordHash: null,
    users: [],
    catalog: JSON.parse(JSON.stringify(CATALOG_PRODUCTS)) as CatalogProduct[],
    packages: JSON.parse(JSON.stringify(BATEPORTA_PACKAGES)) as ServicePackage[],
    promotions: JSON.parse(JSON.stringify(DEFAULT_PROMOTIONS)) as PromotionsConfig,
    intermediaries: [],
  };
}

let cachedDb: ServerDatabase | null = null;

export function setCachedDb(db: ServerDatabase): void {
  cachedDb = db;
}

export function getDb(): ServerDatabase {
  const requestDb = getRequestDatabase();
  if (requestDb) return requestDb;
  if (cachedDb) return cachedDb;
  try {
    const safeFile = ensureConfinedPath(DB_FILE, DATA_DIR);
    if (fs.existsSync(safeFile)) {
      const raw = fs.readFileSync(safeFile, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
      const users = Array.isArray(parsed.users)
        ? parsed.users.map((u) => ({
            ...u,
            accountType: (u.accountType === 'vendedor' ? 'vendedor' : 'cliente') as UserAccountType,
          }))
        : [];

      const parsedPromo = parsed.promotions as Partial<PromotionsConfig> | undefined;
      const promotions: PromotionsConfig = {
        slides:
          Array.isArray(parsedPromo?.slides) && parsedPromo.slides.length > 0
            ? parsedPromo.slides
            : JSON.parse(JSON.stringify(DEFAULT_PROMOTIONS.slides)),
        campaigns:
          Array.isArray(parsedPromo?.campaigns)
            ? parsedPromo.campaigns
            : JSON.parse(JSON.stringify(DEFAULT_PROMOTIONS.campaigns)),
        discounts:
          Array.isArray(parsedPromo?.discounts)
            ? parsedPromo.discounts
            : JSON.parse(JSON.stringify(DEFAULT_PROMOTIONS.discounts)),
        popups:
          Array.isArray(parsedPromo?.popups)
            ? parsedPromo.popups
            : JSON.parse(JSON.stringify(DEFAULT_PROMOTIONS.popups)),
      };

      cachedDb = {
        adminPasswordHash:
          typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
        users,
        catalog:
          Array.isArray(parsed.catalog) && parsed.catalog.length > 0
            ? parsed.catalog
            : (JSON.parse(JSON.stringify(CATALOG_PRODUCTS)) as CatalogProduct[]),
        packages:
          Array.isArray(parsed.packages) && parsed.packages.length > 0
            ? parsed.packages
            : (JSON.parse(JSON.stringify(BATEPORTA_PACKAGES)) as ServicePackage[]),
        promotions,
        intermediaries: Array.isArray(parsed.intermediaries) ? parsed.intermediaries : [],
      };
      return cachedDb;
    }
  } catch {
    // Fallback cleanly to default database
  }
  cachedDb = createDefaultDb();
  persistDb();
  return cachedDb;
}

export function persistDb(): void {
  if (process.env.DATABASE_URL) {
    markRequestDatabaseDirty();
    return;
  }
  if (!cachedDb) return;
  try {
    const safeDir = ensureConfinedPath(DATA_DIR, process.cwd());
    const safeFile = ensureConfinedPath(DB_FILE, safeDir);
    if (!fs.existsSync(safeDir)) {
      fs.mkdirSync(safeDir, { recursive: true });
    }
    fs.writeFileSync(safeFile, JSON.stringify(cachedDb, null, 2), 'utf8');
  } catch {
    // Keep operating cleanly in memory if filesystem is read-only
  }
}

export function getAllOrdersWithOwner(
  db: ServerDatabase
): Array<Order & { userId: string; userName: string; userEmail: string }> {
  const results: Array<Order & { userId: string; userName: string; userEmail: string }> = [];
  for (const user of db.users) {
    for (const order of user.workspace.orders || []) {
      results.push({
        ...order,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
      });
    }
  }
  return results.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export function getAllRequestsWithOwner(
  db: ServerDatabase
): Array<PackageRequest & { userId: string; userName: string; userEmail: string }> {
  const results: Array<PackageRequest & { userId: string; userName: string; userEmail: string }> = [];
  for (const user of db.users) {
    for (const req of user.workspace.packageRequests || []) {
      results.push({
        ...req,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
      });
    }
  }
  return results.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}
