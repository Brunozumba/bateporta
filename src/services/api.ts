import {
  AdminOverviewData,
  AppState,
  AuthUser,
  CartItem,
  CatalogProduct,
  DiscountCoupon,
  HeroSlide,
  IntermediaryRelation,
  Order,
  PackageRequest,
  PackageRequestStatus,
  PaymentMethod,
  PromoCampaign,
  PromoPopup,
  PromotionsConfig,
  ServicePackage,
  UserAccountType,
  VendorHubData,
} from '../types';

async function apiJson<T>(
  url: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string' && data.error
        ? data.error
        : 'Não foi possível concluir o pedido ao servidor.';
    throw new Error(message);
  }
  return data as T;
}

// Public
export function fetchCatalog() {
  return apiJson<{ catalog: CatalogProduct[] }>('/api/catalog');
}

export function fetchPackages() {
  return apiJson<{ packages: ServicePackage[] }>('/api/packages');
}

export function fetchPromotions() {
  return apiJson<{ promotions: PromotionsConfig }>('/api/promotions');
}

export function validateCoupon(code: string, subtotalKz: number) {
  return apiJson<{ valid: boolean; coupon: DiscountCoupon; discountKz: number }>(
    '/api/coupons/validate',
    {
      method: 'POST',
      body: { code, subtotalKz },
    }
  );
}

// User Auth
export function registerUser(payload: {
  name: string;
  email: string;
  phone: string;
  password: string;
  province: string;
  accountType: UserAccountType;
  storeName?: string;
  storeCategory?: string;
}) {
  return apiJson<{ token: string; user: AuthUser; workspace: AppState }>('/api/auth/register', {
    method: 'POST',
    body: payload,
  });
}

export function loginUser(payload: { email: string; password: string }) {
  return apiJson<{ token: string; user: AuthUser; workspace: AppState }>('/api/auth/login', {
    method: 'POST',
    body: payload,
  });
}

export function requestPasswordReset(email: string) {
  return apiJson<{ message: string }>('/api/auth/password-reset/request', {
    method: 'POST',
    body: { email },
  });
}

export function confirmPasswordReset(token: string, password: string) {
  return apiJson<{ message: string }>('/api/auth/password-reset/confirm', {
    method: 'POST',
    body: { token, password },
  });
}

export function saveUserWorkspace(token: string, workspace: AppState) {
  return apiJson<{ workspace: AppState }>('/api/user/workspace', {
    method: 'PUT',
    token,
    body: { workspace },
  });
}

