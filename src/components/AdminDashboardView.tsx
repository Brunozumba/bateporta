import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AdminOverviewData,
  AdminRequestRecord,
  CatalogProduct,
  CeremonyPhase,
  Order,
  PaymentStatus,
  PackageRequestStatus,
  ProductCategory,
  PromotionsConfig,
  ServicePackage,
} from '../types';
import { AdminPromotionsTab } from './AdminPromotionsTab';
import {
  createAdminPackage,
  createAdminProduct,
  deleteAdminPackage,
  deleteAdminProduct,
  deleteAdminUser,
  fetchAdminOverview,
  updateAdminOrderStatus,
  updateAdminOrderPaymentStatus,
  updateAdminPackage,
  updateAdminProduct,
  updateAdminRequest,
  updateAdminUserStatus,
} from '../services/api';
import {
  ANGOLA_PROVINCES,
  CEREMONY_ORDER,
  formatDatePt,
  formatKz,
  PACKAGE_REQUEST_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PHASE_META,
} from '../utils/format';

type AdminTab =
  | 'overview'
  | 'requests'
  | 'orders'
  | 'catalog'
  | 'packages'
  | 'promotions'
  | 'users';

interface AdminDashboardViewProps {
  adminToken: string;
  onExitToSite: () => void;
  onLogoutAdmin: () => void;
  onCatalogChanged: (catalog: CatalogProduct[]) => void;
  onPackagesChanged: (packages: ServicePackage[]) => void;
  onPromotionsChanged: (promotions: PromotionsConfig) => void;
  onNotify: (msg: string) => void;
}

