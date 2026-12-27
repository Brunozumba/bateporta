export type CeremonyPhase = 'apresentacao' | 'pedido' | 'alambamento' | 'casamento';

export type NavSection = 'painel' | 'papelaria' | 'pacotes' | 'loja' | 'gestao' | 'sobre';

export type ManagementTab = 'listas' | 'orcamento' | 'convidados';

export interface PhaseSchedule {
  date: string;
  location: string;
  status: 'planeado' | 'em_curso' | 'concluido';
}

export interface CoupleProfile {
  groomName: string;
  brideName: string;
  groomParents: string;
  brideParents: string;
  groomSpokesperson: string;
  brideSpokesperson: string;
  province: string;
  municipality: string;
  totalBudgetKz: number;
  requiresApresentacaoList: boolean;
  phases: Record<CeremonyPhase, PhaseSchedule>;
}

export type UserAccountType = 'cliente' | 'vendedor';

export type TaskPriority = 'alta' | 'media' | 'baixa';
export type TaskCategory = 'protocolo' | 'compras' | 'contactos' | 'local' | 'documentos';

export interface CeremonyTask {
  id: string;
  phase: CeremonyPhase;
  title: string;
  assignee: string;
  dueDate: string;
  completed: boolean;
  priority?: TaskPriority;
  category?: TaskCategory;
  reminderDaysBefore?: number;
  notes?: string;
}

export type AlambamentoCategory =
  | 'Vestuário dos Pais'
  | 'Panos & Samakaka'
  | 'Bebidas & Tradição'
  | 'Joias & Enxoval'
  | 'Géneros Alimentares'
  | 'Dote Simbólico'
  | 'Cortesia & Apresentação';

export type AlambamentoStatus = 'por_comprar' | 'comprado' | 'entregue';

export type CeremonyListKind = 'alambamento' | 'apresentacao';

export interface AlambamentoItem {
  id: string;
  listKind: CeremonyListKind;
  name: string;
  category: AlambamentoCategory;
  recipient: string;
  quantity: number;
  unitLabel: string;
  estimatedPriceKz: number;
  actualPriceKz: number;
  status: AlambamentoStatus;
  linkedProductId?: string;
  notes?: string;
}

export type ProductCategory =
  | 'Kits de Alambamento'
  | 'Panos & Samakaka'
  | 'Bebidas & Tradição'
  | 'Vestuário & Joias'
  | 'Serviços & Espaços';

export interface CatalogProduct {
  id: string;
  name: string;
  category: ProductCategory;
  phase: CeremonyPhase;
  vendor: string;
  ownerVendorId?: string;
  province: string;
  priceKz: number;
  discountPercent?: number;
  unit: string;
  description: string;
  image?: string;
  editorialTag: string;
  variants: string[];
  deliveryEstimate: string;
  inStock: boolean;
  highlights: string[];
}

export interface CartItem {
  productId: string;
  variant: string;
  quantity: number;
  linkedAlambamentoItemId?: string;
}

export type PaymentStatus = 'pendente' | 'em_processamento' | 'pago' | 'falhado';

export type PaymentMethod =
  | 'multicaixa_express'
  | 'referencia_bancaria'
  | 'transferencia_iban'
  | 'pagamento_entrega';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  variant: string;
  quantity: number;
  unitPriceKz: number;
  linkedAlambamentoItemId?: string;
}

export interface Order {
  id: string;
  createdAt: string;
  items: OrderItemSnapshot[];
  subtotalKz: number;
  discountKz?: number;
  couponCode?: string;
  deliveryFeeKz: number;
  totalKz: number;
  deliveryProvince: string;
  deliveryAddress: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentReference?: string;
  status: 'confirmado' | 'em_preparacao' | 'entregue';
  notes?: string;
}

export type BudgetStatus = 'pendente' | 'parcial' | 'pago';

export interface BudgetItem {
  id: string;
  phase: CeremonyPhase;
  category: string;
  title: string;
  vendor: string;
  plannedKz: number;
  paidKz: number;
  dueDate: string;
  status: BudgetStatus;
  sourceOrderId?: string;
}

export type GuestSide = 'noivo' | 'noiva' | 'mais_velhos' | 'amigos';
export type RsvpStatus = 'confirmado' | 'pendente' | 'recusado';

export interface Guest {
  id: string;
  fullName: string;
  side: GuestSide;
  ceremonies: CeremonyPhase[];
  tableName: string;
  companions: number;
  status: RsvpStatus;
  phone?: string;
  notes?: string;
}

export type DocumentType =
  | 'carta_apresentacao'
  | 'carta_pedido_alambamento'
  | 'carta_casamento'
  | 'convite_pedido'
  | 'convite_casamento'
  | 'cartao_agradecimento';

export type StationeryTheme = 'bordo_ouro' | 'marfim_classico' | 'samakaka_tradicional';
export type DocumentOrientation = 'vertical' | 'horizontal';
export type DocumentFontStyle = 'classico' | 'caligrafico' | 'moderno' | 'diplomatico';
export type DocumentArtworkStyle = 'moldura_ouro' | 'samakaka' | 'imbondeiro' | 'pensador';

