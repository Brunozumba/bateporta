import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  AuthTokenPayload,
  cloneInitialWorkspace,
  createDefaultDb,
  setCachedDb,
  getAllOrdersWithOwner,
  getAllRequestsWithOwner,
  getDb,
  hashPassword,
  persistDb,
  signToken,
  verifyPassword,
  verifyPlainSecretConstantTime,
  verifyToken,
} from './server/store.js';
import type {
  AppState,
  BudgetItem,
  CatalogProduct,
  CeremonyPhase,
  DiscountCoupon,
  HeroSlide,
  IntermediaryRelation,
  NavSection,
  Order,
  OrderItemSnapshot,
  PackageRequest,
  PackageRequestStatus,
  PaymentMethod,
  ProductCategory,
  PromoCampaign,
  PromoPopup,
  ServicePackage,
  UserAccountType,
  VendorStoreDirectoryItem,
} from './src/types.js';
import { getDeliveryFeeKz } from './src/utils/format.js';
import {
  consumeAuthAttempt,
  consumePasswordResetToken,
  createPasswordResetToken,
  initializePostgresStore,
  withDatabaseRequest,
} from './server/postgres-store.js';

interface AuthenticatedRequest extends Request {
  auth?: AuthTokenPayload;
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_NAV_SECTIONS: NavSection[] = ['painel', 'papelaria', 'pacotes', 'loja', 'gestao', 'sobre'];
const VALID_PRODUCT_CATEGORIES: ProductCategory[] = [
  'Kits de Alambamento',
  'Panos & Samakaka',
  'Bebidas & Tradição',
  'Vestuário & Joias',
  'Serviços & Espaços',
];
const VALID_PHASES: CeremonyPhase[] = ['apresentacao', 'pedido', 'alambamento', 'casamento'];

const ALLOWED_LOCAL_IMAGES = new Set([
  '/src/assets/images/hero_angolan_celebration_1797244814976.jpg',
  '/src/assets/images/product_samakaka_kit_1797244818371.jpg',
  '/src/assets/images/product_alambamento_enxoval_1797244815830.jpg',
  '/src/assets/images/product_gold_rings_1797244816439.jpg',
  '/src/assets/images/product_bridal_attire_1797244819132.jpg',
  '/src/assets/images/product_catering_decor_1797244818628.jpg',
]);

// Lightweight in-memory rate limiter for auth endpoints
const authAttempts = new Map<string, { count: number; resetAt: number }>();

async function rateLimitAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';

  if (process.env.DATABASE_URL) {
    try {
      const result = await consumeAuthAttempt(ip);
      if (!result.allowed) {
        res.status(429).json({
          error: 'Demasiadas tentativas de autenticação. Aguarde alguns minutos.',
        });
        return;
      }
      next();
    } catch (error) {
      console.error('BatePorta authentication rate-limit error:', error);
      res.status(503).json({ error: 'A autenticação está temporariamente indisponível.' });
    }
    return;
  }
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    authAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    next();
    return;
  }
  if (entry.count >= 40) {
    res.status(429).json({
      error: 'Demasiadas tentativas de autenticação. Aguarde alguns minutos.',
    });
    return;
  }
  entry.count += 1;
  next();
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireUser(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'user') {
    res.status(401).json({ error: 'Sessão de utilizador necessária.' });
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'Conta não encontrada.' });
    return;
  }
  if ((payload.tokenVersion ?? 0) !== (user.tokenVersion || 0)) {
    res.status(401).json({ error: 'A sessão foi invalidada. Entre novamente.' });
    return;
  }
  if (user.status === 'suspenso') {
    res.status(403).json({ error: 'Esta conta encontra-se suspensa pela administração.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireVendor(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireUser(req, res, () => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user || user.accountType !== 'vendedor') {
      res.status(403).json({
        error: 'Esta área é exclusiva para contas de Vendedor de Bens e Serviços.',
      });
      return;
    }
    next();
  });
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Acesso restrito ao administrador BatePorta.' });
    return;
  }
  req.auth = payload;
  next();
}

async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !from) {
    throw new Error('PASSWORD_RESET_EMAIL_NOT_CONFIGURED');
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: 'Código de recuperação da conta BatePorta',
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#260A14">
        <h2>Recuperação da conta BatePorta</h2>
        <p>Use o código abaixo para definir uma nova palavra-passe:</p>
        <p style="font-size:24px;font-weight:bold;letter-spacing:3px">${token}</p>
        <p>O código expira em 15 minutos e só pode ser utilizado uma vez.</p>
        <p>Se não pediu esta alteração, ignore esta mensagem.</p>
      </div>`,
    }),
  });

  if (!response.ok) {
    throw new Error(`PASSWORD_RESET_EMAIL_FAILED_${response.status}`);
  }
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function sanitizeStr(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeImagePath(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (ALLOWED_LOCAL_IMAGES.has(trimmed)) return trimmed;
  return undefined;
}

function sanitizeNavSection(value: unknown, fallback: NavSection = 'loja'): NavSection {
  return VALID_NAV_SECTIONS.includes(value as NavSection) ? (value as NavSection) : fallback;
}

function getEffectiveProductPrice(prod: CatalogProduct): number {
  const pct =
    typeof prod.discountPercent === 'number' && prod.discountPercent > 0 && prod.discountPercent <= 80
      ? prod.discountPercent
      : 0;
  return Math.max(1000, Math.round(prod.priceKz * (1 - pct / 100)));
}

function validateCouponServerSide(
  codeRaw: string,
  subtotalKz: number,
  discounts: DiscountCoupon[]
): { coupon?: DiscountCoupon; discountKz: number; error?: string } {
  const code = sanitizeStr(codeRaw, 40).toUpperCase();
  if (!code) return { discountKz: 0 };

  const coupon = discounts.find((d) => d.code.toUpperCase() === code);
  if (!coupon || !coupon.active) {
    return { discountKz: 0, error: 'Cupão promocional inválido ou inativo.' };
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  if (coupon.expiresAt && coupon.expiresAt < todayIso) {
    return { discountKz: 0, error: 'Este cupão promocional já expirou.' };
  }
  if (subtotalKz < coupon.minOrderKz) {
    return {
      discountKz: 0,
      error: `Este cupão requer uma encomenda mínima de ${coupon.minOrderKz.toLocaleString('pt-AO')} Kz.`,
    };
  }
  const pct = Math.max(1, Math.min(80, Math.floor(coupon.discountPercent)));
  const discountKz = Math.round((subtotalKz * pct) / 100);
  return { coupon, discountKz };
}

function buildPartnerStoresDirectory(): VendorStoreDirectoryItem[] {
  const db = getDb();
  const map = new Map<string, VendorStoreDirectoryItem>();

  // 1. Registered vendor accounts
  for (const u of db.users) {
    if (u.accountType === 'vendedor' && u.status === 'ativo') {
      const count = db.catalog.filter((p) => p.ownerVendorId === u.id).length;
      map.set(u.id, {
        vendorId: u.id,
        storeName: u.storeName || `Loja ${u.name}`,
        ownerName: u.name,
        province: u.workspace.profile.province || 'Luanda',
        category: u.storeCategory || 'Kits de Alambamento',
        productsCount: count,
      });
    }
  }

  // 2. Curated partner stores present in the official catalog
  for (const p of db.catalog) {
    if (!p.ownerVendorId) {
      const slug = `partner-${p.vendor.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      const existing = map.get(slug);
      if (existing) {
        existing.productsCount += 1;
      } else {
        map.set(slug, {
          vendorId: slug,
          storeName: p.vendor,
          ownerName: 'Parceiro Certificado BatePorta',
          province: p.province,
          category: p.category,
          productsCount: 1,
        });
      }
    }
  }

  return Array.from(map.values());
}

