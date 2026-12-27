import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react';
import {
  AlambamentoItem,
  CatalogProduct,
  CeremonyPhase,
  Order,
  ProductCategory,
  PromotionsConfig,
} from '../types';
import {
  formatDatePt,
  formatKz,
  PAYMENT_METHOD_LABEL,
  PHASE_META,
} from '../utils/format';
import { SafeImage } from './SafeImage';
import { QuindaBasketIcon } from './AfricanMotifs';

interface StoreViewProps {
  catalog: CatalogProduct[];
  alambamentoItems: AlambamentoItem[];
  orders: Order[];
  promotions?: PromotionsConfig;
  initialFocusedProductId?: string | null;
  onClearFocusedProduct?: () => void;
  onAddToCart: (
    product: CatalogProduct,
    variant: string,
    quantity: number,
    linkedAlambamentoItemId?: string
  ) => void;
  onUpdateOrderStatus: (orderId: string, status: Order['status']) => void;
}

const CATEGORIES: ('Todos' | ProductCategory)[] = [
  'Todos',
  'Kits de Alambamento',
  'Panos & Samakaka',
  'Bebidas & Tradição',
  'Vestuário & Joias',
  'Serviços & Espaços',
];

const ORDER_STATUS_LABELS: Record<Order['status'], string> = {
  confirmado: 'Confirmada',
  em_preparacao: 'Em Preparação',
  entregue: 'Entregue',
};

