import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import {
  CatalogProduct,
  CeremonyPhase,
  NavSection,
  PromotionsConfig,
  ServicePackage,
} from '../types';
import { HERO_IMAGE_PATH } from '../data/catalog';
import { formatKz, PHASE_META } from '../utils/format';
import { SafeImage } from './SafeImage';
import { PatePortasLogo } from './PatePortasLogo';
import {
  AfricanMotifDivider,
  ImbondeiroIcon,
  NgomaDrumIcon,
  PensadorIcon,
  ProtocolScrollIcon,
  QuindaBasketIcon,
  SamakakaDiamondIcon,
} from './AfricanMotifs';

interface LandingViewProps {
  catalog: CatalogProduct[];
  packages: ServicePackage[];
  promotions?: PromotionsConfig;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onNavigate: (section: NavSection) => void;
  onSelectProduct: (productId: string) => void;
}

interface StageShowcase {
  phase: CeremonyPhase;
  index: string;
  label: string;
  headline: string;
  description: string;
  image: string;
  caption: string;
  deliverables: string[];
  ctaLabel: string;
  ctaAction: 'register' | 'papelaria' | 'loja' | 'pacotes';
}

const CEREMONY_STAGES: StageShowcase[] = [
  {
    phase: 'apresentacao',
    index: '01',
    label: 'Apresentação',
    headline: 'O encontro inaugural entre as famílias, conduzido com elevado respeito.',
    description:
      'Redija a Carta de Apresentação dirigida aos pais e mais-velhos e ative a Lista de Apresentação sempre que o costume familiar assim o determinar.',
    image: '/src/assets/images/product_samakaka_kit_1797244818371.jpg',
    caption: 'Protocolo de abertura · Panos Samakaka e cortesia familiar',
    deliverables: [
      'Carta de Apresentação formal pronta a editar e imprimir',
      'Lista de Apresentação opcional com controlo de aquisições',
      'Registo oficial dos porta-vozes, data e residência do encontro',
    ],
    ctaLabel: 'Preparar Apresentação',
    ctaAction: 'papelaria',
  },
  {
    phase: 'pedido',
    index: '02',
    label: 'Pedido & Carta',
    headline: 'A solenidade da Carta de Pedido acompanhada de alianças e convites formais.',
    description:
      'Emita a Carta de Pedido & Alambamento em documentação protocolar, crie convites familiares e organize a receção oficial da lista do dote.',
    image: '/src/assets/images/product_gold_rings_1797244816439.jpg',
    caption: 'Anel de Pedido & Alianças Ouro 18k · Documentação Oficial',
    deliverables: [
      'Carta de Pedido & Alambamento nos 4 modelos com desenhos e letras',
      'Convites oficiais de Pedido prontos a imprimir ou descarregar',
      'Joias de pedido e conjuntos protocolares com entrega nacional',
    ],
    ctaLabel: 'Conhecer Documentação',
    ctaAction: 'papelaria',
  },
  {
    phase: 'alambamento',
    index: '03',
    label: 'Alambamento',
    headline: 'Cada bem da lista do dote organizado, adquirido e conferido em Kwanzas.',
    description:
      'Transforme a carta da família da noiva num plano estruturado: adquira kits, panos, fato do pai e bebidas tradicionais na loja ou confie o dote à nossa equipa.',
    image: '/src/assets/images/product_alambamento_enxoval_1797244815830.jpg',
    caption: 'Baú Real de Alambamento · Enxoval, panos e tradição angolana',
    deliverables: [
      'Lista do Alambamento sincronizada diretamente com a Boutique',
      'Planos personalizados com aquisição e entrega integral do dote',
      'Controlo orçamental por cerimónia com recibos em Kwanzas',
    ],
    ctaLabel: 'Solicitar Pacote de Dote',
    ctaAction: 'pacotes',
  },
  {
    phase: 'casamento',
    index: '04',
    label: 'Casamento',
    headline: 'Do registo civil e religioso à receção festiva com cada mesa coordenada.',
    description:
      'Gira convidados por núcleo familiar, emita convites e cartões de agradecimento, reserve decoração, banquete e orquestra ou contrate a produção completa.',
    image: '/src/assets/images/product_bridal_attire_1797244819132.jpg',
    caption: 'Atelier de Noivos, Salão & Copo-d’Água · Produção Integral',
    deliverables: [
      'Convites de Casamento e Cartões de Agradecimento oficiais',
      'Mapa de convidados, confirmações RSVP e precedência de mesas',
      'Realização integral de Alambamento e Casamento pela PatePortas',
    ],
    ctaLabel: 'Consultar Pacotes Completos',
    ctaAction: 'pacotes',
  },
];

