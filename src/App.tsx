import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, Tag, X } from 'lucide-react';
import {
  AlambamentoItem,
  AlambamentoStatus,
  AppState,
  AuthUser,
  BudgetItem,
  BudgetStatus,
  CatalogProduct,
  CeremonyPhase,
  CeremonyTask,
  CoupleProfile,
  DocumentType,
  Guest,
  ManagementTab,
  NavSection,
  Order,
  PackageRequest,
  PackageRequestStatus,
  PaymentMethod,
  PhaseSchedule,
  PromoPopup,
  PromotionsConfig,
  RsvpStatus,
  SavedDocument,
  ServicePackage,
} from './types';
import { CATALOG_PRODUCTS } from './data/catalog';
import { PATEPORTAS_PACKAGES } from './data/packages';
import { INITIAL_STATE } from './data/initialData';
import { generateId } from './utils/format';
import {
  fetchCatalog,
  fetchPackages,
  fetchPromotions,
  saveUserWorkspace,
  submitUserOrder,
  submitUserPackageRequest,
} from './services/api';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { PapelariaView } from './components/PapelariaView';
import { PackagesView } from './components/PackagesView';
import { StoreView } from './components/StoreView';
import { AlambamentoView } from './components/AlambamentoView';
import { BudgetView } from './components/BudgetView';
import { GuestsView } from './components/GuestsView';
import { CartDrawer } from './components/CartDrawer';
import { ProfileModal } from './components/ProfileModal';
import { AuthModal } from './components/AuthModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminDashboardView } from './components/AdminDashboardView';
import { LandingView } from './components/LandingView';
import { PatePortasLogo } from './components/PatePortasLogo';
import {
  DocumentacaoIntroView,
  GestaoIntroView,
  QuemSomosView,
} from './components/SectionIntroPages';
import { ImbondeiroIcon } from './components/AfricanMotifs';