export interface SavedDocument {
  id: string;
  type: DocumentType;
  title: string;
  theme: StationeryTheme;
  orientation?: DocumentOrientation;
  fontStyle?: DocumentFontStyle;
  artworkStyle?: DocumentArtworkStyle;
  isCustomUpload?: boolean;
  eventDate: string;
  eventTime: string;
  venue: string;
  dressCode: string;
  rsvpContact: string;
  recipientLabel: string;
  bodyText: string;
  updatedAt: string;
}

export interface ServicePackage {
  id: string;
  name: string;
  subtitle: string;
  ceremonies: CeremonyPhase[];
  startingPriceKz: number;
  idealFor: string;
  guestCapacity: string;
  deliveryLeadTime: string;
  features: string[];
  includesDowryProcurement: boolean;
}

export type PackageRequestStatus = 'recebida' | 'em_analise' | 'proposta_enviada' | 'aprovada';

export interface PackageRequest {
  id: string;
  createdAt: string;
  packageId: string;
  packageName: string;
  isCustomPlan: boolean;
  ceremonies: CeremonyPhase[];
  province: string;
  municipality: string;
  eventDate: string;
  estimatedGuests: number;
  estimatedBudgetKz: number;
  includeDowryProcurement: boolean;
  attachedListKind?: 'apresentacao' | 'alambamento' | 'ambas' | 'nenhuma';
  attachedItemsCount: number;
  customDowryNotes: string;
  extraServices: string[];
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  status: PackageRequestStatus;
  adminProposalKz?: number;
  adminResponseNote?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  accountType: UserAccountType;
  storeName?: string;
  storeCategory?: string;
  createdAt: string;
}

export interface IntermediaryRelation {
  id: string;
  hostVendorId: string;
  hostStoreName: string;
  intermediaryUserId: string;
  intermediaryName: string;
  intermediaryEmail: string;
  commissionPercent: number;
  status: 'ativo' | 'pendente';
  roleType: 'adicionado_pela_loja' | 'candidatura_intermediario';
  notes?: string;
  createdAt: string;
}

export interface VendorStoreDirectoryItem {
  vendorId: string;
  storeName: string;
  ownerName: string;
  province: string;
  category: string;
  productsCount: number;
}

export interface VendorHubData {
  myProducts: CatalogProduct[];
  incomingOrders: AdminOrderRecord[];
  myStoreIntermediaries: IntermediaryRelation[];
  storesIRepresent: IntermediaryRelation[];
  partnerStores: VendorStoreDirectoryItem[];
}

export interface HeroSlide {
  id: string;
  badge: string;
  headline: string;
  highlightText: string;
  subtitle: string;
  ctaLabel: string;
  ctaSection: NavSection;
  image: string;
  active: boolean;
}

export interface PromoCampaign {
  id: string;
  title: string;
  description: string;
  ribbonText: string;
  discountLabel: string;
  targetSection: NavSection;
  active: boolean;
}

export interface DiscountCoupon {
  id: string;
  code: string;
  description: string;
  discountPercent: number;
  minOrderKz: number;
  expiresAt: string;
  active: boolean;
}

export interface PromoPopup {
  id: string;
  title: string;
  message: string;
  couponCode?: string;
  ctaLabel: string;
  ctaSection: NavSection;
  delaySeconds: number;
  active: boolean;
}

export interface PromotionsConfig {
  slides: HeroSlide[];
  campaigns: PromoCampaign[];
  discounts: DiscountCoupon[];
  popups: PromoPopup[];
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  accountType: UserAccountType;
  storeName?: string;
  status: 'ativo' | 'suspenso';
  createdAt: string;
  coupleLabel: string;
  province: string;
  totalBudgetKz: number;
  ordersCount: number;
  requestsCount: number;
  guestsCount: number;
  productsCount: number;
}

export interface AdminOrderRecord extends Order {
  userId: string;
  userName: string;
  userEmail: string;
}

export interface AdminRequestRecord extends PackageRequest {
  userId: string;
  userName: string;
  userEmail: string;
}

export interface AdminOverviewData {
  metrics: {
    usersCount: number;
    vendorsCount: number;
    ordersCount: number;
    totalRevenueKz: number;
    requestsCount: number;
    pendingRequests: number;
    catalogCount: number;
    packagesCount: number;
    activePromotionsCount: number;
  };
  users: AdminUserSummary[];
  orders: AdminOrderRecord[];
  requests: AdminRequestRecord[];
  catalog: CatalogProduct[];
  packages: ServicePackage[];
  promotions: PromotionsConfig;
  intermediaries: IntermediaryRelation[];
}

export interface AppState {
  profile: CoupleProfile;
  tasks: CeremonyTask[];
  alambamentoItems: AlambamentoItem[];
  cart: CartItem[];
  orders: Order[];
  budgetItems: BudgetItem[];
  guests: Guest[];
  savedDocuments: SavedDocument[];
  packageRequests: PackageRequest[];
}