const ANGOLAN_STORIES = [
  {
    quote:
      'Recebemos a carta com 24 itens do Alambamento e precisávamos de rigor absoluto. No PatePortas organizámos cada bem, adquirimos os panos e o baú em Kwanzas e a equipa assegurou a entrega pontual.',
    couple: 'Nádia & Mateus Domingos',
    ceremony: 'Alambamento & Casamento',
    location: 'Talatona, Luanda',
  },
  {
    quote:
      'A tradição da nossa família requeria Lista de Apresentação prévia ao Pedido. Emitimos a Carta de Apresentação, organizámos as lembranças e imprimimos todos os convites com elevada distinção.',
    couple: 'Célia & Hélder Tchivela',
    ceremony: 'Apresentação & Pedido Formal',
    location: 'Lobito, Benguela',
  },
  {
    quote:
      'Residindo fora de Luanda, procurávamos uma instituição de confiança para a cerimónia no Lubango. O plano personalizado de dote apresentou orçamento transparente em Kwanzas e execução irrepreensível.',
    couple: 'Mário & Domingas Kiala',
    ceremony: 'Plano Personalizado PatePortas',
    location: 'Lubango, Huíla',
  },
];

const FALLBACK_SLIDES = [
  {
    id: 'default-1',
    badge: 'PatePortas Angola · Matrimónio Tradicional & Cerimónias',
    headline: 'Celebre a união das famílias com distinção,',
    highlightText: 'do Pedido ao Casamento.',
    subtitle:
      'Plataforma angolana de excelência para planear Apresentação, Pedido, Alambamento e Casamento: documentação oficial, assistente de eventos, boutique de dote e produção integral.',
    ctaLabel: 'Iniciar Registo Familiar',
    ctaSection: 'painel' as NavSection,
    image: HERO_IMAGE_PATH,
    active: true,
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  catalog,
  packages,
  promotions,
  onOpenAuth,
  onNavigate,
  onSelectProduct,
}) => {
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  const slides =
    promotions?.slides && promotions.slides.filter((s) => s.active).length > 0
      ? promotions.slides.filter((s) => s.active)
      : FALLBACK_SLIDES;

  const activeCampaigns = (promotions?.campaigns || []).filter((c) => c.active);
  const currentSlide = slides[slideIdx % slides.length] || slides[0];

  useEffect(() => {
    if (slides.length <= 1 || carouselPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, carouselPaused]);

  const currentStage = CEREMONY_STAGES[activeStageIdx];
  const featuredProducts = catalog.filter((p) => Boolean(p.image)).slice(0, 4);
  const featuredPackages = packages.slice(0, 3);

  const handleStageCta = (action: StageShowcase['ctaAction']) => {
    if (action === 'register') {
      onOpenAuth('register');
      return;
    }
    onNavigate(action);
  };

  const handleSlidePrimaryCta = () => {
    if (currentSlide.ctaSection === 'painel') {
      onOpenAuth('register');
    } else {
      onNavigate(currentSlide.ctaSection);
    }
  };

  return (
    <div className="space-y-10 sm:space-y-12 pb-6">
      {/* 1. DYNAMIC ADMIN-MANAGED FESTIVE HERO CAROUSEL */}
      <section
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
        className="relative rounded-2xl overflow-hidden border border-[#EAE1D5] bg-[#260A14] shadow-[0_18px_44px_-22px_rgba(38,10,20,0.45)]"
      >
        <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />

        <div className="relative min-h-[370px] lg:min-h-[415px] flex flex-col justify-between">
          <div className="absolute inset-0">
            <SafeImage
              src={currentSlide.image}
              alt={currentSlide.headline}
              title="PatePortas Angola"
              subtitle="Apresentação · Pedido · Alambamento · Casamento"
              className="w-full h-full object-cover object-center transition-all duration-700"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#260A14]/95 via-[#260A14]/80 to-[#260A14]/30"
              aria-hidden="true"
            />
          </div>

          <div className="relative z-10 px-6 sm:px-9 lg:px-11 pt-7 sm:pt-9 pb-6 max-w-2xl">
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#E8C574] tracking-wide">
              <PatePortasLogo size={24} inverted className="shrink-0" />
              <span>{currentSlide.badge}</span>
            </div>

            <h1 className="mt-4 font-serif text-[1.95rem] sm:text-[2.65rem] lg:text-[2.95rem] font-semibold text-white tracking-tight leading-[1.08] text-balance">
              {currentSlide.headline}{' '}
              <span className="italic text-[#E8C574] font-medium">
                {currentSlide.highlightText}
              </span>
            </h1>

            <p className="mt-3 text-sm text-white/85 leading-relaxed max-w-xl">
              {currentSlide.subtitle}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSlidePrimaryCta}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#BE123C] rounded-full shadow-[0_10px_24px_-8px_rgba(159,18,57,0.7)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{currentSlide.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('pacotes')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Solicitar Proposta</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('loja')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-white/12 hover:bg-white/22 backdrop-blur-sm border border-white/25 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#E8C574]" aria-hidden="true" />
                <span>Consultar Loja</span>
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/75">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="text-white font-medium hover:text-[#E8C574] transition-colors cursor-pointer"
              >
                Já possui conta? Aceder ao Painel →
              </button>
              <span className="hidden sm:inline text-white/30">·</span>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="hover:text-[#E8C574] transition-colors cursor-pointer"
              >
                Registar como Cliente ou Vendedor →
              </button>
            </div>
          </div>

          {/* Slide Navigation Controls */}
          {slides.length > 1 && (
            <div className="relative z-10 px-6 sm:px-9 lg:px-11 pb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {slides.map((sl, i) => (
                  <button
                    key={sl.id}
                    type="button"
                    aria-label={`Ver slide ${i + 1}`}
                    onClick={() => setSlideIdx(i)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      i === slideIdx % slides.length
                        ? 'w-8 bg-[#E8C574]'
                        : 'w-2.5 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Slide anterior"
                  onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                  className="p-1.5 rounded-full bg-white/12 hover:bg-white/25 text-white border border-white/20 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Próximo slide"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                  className="p-1.5 rounded-full bg-white/12 hover:bg-white/25 text-white border border-white/20 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Compact Trust Strip */}
          <div className="relative z-10 border-t border-white/15 bg-[#260A14]/80 backdrop-blur-md">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/15">
              <div className="px-4 py-3 flex items-center gap-2.5">
                <ImbondeiroIcon size={18} className="text-[#E8C574] shrink-0" />
                <div>
                  <p className="font-mono text-sm font-semibold text-[#E8C574] tabular-nums">
                    18 Províncias
                  </p>
                  <p className="text-[11px] text-white/75">Cobertura nacional em Angola</p>
                </div>
              </div>
              <div className="px-4 py-3 flex items-center gap-2.5">
                <PensadorIcon size={18} className="text-[#E8C574] shrink-0" />
                <div>
                  <p className="font-mono text-sm font-semibold text-white tabular-nums">
                    4 Cerimónias
                  </p>
                  <p className="text-[11px] text-white/75">Percurso tradicional completo</p>
                </div>
              </div>
              <div className="px-4 py-3 flex items-center gap-2.5">
                <ProtocolScrollIcon size={18} className="text-[#E8C574] shrink-0" />
                <div>
                  <p className="font-mono text-sm font-semibold text-white tabular-nums">
                    6 Documentos
                  </p>
                  <p className="text-[11px] text-white/75">Cartas, convites e cartões</p>
                </div>
              </div>
              <div className="px-4 py-3 flex items-center gap-2.5">
                <QuindaBasketIcon size={18} className="text-[#E8C574] shrink-0" />
                <div>
                  <p className="font-mono text-sm font-semibold text-[#E8C574] tabular-nums">
                    100% em Kwanzas
                  </p>
                  <p className="text-[11px] text-white/75">Clientes, Vendedores &amp; Parceiros</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DYNAMIC ADMIN CAMPAIGNS & DISCOUNTS SHOWCASE */}
      {activeCampaigns.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeCampaigns.slice(0, 2).map((camp) => (
            <div
              key={camp.id}
              className="bg-white border border-[#C8942E]/45 rounded-xl p-4 sm:p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-[#9F1239] uppercase tracking-wide">
                  {camp.discountLabel}
                </span>
                <h2 className="mt-0.5 font-serif text-base sm:text-lg font-semibold text-[#260A14]">
                  {camp.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#66555A] leading-relaxed">{camp.description}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(camp.targetSection)}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#260A14] hover:bg-[#9F1239] rounded-full whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Ver</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </section>
      )}

      {/* 2. VITRINE COMERCIAL COMPACTA — DESTAQUES DA BOUTIQUE */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F1239]">
              <QuindaBasketIcon size={16} />
              <span>Boutique Oficial PatePortas</span>
            </div>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#260A14] tracking-tight">
              Artigos de Dote, Enxoval e Celebração
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('loja')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Ver Catálogo Completo ({catalog.length})</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredProducts.map((product) => (
            <article
              key={product.id}
              onClick={() => onSelectProduct(product.id)}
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
                <p className="text-[11px] font-medium text-[#9F1239] truncate">
                  {product.category} · {PHASE_META[product.phase].shortLabel}
                </p>
                <h3 className="mt-1 font-sans text-sm font-semibold text-[#1F1216] leading-snug line-clamp-2 group-hover:text-[#9F1239] transition-colors">
                  {product.name}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#66555A] truncate">
                  {product.vendor} · {product.province}
                </p>

                <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[#EAE1D5]/80">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#260A14] tabular-nums">
                      {formatKz(product.priceKz)}
                    </p>
                    <p className="text-[10px] text-[#66555A]">{product.unit}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F6F0E6] text-[#260A14] group-hover:bg-[#9F1239] group-hover:text-white transition-colors shrink-0">
                    <span>Ver</span>
                    <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <AfricanMotifDivider />

      {/* 3. PERCURSO COMPACTO DAS 4 CERIMÓNIAS */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8942E]">
              <PensadorIcon size={16} />
              <span>Tradição Matrimonial Angolana</span>
            </div>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#260A14] tracking-tight">
              As Quatro Etapas da União Familiar
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('gestao')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F1239] hover:text-[#260A14] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Compreender a Gestão Cerimonial</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Compact 4-Stage Horizontal Selector */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {CEREMONY_STAGES.map((stage, idx) => {
            const active = idx === activeStageIdx;
            return (
              <button
                key={stage.phase}
                type="button"
                onClick={() => setActiveStageIdx(idx)}
                className={`text-left px-4 py-3 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#260A14] text-white border-[#260A14]'
                    : 'bg-white text-[#1F1216] border-[#EAE1D5] hover:border-[#C8942E]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-xs font-semibold ${
                      active ? 'text-[#E8C574]' : 'text-[#9F1239]'
                    }`}
                  >
                    {stage.index}.
                  </span>
                  <SamakakaDiamondIcon
                    size={13}
                    className={active ? 'text-[#E8C574]' : 'text-[#EAE1D5]'}
                  />
                </div>
                <p className="mt-1 font-serif text-base font-semibold">{stage.label}</p>
              </button>
            );
          })}
        </div>

        {/* Compact Stage Showcase Panel */}
        <div className="bg-white border border-[#EAE1D5] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-[270px] bg-[#F6F0E6]">
            <SafeImage
              src={currentStage.image}
              alt={currentStage.caption}
              title={currentStage.label}
              subtitle={currentStage.caption}
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 px-4 py-3 bg-gradient-to-t from-[#260A14]/90 via-[#260A14]/40 to-transparent text-white">
              <p className="text-[11px] text-[#E8C574] font-medium">
                Etapa {currentStage.index} · {currentStage.label}
              </p>
              <p className="text-xs font-medium">{currentStage.caption}</p>
            </div>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#260A14] leading-snug">
                {currentStage.headline}
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#66555A] leading-relaxed">
                {currentStage.description}
              </p>

              <ul className="mt-4 space-y-2">
                {currentStage.deliverables.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs sm:text-sm text-[#1F1216]">
                    <Check
                      className="w-4 h-4 text-[#9F1239] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-[#EAE1D5] flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleStageCta(currentStage.ctaAction)}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{currentStage.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#260A14] bg-[#F6F0E6] hover:bg-[#EAE1D5] rounded-full transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Registar Casal</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('loja')}
                className="text-xs font-semibold text-[#66555A] hover:text-[#9F1239] transition-colors cursor-pointer"
              >
                Ver artigos desta fase →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. DOCUMENTAÇÃO OFICIAL & GESTÃO CERIMONIAL — DUAL COMPACT EXPLAINER */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Protocolo & Documentação Oficial */}
        <div className="lg:col-span-6 bg-white border border-[#EAE1D5] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
              <ProtocolScrollIcon size={17} />
              <span>Protocolo &amp; Documentação Oficial</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#260A14] leading-snug">
              Cartas Familiares, Convites e Cartões de Agradecimento
            </h2>
            <p className="text-xs sm:text-sm text-[#66555A] leading-relaxed">
              Redija e imprima Cartas de Apresentação, Pedido &amp; Alambamento, Participação de
              Casamento, Convites e Cartões de Agradecimento com tratamento protocolar adequado aos
              pais e mais-velhos.
            </p>
          </div>

          <div className="bg-[#FDFBF7] border border-[#C8942E]/40 rounded-xl p-4 text-center space-y-1.5">
            <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#C8942E]">
              Carta de Pedido &amp; Alambamento
            </p>
            <p className="font-serif text-sm font-semibold text-[#260A14]">
              Excelentíssimos Pais e Mais-Velhos da Noiva
            </p>
            <p className="text-[11px] text-[#66555A] line-clamp-2">
              Com elevada consideração pelos laços familiares e tradições de Angola, solicitamos a
              honra da Vossa receção para a cerimónia oficial...
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('papelaria')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full transition-colors cursor-pointer"
            >
              <span>Explorar Documentação</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#260A14] bg-[#F6F0E6] hover:bg-[#EAE1D5] rounded-full transition-colors cursor-pointer"
            >
              <span>Emitir Cartas Agora</span>
            </button>
          </div>
        </div>

        {/* Gestão Cerimonial & Patrimonial */}
        <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#EAE1D5] bg-[#260A14] relative min-h-[280px] flex flex-col justify-end">
          <div className="absolute inset-0">
            <SafeImage
              src="/src/assets/images/product_catering_decor_1797244818628.jpg"
              alt="Salão decorado e banquete tradicional para receção de casamento em Angola"
              title="Gestão Cerimonial & Receção"
              subtitle="Listas, Orçamento em Kz e Mapa de Mesas"
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#260A14]/95 via-[#260A14]/65 to-[#260A14]/20"
              aria-hidden="true"
            />
          </div>

          <div className="relative z-10 p-5 sm:p-6 text-white space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E8C574]">
              <NgomaDrumIcon size={17} />
              <span>Gestão Cerimonial &amp; Patrimonial</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold leading-snug">
              Listas de Dote, Orçamento em Kwanzas e Mapa de Convidados
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Controle a Lista de Apresentação, a Lista do Alambamento, o orçamento previsto vs.
              pago em AOA e a distribuição de mesas para familiares, mais-velhos e padrinhos.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('gestao')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] rounded-full transition-colors cursor-pointer"
              >
                <span>Como Funciona a Gestão</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-full transition-colors cursor-pointer"
              >
                <span>Criar Conta do Casal</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PACOTES CHAVE-NA-MÃO COMPACTOS */}
      <section className="rounded-2xl bg-[#F6F0E6]/85 border border-[#EAE1D5] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F1239]">
              <SamakakaDiamondIcon size={15} />
              <span>Produção Integral &amp; Assessoria PatePortas</span>
            </div>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#260A14] tracking-tight">
              Pacotes Cerimoniais e Planos Personalizados de Dote
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pacotes')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#260A14] hover:bg-[#9F1239] rounded-full transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
          >
            <span>Solicitar Plano Personalizado</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {featuredPackages.map((pkg, idx) => {
            const highlighted = idx === 1;
            return (
              <div
                key={pkg.id}
                className={`rounded-xl p-5 border flex flex-col justify-between gap-4 ${
                  highlighted
                    ? 'bg-[#260A14] text-white border-[#C8942E]/60'
                    : 'bg-white text-[#1F1216] border-[#EAE1D5]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className={highlighted ? 'text-[#E8C574]' : 'text-[#9F1239]'}>
                      {pkg.ceremonies.map((c) => PHASE_META[c].shortLabel).join(' · ')}
                    </span>
                    {highlighted && <span className="text-[#E8C574]">Recomendado</span>}
                  </div>

                  <h3 className="mt-2 font-serif text-lg font-semibold leading-snug">
                    {pkg.name}
                  </h3>

                  <div
                    className={`mt-3 pt-3 border-t ${
                      highlighted ? 'border-white/15' : 'border-[#EAE1D5]'
                    }`}
                  >
                    <p
                      className={`font-mono text-xl font-semibold tabular-nums ${
                        highlighted ? 'text-[#E8C574]' : 'text-[#260A14]'
                      }`}
                    >
                      {formatKz(pkg.startingPriceKz)}
                    </p>
                    <p className={`text-[11px] ${highlighted ? 'text-white/70' : 'text-[#66555A]'}`}>
                      {pkg.guestCapacity} · {pkg.deliveryLeadTime}
                    </p>
                  </div>

                  <ul className="mt-3 space-y-1.5">
                    {pkg.features.slice(0, 3).map((feat) => (
                      <li
                        key={feat}
                        className={`flex items-start gap-2 text-xs ${
                          highlighted ? 'text-white/85' : 'text-[#1F1216]'
                        }`}
                      >
                        <Check
                          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                            highlighted ? 'text-[#E8C574]' : 'text-[#9F1239]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('pacotes')}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                    highlighted
                      ? 'bg-[#E8C574] hover:bg-[#F3D58D] text-[#260A14]'
                      : 'bg-[#9F1239] hover:bg-[#881337] text-white'
                  }`}
                >
                  <span>Solicitar Proposta</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Compact Dowry Attachment Callout */}
        <div className="bg-white border border-[#EAE1D5] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-serif text-base font-semibold text-[#260A14]">
              A família já entregou a lista do dote? Anexe-a para orçamento fechado em Kwanzas.
            </p>
            <p className="text-xs text-[#66555A]">
              Atendemos costumes tradicionais das 18 províncias com aquisição, transporte e
              montagem protocolar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pacotes')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            <span>Anexar Lista de Dote</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 6. QUEM SOMOS — A CASA PATEPORTAS */}
      <section className="bg-white border border-[#EAE1D5] rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
              <ImbondeiroIcon size={18} />
              <span>Quem Somos · A Casa PatePortas Angola</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#260A14] leading-snug">
              Dignidade, cultura angolana e rigor na realização de cada matrimónio
            </h2>
            <p className="text-xs sm:text-sm text-[#66555A] leading-relaxed">
              Inspirada no gesto respeitoso de bater às portas da família da noiva, a{' '}
              <strong className="text-[#260A14]">PatePortas</strong> reúne protocolo tradicional,
              tecnologia de gestão familiar, curadoria de fornecedores angolanos e produção completa
              de eventos em Luanda e nas restantes 17 províncias.
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('sobre')}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#260A14] hover:bg-[#9F1239] rounded-full transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Conhecer a Nossa Instituição</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pacotes')}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-[#260A14] bg-[#F6F0E6] hover:bg-[#EAE1D5] rounded-full transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Falar com a Equipa PatePortas</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#EAE1D5]">
          <div className="flex items-start gap-3">
            <PensadorIcon size={20} className="text-[#9F1239] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-serif text-sm font-semibold text-[#260A14]">
                Respeito aos Mais-Velhos
              </h3>
              <p className="text-xs text-[#66555A] mt-0.5">
                Protocolo cuidado em cartas, listas de cortesia e entrega solene de dotes.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <QuindaBasketIcon size={20} className="text-[#9F1239] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-serif text-sm font-semibold text-[#260A14]">
                Fornecedores Certificados
              </h3>
              <p className="text-xs text-[#66555A] mt-0.5">
                Ateliers, garrafeiras, alfaiates e espaços verificados com preços claros em Kz.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ImbondeiroIcon size={20} className="text-[#9F1239] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-serif text-sm font-semibold text-[#260A14]">
                Angola e Diáspora
              </h3>
              <p className="text-xs text-[#66555A] mt-0.5">
                Acompanhamento completo para casais em qualquer província ou no exterior.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. TESTEMUNHOS COMPACTOS DE FAMÍLIAS */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#9F1239]">Testemunhos em Angola</p>
            <h2 className="mt-0.5 font-serif text-2xl font-semibold text-[#260A14]">
              Famílias que Confiaram na PatePortas
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ANGOLAN_STORIES.map((story) => (
            <figure
              key={story.couple}
              className="bg-white border border-[#EAE1D5] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <blockquote className="text-xs sm:text-sm text-[#1F1216] leading-relaxed">
                “{story.quote}”
              </blockquote>
              <figcaption className="pt-3 border-t border-[#EAE1D5]">
                <p className="font-serif text-sm font-semibold text-[#260A14]">{story.couple}</p>
                <p className="text-[11px] text-[#66555A]">
                  {story.ceremony} · {story.location}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 8. BLOCO FINAL DE CONVERSÃO COMPACTO */}
      <section className="rounded-2xl overflow-hidden bg-[#260A14] text-white">
        <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />
        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2.5">
              <PatePortasLogo size={30} inverted />
              <span className="text-xs font-semibold tracking-wide text-[#E8C574]">
                PatePortas Angola · Inicie o Seu Processo Hoje
              </span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-tight">
              Prepare o Alambamento e o Casamento com serenidade e excelência.
            </h2>
            <p className="text-xs sm:text-sm text-white/80">
              Registe o casal para emitir cartas oficiais, organizar listas de dote e orçamento em
              Kwanzas ou solicite um pacote completo à nossa equipa.
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#BE123C] rounded-full transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Iniciar Registo do Casal</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pacotes')}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] rounded-full transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Solicitar Proposta de Pacote</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