export async function createApp() {
  if (IS_PROD && !process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL é obrigatório em produção. O armazenamento local não é suportado.');
  }

  if (process.env.DATABASE_URL) {
    const database = await initializePostgresStore(createDefaultDb());
    setCachedDb(database);
  }

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(withDatabaseRequest);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: process.env.DATABASE_URL ? 'connected' : 'local-development',
      application: 'BatePorta',
    });
  });

  // =========================================================================
  // PUBLIC CATALOG, PACKAGES & DYNAMIC PROMOTIONS
  // =========================================================================
  app.get('/api/catalog', (_req, res) => {
    const db = getDb();
    res.json({ catalog: db.catalog });
  });

  app.get('/api/packages', (_req, res) => {
    const db = getDb();
    res.json({ packages: db.packages });
  });

  app.get('/api/promotions', (_req, res) => {
    const db = getDb();
    const todayIso = new Date().toISOString().slice(0, 10);
    res.json({
      promotions: {
        slides: db.promotions.slides.filter((s) => s.active),
        campaigns: db.promotions.campaigns.filter((c) => c.active),
        discounts: db.promotions.discounts.filter(
          (d) => d.active && (!d.expiresAt || d.expiresAt >= todayIso)
        ),
        popups: db.promotions.popups.filter((p) => p.active),
      },
    });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const db = getDb();
    const code = sanitizeStr(req.body?.code, 40);
    const subtotalKz = Math.max(0, Math.floor(Number(req.body?.subtotalKz) || 0));
    if (!code) {
      res.status(400).json({ error: 'Introduza um código de desconto.' });
      return;
    }
    const result = validateCouponServerSide(code, subtotalKz, db.promotions.discounts);
    if (result.error || !result.coupon) {
      res.status(400).json({ error: result.error || 'Cupão inválido.' });
      return;
    }
    res.json({
      valid: true,
      coupon: result.coupon,
      discountKz: result.discountKz,
    });
  });

  // =========================================================================
  // USER AUTHENTICATION (CLIENTE & VENDEDOR)
  // =========================================================================
  app.post('/api/auth/register', rateLimitAuth, (req, res) => {
    const name = sanitizeStr(req.body?.name, 100);
    const email = sanitizeStr(req.body?.email, 160).toLowerCase();
    const phone = sanitizeStr(req.body?.phone, 40);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const province = sanitizeStr(req.body?.province, 60) || 'Luanda';
    const accountType: UserAccountType =
      req.body?.accountType === 'vendedor' ? 'vendedor' : 'cliente';
    const storeName =
      accountType === 'vendedor'
        ? sanitizeStr(req.body?.storeName, 100) || `Atelier ${name}`
        : undefined;
    const storeCategory =
      accountType === 'vendedor'
        ? VALID_PRODUCT_CATEGORIES.includes(req.body?.storeCategory)
          ? (req.body.storeCategory as ProductCategory)
          : 'Kits de Alambamento'
        : undefined;

    if (name.length < 2) {
      res.status(400).json({ error: 'Indique o seu nome completo.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Indique um endereço de e-mail válido.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'A palavra-passe deve ter pelo menos 8 caracteres.' });
      return;
    }

    const db = getDb();
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'Já existe uma conta registada com este e-mail.' });
      return;
    }

    const id = `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const workspace = cloneInitialWorkspace(name, province);
    const record = {
      id,
      name,
      email,
      phone: phone || '+244 923 000 000',
      accountType,
      storeName,
      storeCategory,
      passwordHash: hashPassword(password),
      status: 'ativo' as const,
      tokenVersion: 0,
      createdAt: new Date().toISOString().slice(0, 10),
      workspace,
    };

    db.users.push(record);
    persistDb();

    const token = signToken({
      sub: record.id,
      role: 'user',
      accountType: record.accountType,
      email: record.email,
      name: record.name,
      tokenVersion: record.tokenVersion || 0,
    });
    res.status(201).json({
      token,
      user: {
        id: record.id,
        name: record.name,
        email: record.email,
        phone: record.phone,
        accountType: record.accountType,
        storeName: record.storeName,
        storeCategory: record.storeCategory,
        createdAt: record.createdAt,
      },
      workspace: record.workspace,
    });
  });

  app.post('/api/auth/login', rateLimitAuth, (req, res) => {
    const email = sanitizeStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Preencha o e-mail e a palavra-passe.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'E-mail ou palavra-passe incorretos.' });
      return;
    }

    if (user.status === 'suspenso') {
      res.status(403).json({ error: 'A sua conta está suspensa. Contacte o suporte BatePorta.' });
      return;
    }

    const token = signToken({
      sub: user.id,
      role: 'user',
      accountType: user.accountType,
      email: user.email,
      name: user.name,
      tokenVersion: user.tokenVersion || 0,
    });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        accountType: user.accountType,
        storeName: user.storeName,
        storeCategory: user.storeCategory,
        createdAt: user.createdAt,
      },
      workspace: user.workspace,
    });
  });

  app.post('/api/auth/password-reset/request', rateLimitAuth, async (req, res) => {
    const email = sanitizeStr(req.body?.email, 160).toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Indique um endereço de e-mail válido.' });
      return;
    }

    if (!process.env.RESEND_API_KEY?.trim() || !process.env.RESEND_FROM_EMAIL?.trim()) {
      res.status(503).json({
        error: 'A recuperação por e-mail ainda não está configurada. Contacte o suporte BatePorta.',
      });
      return;
    }

    try {
      const reset = await createPasswordResetToken(email);
      if (reset) await sendPasswordResetEmail(reset.email, reset.token);
      res.json({
        message: 'Se existir uma conta com este e-mail, receberá um código de recuperação válido por 15 minutos.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message === 'PASSWORD_RESET_EMAIL_NOT_CONFIGURED') {
        res.status(503).json({
          error: 'A recuperação por e-mail ainda não está configurada. Contacte o suporte BatePorta.',
        });
        return;
      }
      console.error('BatePorta password reset email error:', message);
      res.status(503).json({ error: 'Não foi possível enviar o código. Tente novamente mais tarde.' });
    }
  });

  app.post('/api/auth/password-reset/confirm', rateLimitAuth, async (req, res) => {
    const token = sanitizeStr(req.body?.token, 128);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!token || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Indique o código recebido e uma palavra-passe com 8 a 128 caracteres.' });
      return;
    }

    try {
      const changed = await consumePasswordResetToken(token, hashPassword(password));
      if (!changed) {
        res.status(400).json({ error: 'Código inválido, expirado ou já utilizado. Peça um novo código.' });
        return;
      }
      res.json({ message: 'Palavra-passe alterada. Entre novamente com a nova palavra-passe.' });
    } catch (error) {
      console.error('BatePorta password reset confirmation error:', error);
      res.status(503).json({ error: 'Não foi possível alterar a palavra-passe. Tente novamente.' });
    }
  });

  app.get('/api/auth/me', requireUser, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(401).json({ error: 'Sessão inválida.' });
      return;
    }
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        accountType: user.accountType,
        storeName: user.storeName,
        storeCategory: user.storeCategory,
        createdAt: user.createdAt,
      },
      workspace: user.workspace,
    });
  });

  // =========================================================================
  // USER WORKSPACE & MUTATIONS (PROTECTED — CLIENTES & VENDEDORES)
  // =========================================================================
  app.get('/api/user/workspace', requireUser, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }
    res.json({ workspace: user.workspace });
  });

  app.put('/api/user/workspace', requireUser, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }

    const incoming = req.body?.workspace as Partial<AppState> | undefined;
    if (!incoming || typeof incoming !== 'object' || !incoming.profile) {
      res.status(400).json({ error: 'Dados do espaço de trabalho inválidos.' });
      return;
    }

    const incomingRequests = Array.isArray(incoming.packageRequests)
      ? incoming.packageRequests
      : null;
    const preservedRequests = incomingRequests
      ? user.workspace.packageRequests.filter((existing) =>
          incomingRequests.some((inc) => inc && inc.id === existing.id)
        )
      : user.workspace.packageRequests;

    user.workspace = {
      profile: { ...user.workspace.profile, ...incoming.profile },
      tasks: Array.isArray(incoming.tasks) ? incoming.tasks.slice(0, 300) : user.workspace.tasks,
      alambamentoItems: Array.isArray(incoming.alambamentoItems)
        ? incoming.alambamentoItems.slice(0, 300)
        : user.workspace.alambamentoItems,
      cart: Array.isArray(incoming.cart) ? incoming.cart.slice(0, 100) : user.workspace.cart,
      orders: user.workspace.orders,
      budgetItems: Array.isArray(incoming.budgetItems)
        ? incoming.budgetItems.slice(0, 300)
        : user.workspace.budgetItems,
      guests: Array.isArray(incoming.guests) ? incoming.guests.slice(0, 600) : user.workspace.guests,
      savedDocuments: Array.isArray(incoming.savedDocuments)
        ? incoming.savedDocuments.slice(0, 100)
        : user.workspace.savedDocuments,
      packageRequests: preservedRequests,
    };

    persistDb();
    res.json({ workspace: user.workspace });
  });

  app.post('/api/user/orders', requireUser, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }

    const deliveryProvince = sanitizeStr(req.body?.deliveryProvince, 60) || 'Luanda';
    const deliveryAddress = sanitizeStr(req.body?.deliveryAddress, 240);
    const customerName = sanitizeStr(req.body?.customerName, 120);
    const customerPhone = sanitizeStr(req.body?.customerPhone, 40);
    const paymentMethod = req.body?.paymentMethod as PaymentMethod;
    const notes = sanitizeStr(req.body?.notes, 400);
    const couponCodeRaw = sanitizeStr(req.body?.couponCode, 40);
    const itemsInput = Array.isArray(req.body?.items) ? req.body.items : [];

    const validPayments: PaymentMethod[] = [
      'multicaixa_express',
      'referencia_bancaria',
      'transferencia_iban',
      'pagamento_entrega',
    ];
    if (!deliveryAddress || !customerName || !customerPhone || !validPayments.includes(paymentMethod)) {
      res.status(400).json({ error: 'Dados de entrega ou pagamento inválidos.' });
      return;
    }
    if (itemsInput.length === 0) {
      res.status(400).json({ error: 'O cesto de compras está vazio.' });
      return;
    }

    const snapshots: OrderItemSnapshot[] = [];
    let primaryPhase: CeremonyPhase = 'alambamento';

    for (const raw of itemsInput) {
      const prod = db.catalog.find((p) => p.id === raw?.productId);
      if (!prod) continue;
      const qty = Math.max(1, Math.min(50, Math.floor(Number(raw?.quantity) || 1)));
      primaryPhase = prod.phase;
      snapshots.push({
        productId: prod.id,
        name: prod.name,
        variant: sanitizeStr(raw?.variant, 100) || prod.variants[0] || 'Padrão',
        quantity: qty,
        unitPriceKz: getEffectiveProductPrice(prod),
        linkedAlambamentoItemId: sanitizeStr(raw?.linkedAlambamentoItemId, 80) || undefined,
      });
    }

    if (snapshots.length === 0) {
      res.status(400).json({ error: 'Nenhum produto válido encontrado no cesto.' });
      return;
    }

    const subtotalKz = snapshots.reduce((s, i) => s + i.unitPriceKz * i.quantity, 0);

    // Server-authoritative coupon validation & calculation
    let discountKz = 0;
    let appliedCouponCode: string | undefined;
    if (couponCodeRaw) {
      const couponCheck = validateCouponServerSide(
        couponCodeRaw,
        subtotalKz,
        db.promotions.discounts
      );
      if (couponCheck.error) {
        res.status(400).json({ error: couponCheck.error });
        return;
      }
      discountKz = couponCheck.discountKz;
      appliedCouponCode = couponCheck.coupon?.code;
    }

    const discountedSubtotal = Math.max(0, subtotalKz - discountKz);
    const deliveryFeeKz = getDeliveryFeeKz(deliveryProvince, discountedSubtotal);
    const totalKz = discountedSubtotal + deliveryFeeKz;
    const orderId = `PP-2026-${Math.floor(1020 + Math.random() * 8900)}`;
    const todayIso = new Date().toISOString().slice(0, 10);

    const newOrder: Order = {
      id: orderId,
      createdAt: todayIso,
      items: snapshots,
      subtotalKz,
      discountKz: discountKz > 0 ? discountKz : undefined,
      couponCode: appliedCouponCode,
      deliveryFeeKz,
      totalKz,
      deliveryProvince,
      deliveryAddress,
      customerName,
      customerPhone,
      paymentMethod,
      paymentStatus: 'pendente',
      paymentReference: undefined,
      status: 'confirmado',
      notes: notes || undefined,
    };

    // No payment provider is connected yet: never mark an order as paid without confirmation.
    const paidImmediately = false;
    const budgetEntry: BudgetItem = {
      id: `bud-${Date.now().toString(36)}`,
      phase: primaryPhase,
      category: 'Compras na Loja',
      title: `Encomenda #${orderId} (${snapshots.length} ${snapshots.length === 1 ? 'artigo' : 'artigos'})`,
      vendor: 'Loja BatePorta',
      plannedKz: totalKz,
      paidKz: paidImmediately ? totalKz : 0,
      dueDate: todayIso,
      status: paidImmediately ? 'pago' : 'pendente',
      sourceOrderId: orderId,
    };

    user.workspace.cart = [];
    user.workspace.orders = [newOrder, ...user.workspace.orders];
    user.workspace.budgetItems = [budgetEntry, ...user.workspace.budgetItems];
    // Linked ceremony-list items remain pending until an administrator verifies payment.

    persistDb();
    res.status(201).json({ order: newOrder, workspace: user.workspace });
  });

  app.post('/api/user/package-requests', requireUser, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }

    const clientName = sanitizeStr(req.body?.clientName, 120);
    const clientPhone = sanitizeStr(req.body?.clientPhone, 40);
    if (!clientName || !clientPhone) {
      res.status(400).json({ error: 'Preencha o nome e o telefone de contacto.' });
      return;
    }

    const created: PackageRequest = {
      id: `PP-SOL-${Math.floor(2050 + Math.random() * 7900)}`,
      createdAt: new Date().toISOString().slice(0, 10),
      packageId: sanitizeStr(req.body?.packageId, 80) || 'custom',
      packageName: sanitizeStr(req.body?.packageName, 160) || 'Plano Personalizado BatePorta',
      isCustomPlan: Boolean(req.body?.isCustomPlan),
      ceremonies:
        Array.isArray(req.body?.ceremonies) && req.body.ceremonies.length > 0
          ? req.body.ceremonies.slice(0, 4)
          : ['alambamento'],
      province: sanitizeStr(req.body?.province, 60) || 'Luanda',
      municipality: sanitizeStr(req.body?.municipality, 80) || 'Talatona',
      eventDate: sanitizeStr(req.body?.eventDate, 20) || new Date().toISOString().slice(0, 10),
      estimatedGuests: Math.max(10, Math.min(2000, Math.floor(Number(req.body?.estimatedGuests) || 100))),
      estimatedBudgetKz: Math.max(0, Math.floor(Number(req.body?.estimatedBudgetKz) || 0)),
      includeDowryProcurement: Boolean(req.body?.includeDowryProcurement),
      attachedListKind: req.body?.attachedListKind || 'ambas',
      attachedItemsCount: Math.max(0, Math.floor(Number(req.body?.attachedItemsCount) || 0)),
      customDowryNotes: sanitizeStr(req.body?.customDowryNotes, 1000),
      extraServices: Array.isArray(req.body?.extraServices)
        ? req.body.extraServices.slice(0, 20).map((s: unknown) => sanitizeStr(s, 140)).filter(Boolean)
        : [],
      clientName,
      clientPhone,
      clientEmail: sanitizeStr(req.body?.clientEmail, 160) || undefined,
      status: 'recebida',
    };

    user.workspace.packageRequests = [created, ...user.workspace.packageRequests];
    persistDb();
    res.status(201).json({ request: created, workspace: user.workspace });
  });

  // =========================================================================
  // VENDOR MARKETPLACE & INTERMEDIARY HUB ROUTES (STRICTLY VENDEDOR ONLY)
  // =========================================================================
  app.get('/api/vendor/hub', requireVendor, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Conta de vendedor não encontrada.' });
      return;
    }

    const myProducts = db.catalog.filter((p) => p.ownerVendorId === user.id);
    const myProductIds = new Set(myProducts.map((p) => p.id));
    const allOrders = getAllOrdersWithOwner(db);
    const incomingOrders = allOrders.filter((o) =>
      o.items.some((i) => myProductIds.has(i.productId))
    );

    const myStoreIntermediaries = db.intermediaries.filter((r) => r.hostVendorId === user.id);
    const storesIRepresent = db.intermediaries.filter((r) => r.intermediaryUserId === user.id);
    const partnerStores = buildPartnerStoresDirectory().filter((s) => s.vendorId !== user.id);

    res.json({
      myProducts,
      incomingOrders,
      myStoreIntermediaries,
      storesIRepresent,
      partnerStores,
    });
  });

  app.post('/api/vendor/catalog', requireVendor, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Vendedor não encontrado.' });
      return;
    }

    const name = sanitizeStr(req.body?.name, 140);
    const priceKz = Math.max(0, Math.floor(Number(req.body?.priceKz) || 0));
    const discountPercent = Math.max(0, Math.min(75, Math.floor(Number(req.body?.discountPercent) || 0)));
    if (!name || priceKz < 1000) {
      res.status(400).json({ error: 'Indique o nome do bem/serviço e um preço válido em Kwanzas.' });
      return;
    }

    const category: ProductCategory = VALID_PRODUCT_CATEGORIES.includes(req.body?.category)
      ? req.body.category
      : 'Kits de Alambamento';
    const phase: CeremonyPhase = VALID_PHASES.includes(req.body?.phase)
      ? req.body.phase
      : 'alambamento';

    const product: CatalogProduct = {
      id: `vprod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name,
      category,
      phase,
      vendor: user.storeName || user.name,
      ownerVendorId: user.id,
      province: sanitizeStr(req.body?.province, 60) || user.workspace.profile.province || 'Luanda',
      priceKz,
      discountPercent: discountPercent > 0 ? discountPercent : undefined,
      unit: sanitizeStr(req.body?.unit, 60) || 'Unidade',
      description:
        sanitizeStr(req.body?.description, 600) ||
        `Bem ou serviço comercializado por ${user.storeName || user.name} na Loja BatePorta.`,
      image: sanitizeImagePath(req.body?.image),
      editorialTag: discountPercent > 0 ? `-${discountPercent}% Promo` : 'Vendedor Verificado',
      variants:
        Array.isArray(req.body?.variants) && req.body.variants.length > 0
          ? req.body.variants.slice(0, 6).map((v: unknown) => sanitizeStr(v, 80)).filter(Boolean)
          : ['Edição Padrão'],
      deliveryEstimate: sanitizeStr(req.body?.deliveryEstimate, 80) || '2 a 5 dias úteis',
      inStock: true,
      highlights:
        Array.isArray(req.body?.highlights) && req.body.highlights.length > 0
          ? req.body.highlights.slice(0, 5).map((h: unknown) => sanitizeStr(h, 140)).filter(Boolean)
          : [`Fornecedor: ${user.storeName || user.name}`, 'Venda certificada no BatePorta'],
    };

    db.catalog.unshift(product);
    persistDb();
    res.status(201).json({ product, catalog: db.catalog });
  });

  app.patch('/api/vendor/catalog/:id', requireVendor, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const product = db.catalog.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    if (product.ownerVendorId !== req.auth?.sub) {
      res.status(403).json({ error: 'Só pode editar artigos pertencentes à sua loja.' });
      return;
    }

    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      product.name = sanitizeStr(req.body.name, 140);
    }
    if (req.body?.priceKz !== undefined) {
      const price = Math.max(0, Math.floor(Number(req.body.priceKz) || 0));
      if (price >= 1000) product.priceKz = price;
    }
    if (req.body?.discountPercent !== undefined) {
      const pct = Math.max(0, Math.min(75, Math.floor(Number(req.body.discountPercent) || 0)));
      product.discountPercent = pct > 0 ? pct : undefined;
    }
    if (typeof req.body?.inStock === 'boolean') {
      product.inStock = req.body.inStock;
    }

    persistDb();
    res.json({ product, catalog: db.catalog });
  });

  app.delete('/api/vendor/catalog/:id', requireVendor, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const idx = db.catalog.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    if (db.catalog[idx].ownerVendorId !== req.auth?.sub) {
      res.status(403).json({ error: 'Só pode remover artigos pertencentes à sua loja.' });
      return;
    }
    db.catalog.splice(idx, 1);
    persistDb();
    res.json({ deleted: true, catalog: db.catalog });
  });

  app.post('/api/vendor/intermediaries', requireVendor, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Vendedor não encontrado.' });
      return;
    }

    const mode = req.body?.mode === 'become_intermediary' ? 'become_intermediary' : 'add_to_my_store';
    const commissionPercent = Math.max(1, Math.min(40, Math.floor(Number(req.body?.commissionPercent) || 10)));
    const notes = sanitizeStr(req.body?.notes, 240);

    let relation: IntermediaryRelation;

    if (mode === 'add_to_my_store') {
      const intermediaryName = sanitizeStr(req.body?.intermediaryName, 100);
      const intermediaryEmail = sanitizeStr(req.body?.intermediaryEmail, 160).toLowerCase();
      if (intermediaryName.length < 2 || !isValidEmail(intermediaryEmail)) {
        res.status(400).json({ error: 'Indique o nome completo e um e-mail válido para o intermediário.' });
        return;
      }
      const existingUser = db.users.find((u) => u.email === intermediaryEmail);
      relation = {
        id: `int-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        hostVendorId: user.id,
        hostStoreName: user.storeName || user.name,
        intermediaryUserId: existingUser ? existingUser.id : `ext-${Date.now().toString(36)}`,
        intermediaryName: existingUser ? existingUser.name : intermediaryName,
        intermediaryEmail,
        commissionPercent,
        status: 'ativo',
        roleType: 'adicionado_pela_loja',
        notes: notes || undefined,
        createdAt: new Date().toISOString().slice(0, 10),
      };
    } else {
      const targetVendorId = sanitizeStr(req.body?.targetVendorId, 120);
      const partnerStores = buildPartnerStoresDirectory();
      const targetStore = partnerStores.find((s) => s.vendorId === targetVendorId);
      if (!targetStore || targetStore.vendorId === user.id) {
        res.status(400).json({ error: 'Selecione uma loja parceira válida para representar.' });
        return;
      }
      const duplicate = db.intermediaries.some(
        (r) => r.hostVendorId === targetStore.vendorId && r.intermediaryUserId === user.id
      );
      if (duplicate) {
        res.status(409).json({ error: 'Já está registado como intermediário desta loja.' });
        return;
      }
      relation = {
        id: `int-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        hostVendorId: targetStore.vendorId,
        hostStoreName: targetStore.storeName,
        intermediaryUserId: user.id,
        intermediaryName: user.storeName ? `${user.name} (${user.storeName})` : user.name,
        intermediaryEmail: user.email,
        commissionPercent,
        status: 'ativo',
        roleType: 'candidatura_intermediario',
        notes: notes || undefined,
        createdAt: new Date().toISOString().slice(0, 10),
      };
    }

    db.intermediaries.unshift(relation);
    persistDb();
    res.status(201).json({ relation });
  });

  app.delete('/api/vendor/intermediaries/:id', requireVendor, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const idx = db.intermediaries.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Vínculo de intermediação não encontrado.' });
      return;
    }
    const rel = db.intermediaries[idx];
    if (rel.hostVendorId !== req.auth?.sub && rel.intermediaryUserId !== req.auth?.sub) {
      res.status(403).json({ error: 'Sem permissão para remover este vínculo.' });
      return;
    }
    db.intermediaries.splice(idx, 1);
    persistDb();
    res.json({ deleted: true });
  });

  // =========================================================================
  // ADMIN AUTHENTICATION (ENV PASSCODE OR ONE-TIME FIRST-RUN CLAIM)
  // =========================================================================
  app.get('/api/admin/status', (_req, res) => {
    const db = getDb();
    const hasEnvPasscode = getEnvAdminPasscode().length > 0;
    const hasClaimedHash = Boolean(db.adminPasswordHash);
    res.json({
      configured: hasEnvPasscode || hasClaimedHash,
      usingEnvSecret: hasEnvPasscode,
      setupDisabledInProduction: IS_PROD && !hasEnvPasscode && !hasClaimedHash,
    });
  });

  app.post('/api/admin/setup', rateLimitAuth, (req, res) => {
    if (IS_PROD) {
      res.status(503).json({
        error:
          'A configuração inicial do administrador está desactivada em produção. ' +
          'Defina ADMIN_PASSCODE nas variáveis de ambiente antes de activar o acesso administrativo.',
      });
      return;
    }

    const db = getDb();
    if (getEnvAdminPasscode().length > 0 || db.adminPasswordHash) {
      res.status(403).json({
        error: 'A senha de administrador já está configurada. Utilize o formulário de entrada.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'Defina uma senha de administrador com pelo menos 8 caracteres.',
      });
      return;
    }

    db.adminPasswordHash = hashPassword(password);
    persistDb();

    const token = signToken({ sub: 'admin', role: 'admin', name: 'Administrador BatePorta' }, 12);
    res.status(201).json({
      token,
      admin: { name: 'Administrador BatePorta' },
    });
  });

  app.post('/api/admin/login', rateLimitAuth, (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Introduza a senha de administrador.' });
      return;
    }

    const envSecret = getEnvAdminPasscode();
    const db = getDb();

    let authorized = false;
    if (envSecret.length > 0) {
      authorized = verifyPlainSecretConstantTime(password, envSecret);
    } else if (db.adminPasswordHash) {
      authorized = verifyPassword(password, db.adminPasswordHash);
    } else {
      res.status(400).json({
        error: 'Senha de administrador ainda não configurada. Complete a configuração inicial.',
      });
      return;
    }

    if (!authorized) {
      res.status(401).json({ error: 'Senha de administrador inválida.' });
      return;
    }

    const token = signToken({ sub: 'admin', role: 'admin', name: 'Administrador BatePorta' }, 12);
    res.json({
      token,
      admin: { name: 'Administrador BatePorta' },
    });
  });

  // =========================================================================
  // ADMIN DASHBOARD ROUTES (STRICTLY PROTECTED)
  // =========================================================================
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = getDb();
    const allOrders = getAllOrdersWithOwner(db);
    const allRequests = getAllRequestsWithOwner(db);
    const totalRevenueKz = allOrders.reduce(
      (sum, order) => sum + (order.paymentStatus === 'pago' ? order.totalKz || 0 : 0),
      0
    );
    const pendingRequests = allRequests.filter(
      (r) => r.status === 'recebida' || r.status === 'em_analise'
    ).length;

    const usersSummary = db.users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      accountType: u.accountType,
      storeName: u.storeName,
      status: u.status,
      createdAt: u.createdAt,
      coupleLabel: `${u.workspace.profile.groomName} & ${u.workspace.profile.brideName}`,
      province: u.workspace.profile.province,
      totalBudgetKz: u.workspace.profile.totalBudgetKz,
      ordersCount: u.workspace.orders.length,
      requestsCount: u.workspace.packageRequests.length,
      guestsCount: u.workspace.guests.reduce((s, g) => s + 1 + g.companions, 0),
      productsCount: db.catalog.filter((p) => p.ownerVendorId === u.id).length,
    }));

    const activePromotionsCount =
      db.promotions.slides.filter((s) => s.active).length +
      db.promotions.campaigns.filter((c) => c.active).length +
      db.promotions.discounts.filter((d) => d.active).length +
      db.promotions.popups.filter((p) => p.active).length;

    res.json({
      metrics: {
        usersCount: db.users.length,
        vendorsCount: db.users.filter((u) => u.accountType === 'vendedor').length,
        ordersCount: allOrders.length,
        totalRevenueKz,
        requestsCount: allRequests.length,
        pendingRequests,
        catalogCount: db.catalog.length,
        packagesCount: db.packages.length,
        activePromotionsCount,
      },
      users: usersSummary,
      orders: allOrders,
      requests: allRequests,
      catalog: db.catalog,
      packages: db.packages,
      promotions: db.promotions,
      intermediaries: db.intermediaries,
    });
  });

  app.patch('/api/admin/users/:id/status', requireAdmin, (req, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }
    const status = req.body?.status;
    if (status !== 'ativo' && status !== 'suspenso') {
      res.status(400).json({ error: 'Estado inválido.' });
      return;
    }
    user.status = status;
    persistDb();
    res.json({ id: user.id, status: user.status });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.users.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }
    const userId = db.users[idx].id;
    db.users.splice(idx, 1);
    db.intermediaries = db.intermediaries.filter(
      (r) => r.hostVendorId !== userId && r.intermediaryUserId !== userId
    );
    persistDb();
    res.json({ deleted: true });
  });

  app.patch('/api/admin/orders/:orderId/status', requireAdmin, (req, res) => {
    const db = getDb();
    const status = req.body?.status as Order['status'];
    if (!['confirmado', 'em_preparacao', 'entregue'].includes(status)) {
      res.status(400).json({ error: 'Estado de encomenda inválido.' });
      return;
    }
    let updated: Order | null = null;
    for (const user of db.users) {
      const order = user.workspace.orders.find((o) => o.id === req.params.orderId);
      if (order) {
        order.status = status;
        updated = order;
        break;
      }
    }
    if (!updated) {
      res.status(404).json({ error: 'Encomenda não encontrada.' });
      return;
    }
    persistDb();
    res.json({ order: updated });
  });

  app.patch('/api/admin/orders/:orderId/payment', requireAdmin, (req, res) => {
    const db = getDb();
    const paymentStatus = req.body?.paymentStatus;
    const validStatuses = ['pendente', 'em_processamento', 'pago', 'falhado'];
    if (!validStatuses.includes(paymentStatus)) {
      res.status(400).json({ error: 'Estado de pagamento inválido.' });
      return;
    }

    let owner = null as (typeof db.users)[number] | null;
    let updated: Order | null = null;
    for (const user of db.users) {
      const order = user.workspace.orders.find((item) => item.id === req.params.orderId);
      if (order) {
        owner = user;
        updated = order;
        break;
      }
    }

    if (!owner || !updated) {
      res.status(404).json({ error: 'Encomenda não encontrada.' });
      return;
    }
    if (updated.paymentStatus === 'pago' && paymentStatus !== 'pago') {
      res.status(409).json({ error: 'Um pagamento confirmado não pode ser revertido por este formulário.' });
      return;
    }

    const reference = sanitizeStr(req.body?.paymentReference, 120);
    if (paymentStatus === 'pago' && !reference && !updated.paymentReference) {
      res.status(400).json({ error: 'Registe a referência ou comprovativo antes de confirmar o pagamento.' });
      return;
    }

    updated.paymentStatus = paymentStatus;
    if (reference) updated.paymentReference = reference;

    const budgetItem = owner.workspace.budgetItems.find((item) => item.sourceOrderId === updated?.id);
    if (budgetItem) {
      budgetItem.paidKz = paymentStatus === 'pago' ? updated.totalKz : 0;
      budgetItem.status = paymentStatus === 'pago' ? 'pago' : 'pendente';
    }

    if (paymentStatus === 'pago') {
      const linkedItems = new Map<string, number>();
      updated.items.forEach((item) => {
        if (item.linkedAlambamentoItemId) {
          linkedItems.set(item.linkedAlambamentoItemId, item.unitPriceKz * item.quantity);
        }
      });
      owner.workspace.alambamentoItems = owner.workspace.alambamentoItems.map((item) =>
        linkedItems.has(item.id)
          ? { ...item, status: 'comprado', actualPriceKz: linkedItems.get(item.id) || item.estimatedPriceKz }
          : item
      );
    }

    persistDb();
    res.json({ order: updated });
  });

  app.patch('/api/admin/requests/:requestId', requireAdmin, (req, res) => {
    const db = getDb();
    const status = req.body?.status as PackageRequestStatus | undefined;
    const validStatuses: PackageRequestStatus[] = [
      'recebida',
      'em_analise',
      'proposta_enviada',
      'aprovada',
    ];
    if (status && !validStatuses.includes(status)) {
      res.status(400).json({ error: 'Estado de solicitação inválido.' });
      return;
    }

    const adminProposalKz =
      req.body?.adminProposalKz !== undefined && req.body?.adminProposalKz !== ''
        ? Math.max(0, Math.floor(Number(req.body.adminProposalKz) || 0))
        : undefined;
    const adminResponseNote =
      typeof req.body?.adminResponseNote === 'string'
        ? sanitizeStr(req.body.adminResponseNote, 800)
        : undefined;

    let updated: PackageRequest | null = null;
    for (const user of db.users) {
      const target = user.workspace.packageRequests.find((r) => r.id === req.params.requestId);
      if (target) {
        if (status) target.status = status;
        if (adminProposalKz !== undefined) target.adminProposalKz = adminProposalKz;
        if (adminResponseNote !== undefined) target.adminResponseNote = adminResponseNote;
        updated = target;
        break;
      }
    }
    if (!updated) {
      res.status(404).json({ error: 'Solicitação não encontrada.' });
      return;
    }
    persistDb();
    res.json({ request: updated });
  });

  // Admin Catalog CRUD
  app.post('/api/admin/catalog', requireAdmin, (req, res) => {
    const db = getDb();
    const name = sanitizeStr(req.body?.name, 140);
    const vendor = sanitizeStr(req.body?.vendor, 100);
    const priceKz = Math.max(0, Math.floor(Number(req.body?.priceKz) || 0));
    const discountPercent = Math.max(0, Math.min(80, Math.floor(Number(req.body?.discountPercent) || 0)));
    if (!name || !vendor || priceKz <= 0) {
      res.status(400).json({ error: 'Preencha nome, fornecedor e preço em Kwanzas.' });
      return;
    }

    const product: CatalogProduct = {
      id: `prod-${Date.now().toString(36)}`,
      name,
      category: VALID_PRODUCT_CATEGORIES.includes(req.body?.category)
        ? req.body.category
        : 'Kits de Alambamento',
      phase: VALID_PHASES.includes(req.body?.phase) ? req.body.phase : 'alambamento',
      vendor,
      province: sanitizeStr(req.body?.province, 60) || 'Luanda',
      priceKz,
      discountPercent: discountPercent > 0 ? discountPercent : undefined,
      unit: sanitizeStr(req.body?.unit, 60) || 'Unidade',
      description: sanitizeStr(req.body?.description, 600) || 'Produto oficial BatePorta.',
      image: sanitizeImagePath(req.body?.image),
      editorialTag: sanitizeStr(req.body?.editorialTag, 40) || 'Em Stock',
      variants:
        Array.isArray(req.body?.variants) && req.body.variants.length > 0
          ? req.body.variants.map((v: unknown) => sanitizeStr(v, 80)).filter(Boolean)
          : ['Edição Padrão'],
      deliveryEstimate: sanitizeStr(req.body?.deliveryEstimate, 80) || '2 a 5 dias úteis',
      inStock: req.body?.inStock !== false,
      highlights:
        Array.isArray(req.body?.highlights) && req.body.highlights.length > 0
          ? req.body.highlights.map((h: unknown) => sanitizeStr(h, 140)).filter(Boolean)
          : ['Verificado pela equipa BatePorta em Angola'],
    };

    db.catalog.unshift(product);
    persistDb();
    res.status(201).json({ product, catalog: db.catalog });
  });

  app.patch('/api/admin/catalog/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const product = db.catalog.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      product.name = sanitizeStr(req.body.name, 140);
    }
    if (req.body?.priceKz !== undefined) {
      const price = Math.max(0, Math.floor(Number(req.body.priceKz) || 0));
      if (price > 0) product.priceKz = price;
    }
    if (req.body?.discountPercent !== undefined) {
      const pct = Math.max(0, Math.min(80, Math.floor(Number(req.body.discountPercent) || 0)));
      product.discountPercent = pct > 0 ? pct : undefined;
    }
    if (typeof req.body?.inStock === 'boolean') {
      product.inStock = req.body.inStock;
    }
    if (typeof req.body?.editorialTag === 'string') {
      product.editorialTag = sanitizeStr(req.body.editorialTag, 40);
    }
    persistDb();
    res.json({ product, catalog: db.catalog });
  });

  app.delete('/api/admin/catalog/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.catalog.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    db.catalog.splice(idx, 1);
    persistDb();
    res.json({ deleted: true, catalog: db.catalog });
  });

  // Admin Packages CRUD
  app.post('/api/admin/packages', requireAdmin, (req, res) => {
    const db = getDb();
    const name = sanitizeStr(req.body?.name, 140);
    const startingPriceKz = Math.max(0, Math.floor(Number(req.body?.startingPriceKz) || 0));
    if (!name || startingPriceKz <= 0) {
      res.status(400).json({ error: 'Indique o nome do pacote e o preço base em Kwanzas.' });
      return;
    }

    const pkg: ServicePackage = {
      id: `pkg-${Date.now().toString(36)}`,
      name,
      subtitle: sanitizeStr(req.body?.subtitle, 180) || 'Pacote oficial BatePorta',
      ceremonies:
        Array.isArray(req.body?.ceremonies) && req.body.ceremonies.length > 0
          ? req.body.ceremonies
          : ['alambamento'],
      startingPriceKz,
      idealFor: sanitizeStr(req.body?.idealFor, 200) || 'Famílias em toda Angola',
      guestCapacity: sanitizeStr(req.body?.guestCapacity, 80) || 'Até 150 convidados',
      deliveryLeadTime: sanitizeStr(req.body?.deliveryLeadTime, 80) || 'Preparação em 15 dias',
      includesDowryProcurement: Boolean(req.body?.includesDowryProcurement),
      features:
        Array.isArray(req.body?.features) && req.body.features.length > 0
          ? req.body.features.map((f: unknown) => sanitizeStr(f, 180)).filter(Boolean)
          : ['Coordenação integral pela equipa BatePorta'],
    };

    db.packages.unshift(pkg);
    persistDb();
    res.status(201).json({ servicePackage: pkg, packages: db.packages });
  });

  app.patch('/api/admin/packages/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const pkg = db.packages.find((p) => p.id === req.params.id);
    if (!pkg) {
      res.status(404).json({ error: 'Pacote não encontrado.' });
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      pkg.name = sanitizeStr(req.body.name, 140);
    }
    if (req.body?.startingPriceKz !== undefined) {
      const price = Math.max(0, Math.floor(Number(req.body.startingPriceKz) || 0));
      if (price > 0) pkg.startingPriceKz = price;
    }
    if (typeof req.body?.guestCapacity === 'string') {
      pkg.guestCapacity = sanitizeStr(req.body.guestCapacity, 80);
    }
    persistDb();
    res.json({ servicePackage: pkg, packages: db.packages });
  });

  app.delete('/api/admin/packages/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.packages.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pacote não encontrado.' });
      return;
    }
    db.packages.splice(idx, 1);
    persistDb();
    res.json({ deleted: true, packages: db.packages });
  });

  // =========================================================================
  // ADMIN PROMOTIONS CRUD (SLIDES, CAMPAIGNS, DISCOUNTS, POPUPS)
  // =========================================================================
  app.post('/api/admin/promotions/slides', requireAdmin, (req, res) => {
    const db = getDb();
    const headline = sanitizeStr(req.body?.headline, 160);
    if (!headline) {
      res.status(400).json({ error: 'Indique o título principal do slide.' });
      return;
    }
    const slide: HeroSlide = {
      id: `slide-${Date.now().toString(36)}`,
      badge: sanitizeStr(req.body?.badge, 120) || 'Destaque BatePorta Angola',
      headline,
      highlightText: sanitizeStr(req.body?.highlightText, 120) || 'com excelência e tradição.',
      subtitle: sanitizeStr(req.body?.subtitle, 320) || 'Organize cada etapa do seu matrimónio em Angola.',
      ctaLabel: sanitizeStr(req.body?.ctaLabel, 60) || 'Explorar Agora',
      ctaSection: sanitizeNavSection(req.body?.ctaSection, 'loja'),
      image:
        sanitizeImagePath(req.body?.image) ||
        '/src/assets/images/hero_angolan_celebration_1797244814976.jpg',
      active: req.body?.active !== false,
    };
    db.promotions.slides.unshift(slide);
    persistDb();
    res.status(201).json({ slide, promotions: db.promotions });
  });

  app.patch('/api/admin/promotions/slides/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const slide = db.promotions.slides.find((s) => s.id === req.params.id);
    if (!slide) {
      res.status(404).json({ error: 'Slide não encontrado.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') slide.active = req.body.active;
    if (typeof req.body?.headline === 'string' && req.body.headline.trim()) {
      slide.headline = sanitizeStr(req.body.headline, 160);
    }
    if (typeof req.body?.badge === 'string') slide.badge = sanitizeStr(req.body.badge, 120);
    persistDb();
    res.json({ slide, promotions: db.promotions });
  });

  app.delete('/api/admin/promotions/slides/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.promotions.slides = db.promotions.slides.filter((s) => s.id !== req.params.id);
    persistDb();
    res.json({ deleted: true, promotions: db.promotions });
  });

  app.post('/api/admin/promotions/campaigns', requireAdmin, (req, res) => {
    const db = getDb();
    const title = sanitizeStr(req.body?.title, 140);
    if (!title) {
      res.status(400).json({ error: 'Indique o nome da campanha.' });
      return;
    }
    const campaign: PromoCampaign = {
      id: `camp-${Date.now().toString(36)}`,
      title,
      description: sanitizeStr(req.body?.description, 320) || 'Campanha oficial BatePorta.',
      ribbonText: sanitizeStr(req.body?.ribbonText, 180) || title,
      discountLabel: sanitizeStr(req.body?.discountLabel, 50) || 'Campanha Ativa',
      targetSection: sanitizeNavSection(req.body?.targetSection, 'loja'),
      active: req.body?.active !== false,
    };
    db.promotions.campaigns.unshift(campaign);
    persistDb();
    res.status(201).json({ campaign, promotions: db.promotions });
  });

  app.patch('/api/admin/promotions/campaigns/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const camp = db.promotions.campaigns.find((c) => c.id === req.params.id);
    if (!camp) {
      res.status(404).json({ error: 'Campanha não encontrada.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') camp.active = req.body.active;
    persistDb();
    res.json({ campaign: camp, promotions: db.promotions });
  });

  app.delete('/api/admin/promotions/campaigns/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.promotions.campaigns = db.promotions.campaigns.filter((c) => c.id !== req.params.id);
    persistDb();
    res.json({ deleted: true, promotions: db.promotions });
  });

  app.post('/api/admin/promotions/discounts', requireAdmin, (req, res) => {
    const db = getDb();
    const code = sanitizeStr(req.body?.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const discountPercent = Math.max(1, Math.min(80, Math.floor(Number(req.body?.discountPercent) || 0)));
    if (code.length < 3 || discountPercent <= 0) {
      res.status(400).json({ error: 'Indique um código (mín. 3 caracteres) e percentagem de desconto válida.' });
      return;
    }
    if (db.promotions.discounts.some((d) => d.code.toUpperCase() === code)) {
      res.status(409).json({ error: 'Já existe um cupão com este código.' });
      return;
    }
    const discount: DiscountCoupon = {
      id: `disc-${Date.now().toString(36)}`,
      code,
      description: sanitizeStr(req.body?.description, 200) || `Desconto de ${discountPercent}% BatePorta`,
      discountPercent,
      minOrderKz: Math.max(0, Math.floor(Number(req.body?.minOrderKz) || 0)),
      expiresAt: sanitizeStr(req.body?.expiresAt, 20) || '2027-12-31',
      active: req.body?.active !== false,
    };
    db.promotions.discounts.unshift(discount);
    persistDb();
    res.status(201).json({ discount, promotions: db.promotions });
  });

  app.patch('/api/admin/promotions/discounts/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const disc = db.promotions.discounts.find((d) => d.id === req.params.id);
    if (!disc) {
      res.status(404).json({ error: 'Cupão não encontrado.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') disc.active = req.body.active;
    persistDb();
    res.json({ discount: disc, promotions: db.promotions });
  });

  app.delete('/api/admin/promotions/discounts/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.promotions.discounts = db.promotions.discounts.filter((d) => d.id !== req.params.id);
    persistDb();
    res.json({ deleted: true, promotions: db.promotions });
  });

  app.post('/api/admin/promotions/popups', requireAdmin, (req, res) => {
    const db = getDb();
    const title = sanitizeStr(req.body?.title, 140);
    const message = sanitizeStr(req.body?.message, 400);
    if (!title || !message) {
      res.status(400).json({ error: 'Indique o título e a mensagem do popup promocional.' });
      return;
    }
    const popup: PromoPopup = {
      id: `pop-${Date.now().toString(36)}`,
      title,
      message,
      couponCode: sanitizeStr(req.body?.couponCode, 30).toUpperCase() || undefined,
      ctaLabel: sanitizeStr(req.body?.ctaLabel, 60) || 'Ver Oferta',
      ctaSection: sanitizeNavSection(req.body?.ctaSection, 'loja'),
      delaySeconds: Math.max(5, Math.min(60, Math.floor(Number(req.body?.delaySeconds) || 12))),
      active: req.body?.active !== false,
    };
    db.promotions.popups.unshift(popup);
    persistDb();
    res.status(201).json({ popup, promotions: db.promotions });
  });

  app.patch('/api/admin/promotions/popups/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const pop = db.promotions.popups.find((p) => p.id === req.params.id);
    if (!pop) {
      res.status(404).json({ error: 'Popup não encontrado.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') pop.active = req.body.active;
    persistDb();
    res.json({ popup: pop, promotions: db.promotions });
  });

  app.delete('/api/admin/promotions/popups/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.promotions.popups = db.promotions.popups.filter((p) => p.id !== req.params.id);
    persistDb();
    res.json({ deleted: true, promotions: db.promotions });
  });

  // =========================================================================
  // VITE MIDDLEWARE (DEV) OR STATIC DIST (PROD)
  // =========================================================================
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'public');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  return app;
}

if (process.env.VERCEL !== '1') {
  createApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`BatePorta server listening on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start BatePorta server:', err);
      process.exit(1);
    });
}