export const StoreView: React.FC<StoreViewProps> = ({
  catalog,
  alambamentoItems,
  orders,
  promotions,
  initialFocusedProductId,
  onClearFocusedProduct,
  onAddToCart,
  onUpdateOrderStatus,
}) => {
  const [subTab, setSubTab] = useState<'catalogo' | 'encomendas'>('catalogo');
  const [selectedCategory, setSelectedCategory] = useState<'Todos' | ProductCategory>('Todos');
  const [selectedPhase, setSelectedPhase] = useState<'todas' | CeremonyPhase>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'relevancia' | 'preco_asc' | 'preco_desc'>('relevancia');
  const [activeProduct, setActiveProduct] = useState<CatalogProduct | null>(() => {
    if (!initialFocusedProductId) return null;
    return catalog.find((p) => p.id === initialFocusedProductId) || null;
  });

  // PDP modal state
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [linkedAlambId, setLinkedAlambId] = useState<string>('');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialFocusedProductId) {
      const found = catalog.find((p) => p.id === initialFocusedProductId);
      if (found) {
        setSubTab('catalogo');
        openProductModal(found);
      }
      onClearFocusedProduct?.();
    }
  }, [initialFocusedProductId, catalog]);

  const openProductModal = (product: CatalogProduct) => {
    setActiveProduct(product);
    setSelectedVariant(product.variants[0] || '');
    setQuantity(1);
    const matchingAlamb = alambamentoItems.find(
      (item) => item.linkedProductId === product.id && item.status === 'por_comprar'
    );
    setLinkedAlambId(matchingAlamb ? matchingAlamb.id : '');
  };

  const handleQuickAdd = (product: CatalogProduct, e: React.MouseEvent) => {
    e.stopPropagation();
    const matchingAlamb = alambamentoItems.find(
      (item) => item.linkedProductId === product.id && item.status === 'por_comprar'
    );
    onAddToCart(product, product.variants[0] || 'Padrão', 1, matchingAlamb?.id);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1500);
  };

  const handleModalAdd = () => {
    if (!activeProduct) return;
    onAddToCart(
      activeProduct,
      selectedVariant || activeProduct.variants[0] || 'Padrão',
      quantity,
      linkedAlambId || undefined
    );
    setActiveProduct(null);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = catalog.filter((p) => {
      if (selectedCategory !== 'Todos' && p.category !== selectedCategory) return false;
      if (selectedPhase !== 'todas' && p.phase !== selectedPhase) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.vendor.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'preco_asc') {
      return [...list].sort((a, b) => a.priceKz - b.priceKz);
    }
    if (sortBy === 'preco_desc') {
      return [...list].sort((a, b) => b.priceKz - a.priceKz);
    }
    return list;
  }, [catalog, selectedCategory, selectedPhase, searchQuery, sortBy]);

  const activeCoupons = (promotions?.discounts || []).filter((d) => d.active);

  return (
    <div className="space-y-6">
      {/* Compact Commercial Storefront Header */}
      <div className="rounded-2xl overflow-hidden bg-[#260A14] text-white border border-[#EAE1D5]">
        <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E8C574] mb-1">
              <QuindaBasketIcon size={16} className="text-[#E8C574]" />
              <span>Boutique Oficial BatePorta · Entregas nas 18 Províncias</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Boutique de Alambamento e Casamento
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-white/80 leading-relaxed">
              Adquira conjuntos de dote, panos Samakaka, bebidas tradicionais, joias e serviços cerimoniais em Kwanzas de lojas verificadas e vendedores parceiros.
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-white/10 border border-white/15 rounded-full self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('catalogo')}
              className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'catalogo'
                  ? 'bg-[#E8C574] text-[#260A14]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              Catálogo ({catalog.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('encomendas')}
              className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'encomendas'
                  ? 'bg-[#E8C574] text-[#260A14]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              Encomendas ({orders.length})
            </button>
          </div>
        </div>

        {/* Active Discount Codes Strip */}
        {activeCoupons.length > 0 && (
          <div className="px-5 sm:px-6 py-2.5 bg-white/8 border-t border-white/12 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-[#E8C574]">Cupões Ativos no Cesto:</span>
            {activeCoupons.slice(0, 3).map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/12 text-white font-mono text-[11px]"
              >
                <strong className="text-[#E8C574]">{c.code}</strong>
                <span>(-{c.discountPercent}%)</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {subTab === 'catalogo' ? (
        <>
          {/* Filter & Search Bar */}
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-[#5C5B57] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Procurar panos, fato do pai, alianças, catering..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg text-[#141413] placeholder:text-[#5C5B57]/70 focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filtrar por cerimónia"
                  value={selectedPhase}
                  onChange={(e) => setSelectedPhase(e.target.value as 'todas' | CeremonyPhase)}
                  className="px-3.5 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg text-[#141413] focus:outline-none focus:border-[#7C1D2E]"
                >
                  <option value="todas">Todas as Cerimónias</option>
                  <option value="apresentacao">Apresentação</option>
                  <option value="pedido">Pedido & Carta</option>
                  <option value="alambamento">Alambamento</option>
                  <option value="casamento">Casamento</option>
                </select>

                <select
                  aria-label="Ordenar produtos"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'relevancia' | 'preco_asc' | 'preco_desc')
                  }
                  className="px-3.5 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg text-[#141413] focus:outline-none focus:border-[#7C1D2E]"
                >
                  <option value="relevancia">Ordenar: Destaque</option>
                  <option value="preco_asc">Preço: Menor para Maior</option>
                  <option value="preco_desc">Preço: Maior para Menor</option>
                </select>
              </div>
            </div>

            {/* Category Segmented Controls */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#260A14] text-[#E8C574]'
                        : 'bg-white border border-[#EAE1D5] text-[#66555A] hover:text-[#260A14] hover:border-[#C8942E]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E5E3DD] rounded-xl p-12 text-center">
              <p className="font-serif text-xl text-[#141413]">
                Nenhum produto ou serviço encontrado
              </p>
              <p className="mt-2 text-sm text-[#5C5B57]">
                Ajuste a pesquisa ou limpe os filtros para explorar todo o catálogo angolano.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Todos');
                  setSelectedPhase('todas');
                  setSearchQuery('');
                }}
                className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg transition-colors cursor-pointer"
              >
                Limpar Filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {filteredProducts.map((product) => {
                const added = justAddedId === product.id;
                return (
                  <article
                    key={product.id}
                    onClick={() => openProductModal(product)}
                    className="group bg-white border border-[#EAE1D5] hover:border-[#C8942E] rounded-xl overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-16px_rgba(38,10,20,0.2)]"
                  >
                    <div className="h-36 sm:h-40 w-full bg-[#F6F0E6] overflow-hidden">
                      <SafeImage
                        src={product.image}
                        alt={product.name}
                        title={product.name}
                        subtitle={product.category}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#66555A] truncate">
                        <span className="text-[#9F1239] font-medium truncate">{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{PHASE_META[product.phase].shortLabel}</span>
                      </div>

                      <h2 className="mt-1 font-sans text-sm font-semibold text-[#1F1216] leading-snug line-clamp-2 group-hover:text-[#9F1239] transition-colors">
                        {product.name}
                      </h2>

                      <p className="mt-0.5 text-[11px] text-[#66555A] truncate">
                        {product.vendor} · {product.province}
                      </p>

                      <div className="mt-auto pt-3 flex items-end justify-between gap-2 border-t border-[#EAE1D5]/80">
                        <div>
                          {product.discountPercent && product.discountPercent > 0 ? (
                            <>
                              <div className="flex items-baseline gap-1.5">
                                <p className="font-mono text-sm font-semibold text-[#9F1239] tabular-nums">
                                  {formatKz(
                                    Math.max(
                                      1000,
                                      Math.round(product.priceKz * (1 - product.discountPercent / 100))
                                    )
                                  )}
                                </p>
                                <span className="text-[10px] font-mono font-semibold text-[#166534]">
                                  -{product.discountPercent}%
                                </span>
                              </div>
                              <p className="font-mono text-[10px] text-[#66555A] line-through tabular-nums">
                                {formatKz(product.priceKz)}
                              </p>
                            </>
                          ) : (
                            <p className="font-mono text-sm font-semibold text-[#260A14] tabular-nums">
                              {formatKz(product.priceKz)}
                            </p>
                          )}
                          <p className="text-[10px] text-[#66555A]">{product.unit}</p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleQuickAdd(product, e)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            added
                              ? 'bg-[#166534] text-white'
                              : 'bg-[#9F1239] text-white hover:bg-[#881337]'
                          }`}
                        >
                          {added ? (
                            <>
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>Adicionado</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3 h-3" aria-hidden="true" />
                              <span>Adicionar</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Encomendas History Tab */
        <div className="space-y-6">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E5E3DD] rounded-xl p-12 text-center">
              <p className="font-serif text-xl text-[#141413]">
                Ainda não realizou encomendas
              </p>
              <p className="mt-2 text-sm text-[#5C5B57]">
                Adicione itens de Alambamento ou serviços de casamento ao cesto para registar a sua primeira encomenda.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('catalogo')}
                className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg transition-colors cursor-pointer"
              >
                Explorar Catálogo
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E3DD]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5B57] font-mono">
                        <span className="font-semibold text-[#141413]">Encomenda #{order.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDatePt(order.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{PAYMENT_METHOD_LABEL[order.paymentMethod]}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Pagamento: {order.paymentStatus === 'pago'
                            ? 'Confirmado'
                            : order.paymentStatus === 'falhado'
                              ? 'Falhado'
                              : order.paymentStatus === 'em_processamento'
                                ? 'Em validação'
                                : 'Pendente'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#5C5B57]">
                        Entrega em {order.deliveryAddress}, {order.deliveryProvince} — {order.customerName} ({order.customerPhone})
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <select
                        aria-label={`Estado da encomenda ${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          onUpdateOrderStatus(order.id, e.target.value as Order['status'])
                        }
                        className="px-3 py-1.5 text-xs font-medium bg-[#F9F9F8] border border-[#E5E3DD] rounded-lg text-[#141413] focus:outline-none focus:border-[#7C1D2E]"
                      >
                        {Object.entries(ORDER_STATUS_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>
                            Estado: {label}
                          </option>
                        ))}
                      </select>

                      <span className="font-mono text-base font-semibold text-[#141413] tabular-nums">
                        {formatKz(order.totalKz)}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-[#E5E3DD]/60">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${order.id}-${item.productId}-${idx}`}
                        className="py-2.5 flex items-center justify-between gap-4 text-sm"
                      >
                        <div>
                          <p className="font-medium text-[#141413]">{item.name}</p>
                          <p className="text-xs text-[#5C5B57]">
                            Opção: {item.variant} · Qtd: {item.quantity}
                          </p>
                        </div>
                        <p className="font-mono text-sm text-[#141413] tabular-nums shrink-0">
                          {formatKz(item.unitPriceKz * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#E5E3DD]/70 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5B57]">
                    <span>
                      {order.paymentReference
                        ? `Referência: ${order.paymentReference}`
                        : 'Sincronizado automaticamente no Orçamento'}
                    </span>
                    <span className="font-mono tabular-nums">
                      Subtotal {formatKz(order.subtotalKz)} + Entrega{' '}
                      {order.deliveryFeeKz === 0 ? 'Grátis' : formatKz(order.deliveryFeeKz)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Product Detail Modal (Contiguous Purchase Module) */}
      {activeProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#141413]/50 backdrop-blur-[2px]"
          onClick={() => setActiveProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl border border-[#E5E3DD] max-w-4xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2"
          >
            {/* Left Gallery */}
            <div className="bg-[#F2F1EE] min-h-[280px] md:min-h-full relative">
              <SafeImage
                src={activeProduct.image}
                alt={activeProduct.name}
                title={activeProduct.name}
                subtitle={activeProduct.category}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Right Contiguous Purchase Module */}
            <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5B57]">
                    <span>{activeProduct.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{PHASE_META[activeProduct.phase].label}</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Fechar detalhes"
                    onClick={() => setActiveProduct(null)}
                    className="p-1.5 rounded-lg text-[#5C5B57] hover:text-[#141413] hover:bg-[#F2F1EE] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <h2 id="pdp-title" className="mt-2 font-serif text-2xl font-semibold text-[#141413]">
                  {activeProduct.name}
                </h2>
                <p className="mt-1 text-xs text-[#5C5B57]">
                  Fornecedor: {activeProduct.vendor} · {activeProduct.province} · {activeProduct.deliveryEstimate}
                </p>

                <div className="mt-4 pb-4 border-b border-[#E5E3DD] flex flex-wrap items-baseline gap-3">
                  {activeProduct.discountPercent && activeProduct.discountPercent > 0 ? (
                    <>
                      <span className="font-mono text-2xl font-semibold text-[#9F1239] tabular-nums">
                        {formatKz(
                          Math.max(
                            1000,
                            Math.round(
                              activeProduct.priceKz * (1 - activeProduct.discountPercent / 100)
                            )
                          )
                        )}
                      </span>
                      <span className="font-mono text-sm text-[#5C5B57] line-through tabular-nums">
                        {formatKz(activeProduct.priceKz)}
                      </span>
                      <span className="text-xs font-mono font-semibold text-[#166534]">
                        -{activeProduct.discountPercent}% desconto
                      </span>
                    </>
                  ) : (
                    <span className="font-mono text-2xl font-semibold text-[#141413] tabular-nums">
                      {formatKz(activeProduct.priceKz)}
                    </span>
                  )}
                  <span className="text-xs text-[#5C5B57]">/ {activeProduct.unit}</span>
                </div>

                <p className="mt-4 text-sm text-[#5C5B57] leading-relaxed">
                  {activeProduct.description}
                </p>

                <ul className="mt-4 space-y-1.5 text-xs text-[#141413]">
                  {activeProduct.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <span className="text-[#7C1D2E] mt-0.5">—</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                {/* Variant Selector */}
                <div className="mt-5">
                  <label className="block text-xs font-medium text-[#141413] mb-2">
                    Opção / Pacote
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {activeProduct.variants.map((variant) => (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          selectedVariant === variant
                            ? 'border-[#7C1D2E] bg-[#7C1D2E]/5 text-[#7C1D2E]'
                            : 'border-[#E5E3DD] text-[#5C5B57] hover:border-[#141413]/30'
                        }`}
                      >
                        {variant}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional link to Alambamento Item */}
                <div className="mt-4">
                  <label
                    htmlFor="link-alamb-select"
                    className="block text-xs font-medium text-[#141413] mb-1.5"
                  >
                    Vincular à Lista do Alambamento (opcional)
                  </label>
                  <select
                    id="link-alamb-select"
                    value={linkedAlambId}
                    onChange={(e) => setLinkedAlambId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#F9F9F8] border border-[#E5E3DD] rounded-lg text-[#141413] focus:outline-none focus:border-[#7C1D2E]"
                  >
                    <option value="">Não vincular a item específico</option>
                    {alambamentoItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.status === 'por_comprar' ? 'Por Comprar' : 'Já Registado'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quantity & CTA */}
              <div className="pt-4 border-t border-[#E5E3DD] flex items-center gap-3">
                <div className="inline-flex items-center border border-[#E5E3DD] rounded-lg">
                  <button
                    type="button"
                    aria-label="Diminuir quantidade"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-[#5C5B57] hover:text-[#141413] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-3 font-mono text-sm font-medium tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar quantidade"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="p-2.5 text-[#5C5B57] hover:text-[#141413] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleModalAdd}
                  className="flex-1 py-2.5 px-4 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Adicionar · {formatKz(activeProduct.priceKz * quantity)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