export default function App() {
  // Server-backed live catalog, packages & admin promotions
  const [catalog, setCatalog] = useState<CatalogProduct[]>(CATALOG_PRODUCTS);
  const [packages, setPackages] = useState<ServicePackage[]>(PATEPORTAS_PACKAGES);
  const [promotions, setPromotions] = useState<PromotionsConfig>({
    slides: [],
    campaigns: [],
    discounts: [],
    popups: [],
  });
  const [activePopup, setActivePopup] = useState<PromoPopup | null>(null);
  const [popupDismissedIds, setPopupDismissedIds] = useState<string[]>([]);
  const [copiedPopupCoupon, setCopiedPopupCoupon] = useState(false);

  // In-memory auth tokens (never persisted in localStorage/sessionStorage)
  const [userToken, setUserToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminViewActive, setAdminViewActive] = useState(false);

  // Authenticated user's workspace
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [workspaceReadyToSync, setWorkspaceReadyToSync] = useState(false);
  const syncTimeoutRef = useRef<number | null>(null);

  // Navigation & modals
  const [activeSection, setActiveSection] = useState<NavSection>('painel');
  const [managementTab, setManagementTab] = useState<ManagementTab>('listas');
  const [initialDocType, setInitialDocType] = useState<DocumentType>('carta_pedido_alambamento');
  const [cartOpen, setCartOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [focusedProductId, setFocusedProductId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [promoRibbonOpen, setPromoRibbonOpen] = useState(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  // Load live catalog and packages from backend
  useEffect(() => {
    fetchCatalog()
      .then((res) => {
        if (Array.isArray(res.catalog) && res.catalog.length > 0) {
          setCatalog(res.catalog);
        }
      })
      .catch(() => {
        // Fallback to bundled catalog if offline
      });

    fetchPackages()
      .then((res) => {
        if (Array.isArray(res.packages) && res.packages.length > 0) {
          setPackages(res.packages);
        }
      })
      .catch(() => {
        // Fallback to bundled packages if offline
      });

    fetchPromotions()
      .then((res) => {
        if (res.promotions) {
          setPromotions(res.promotions);
        }
      })
      .catch(() => {
        // Ignore offline fallback
      });
  }, []);

  // Trigger Admin-managed dynamic promotional popup once per session
  useEffect(() => {
    if (adminViewActive || authModalOpen || adminLoginOpen || cartOpen || profileOpen) return;
    const candidate = promotions.popups.find(
      (p) => p.active && !popupDismissedIds.includes(p.id)
    );
    if (!candidate) return;
    const delayMs = Math.max(2000, Math.min(30000, (candidate.delaySeconds || 5) * 1000));
    const timer = window.setTimeout(() => {
      setActivePopup(candidate);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [
    promotions.popups,
    popupDismissedIds,
    adminViewActive,
    authModalOpen,
    adminLoginOpen,
    cartOpen,
    profileOpen,
  ]);

  // Debounced server sync when authenticated user updates workspace
  useEffect(() => {
    if (!userToken || !workspaceReadyToSync) return;
    if (syncTimeoutRef.current) {
      window.clearTimeout(syncTimeoutRef.current);
    }
    syncTimeoutRef.current = window.setTimeout(() => {
      saveUserWorkspace(userToken, state).catch(() => {
        // Ignore transient sync errors silently
      });
    }, 900);

    return () => {
      if (syncTimeoutRef.current) {
        window.clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [state, userToken, workspaceReadyToSync]);

  const cartCount = useMemo(
    () => state.cart.reduce((sum, item) => sum + item.quantity, 0),
    [state.cart]
  );

  const openAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleUserAuthenticated = (payload: {
    token: string;
    user: AuthUser;
    workspace: AppState;
  }) => {
    setWorkspaceReadyToSync(false);
    setUserToken(payload.token);
    setAuthUser(payload.user);
    setState(payload.workspace);
    window.setTimeout(() => setWorkspaceReadyToSync(true), 100);
    showToast(`Bem-vindo(a) ao PatePortas, ${payload.user.name}.`);
  };

  const handleLogoutUser = () => {
    setUserToken(null);
    setAuthUser(null);
    setWorkspaceReadyToSync(false);
    setState(INITIAL_STATE);
    setCartOpen(false);
    setActiveSection('painel');
    showToast('Sessão terminada com segurança.');
  };

  const handleAdminAuthenticated = (token: string) => {
    setAdminToken(token);
    setAdminViewActive(true);
    showToast('Sessão de administrador PatePortas iniciada.');
  };

  const handleLogoutAdmin = () => {
    setAdminToken(null);
    setAdminViewActive(false);
    showToast('Sessão de administrador terminada.');
  };

  const handleFooterAdminClick = () => {
    if (adminToken) {
      setAdminViewActive(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setAdminLoginOpen(true);
    }
  };

  const navigateTo = (section: NavSection, subTab?: ManagementTab) => {
    setActiveSection(section);
    if (subTab) {
      setManagementTab(subTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStationery = (docType: DocumentType) => {
    setInitialDocType(docType);
    navigateTo('papelaria');
  };

  // Profile & Ceremonies handlers
  const handleSaveProfile = (updated: CoupleProfile) => {
    setState((prev) => ({ ...prev, profile: updated }));
    showToast('Dados do casal e cerimónias atualizados.');
  };

  const handleToggleRequiresApresentacaoList = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, requiresApresentacaoList: enabled },
    }));
  };

  const handleUpdatePhaseStatus = (
    phase: CeremonyPhase,
    status: PhaseSchedule['status']
  ) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        phases: {
          ...prev.profile.phases,
          [phase]: { ...prev.profile.phases[phase], status },
        },
      },
    }));
  };

  const handleToggleTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    }));
  };

  const handleAddTask = (task: Omit<CeremonyTask, 'id'>) => {
    setState((prev) => ({
      ...prev,
      tasks: [...prev.tasks, { ...task, id: generateId('task') }],
    }));
  };

  const handleDeleteTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  };

  // Alambamento & Apresentação List handlers
  const handleAddAlambamentoItem = (item: Omit<AlambamentoItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      alambamentoItems: [...prev.alambamentoItems, { ...item, id: generateId('item') }],
    }));
    showToast(
      item.listKind === 'apresentacao'
        ? 'Item adicionado à Lista de Apresentação.'
        : 'Item adicionado à Lista do Alambamento.'
    );
  };

  const handleUpdateAlambamentoStatus = (id: string, status: AlambamentoStatus) => {
    setState((prev) => ({
      ...prev,
      alambamentoItems: prev.alambamentoItems.map((item) =>
        item.id === id ? { ...item, status } : item
      ),
    }));
  };

  const handleDeleteAlambamentoItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      alambamentoItems: prev.alambamentoItems.filter((item) => item.id !== id),
    }));
  };

  const handleBuyInStore = (productId?: string) => {
    setFocusedProductId(productId || null);
    navigateTo('loja');
  };

  // Papelaria / Saved Documents handlers
  const handleSaveDocument = (doc: Omit<SavedDocument, 'id' | 'updatedAt'>) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      savedDocuments: [
        { ...doc, id: generateId('doc'), updatedAt: todayIso },
        ...prev.savedDocuments,
      ],
    }));
    showToast('Documento guardado na sua conta PatePortas.');
  };

  const handleDeleteDocument = (id: string) => {
    setState((prev) => ({
      ...prev,
      savedDocuments: prev.savedDocuments.filter((d) => d.id !== id),
    }));
  };

  // Package & Custom Plan Requests handlers
  const handleSubmitPackageRequest = async (
    payload: Omit<PackageRequest, 'id' | 'createdAt' | 'status'>
  ): Promise<PackageRequest> => {
    if (!userToken) {
      openAuth('register');
      throw new Error('Entre ou crie uma conta para enviar uma solicitação à PatePortas.');
    }
    const res = await submitUserPackageRequest(userToken, payload);
    setState(res.workspace);
    showToast(`Solicitação #${res.request.id} enviada à equipa PatePortas.`);
    return res.request;
  };

  const handleUpdatePackageRequestStatus = (
    id: string,
    status: PackageRequestStatus
  ) => {
    setState((prev) => ({
      ...prev,
      packageRequests: prev.packageRequests.map((r) =>
        r.id === id ? { ...r, status } : r
      ),
    }));
  };

  const handleDeletePackageRequest = (id: string) => {
    setState((prev) => ({
      ...prev,
      packageRequests: prev.packageRequests.filter((r) => r.id !== id),
    }));
  };

  // Cart & Order handlers
  const handleAddToCart = (
    product: CatalogProduct,
    variant: string,
    quantity: number,
    linkedAlambamentoItemId?: string
  ) => {
    if (!userToken) {
      openAuth('register');
      showToast('Entre ou crie a sua conta para adicionar artigos ao cesto.');
      return;
    }
    setState((prev) => {
      const existingIndex = prev.cart.findIndex(
        (c) => c.productId === product.id && c.variant === variant
      );
      if (existingIndex >= 0) {
        const updatedCart = [...prev.cart];
        updatedCart[existingIndex] = {
          ...updatedCart[existingIndex],
          quantity: updatedCart[existingIndex].quantity + quantity,
          linkedAlambamentoItemId:
            linkedAlambamentoItemId || updatedCart[existingIndex].linkedAlambamentoItemId,
        };
        return { ...prev, cart: updatedCart };
      }
      return {
        ...prev,
        cart: [
          ...prev.cart,
          { productId: product.id, variant, quantity, linkedAlambamentoItemId },
        ],
      };
    });
    showToast(`${product.name} adicionado ao cesto.`);
  };

  const handleUpdateCartQuantity = (productId: string, variant: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) =>
          c.productId === productId && c.variant === variant
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0),
    }));
  };

  const handleRemoveCartItem = (productId: string, variant: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter(
        (c) => !(c.productId === productId && c.variant === variant)
      ),
    }));
  };

  const handlePlaceOrder = async (payload: {
    deliveryProvince: string;
    deliveryAddress: string;
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
    couponCode?: string;
    notes?: string;
  }): Promise<Order> => {
    if (!userToken) {
      openAuth('login');
      throw new Error('Autenticação necessária para finalizar encomendas.');
    }
    const res = await submitUserOrder(userToken, {
      ...payload,
      items: state.cart,
    });
    setState(res.workspace);
    showToast(`Encomenda #${res.order.id} confirmada.`);
    return res.order;
  };

  const handleUpdateOrderStatus = (orderId: string, status: Order['status']) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
    }));
  };

  // Budget handlers
  const handleUpdateTotalBudget = (amount: number) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, totalBudgetKz: amount },
    }));
    showToast('Orçamento global atualizado.');
  };

  const handleAddBudgetItem = (item: Omit<BudgetItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      budgetItems: [{ ...item, id: generateId('bud') }, ...prev.budgetItems],
    }));
    showToast('Despesa registada no orçamento.');
  };

  const handleRecordPayment = (id: string, newPaidKz: number) => {
    setState((prev) => ({
      ...prev,
      budgetItems: prev.budgetItems.map((item) => {
        if (item.id !== id) return item;
        const status: BudgetStatus =
          newPaidKz >= item.plannedKz && item.plannedKz > 0
            ? 'pago'
            : newPaidKz > 0
            ? 'parcial'
            : 'pendente';
        return { ...item, paidKz: newPaidKz, status };
      }),
    }));
    showToast('Pagamento atualizado.');
  };

  const handleDeleteBudgetItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      budgetItems: prev.budgetItems.filter((item) => item.id !== id),
    }));
  };

  // Guest handlers
  const handleAddGuest = (guest: Omit<Guest, 'id'>) => {
    setState((prev) => ({
      ...prev,
      guests: [...prev.guests, { ...guest, id: generateId('gst') }],
    }));
    showToast('Convidado adicionado à lista.');
  };

  const handleUpdateRsvp = (id: string, status: RsvpStatus) => {
    setState((prev) => ({
      ...prev,
      guests: prev.guests.map((g) => (g.id === id ? { ...g, status } : g)),
    }));
  };

  const handleDeleteGuest = (id: string) => {
    setState((prev) => ({
      ...prev,
      guests: prev.guests.filter((g) => g.id !== id),
    }));
  };

  // Export & Reset handlers
  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pateportas-plano-${state.profile.groomName
      .toLowerCase()
      .replace(/\s+/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Cópia de segurança JSON transferida.');
  };

  const handleResetDemo = () => {
    setState(INITIAL_STATE);
    showToast('Dados de exemplo repostos.');
  };

  // Render Dedicated Admin Dashboard when admin is logged in and active
  if (adminToken && adminViewActive) {
    return (
      <>
        <AdminDashboardView
          adminToken={adminToken}
          onExitToSite={() => setAdminViewActive(false)}
          onLogoutAdmin={handleLogoutAdmin}
          onCatalogChanged={setCatalog}
          onPackagesChanged={setPackages}
          onPromotionsChanged={setPromotions}
          onNotify={showToast}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg bg-[#141413] text-white text-xs font-medium shadow-lg no-print"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  const isAuthenticated = Boolean(userToken && authUser);

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#1F1216]">
      {/* Slim Dismissible Festive Commercial Ribbon (Admin Campaign-Driven, <= 40px) */}
      {promoRibbonOpen && (() => {
        const ribbonCampaign = promotions.campaigns.find((c) => c.active);
        return (
          <div className="bg-[#260A14] text-white no-print">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4 text-[11px] sm:text-xs">
              <div className="flex items-center gap-3 truncate">
                <span className="text-[#E8C574] font-semibold shrink-0">
                  {ribbonCampaign ? ribbonCampaign.discountLabel : 'Agenda Institucional 2026/2027'}
                </span>
                <span className="hidden sm:inline text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className="text-white/85 truncate">
                  {ribbonCampaign
                    ? ribbonCampaign.ribbonText
                    : 'Entregas sem custos em Luanda acima de 500.000 Kz e planos cerimoniais sob medida'}
                </span>
                <button
                  type="button"
                  onClick={() => navigateTo(ribbonCampaign ? ribbonCampaign.targetSection : 'pacotes')}
                  className="hidden md:inline-flex font-semibold text-[#E8C574] hover:text-white underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {ribbonCampaign ? 'Ver Campanha' : 'Solicitar Proposta'}
                </button>
              </div>
              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={() => setPromoRibbonOpen(false)}
                className="p-1 text-white/65 hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })()}

      <Header
        activeSection={activeSection}
        onNavigate={(sec) => navigateTo(sec)}
        isAuthenticated={isAuthenticated}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => openAuth('login')}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
        {/* PAINEL: Authenticated User Dashboard OR Public Festive Landing Page */}
        {activeSection === 'painel' &&
          (isAuthenticated && authUser && userToken ? (
            <DashboardView
              user={authUser}
              userToken={userToken}
              profile={state.profile}
              tasks={state.tasks}
              alambamentoItems={state.alambamentoItems}
              budgetItems={state.budgetItems}
              guests={state.guests}
              orders={state.orders}
              packageRequests={state.packageRequests}
              savedDocuments={state.savedDocuments}
              onCatalogChanged={setCatalog}
              onNotify={showToast}
              onNavigate={navigateTo}
              onOpenStationery={handleOpenStationery}
              onOpenProfileModal={() => setProfileOpen(true)}
              onLogoutUser={handleLogoutUser}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onUpdatePhaseStatus={handleUpdatePhaseStatus}
            />
          ) : (
            <LandingView
              catalog={catalog}
              packages={packages}
              promotions={promotions}
              onOpenAuth={openAuth}
              onNavigate={(sec) => navigateTo(sec)}
              onSelectProduct={(productId) => handleBuyInStore(productId)}
            />
          ))}

        {/* DOCUMENTAÇÃO OFICIAL (antiga Papelaria) */}
        {activeSection === 'papelaria' &&
          (isAuthenticated ? (
            <PapelariaView
              profile={state.profile}
              savedDocuments={state.savedDocuments}
              initialDocType={initialDocType}
              onSaveDocument={handleSaveDocument}
              onDeleteDocument={handleDeleteDocument}
            />
          ) : (
            <DocumentacaoIntroView
              onOpenAuth={openAuth}
              onNavigate={(sec) => navigateTo(sec)}
            />
          ))}

        {/* PACOTES (Publicly browsable; submitting requires login) */}
        {activeSection === 'pacotes' && (
          <PackagesView
            packages={packages}
            profile={state.profile}
            alambamentoItems={state.alambamentoItems}
            requests={isAuthenticated ? state.packageRequests : []}
            onSubmitRequest={handleSubmitPackageRequest}
            onUpdateRequestStatus={handleUpdatePackageRequestStatus}
            onDeleteRequest={handleDeletePackageRequest}
          />
        )}

        {/* LOJA (Publicly browsable; adding to cart / checkout requires login) */}
        {activeSection === 'loja' && (
          <StoreView
            catalog={catalog}
            alambamentoItems={isAuthenticated ? state.alambamentoItems : []}
            orders={isAuthenticated ? state.orders : []}
            promotions={promotions}
            initialFocusedProductId={focusedProductId}
            onClearFocusedProduct={() => setFocusedProductId(null)}
            onAddToCart={handleAddToCart}
            onUpdateOrderStatus={handleUpdateOrderStatus}
          />
        )}

        {/* GESTÃO CERIMONIAL & PATRIMONIAL */}
        {activeSection === 'gestao' &&
          (isAuthenticated ? (
            <div className="space-y-6">
              <div className="bg-white border border-[#EAE1D5] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F1239]">
                    <ImbondeiroIcon size={16} />
                    <span>Gestão Cerimonial &amp; Patrimonial</span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#66555A] leading-relaxed">
                    Administre de forma integrada a Lista de Apresentação, a Lista do Alambamento
                    (Dote), o controlo orçamental em Kwanzas e o registo protocolar de convidados e
                    mesas.
                  </p>
                </div>

                <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F6F0E6] border border-[#EAE1D5] rounded-full shrink-0 self-start lg:self-auto">
                  <button
                    type="button"
                    onClick={() => setManagementTab('listas')}
                    className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      managementTab === 'listas'
                        ? 'bg-[#260A14] text-[#E8C574]'
                        : 'text-[#66555A] hover:text-[#260A14]'
                    }`}
                  >
                    Listas (Apresentação &amp; Dote)
                  </button>
                  <button
                    type="button"
                    onClick={() => setManagementTab('orcamento')}
                    className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      managementTab === 'orcamento'
                        ? 'bg-[#260A14] text-[#E8C574]'
                        : 'text-[#66555A] hover:text-[#260A14]'
                    }`}
                  >
                    Orçamento (Kz)
                  </button>
                  <button
                    type="button"
                    onClick={() => setManagementTab('convidados')}
                    className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      managementTab === 'convidados'
                        ? 'bg-[#260A14] text-[#E8C574]'
                        : 'text-[#66555A] hover:text-[#260A14]'
                    }`}
                  >
                    Convidados &amp; Mesas
                  </button>
                </div>
              </div>

              {managementTab === 'listas' && (
                <AlambamentoView
                  items={state.alambamentoItems}
                  requiresApresentacaoList={state.profile.requiresApresentacaoList}
                  onToggleRequiresApresentacaoList={handleToggleRequiresApresentacaoList}
                  onAddItem={handleAddAlambamentoItem}
                  onUpdateStatus={handleUpdateAlambamentoStatus}
                  onDeleteItem={handleDeleteAlambamentoItem}
                  onBuyInStore={handleBuyInStore}
                  onOpenStationery={handleOpenStationery}
                  onRequestPackage={() => navigateTo('pacotes')}
                />
              )}

              {managementTab === 'orcamento' && (
                <BudgetView
                  totalBudgetKz={state.profile.totalBudgetKz}
                  items={state.budgetItems}
                  onUpdateTotalBudget={handleUpdateTotalBudget}
                  onAddBudgetItem={handleAddBudgetItem}
                  onRecordPayment={handleRecordPayment}
                  onDeleteBudgetItem={handleDeleteBudgetItem}
                />
              )}

              {managementTab === 'convidados' && (
                <GuestsView
                  guests={state.guests}
                  onAddGuest={handleAddGuest}
                  onUpdateRsvp={handleUpdateRsvp}
                  onDeleteGuest={handleDeleteGuest}
                />
              )}
            </div>
          ) : (
            <GestaoIntroView
              onOpenAuth={openAuth}
              onNavigate={(sec) => navigateTo(sec)}
            />
          ))}

        {/* QUEM SOMOS */}
        {activeSection === 'sobre' && (
          <QuemSomosView
            onOpenAuth={openAuth}
            onNavigate={(sec) => navigateTo(sec)}
          />
        )}
      </main>

      {/* Footer with Samakaka Festive Edge, Quem Somos & Right-Side Admin Logo Button */}
      <footer className="bg-white mt-10 no-print">
        <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-xs text-[#66555A]">
          <div>
            <p className="font-serif text-lg font-semibold text-[#260A14]">PatePortas</p>
            <p className="mt-1">
              Instituição de matrimónio tradicional e cerimónias em Angola: Apresentações, Pedidos, Alambamentos, Casamentos, Documentação Oficial e Pacotes Personalizados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5 md:ml-auto">
            <button
              type="button"
              onClick={() => navigateTo('sobre')}
              className="hover:text-[#9F1239] font-medium transition-colors cursor-pointer"
            >
              Quem Somos
            </button>
            <button
              type="button"
              onClick={() => navigateTo('papelaria')}
              className="hover:text-[#9F1239] font-medium transition-colors cursor-pointer"
            >
              Documentação
            </button>
            <button
              type="button"
              onClick={() => navigateTo('pacotes')}
              className="hover:text-[#9F1239] font-medium transition-colors cursor-pointer"
            >
              Pacotes
            </button>
            <button
              type="button"
              onClick={() => navigateTo('loja')}
              className="hover:text-[#9F1239] font-medium transition-colors cursor-pointer"
            >
              Loja
            </button>
            <button
              type="button"
              onClick={() => navigateTo('gestao')}
              className="hover:text-[#9F1239] font-medium transition-colors cursor-pointer"
            >
              Gestão
            </button>
            {isAuthenticated && (
              <>
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="hover:text-[#9F1239] font-medium transition-colors cursor-pointer"
                >
                  Dados do Casal
                </button>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="hover:text-[#9F1239] font-medium transition-colors cursor-pointer"
                >
                  Exportar Plano
                </button>
              </>
            )}

            {/* Right-side System Logo Icon Button */}
            <button
              type="button"
              onClick={handleFooterAdminClick}
              aria-label="PatePortas"
              className={`group inline-flex items-center justify-center p-1.5 rounded-xl border transition-all shrink-0 cursor-pointer ${
                adminToken
                  ? 'bg-[#260A14] border-[#C8942E] ring-2 ring-[#C8942E]/30'
                  : 'bg-[#FDFBF7] hover:bg-[#260A14] border-[#EAE1D5] hover:border-[#260A14]'
              }`}
            >
              <PatePortasLogo
                size={30}
                inverted={Boolean(adminToken)}
                className="shrink-0 transition-transform duration-200 group-hover:scale-105"
              />
            </button>
          </div>
        </div>
      </footer>

      {/* Slide-over Cart & Checkout */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        catalog={catalog}
        cart={state.cart}
        profile={state.profile}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onNavigateToStore={() => navigateTo('loja')}
      />

      {/* Couple & Ceremony Configuration Modal */}
      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        profile={state.profile}
        onSave={handleSaveProfile}
        onExportBackup={handleExportBackup}
        onResetDemo={handleResetDemo}
      />

      {/* User Auth Modal */}
      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleUserAuthenticated}
      />

      {/* Admin Login / Initial Setup Modal */}
      <AdminLoginModal
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onAdminAuthenticated={handleAdminAuthenticated}
      />

      {/* Admin-Managed Promotional Popup */}
      {activePopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="promo-popup-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/55 backdrop-blur-[2px] no-print"
          onClick={() => {
            setPopupDismissedIds((prev) => [...prev, activePopup.id]);
            setActivePopup(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#C8942E]/40 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl"
          >
            <div className="h-1.5 w-full samakaka-accent-rule" aria-hidden="true" />
            <div className="bg-[#260A14] px-6 py-5 text-white flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E8C574]">
                  Campanha Oficial PatePortas
                </p>
                <h2 id="promo-popup-title" className="mt-1 font-serif text-2xl font-semibold leading-snug">
                  {activePopup.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Fechar aviso promocional"
                onClick={() => {
                  setPopupDismissedIds((prev) => [...prev, activePopup.id]);
                  setActivePopup(null);
                }}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-[#4A3B40] leading-relaxed">{activePopup.message}</p>

              {activePopup.couponCode && (
                <div className="p-3.5 rounded-xl bg-[#FDFBF7] border border-dashed border-[#C8942E] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Tag className="w-4 h-4 text-[#9F1239] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#66555A]">Código Promocional</p>
                      <p className="font-mono text-sm font-bold text-[#260A14]">
                        {activePopup.couponCode}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard && activePopup.couponCode) {
                        navigator.clipboard.writeText(activePopup.couponCode).catch(() => {});
                      }
                      setCopiedPopupCoupon(true);
                      showToast(`Cupão ${activePopup.couponCode} copiado para usar no cesto.`);
                      window.setTimeout(() => setCopiedPopupCoupon(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#260A14] bg-[#E8C574]/30 hover:bg-[#E8C574]/50 rounded-lg cursor-pointer shrink-0"
                  >
                    {copiedPopupCoupon ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const target = activePopup.ctaSection;
                    setPopupDismissedIds((prev) => [...prev, activePopup.id]);
                    setActivePopup(null);
                    navigateTo(target);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full cursor-pointer"
                >
                  <span>{activePopup.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPopupDismissedIds((prev) => [...prev, activePopup.id]);
                    setActivePopup(null);
                  }}
                  className="px-4 py-2.5 text-xs font-medium text-[#66555A] hover:text-[#260A14] cursor-pointer"
                >
                  Agora não
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg bg-[#141413] text-white text-xs font-medium shadow-lg no-print"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