export function submitUserOrder(
  token: string,
  payload: {
    deliveryProvince: string;
    deliveryAddress: string;
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
    couponCode?: string;
    notes?: string;
    items: CartItem[];
  }
) {
  return apiJson<{ order: Order; workspace: AppState }>('/api/user/orders', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function submitUserPackageRequest(
  token: string,
  payload: Omit<PackageRequest, 'id' | 'createdAt' | 'status'>
) {
  return apiJson<{ request: PackageRequest; workspace: AppState }>(
    '/api/user/package-requests',
    {
      method: 'POST',
      token,
      body: payload,
    }
  );
}

// Vendor Hub & Intermediaries
export function fetchVendorHub(token: string) {
  return apiJson<VendorHubData>('/api/vendor/hub', { token });
}

export function createVendorProduct(token: string, payload: Partial<CatalogProduct>) {
  return apiJson<{ product: CatalogProduct; catalog: CatalogProduct[] }>('/api/vendor/catalog', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function updateVendorProduct(
  token: string,
  productId: string,
  payload: Partial<CatalogProduct>
) {
  return apiJson<{ product: CatalogProduct; catalog: CatalogProduct[] }>(
    `/api/vendor/catalog/${encodeURIComponent(productId)}`,
    {
      method: 'PATCH',
      token,
      body: payload,
    }
  );
}

export function deleteVendorProduct(token: string, productId: string) {
  return apiJson<{ deleted: boolean; catalog: CatalogProduct[] }>(
    `/api/vendor/catalog/${encodeURIComponent(productId)}`,
    {
      method: 'DELETE',
      token,
    }
  );
}

export function createVendorIntermediary(
  token: string,
  payload: {
    mode: 'add_to_my_store' | 'become_intermediary';
    intermediaryName?: string;
    intermediaryEmail?: string;
    targetVendorId?: string;
    commissionPercent: number;
    notes?: string;
  }
) {
  return apiJson<{ relation: IntermediaryRelation }>('/api/vendor/intermediaries', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function deleteVendorIntermediary(token: string, relationId: string) {
  return apiJson<{ deleted: boolean }>(
    `/api/vendor/intermediaries/${encodeURIComponent(relationId)}`,
    {
      method: 'DELETE',
      token,
    }
  );
}

// Admin Auth
export function fetchAdminStatus() {
  return apiJson<{
    configured: boolean;
    usingEnvSecret: boolean;
    setupDisabledInProduction: boolean;
  }>('/api/admin/status');
}

export function setupAdminPassword(password: string) {
  return apiJson<{ token: string; admin: { name: string } }>('/api/admin/setup', {
    method: 'POST',
    body: { password },
  });
}

export function loginAdmin(password: string) {
  return apiJson<{ token: string; admin: { name: string } }>('/api/admin/login', {
    method: 'POST',
    body: { password },
  });
}

// Admin Dashboard Operations
export function fetchAdminOverview(adminToken: string) {
  return apiJson<AdminOverviewData>('/api/admin/overview', {
    token: adminToken,
  });
}

export function updateAdminUserStatus(
  adminToken: string,
  userId: string,
  status: 'ativo' | 'suspenso'
) {
  return apiJson<{ id: string; status: 'ativo' | 'suspenso' }>(
    `/api/admin/users/${encodeURIComponent(userId)}/status`,
    {
      method: 'PATCH',
      token: adminToken,
      body: { status },
    }
  );
}

export function deleteAdminUser(adminToken: string, userId: string) {
  return apiJson<{ deleted: boolean }>(
    `/api/admin/users/${encodeURIComponent(userId)}`,
    {
      method: 'DELETE',
      token: adminToken,
    }
  );
}

export function updateAdminOrderStatus(
  adminToken: string,
  orderId: string,
  status: Order['status']
) {
  return apiJson<{ order: Order }>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      token: adminToken,
      body: { status },
    }
  );
}

export function updateAdminOrderPaymentStatus(
  adminToken: string,
  orderId: string,
  paymentStatus: 'pendente' | 'em_processamento' | 'pago' | 'falhado',
  paymentReference?: string
) {
  return apiJson<{ order: Order }>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/payment`,
    {
      method: 'PATCH',
      token: adminToken,
      body: { paymentStatus, paymentReference },
    }
  );
}

export function updateAdminRequest(
  adminToken: string,
  requestId: string,
  payload: {
    status?: PackageRequestStatus;
    adminProposalKz?: number | '';
    adminResponseNote?: string;
  }
) {
  return apiJson<{ request: PackageRequest }>(
    `/api/admin/requests/${encodeURIComponent(requestId)}`,
    {
      method: 'PATCH',
      token: adminToken,
      body: payload,
    }
  );
}

export function createAdminProduct(adminToken: string, payload: Partial<CatalogProduct>) {
  return apiJson<{ product: CatalogProduct; catalog: CatalogProduct[] }>('/api/admin/catalog', {
    method: 'POST',
    token: adminToken,
    body: payload,
  });
}

export function updateAdminProduct(
  adminToken: string,
  productId: string,
  payload: Partial<CatalogProduct>
) {
  return apiJson<{ product: CatalogProduct; catalog: CatalogProduct[] }>(
    `/api/admin/catalog/${encodeURIComponent(productId)}`,
    {
      method: 'PATCH',
      token: adminToken,
      body: payload,
    }
  );
}

export function deleteAdminProduct(adminToken: string, productId: string) {
  return apiJson<{ deleted: boolean; catalog: CatalogProduct[] }>(
    `/api/admin/catalog/${encodeURIComponent(productId)}`,
    {
      method: 'DELETE',
      token: adminToken,
    }
  );
}

export function createAdminPackage(adminToken: string, payload: Partial<ServicePackage>) {
  return apiJson<{ servicePackage: ServicePackage; packages: ServicePackage[] }>(
    '/api/admin/packages',
    {
      method: 'POST',
      token: adminToken,
      body: payload,
    }
  );
}

export function updateAdminPackage(
  adminToken: string,
  packageId: string,
  payload: Partial<ServicePackage>
) {
  return apiJson<{ servicePackage: ServicePackage; packages: ServicePackage[] }>(
    `/api/admin/packages/${encodeURIComponent(packageId)}`,
    {
      method: 'PATCH',
      token: adminToken,
      body: payload,
    }
  );
}

export function deleteAdminPackage(adminToken: string, packageId: string) {
  return apiJson<{ deleted: boolean; packages: ServicePackage[] }>(
    `/api/admin/packages/${encodeURIComponent(packageId)}`,
    {
      method: 'DELETE',
      token: adminToken,
    }
  );
}

// Admin Dynamic Promotions CRUD
export function createAdminSlide(adminToken: string, payload: Partial<HeroSlide>) {
  return apiJson<{ slide: HeroSlide; promotions: PromotionsConfig }>(
    '/api/admin/promotions/slides',
    { method: 'POST', token: adminToken, body: payload }
  );
}

export function toggleAdminSlide(adminToken: string, id: string, active: boolean) {
  return apiJson<{ slide: HeroSlide; promotions: PromotionsConfig }>(
    `/api/admin/promotions/slides/${encodeURIComponent(id)}`,
    { method: 'PATCH', token: adminToken, body: { active } }
  );
}

export function deleteAdminSlide(adminToken: string, id: string) {
  return apiJson<{ deleted: boolean; promotions: PromotionsConfig }>(
    `/api/admin/promotions/slides/${encodeURIComponent(id)}`,
    { method: 'DELETE', token: adminToken }
  );
}

export function createAdminCampaign(adminToken: string, payload: Partial<PromoCampaign>) {
  return apiJson<{ campaign: PromoCampaign; promotions: PromotionsConfig }>(
    '/api/admin/promotions/campaigns',
    { method: 'POST', token: adminToken, body: payload }
  );
}

export function toggleAdminCampaign(adminToken: string, id: string, active: boolean) {
  return apiJson<{ campaign: PromoCampaign; promotions: PromotionsConfig }>(
    `/api/admin/promotions/campaigns/${encodeURIComponent(id)}`,
    { method: 'PATCH', token: adminToken, body: { active } }
  );
}

export function deleteAdminCampaign(adminToken: string, id: string) {
  return apiJson<{ deleted: boolean; promotions: PromotionsConfig }>(
    `/api/admin/promotions/campaigns/${encodeURIComponent(id)}`,
    { method: 'DELETE', token: adminToken }
  );
}

export function createAdminDiscount(adminToken: string, payload: Partial<DiscountCoupon>) {
  return apiJson<{ discount: DiscountCoupon; promotions: PromotionsConfig }>(
    '/api/admin/promotions/discounts',
    { method: 'POST', token: adminToken, body: payload }
  );
}

export function toggleAdminDiscount(adminToken: string, id: string, active: boolean) {
  return apiJson<{ discount: DiscountCoupon; promotions: PromotionsConfig }>(
    `/api/admin/promotions/discounts/${encodeURIComponent(id)}`,
    { method: 'PATCH', token: adminToken, body: { active } }
  );
}

export function deleteAdminDiscount(adminToken: string, id: string) {
  return apiJson<{ deleted: boolean; promotions: PromotionsConfig }>(
    `/api/admin/promotions/discounts/${encodeURIComponent(id)}`,
    { method: 'DELETE', token: adminToken }
  );
}

export function createAdminPopup(adminToken: string, payload: Partial<PromoPopup>) {
  return apiJson<{ popup: PromoPopup; promotions: PromotionsConfig }>(
    '/api/admin/promotions/popups',
    { method: 'POST', token: adminToken, body: payload }
  );
}

export function toggleAdminPopup(adminToken: string, id: string, active: boolean) {
  return apiJson<{ popup: PromoPopup; promotions: PromotionsConfig }>(
    `/api/admin/promotions/popups/${encodeURIComponent(id)}`,
    { method: 'PATCH', token: adminToken, body: { active } }
  );
}

export function deleteAdminPopup(adminToken: string, id: string) {
  return apiJson<{ deleted: boolean; promotions: PromotionsConfig }>(
    `/api/admin/promotions/popups/${encodeURIComponent(id)}`,
    { method: 'DELETE', token: adminToken }
  );
}
