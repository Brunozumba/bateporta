import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Handshake,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Store,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  AuthUser,
  CatalogProduct,
  CeremonyPhase,
  ProductCategory,
  VendorHubData,
} from '../types';
import {
  createVendorIntermediary,
  createVendorProduct,
  deleteVendorIntermediary,
  deleteVendorProduct,
  fetchVendorHub,
  updateVendorProduct,
} from '../services/api';
import { ANGOLA_PROVINCES, CEREMONY_ORDER, formatKz, PHASE_META } from '../utils/format';

interface VendorHubViewProps {
  user: AuthUser;
  userToken: string;
  onCatalogChanged: (catalog: CatalogProduct[]) => void;
  onNavigateToStore: () => void;
  onNotify: (msg: string) => void;
}

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Kits de Alambamento',
  'Panos & Samakaka',
  'Bebidas & Tradição',
  'Vestuário & Joias',
  'Serviços & Espaços',
];

const CURATED_IMAGES = [
  { label: 'Sem imagem (Cartão Editorial)', value: '' },
  { label: 'Kit Panos Samakaka', value: '/src/assets/images/product_samakaka_kit_1797244818371.jpg' },
  { label: 'Baú & Enxoval Alambamento', value: '/src/assets/images/product_alambamento_enxoval_1797244815830.jpg' },
  { label: 'Alianças Ouro 18k', value: '/src/assets/images/product_gold_rings_1797244816439.jpg' },
  { label: 'Trajes de Cerimónia & Noivos', value: '/src/assets/images/product_bridal_attire_1797244819132.jpg' },
  { label: 'Catering & Decoração Salão', value: '/src/assets/images/product_catering_decor_1797244818628.jpg' },
];