const ADMIN_TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
  { id: 'promotions', label: 'Campanhas & Promoções', icon: Megaphone },
  { id: 'requests', label: 'Solicitações & Dotes', icon: Briefcase },
  { id: 'orders', label: 'Encomendas', icon: ShoppingBag },
  { id: 'catalog', label: 'Catálogo da Loja', icon: Package },
  { id: 'packages', label: 'Pacotes BatePorta', icon: Briefcase },
  { id: 'users', label: 'Utilizadores & Lojas', icon: Users },
];

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Kits de Alambamento',
  'Panos & Samakaka',
  'Bebidas & Tradição',
  'Vestuário & Joias',
  'Serviços & Espaços',
];

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  adminToken,
  onExitToSite,
  onLogoutAdmin,
  onCatalogChanged,
  onPackagesChanged,
  onPromotionsChanged,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentReferenceDrafts, setPaymentReferenceDrafts] = useState<Record<string, string>>({});

  // Request proposal modal
  const [editingRequest, setEditingRequest] = useState<AdminRequestRecord | null>(null);
  const [reqStatus, setReqStatus] = useState<PackageRequestStatus>('proposta_enviada');
  const [reqProposalKz, setReqProposalKz] = useState('');
  const [reqNote, setReqNote] = useState('');

  // New product modal
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('Kits de Alambamento');
  const [prodPhase, setProdPhase] = useState<CeremonyPhase>('alambamento');
  const [prodVendor, setProdVendor] = useState('BatePorta Atelier');
  const [prodProvince, setProdProvince] = useState('Luanda');
  const [prodPrice, setProdPrice] = useState(150000);
  const [prodUnit, setProdUnit] = useState('Conjunto');
  const [prodDesc, setProdDesc] = useState('');

  // New package modal
  const [showNewPackage, setShowNewPackage] = useState(false);
  const [pkgName, setPkgName] = useState('');
  const [pkgSubtitle, setPkgSubtitle] = useState('');
  const [pkgPrice, setPkgPrice] = useState(1500000);
  const [pkgCapacity, setPkgCapacity] = useState('Até 120 convidados');
  const [pkgCeremonies, setPkgCeremonies] = useState<CeremonyPhase[]>(['alambamento']);
  const [pkgFeaturesText, setPkgFeaturesText] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const overview = await fetchAdminOverview(adminToken);
      setData(overview);
      onCatalogChanged(overview.catalog);
      onPackagesChanged(overview.packages);
      if (overview.promotions) {
        onPromotionsChanged(overview.promotions);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados do painel admin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [adminToken]);

  const handleToggleUserStatus = async (userId: string, current: 'ativo' | 'suspenso') => {
    const next = current === 'ativo' ? 'suspenso' : 'ativo';
    try {
      await updateAdminUserStatus(adminToken, userId, next);
      onNotify(`Conta atualizada para ${next}.`);
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar conta.');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await deleteAdminUser(adminToken, userId);
      onNotify('Conta removida com sucesso.');
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao remover conta.');
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: Order['status']) => {
    try {
      await updateAdminOrderStatus(adminToken, orderId, status);
      onNotify(`Encomenda #${orderId} atualizada.`);
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar encomenda.');
    }
  };

  const handleOrderPaymentStatusChange = async (
    orderId: string,
    paymentStatus: PaymentStatus
  ) => {
    const reference =
      paymentReferenceDrafts[orderId]?.trim() ||
      data?.orders.find((order) => order.id === orderId)?.paymentReference ||
      '';
    if (paymentStatus === 'pago' && !reference) {
      onNotify('Indique a referência ou comprovativo antes de confirmar o pagamento.');
      return;
    }
    try {
      await updateAdminOrderPaymentStatus(adminToken, orderId, paymentStatus, reference || undefined);
      onNotify(`Pagamento da encomenda #${orderId} actualizado para ${paymentStatus}.`);
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao actualizar pagamento.');
    }
  };

  const openRequestEditor = (req: AdminRequestRecord) => {
    setEditingRequest(req);
    setReqStatus(req.status === 'recebida' ? 'proposta_enviada' : req.status);
    setReqProposalKz(String(req.adminProposalKz ?? req.estimatedBudgetKz));
    setReqNote(req.adminResponseNote || '');
  };

  const handleSaveRequestProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest) return;
    try {
      await updateAdminRequest(adminToken, editingRequest.id, {
        status: reqStatus,
        adminProposalKz: reqProposalKz ? Number(reqProposalKz) : '',
        adminResponseNote: reqNote,
      });
      setEditingRequest(null);
      onNotify(`Proposta enviada para solicitação #${editingRequest.id}.`);
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao guardar proposta.');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;
    try {
      const res = await createAdminProduct(adminToken, {
        name: prodName.trim(),
        category: prodCategory,
        phase: prodPhase,
        vendor: prodVendor.trim() || 'BatePorta',
        province: prodProvince,
        priceKz: Number(prodPrice) || 100000,
        unit: prodUnit.trim() || 'Unidade',
        description: prodDesc.trim() || 'Artigo oficial BatePorta.',
      });
      onCatalogChanged(res.catalog);
      setShowNewProduct(false);
      setProdName('');
      setProdDesc('');
      onNotify('Novo produto publicado na Loja BatePorta.');
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar produto.');
    }
  };

  const handleToggleProductStock = async (prod: CatalogProduct) => {
    try {
      const res = await updateAdminProduct(adminToken, prod.id, {
        inStock: !prod.inStock,
        editorialTag: !prod.inStock ? 'Em Stock' : 'Sob Consulta',
      });
      onCatalogChanged(res.catalog);
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar stock.');
    }
  };

  const handleEditProductPrice = async (prod: CatalogProduct, newPrice: number) => {
    if (!Number.isFinite(newPrice) || newPrice <= 0) return;
    try {
      const res = await updateAdminProduct(adminToken, prod.id, { priceKz: newPrice });
      onCatalogChanged(res.catalog);
      onNotify('Preço atualizado na loja.');
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar preço.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      const res = await deleteAdminProduct(adminToken, productId);
      onCatalogChanged(res.catalog);
      onNotify('Produto removido da loja.');
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao remover produto.');
    }
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgName.trim()) return;
    const features = pkgFeaturesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    try {
      const res = await createAdminPackage(adminToken, {
        name: pkgName.trim(),
        subtitle: pkgSubtitle.trim() || 'Pacote personalizado BatePorta',
        startingPriceKz: Number(pkgPrice) || 1000000,
        guestCapacity: pkgCapacity.trim() || 'Até 150 convidados',
        ceremonies: pkgCeremonies.length > 0 ? pkgCeremonies : ['alambamento'],
        includesDowryProcurement: true,
        features: features.length > 0 ? features : ['Acompanhamento completo BatePorta'],
      });
      onPackagesChanged(res.packages);
      setShowNewPackage(false);
      setPkgName('');
      setPkgSubtitle('');
      setPkgFeaturesText('');
      onNotify('Novo pacote publicado.');
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar pacote.');
    }
  };

  const handleEditPackagePrice = async (pkg: ServicePackage, newPrice: number) => {
    if (!Number.isFinite(newPrice) || newPrice <= 0) return;
    try {
      const res = await updateAdminPackage(adminToken, pkg.id, { startingPriceKz: newPrice });
      onPackagesChanged(res.packages);
      onNotify('Preço base do pacote atualizado.');
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar pacote.');
    }
  };

  const handleDeletePackage = async (packageId: string) => {
    try {
      const res = await deleteAdminPackage(adminToken, packageId);
      onPackagesChanged(res.packages);
      onNotify('Pacote removido.');
      loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao remover pacote.');
    }
  };

  const currentTabLabel = ADMIN_TABS.find((t) => t.id === activeTab)?.label || 'Visão Geral';

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#141413] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-[252px] bg-[#141413] text-white flex flex-col shrink-0">
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
          <span className="font-serif text-lg font-semibold tracking-tight whitespace-nowrap">
            BatePorta Admin
          </span>
        </div>

        <nav aria-label="Menu de Administração" className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#7C1D2E] text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/8'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-4 border-t border-white/10 hidden lg:flex flex-col gap-2">
          <button
            type="button"
            onClick={onExitToSite}
            className="w-full px-3.5 py-2 text-xs font-medium text-white/85 bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
          >
            Ver Site Público
          </button>
          <button
            type="button"
            onClick={onLogoutAdmin}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Terminar Sessão Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Breadcrumb Bar */}
        <header className="h-16 bg-white border-b border-[#E5E3DD] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#5C5B57] truncate">
            <span>BatePorta</span>
            <span aria-hidden="true">/</span>
            <span>Administração</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#141413]">{currentTabLabel}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#141413] bg-[#F2F1EE] hover:bg-[#E5E3DD] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={onExitToSite}
              className="lg:hidden px-3 py-1.5 text-xs font-medium text-[#141413] border border-[#E5E3DD] rounded-lg whitespace-nowrap"
            >
              Site
            </button>
            <button
              type="button"
              onClick={onLogoutAdmin}
              className="px-3 py-1.5 text-xs font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer whitespace-nowrap"
            >
              Sair Admin
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1320px] w-full mx-auto space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-[#B91C1C]/8 border border-[#B91C1C]/20 text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          {loading && !data ? (
            <div className="bg-white border border-[#E5E3DD] rounded-xl p-12 text-center text-sm text-[#5C5B57]">
              A carregar dados administrativos...
            </div>
          ) : data ? (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141413]">
                      Centro de Operações BatePorta
                    </h1>
                    <p className="mt-1 text-sm text-[#5C5B57]">
                      Controlo central de casais registados, encomendas em Kwanzas, pedidos de pacotes personalizados e catálogo.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
                      <p className="text-xs text-[#5C5B57]">Contas &amp; Vendedores</p>
                      <p className="mt-2 font-mono text-2xl font-semibold text-[#141413] tabular-nums">
                        {data.metrics.usersCount}
                      </p>
                      <p className="mt-1 text-xs text-[#5C5B57]">
                        Inclui {data.metrics.vendorsCount} loja(s) parceira(s)
                      </p>
                    </div>

                    <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
                      <p className="text-xs text-[#5C5B57]">Volume de Encomendas</p>
                      <p className="mt-2 font-mono text-2xl font-semibold text-[#166534] tabular-nums">
                        {formatKz(data.metrics.totalRevenueKz)}
                      </p>
                      <p className="mt-1 text-xs text-[#5C5B57]">
                        {data.metrics.ordersCount} encomenda(s) totais
                      </p>
                    </div>

                    <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
                      <p className="text-xs text-[#5C5B57]">Solicitações de Pacotes</p>
                      <p className="mt-2 font-mono text-2xl font-semibold text-[#7C1D2E] tabular-nums">
                        {data.metrics.requestsCount}
                      </p>
                      <p className="mt-1 text-xs text-[#5C5B57]">
                        {data.metrics.pendingRequests} pendente(s) de resposta
                      </p>
                    </div>

                    <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
                      <p className="text-xs text-[#5C5B57]">Catálogo &amp; Promoções</p>
                      <p className="mt-2 font-mono text-2xl font-semibold text-[#141413] tabular-nums">
                        {data.metrics.catalogCount} itens · {data.metrics.activePromotionsCount} promo
                      </p>
                      <p className="mt-1 text-xs text-[#5C5B57]">
                        {data.metrics.packagesCount} pacotes · Slides, cupões e popups
                      </p>
                    </div>
                  </div>

                  {/* Quick Recent Tables */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-serif text-lg font-semibold text-[#141413]">
                          Últimas Solicitações de Pacotes
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('requests')}
                          className="text-xs font-medium text-[#7C1D2E] hover:underline cursor-pointer"
                        >
                          Gerir todas
                        </button>
                      </div>
                      {data.requests.length === 0 ? (
                        <p className="text-sm text-[#5C5B57] py-6">
                          Ainda não existem solicitações de clientes.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#E5E3DD]/70">
                          {data.requests.slice(0, 5).map((r) => (
                            <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#141413] truncate">
                                  {r.packageName}
                                </p>
                                <p className="text-xs text-[#5C5B57]">
                                  {r.clientName} · {r.province} · {PACKAGE_REQUEST_STATUS_LABEL[r.status]}
                                </p>
                              </div>
                              <span className="font-mono text-xs font-semibold text-[#141413] tabular-nums shrink-0">
                                {formatKz(r.estimatedBudgetKz)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-serif text-lg font-semibold text-[#141413]">
                          Últimas Encomendas da Loja
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('orders')}
                          className="text-xs font-medium text-[#7C1D2E] hover:underline cursor-pointer"
                        >
                          Gerir todas
                        </button>
                      </div>
                      {data.orders.length === 0 ? (
                        <p className="text-sm text-[#5C5B57] py-6">
                          Ainda não existem encomendas registadas.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#E5E3DD]/70">
                          {data.orders.slice(0, 5).map((o) => (
                            <div key={o.id} className="py-3 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#141413] truncate">
                                  #{o.id} — {o.customerName}
                                </p>
                                <p className="text-xs text-[#5C5B57]">
                                  {o.deliveryProvince} · {PAYMENT_METHOD_LABEL[o.paymentMethod]}
                                </p>
                              </div>
                              <span className="font-mono text-xs font-semibold text-[#166534] tabular-nums shrink-0">
                                {formatKz(o.totalKz)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* REQUESTS TAB */}
              {activeTab === 'requests' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-serif text-2xl font-semibold text-[#141413]">
                      Solicitações de Pacotes e Planos Personalizados
                    </h1>
                    <p className="mt-1 text-sm text-[#5C5B57]">
                      Responda com propostas oficiais em Kwanzas e atualize o estado visível no painel de cada cliente.
                    </p>
                  </div>

                  {data.requests.length === 0 ? (
                    <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center text-sm text-[#5C5B57]">
                      Nenhuma solicitação de pacote ou dote recebida até ao momento.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {data.requests.map((req) => (
                        <div
                          key={req.id}
                          className="bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3"
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E5E3DD]">
                            <div>
                              <p className="text-xs font-mono text-[#5C5B57]">
                                #{req.id} · {formatDatePt(req.createdAt)} · Conta: {req.userEmail}
                              </p>
                              <h2 className="mt-1 font-serif text-lg font-semibold text-[#141413]">
                                {req.packageName}
                              </h2>
                              <p className="text-xs text-[#5C5B57]">
                                Cliente: {req.clientName} ({req.clientPhone}) · {req.municipality}, {req.province} · {req.estimatedGuests} convidados · Data: {formatDatePt(req.eventDate)}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs font-semibold text-[#7C1D2E]">
                                {PACKAGE_REQUEST_STATUS_LABEL[req.status]}
                              </span>
                              <button
                                type="button"
                                onClick={() => openRequestEditor(req)}
                                className="px-3.5 py-2 text-xs font-medium text-white bg-[#141413] hover:bg-[#7C1D2E] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Responder / Proposta
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            <div>
                              <span className="text-[#5C5B57]">Orçamento do Cliente:</span>{' '}
                              <span className="font-mono font-semibold text-[#141413] tabular-nums">
                                {formatKz(req.estimatedBudgetKz)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#5C5B57]">Dotes Anexados:</span>{' '}
                              <span className="font-medium text-[#141413]">
                                {req.attachedItemsCount} itens ({req.attachedListKind || 'nenhuma'})
                              </span>
                            </div>
                            <div>
                              <span className="text-[#5C5B57]">Proposta BatePorta:</span>{' '}
                              <span className="font-mono font-semibold text-[#166534] tabular-nums">
                                {req.adminProposalKz ? formatKz(req.adminProposalKz) : 'Por enviar'}
                              </span>
                            </div>
                          </div>

                          {req.customDowryNotes && (
                            <p className="text-xs text-[#5C5B57]">
                              <span className="font-medium text-[#141413]">Notas do cliente:</span>{' '}
                              {req.customDowryNotes}
                            </p>
                          )}
                          {req.adminResponseNote && (
                            <p className="text-xs text-[#166534]">
                              <span className="font-medium">Resposta enviada:</span>{' '}
                              {req.adminResponseNote}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ORDERS TAB */}
              {activeTab === 'orders' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-serif text-2xl font-semibold text-[#141413]">
                      Gestão de Encomendas da Loja
                    </h1>
                    <p className="mt-1 text-sm text-[#5C5B57]">
                      Acompanhe pagamentos em Kwanzas e atualize o estado de entrega para cada casal.
                    </p>
                  </div>

                  <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#E5E3DD] bg-[#F9F9F8] text-xs font-medium text-[#5C5B57]">
                            <th className="py-3.5 px-5">Encomenda &amp; Cliente</th>
                            <th className="py-3.5 px-4">Entrega</th>
                            <th className="py-3.5 px-4">Pagamento</th>
                            <th className="py-3.5 px-4 text-right">Total</th>
                            <th className="py-3.5 px-5 text-right">Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E3DD]/70 text-sm">
                          {data.orders.map((order) => (
                            <tr key={order.id} className="hover:bg-[#F9F9F8]/70">
                              <td className="py-3.5 px-5">
                                <p className="font-mono text-xs font-semibold text-[#141413]">
                                  #{order.id} · {order.createdAt}
                                </p>
                                <p className="font-medium text-[#141413] mt-0.5">
                                  {order.customerName} ({order.customerPhone})
                                </p>
                                <p className="text-xs text-[#5C5B57]">
                                  {order.items.map((i) => `${i.quantity}x ${i.name}`).join(' · ')}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-[#5C5B57]">
                                {order.deliveryAddress}, {order.deliveryProvince}
                              </td>
                              <td className="py-3.5 px-4 text-xs text-[#5C5B57]">
                                <p>{PAYMENT_METHOD_LABEL[order.paymentMethod]}</p>
                                <input
                                  type="text"
                                  aria-label={`Referência ou comprovativo do pagamento ${order.id}`}
                                  value={paymentReferenceDrafts[order.id] ?? order.paymentReference ?? ''}
                                  onChange={(e) =>
                                    setPaymentReferenceDrafts((current) => ({
                                      ...current,
                                      [order.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Referência / comprovativo"
                                  className="mt-2 w-full max-w-[180px] px-2 py-1 text-xs bg-white border border-[#E5E3DD] rounded-md"
                                />
                                <select
                                  aria-label={`Estado do pagamento da encomenda ${order.id}`}
                                  value={order.paymentStatus || 'pendente'}
                                  onChange={(e) =>
                                    handleOrderPaymentStatusChange(
                                      order.id,
                                      e.target.value as PaymentStatus
                                    )
                                  }
                                  className="mt-2 max-w-[150px] px-2 py-1 text-xs bg-[#F9F9F8] border border-[#E5E3DD] rounded-md"
                                >
                                  <option value="pendente">Pendente</option>
                                  <option value="em_processamento">Em validação</option>
                                  <option value="pago">Pago (verificado)</option>
                                  <option value="falhado">Falhado</option>
                                </select>
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#141413] tabular-nums whitespace-nowrap">
                                {formatKz(order.totalKz)}
                              </td>
                              <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                <select
                                  aria-label={`Estado da encomenda ${order.id}`}
                                  value={order.status}
                                  onChange={(e) =>
                                    handleOrderStatusChange(
                                      order.id,
                                      e.target.value as Order['status']
                                    )
                                  }
                                  className="px-2.5 py-1.5 text-xs font-medium bg-[#F9F9F8] border border-[#E5E3DD] rounded-md focus:outline-none focus:border-[#7C1D2E] cursor-pointer"
                                >
                                  <option value="confirmado">Confirmada</option>
                                  <option value="em_preparacao">Em Preparação</option>
                                  <option value="entregue">Entregue</option>
                                </select>
                              </td>
                            </tr>
                          ))}
                          {data.orders.length === 0 && (
                            <tr>
                              <td colSpan={5} className="py-10 text-center text-sm text-[#5C5B57]">
                                Ainda não existem encomendas de utilizadores.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* CATALOG TAB */}
              {activeTab === 'catalog' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="font-serif text-2xl font-semibold text-[#141413]">
                        Catálogo da Loja BatePorta ({data.catalog.length})
                      </h1>
                      <p className="mt-1 text-sm text-[#5C5B57]">
                        Adicione novos artigos, ajuste preços em Kwanzas ou gira a disponibilidade de stock.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewProduct(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer whitespace-nowrap self-start sm:self-auto"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Novo Produto</span>
                    </button>
                  </div>

                  <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#E5E3DD] bg-[#F9F9F8] text-xs font-medium text-[#5C5B57]">
                            <th className="py-3.5 px-5">Produto &amp; Fornecedor</th>
                            <th className="py-3.5 px-4">Categoria</th>
                            <th className="py-3.5 px-4 text-right">Preço (Kz)</th>
                            <th className="py-3.5 px-4">Disponibilidade</th>
                            <th className="py-3.5 px-5 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E3DD]/70 text-sm">
                          {data.catalog.map((prod) => (
                            <tr key={prod.id} className="hover:bg-[#F9F9F8]/70">
                              <td className="py-3.5 px-5">
                                <p className="font-medium text-[#141413]">{prod.name}</p>
                                <p className="text-xs text-[#5C5B57]">
                                  {prod.vendor} · {prod.province} · {prod.unit}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-[#5C5B57] whitespace-nowrap">
                                {prod.category}
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <input
                                  type="number"
                                  min={1000}
                                  step={5000}
                                  defaultValue={prod.priceKz}
                                  onBlur={(e) => {
                                    const val = Number(e.target.value);
                                    if (val > 0 && val !== prod.priceKz) {
                                      handleEditProductPrice(prod, val);
                                    }
                                  }}
                                  aria-label={`Preço de ${prod.name}`}
                                  className="w-32 text-right px-2.5 py-1.5 text-xs font-mono border border-[#E5E3DD] rounded-md focus:outline-none focus:border-[#7C1D2E] tabular-nums"
                                />
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleToggleProductStock(prod)}
                                  className={`text-xs font-semibold cursor-pointer ${
                                    prod.inStock ? 'text-[#166534]' : 'text-[#B45309]'
                                  }`}
                                >
                                  {prod.inStock ? 'Em Stock' : 'Sob Consulta'}
                                </button>
                              </td>
                              <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  aria-label={`Remover ${prod.name}`}
                                  onClick={() => handleDeleteProduct(prod.id)}
                                  className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] rounded-md cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* PACKAGES TAB */}
              {activeTab === 'packages' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="font-serif text-2xl font-semibold text-[#141413]">
                        Pacotes Oficiais BatePorta ({data.packages.length})
                      </h1>
                      <p className="mt-1 text-sm text-[#5C5B57]">
                        Edite os preços base ou crie novos pacotes chave-na-mão apresentados aos clientes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewPackage(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer whitespace-nowrap self-start sm:self-auto"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Novo Pacote</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {data.packages.map((pkg) => (
                      <div
                        key={pkg.id}
                        className="bg-white border border-[#E5E3DD] rounded-xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs text-[#7C1D2E] font-medium">
                                {pkg.ceremonies.map((c) => PHASE_META[c].shortLabel).join(' · ')}
                              </p>
                              <h2 className="mt-1 font-serif text-lg font-semibold text-[#141413]">
                                {pkg.name}
                              </h2>
                              <p className="text-xs text-[#5C5B57] mt-0.5">{pkg.subtitle}</p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Eliminar ${pkg.name}`}
                              onClick={() => handleDeletePackage(pkg.id)}
                              className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="mt-4 flex items-center gap-3">
                            <label className="text-xs text-[#5C5B57]">Preço Base (Kz):</label>
                            <input
                              type="number"
                              min={50000}
                              step={50000}
                              defaultValue={pkg.startingPriceKz}
                              onBlur={(e) => {
                                const val = Number(e.target.value);
                                if (val > 0 && val !== pkg.startingPriceKz) {
                                  handleEditPackagePrice(pkg, val);
                                }
                              }}
                              className="w-36 px-2.5 py-1.5 text-xs font-mono border border-[#E5E3DD] rounded-md focus:outline-none focus:border-[#7C1D2E] tabular-nums"
                            />
                            <span className="text-xs text-[#5C5B57]">{pkg.guestCapacity}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PROMOTIONS TAB */}
              {activeTab === 'promotions' && data.promotions && (
                <AdminPromotionsTab
                  adminToken={adminToken}
                  promotions={data.promotions}
                  onPromotionsUpdated={(next) => {
                    setData((prev) => (prev ? { ...prev, promotions: next } : prev));
                    onPromotionsChanged(next);
                  }}
                  onNotify={onNotify}
                />
              )}

              {/* USERS TAB */}
              {activeTab === 'users' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-serif text-2xl font-semibold text-[#141413]">
                      Utilizadores e Casais Registados ({data.users.length})
                    </h1>
                    <p className="mt-1 text-sm text-[#5C5B57]">
                      Visualize contas criadas, atividade de encomendas e controle o acesso dos utilizadores.
                    </p>
                  </div>

                  <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#E5E3DD] bg-[#F9F9F8] text-xs font-medium text-[#5C5B57]">
                            <th className="py-3.5 px-5">Utilizador &amp; Casal</th>
                            <th className="py-3.5 px-4">Província</th>
                            <th className="py-3.5 px-4 text-right">Orçamento</th>
                            <th className="py-3.5 px-4 text-right">Atividade</th>
                            <th className="py-3.5 px-4">Estado</th>
                            <th className="py-3.5 px-5 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E3DD]/70 text-sm">
                          {data.users.map((u) => (
                            <tr key={u.id} className="hover:bg-[#F9F9F8]/70">
                              <td className="py-3.5 px-5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-medium text-[#141413]">{u.name}</p>
                                  <span
                                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                      u.accountType === 'vendedor'
                                        ? 'bg-[#C8942E]/15 text-[#926510]'
                                        : 'bg-[#F2F1EE] text-[#5C5B57]'
                                    }`}
                                  >
                                    {u.accountType === 'vendedor'
                                      ? `Vendedor · ${u.storeName || 'Loja Parceira'}`
                                      : 'Cliente / Casal'}
                                  </span>
                                </div>
                                <p className="text-xs text-[#5C5B57] mt-0.5">
                                  {u.email} · {u.phone} · {u.accountType === 'vendedor' ? `${u.productsCount} produto(s)` : `Casal: ${u.coupleLabel}`}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-[#5C5B57] whitespace-nowrap">
                                {u.province}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono text-xs text-[#141413] tabular-nums whitespace-nowrap">
                                {formatKz(u.totalBudgetKz)}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono text-xs text-[#5C5B57] tabular-nums whitespace-nowrap">
                                {u.ordersCount} enc. · {u.requestsCount} sol. · {u.guestsCount} conv.
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`text-xs font-semibold ${
                                    u.status === 'ativo' ? 'text-[#166534]' : 'text-[#B91C1C]'
                                  }`}
                                >
                                  {u.status === 'ativo' ? 'Ativo' : 'Suspenso'}
                                </span>
                              </td>
                              <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserStatus(u.id, u.status)}
                                    className="px-2.5 py-1.5 text-xs font-medium text-[#141413] bg-[#F2F1EE] hover:bg-[#E5E3DD] rounded-md cursor-pointer"
                                  >
                                    {u.status === 'ativo' ? 'Suspender' : 'Reativar'}
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Remover ${u.name}`}
                                    onClick={() => handleDeleteUser(u.id)}
                                    className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {data.users.length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-10 text-center text-sm text-[#5C5B57]">
                                Nenhum utilizador registado até ao momento.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </main>
      </div>

      {/* Request Proposal Modal */}
      {editingRequest && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/55"
          onClick={() => setEditingRequest(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-lg w-full p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#141413]">
                Responder Solicitação #{editingRequest.id}
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setEditingRequest(null)}
                className="p-1.5 text-[#5C5B57] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveRequestProposal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Estado da Solicitação
                </label>
                <select
                  value={reqStatus}
                  onChange={(e) => setReqStatus(e.target.value as PackageRequestStatus)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                >
                  {(Object.keys(PACKAGE_REQUEST_STATUS_LABEL) as PackageRequestStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {PACKAGE_REQUEST_STATUS_LABEL[st]}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Valor Proposto BatePorta (Kz)
                </label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={reqProposalKz}
                  onChange={(e) => setReqProposalKz(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Nota / Proposta da Equipa para o Cliente
                </label>
                <textarea
                  rows={4}
                  value={reqNote}
                  onChange={(e) => setReqNote(e.target.value)}
                  placeholder="Ex: Confirmamos disponibilidade para a data solicitada com entrega completa dos panos Samakaka e protocolo..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingRequest(null)}
                  className="px-4 py-2 text-sm font-medium text-[#141413] bg-[#F2F1EE] rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
                >
                  Guardar e Enviar Proposta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Product Modal */}
      {showNewProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/55"
          onClick={() => setShowNewProduct(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#141413]">
                Novo Produto na Loja
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setShowNewProduct(false)}
                className="p-1.5 text-[#5C5B57] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">Nome</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Ex: Cesto Tradicional de Kissangua & Bolos"
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">Categoria</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E5E3DD] rounded-lg"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">Cerimónia</label>
                  <select
                    value={prodPhase}
                    onChange={(e) => setProdPhase(e.target.value as CeremonyPhase)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E5E3DD] rounded-lg"
                  >
                    {CEREMONY_ORDER.map((p) => (
                      <option key={p} value={p}>
                        {PHASE_META[p].shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">Fornecedor</label>
                  <input
                    type="text"
                    required
                    value={prodVendor}
                    onChange={(e) => setProdVendor(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">Província</label>
                  <select
                    value={prodProvince}
                    onChange={(e) => setProdProvince(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E5E3DD] rounded-lg"
                  >
                    {ANGOLA_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">Preço (Kz)</label>
                  <input
                    type="number"
                    min={1000}
                    step={5000}
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-[#E5E3DD] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">Unidade</label>
                  <input
                    type="text"
                    value={prodUnit}
                    onChange={(e) => setProdUnit(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">Descrição</label>
                <textarea
                  rows={2}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProduct(false)}
                  className="px-4 py-2 text-sm font-medium bg-[#F2F1EE] rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#7C1D2E] rounded-lg cursor-pointer"
                >
                  Publicar Produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Package Modal */}
      {showNewPackage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/55"
          onClick={() => setShowNewPackage(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#141413]">
                Novo Pacote BatePorta
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setShowNewPackage(false)}
                className="p-1.5 text-[#5C5B57] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePackage} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">Nome do Pacote</label>
                <input
                  type="text"
                  required
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="Ex: Pacote Alambamento VIP Benguela"
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">Subtítulo</label>
                <input
                  type="text"
                  value={pkgSubtitle}
                  onChange={(e) => setPkgSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">Preço Base (Kz)</label>
                  <input
                    type="number"
                    min={50000}
                    step={50000}
                    required
                    value={pkgPrice}
                    onChange={(e) => setPkgPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-[#E5E3DD] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">Capacidade</label>
                  <input
                    type="text"
                    value={pkgCapacity}
                    onChange={(e) => setPkgCapacity(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <span className="block text-xs font-medium text-[#141413] mb-1.5">Cerimónias</span>
                <div className="flex flex-wrap gap-2">
                  {CEREMONY_ORDER.map((p) => {
                    const checked = pkgCeremonies.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() =>
                          setPkgCeremonies((prev) =>
                            prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
                          )
                        }
                        className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                          checked
                            ? 'border-[#7C1D2E] bg-[#7C1D2E]/8 text-[#7C1D2E]'
                            : 'border-[#E5E3DD] text-[#5C5B57]'
                        }`}
                      >
                        {PHASE_META[p].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Itens Incluídos (um por linha)
                </label>
                <textarea
                  rows={3}
                  value={pkgFeaturesText}
                  onChange={(e) => setPkgFeaturesText(e.target.value)}
                  placeholder="Compra do dote completo&#10;Decoração tradicional Samakaka&#10;Mestre de Cerimónias"
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPackage(false)}
                  className="px-4 py-2 text-sm font-medium bg-[#F2F1EE] rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#7C1D2E] rounded-lg cursor-pointer"
                >
                  Publicar Pacote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