export const VendorHubView: React.FC<VendorHubViewProps> = ({
  user,
  userToken,
  onCatalogChanged,
  onNavigateToStore,
  onNotify,
}) => {
  const [hub, setHub] = useState<VendorHubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'produtos' | 'intermediarios' | 'encomendas'>('produtos');

  // New Product form
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>(
    (user.storeCategory as ProductCategory) || 'Kits de Alambamento'
  );
  const [prodPhase, setProdPhase] = useState<CeremonyPhase>('alambamento');
  const [prodProvince, setProdProvince] = useState('Luanda');
  const [prodPrice, setProdPrice] = useState(120000);
  const [prodDiscount, setProdDiscount] = useState(0);
  const [prodUnit, setProdUnit] = useState('Conjunto');
  const [prodImage, setProdImage] = useState(CURATED_IMAGES[1].value);
  const [prodDesc, setProdDesc] = useState('');

  // Add intermediary to my store
  const [intName, setIntName] = useState('');
  const [intEmail, setIntEmail] = useState('');
  const [intCommission, setIntCommission] = useState(10);
  const [intNotes, setIntNotes] = useState('');

  // Become intermediary for another store
  const [targetStoreId, setTargetStoreId] = useState('');
  const [repCommission, setRepCommission] = useState(8);
  const [repNotes, setRepNotes] = useState('');

  const loadHub = async () => {
    setLoading(true);
    try {
      const data = await fetchVendorHub(userToken);
      setHub(data);
      if (!targetStoreId && data.partnerStores.length > 0) {
        setTargetStoreId(data.partnerStores[0].vendorId);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao carregar painel do vendedor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHub();
  }, [userToken]);

  const handlePublishProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;
    try {
      const res = await createVendorProduct(userToken, {
        name: prodName.trim(),
        category: prodCategory,
        phase: prodPhase,
        province: prodProvince,
        priceKz: Number(prodPrice) || 50000,
        discountPercent: Number(prodDiscount) || 0,
        unit: prodUnit.trim() || 'Unidade',
        image: prodImage || undefined,
        description: prodDesc.trim() || undefined,
      });
      onCatalogChanged(res.catalog);
      setProdName('');
      setProdDesc('');
      setProdDiscount(0);
      onNotify('Artigo publicado na Loja BatePorta com sucesso.');
      loadHub();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao publicar produto.');
    }
  };

  const handleToggleStock = async (prod: CatalogProduct) => {
    try {
      const res = await updateVendorProduct(userToken, prod.id, { inStock: !prod.inStock });
      onCatalogChanged(res.catalog);
      loadHub();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar disponibilidade.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      const res = await deleteVendorProduct(userToken, id);
      onCatalogChanged(res.catalog);
      onNotify('Artigo removido da loja.');
      loadHub();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao remover artigo.');
    }
  };

  const handleAddIntermediaryToMyStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intName.trim() || !intEmail.trim()) return;
    try {
      await createVendorIntermediary(userToken, {
        mode: 'add_to_my_store',
        intermediaryName: intName.trim(),
        intermediaryEmail: intEmail.trim(),
        commissionPercent: Number(intCommission) || 10,
        notes: intNotes.trim() || undefined,
      });
      setIntName('');
      setIntEmail('');
      setIntNotes('');
      onNotify('Intermediário adicionado à sua loja.');
      loadHub();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao registar intermediário.');
    }
  };

  const handleBecomeIntermediary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetStoreId) return;
    try {
      await createVendorIntermediary(userToken, {
        mode: 'become_intermediary',
        targetVendorId: targetStoreId,
        commissionPercent: Number(repCommission) || 8,
        notes: repNotes.trim() || undefined,
      });
      setRepNotes('');
      onNotify('Registo como intermediário da loja parceira efetuado com sucesso.');
      loadHub();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao registar intermediação.');
    }
  };

  const handleRemoveIntermediary = async (id: string) => {
    try {
      await deleteVendorIntermediary(userToken, id);
      onNotify('Vínculo de intermediação removido.');
      loadHub();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao remover vínculo.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Vendor Header Card */}
      <section className="rounded-2xl overflow-hidden bg-[#260A14] text-white border border-[#EAE1D5]">
        <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E8C574]">
              <Store className="w-4 h-4" aria-hidden="true" />
              <span>Portal do Vendedor &amp; Rede de Intermediários</span>
            </div>
            <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-white">
              {user.storeName || `Loja ${user.name}`}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-white/80 max-w-2xl">
              Publique bens e serviços na Boutique BatePorta, gira intermediários da sua loja, atue
              como intermediário de outras lojas parceiras e efetue compras na loja quando desejar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onNavigateToStore}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] rounded-full cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Comprar noutras Lojas</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={loadHub}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-white/12 hover:bg-white/20 rounded-full cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Atualizar</span>
            </button>
          </div>
        </div>
      </section>

      {/* Sub-navigation */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F6F0E6] border border-[#EAE1D5] rounded-full">
        <button
          type="button"
          onClick={() => setSubTab('produtos')}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
            subTab === 'produtos'
              ? 'bg-[#260A14] text-[#E8C574]'
              : 'text-[#66555A] hover:text-[#260A14]'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Meus Bens &amp; Serviços ({hub?.myProducts.length || 0})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('intermediarios')}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
            subTab === 'intermediarios'
              ? 'bg-[#260A14] text-[#E8C574]'
              : 'text-[#66555A] hover:text-[#260A14]'
          }`}
        >
          <Handshake className="w-3.5 h-3.5" />
          <span>
            Intermediários ({(hub?.myStoreIntermediaries.length || 0) + (hub?.storesIRepresent.length || 0)})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('encomendas')}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
            subTab === 'encomendas'
              ? 'bg-[#260A14] text-[#E8C574]'
              : 'text-[#66555A] hover:text-[#260A14]'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Encomendas Recebidas ({hub?.incomingOrders.length || 0})</span>
        </button>
      </div>

      {loading && !hub ? (
        <div className="bg-white border border-[#EAE1D5] rounded-xl p-10 text-center text-sm text-[#66555A]">
          A carregar dados da sua loja...
        </div>
      ) : hub ? (
        <>
          {/* TAB 1: MY PRODUCTS */}
          {subTab === 'produtos' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Publish Form */}
              <form
                onSubmit={handlePublishProduct}
                className="lg:col-span-5 bg-white border border-[#EAE1D5] rounded-2xl p-5 space-y-3.5"
              >
                <div className="pb-2.5 border-b border-[#EAE1D5]">
                  <h2 className="font-serif text-lg font-semibold text-[#260A14]">
                    Publicar Bem ou Serviço na Loja
                  </h2>
                  <p className="text-xs text-[#66555A]">
                    Fica imediatamente visível para todos os casais e vendedores no BatePorta.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#260A14] mb-1">
                    Nome do Artigo / Serviço
                  </label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Ex: Decoração Samakaka de Gala ou Conjunto de Panos"
                    className="w-full px-3 py-2 text-sm border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">Categoria</label>
                    <select
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value as ProductCategory)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg"
                    >
                      {PRODUCT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">Cerimónia</label>
                    <select
                      value={prodPhase}
                      onChange={(e) => setProdPhase(e.target.value as CeremonyPhase)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg"
                    >
                      {CEREMONY_ORDER.map((p) => (
                        <option key={p} value={p}>
                          {PHASE_META[p].shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">Preço (Kz)</label>
                    <input
                      type="number"
                      min={1000}
                      step={5000}
                      required
                      value={prodPrice}
                      onChange={(e) => setProdPrice(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs font-mono border border-[#EAE1D5] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">Desconto (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={75}
                      value={prodDiscount}
                      onChange={(e) => setProdDiscount(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs font-mono border border-[#EAE1D5] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">Unidade</label>
                    <input
                      type="text"
                      value={prodUnit}
                      onChange={(e) => setProdUnit(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-[#EAE1D5] rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">Província</label>
                    <select
                      value={prodProvince}
                      onChange={(e) => setProdProvince(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg"
                    >
                      {ANGOLA_PROVINCES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">Fotografia</label>
                    <select
                      value={prodImage}
                      onChange={(e) => setProdImage(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg"
                    >
                      {CURATED_IMAGES.map((img) => (
                        <option key={img.label} value={img.value}>
                          {img.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#260A14] mb-1">Descrição</label>
                  <textarea
                    rows={2}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Detalhes de entrega, medidas ou condições de serviço..."
                    className="w-full px-3 py-2 text-xs border border-[#EAE1D5] rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publicar na Boutique BatePorta</span>
                </button>
              </form>

              {/* My Published Catalog */}
              <div className="lg:col-span-7 bg-white border border-[#EAE1D5] rounded-2xl p-5 space-y-4">
                <h2 className="font-serif text-lg font-semibold text-[#260A14]">
                  Artigos Publicados pela Minha Loja ({hub.myProducts.length})
                </h2>

                {hub.myProducts.length === 0 ? (
                  <p className="text-xs text-[#66555A] py-8 text-center border border-dashed border-[#EAE1D5] rounded-xl">
                    Ainda não publicou bens ou serviços. Utilize o formulário ao lado para listar o
                    seu primeiro artigo na Boutique.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EAE1D5]">
                    {hub.myProducts.map((prod) => (
                      <div
                        key={prod.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#260A14]">{prod.name}</p>
                          <p className="text-xs text-[#66555A]">
                            {prod.category} · {PHASE_META[prod.phase].shortLabel} · {prod.province}
                            {prod.discountPercent ? ` · -${prod.discountPercent}%` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs font-semibold text-[#260A14] tabular-nums">
                            {formatKz(prod.priceKz)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleStock(prod)}
                            className={`text-xs font-semibold cursor-pointer ${
                              prod.inStock ? 'text-[#166534]' : 'text-[#B45309]'
                            }`}
                          >
                            {prod.inStock ? 'Em Stock' : 'Pausado'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Remover ${prod.name}`}
                            onClick={() => handleDeleteProduct(prod.id)}
                            className="p-1.5 text-[#66555A] hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: INTERMEDIARIES (ADD TO MY STORE + REPRESENT OTHER STORES) */}
          {subTab === 'intermediarios' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Column 1: Add Intermediaries to My Store */}
              <div className="bg-white border border-[#EAE1D5] rounded-2xl p-5 space-y-4">
                <div className="pb-2.5 border-b border-[#EAE1D5]">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F1239]">
                    <UserPlus className="w-4 h-4" />
                    <span>Minha Rede de Vendas</span>
                  </div>
                  <h2 className="mt-1 font-serif text-lg font-semibold text-[#260A14]">
                    Adicionar Intermediário à Minha Loja
                  </h2>
                  <p className="text-xs text-[#66555A]">
                    Autorize parceiros ou corretores comerciais a vender os seus artigos mediante
                    comissão acordada.
                  </p>
                </div>

                <form onSubmit={handleAddIntermediaryToMyStore} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={intName}
                      onChange={(e) => setIntName(e.target.value)}
                      placeholder="Nome do intermediário"
                      className="px-3 py-2 text-xs border border-[#EAE1D5] rounded-lg"
                    />
                    <input
                      type="email"
                      required
                      value={intEmail}
                      onChange={(e) => setIntEmail(e.target.value)}
                      placeholder="E-mail do intermediário"
                      className="px-3 py-2 text-xs border border-[#EAE1D5] rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={intCommission}
                      onChange={(e) => setIntCommission(Number(e.target.value))}
                      aria-label="Comissão em percentagem"
                      className="px-3 py-2 text-xs font-mono border border-[#EAE1D5] rounded-lg"
                    />
                    <input
                      type="text"
                      value={intNotes}
                      onChange={(e) => setIntNotes(e.target.value)}
                      placeholder="Nota (ex: Luanda Sul / Benguela)"
                      className="col-span-2 px-3 py-2 text-xs border border-[#EAE1D5] rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 px-4 text-xs font-semibold text-white bg-[#260A14] hover:bg-[#9F1239] rounded-full cursor-pointer"
                  >
                    Adicionar Intermediário ({intCommission}% comissão)
                  </button>
                </form>

                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold text-[#260A14]">
                    Intermediários da Minha Loja ({hub.myStoreIntermediaries.length})
                  </p>
                  {hub.myStoreIntermediaries.length === 0 ? (
                    <p className="text-xs text-[#66555A]">Nenhum intermediário adicionado ainda.</p>
                  ) : (
                    <div className="divide-y divide-[#EAE1D5]">
                      {hub.myStoreIntermediaries.map((rel) => (
                        <div key={rel.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#260A14]">
                              {rel.intermediaryName} ·{' '}
                              <span className="font-mono text-[#9F1239]">{rel.commissionPercent}%</span>
                            </p>
                            <p className="text-[11px] text-[#66555A] truncate">
                              {rel.intermediaryEmail}
                              {rel.notes ? ` · ${rel.notes}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveIntermediary(rel.id)}
                            className="p-1.5 text-[#66555A] hover:text-[#B91C1C] cursor-pointer"
                            aria-label="Remover intermediário"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Column 2: Become Intermediary for Other Partner Stores */}
              <div className="bg-white border border-[#EAE1D5] rounded-2xl p-5 space-y-4">
                <div className="pb-2.5 border-b border-[#EAE1D5]">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8942E]">
                    <Handshake className="w-4 h-4" />
                    <span>Representação Comercial</span>
                  </div>
                  <h2 className="mt-1 font-serif text-lg font-semibold text-[#260A14]">
                    Ser Intermediário de Outras Lojas
                  </h2>
                  <p className="text-xs text-[#66555A]">
                    Associe-se a outras lojas e fornecedores do BatePorta para intermediar vendas e
                    alargar a sua oferta aos casais.
                  </p>
                </div>

                <form onSubmit={handleBecomeIntermediary} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">
                      Selecionar Loja Parceira
                    </label>
                    <select
                      value={targetStoreId}
                      onChange={(e) => setTargetStoreId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg"
                    >
                      {hub.partnerStores.map((st) => (
                        <option key={st.vendorId} value={st.vendorId}>
                          {st.storeName} — {st.province} ({st.productsCount} artigos)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={repCommission}
                      onChange={(e) => setRepCommission(Number(e.target.value))}
                      aria-label="Comissão pretendida"
                      className="px-3 py-2 text-xs font-mono border border-[#EAE1D5] rounded-lg"
                    />
                    <input
                      type="text"
                      value={repNotes}
                      onChange={(e) => setRepNotes(e.target.value)}
                      placeholder="Proposta de representação (ex: Clientes em Benguela)"
                      className="col-span-2 px-3 py-2 text-xs border border-[#EAE1D5] rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!targetStoreId}
                    className="w-full py-2 px-4 text-xs font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] disabled:opacity-50 rounded-full cursor-pointer"
                  >
                    Registar-me como Intermediário ({repCommission}% comissão)
                  </button>
                </form>

                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold text-[#260A14]">
                    Lojas que Represento ({hub.storesIRepresent.length})
                  </p>
                  {hub.storesIRepresent.length === 0 ? (
                    <p className="text-xs text-[#66555A]">
                      Ainda não representa outras lojas parceiras.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EAE1D5]">
                      {hub.storesIRepresent.map((rel) => (
                        <div key={rel.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#260A14]">
                              {rel.hostStoreName} ·{' '}
                              <span className="font-mono text-[#166534]">{rel.commissionPercent}%</span>
                            </p>
                            <p className="text-[11px] text-[#66555A] truncate">
                              Ativo desde {rel.createdAt}
                              {rel.notes ? ` · ${rel.notes}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveIntermediary(rel.id)}
                            className="p-1.5 text-[#66555A] hover:text-[#B91C1C] cursor-pointer"
                            aria-label="Cancelar representação"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INCOMING ORDERS */}
          {subTab === 'encomendas' && (
            <div className="bg-white border border-[#EAE1D5] rounded-2xl p-5 space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[#260A14]">
                Encomendas com Artigos da Sua Loja ({hub.incomingOrders.length})
              </h2>
              {hub.incomingOrders.length === 0 ? (
                <p className="text-xs text-[#66555A] py-8 text-center">
                  Ainda não recebeu encomendas de clientes para os seus artigos publicados.
                </p>
              ) : (
                <div className="divide-y divide-[#EAE1D5]">
                  {hub.incomingOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs font-mono font-semibold text-[#260A14]">
                          #{ord.id} · {ord.createdAt} · {ord.customerName} ({ord.customerPhone})
                        </p>
                        <p className="text-xs text-[#66555A]">
                          {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(' · ')}
                        </p>
                        <p className="mt-1 text-[11px] text-[#66555A]">
                          Pagamento: {ord.paymentStatus === 'pago'
                            ? 'Confirmado'
                            : ord.paymentStatus === 'falhado'
                              ? 'Falhado'
                              : ord.paymentStatus === 'em_processamento'
                                ? 'Em validação'
                                : 'Pendente'}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#166534] tabular-nums">
                        {formatKz(ord.totalKz)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
};
