import React, { useState } from 'react';
import { BellRing, Image, Megaphone, Percent, Plus, Trash2 } from 'lucide-react';
import { NavSection, PromotionsConfig } from '../types';
import {
  createAdminCampaign,
  createAdminDiscount,
  createAdminPopup,
  createAdminSlide,
  deleteAdminCampaign,
  deleteAdminDiscount,
  deleteAdminPopup,
  deleteAdminSlide,
  toggleAdminCampaign,
  toggleAdminDiscount,
  toggleAdminPopup,
  toggleAdminSlide,
} from '../services/api';
import { formatKz } from '../utils/format';

interface AdminPromotionsTabProps {
  adminToken: string;
  promotions: PromotionsConfig;
  onPromotionsUpdated: (next: PromotionsConfig) => void;
  onNotify: (msg: string) => void;
}

const SLIDE_IMAGES = [
  { label: 'Celebração & Mesa Real Angola', value: '/src/assets/images/hero_angolan_celebration_1797244814976.jpg' },
  { label: 'Baú & Enxoval Alambamento', value: '/src/assets/images/product_alambamento_enxoval_1797244815830.jpg' },
  { label: 'Salão & Banquete de Casamento', value: '/src/assets/images/product_catering_decor_1797244818628.jpg' },
  { label: 'Panos Samakaka de Gala', value: '/src/assets/images/product_samakaka_kit_1797244818371.jpg' },
  { label: 'Alianças & Anel Ouro 18k', value: '/src/assets/images/product_gold_rings_1797244816439.jpg' },
  { label: 'Trajes de Noivos & Atelier', value: '/src/assets/images/product_bridal_attire_1797244819132.jpg' },
];

const TARGET_SECTIONS: Array<{ value: NavSection; label: string }> = [
  { value: 'loja', label: 'Boutique / Loja' },
  { value: 'pacotes', label: 'Pacotes PatePortas' },
  { value: 'papelaria', label: 'Documentação Oficial' },
  { value: 'gestao', label: 'Gestão Cerimonial' },
  { value: 'painel', label: 'Painel / Registo' },
];

export const AdminPromotionsTab: React.FC<AdminPromotionsTabProps> = ({
  adminToken,
  promotions,
  onPromotionsUpdated,
  onNotify,
}) => {
  const [section, setSection] = useState<'slides' | 'campaigns' | 'discounts' | 'popups'>('slides');

  // Slide form
  const [slideBadge, setSlideBadge] = useState('Campanha Especial PatePortas');
  const [slideHeadline, setSlideHeadline] = useState('');
  const [slideHighlight, setSlideHighlight] = useState('');
  const [slideSubtitle, setSlideSubtitle] = useState('');
  const [slideCtaLabel, setSlideCtaLabel] = useState('Explorar Oferta');
  const [slideCtaSection, setSlideCtaSection] = useState<NavSection>('loja');
  const [slideImage, setSlideImage] = useState(SLIDE_IMAGES[0].value);

  // Campaign form
  const [campTitle, setCampTitle] = useState('');
  const [campDesc, setCampDesc] = useState('');
  const [campRibbon, setCampRibbon] = useState('');
  const [campLabel, setCampLabel] = useState('Oferta Ativa');
  const [campSection, setCampSection] = useState<NavSection>('loja');

  // Discount form
  const [discCode, setDiscCode] = useState('');
  const [discDesc, setDiscDesc] = useState('');
  const [discPct, setDiscPct] = useState(10);
  const [discMinKz, setDiscMinKz] = useState(100000);
  const [discExpires, setDiscExpires] = useState('2027-12-31');

  // Popup form
  const [popTitle, setPopTitle] = useState('');
  const [popMsg, setPopMsg] = useState('');
  const [popCoupon, setPopCoupon] = useState('PATE10');
  const [popCta, setPopCta] = useState('Aproveitar Agora');
  const [popSection, setPopSection] = useState<NavSection>('loja');
  const [popDelay, setPopDelay] = useState(12);

  const handleAddSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slideHeadline.trim()) return;
    try {
      const res = await createAdminSlide(adminToken, {
        badge: slideBadge,
        headline: slideHeadline,
        highlightText: slideHighlight,
        subtitle: slideSubtitle,
        ctaLabel: slideCtaLabel,
        ctaSection: slideCtaSection,
        image: slideImage,
        active: true,
      });
      onPromotionsUpdated(res.promotions);
      setSlideHeadline('');
      setSlideHighlight('');
      setSlideSubtitle('');
      onNotify('Novo slide publicado no carrossel da página inicial.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar slide.');
    }
  };

  const handleAddCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campTitle.trim()) return;
    try {
      const res = await createAdminCampaign(adminToken, {
        title: campTitle,
        description: campDesc,
        ribbonText: campRibbon || campTitle,
        discountLabel: campLabel,
        targetSection: campSection,
        active: true,
      });
      onPromotionsUpdated(res.promotions);
      setCampTitle('');
      setCampDesc('');
      setCampRibbon('');
      onNotify('Campanha promocional publicada.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar campanha.');
    }
  };

  const handleAddDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discCode.trim()) return;
    try {
      const res = await createAdminDiscount(adminToken, {
        code: discCode.trim().toUpperCase(),
        description: discDesc,
        discountPercent: Number(discPct) || 10,
        minOrderKz: Number(discMinKz) || 0,
        expiresAt: discExpires,
        active: true,
      });
      onPromotionsUpdated(res.promotions);
      setDiscCode('');
      setDiscDesc('');
      onNotify('Cupão de desconto criado e ativo no checkout.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar cupão.');
    }
  };

  const handleAddPopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!popTitle.trim() || !popMsg.trim()) return;
    try {
      const res = await createAdminPopup(adminToken, {
        title: popTitle,
        message: popMsg,
        couponCode: popCoupon.trim().toUpperCase() || undefined,
        ctaLabel: popCta,
        ctaSection: popSection,
        delaySeconds: Number(popDelay) || 12,
        active: true,
      });
      onPromotionsUpdated(res.promotions);
      setPopTitle('');
      setPopMsg('');
      onNotify('Popup promocional guardado.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar popup.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#141413]">
          Gestão Dinâmica de Slides, Campanhas, Descontos &amp; Popups
        </h1>
        <p className="mt-1 text-sm text-[#5C5B57]">
          Todas as alterações são aplicadas em tempo real na página inicial, faixa promocional,
          boutique e validação de cupões no cesto de compras.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSection('slides')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
            section === 'slides'
              ? 'bg-[#7C1D2E] text-white'
              : 'bg-white border border-[#E5E3DD] text-[#141413]'
          }`}
        >
          <Image className="w-3.5 h-3.5" />
          <span>Slides ({promotions.slides.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('campaigns')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
            section === 'campaigns'
              ? 'bg-[#7C1D2E] text-white'
              : 'bg-white border border-[#E5E3DD] text-[#141413]'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          <span>Campanhas ({promotions.campaigns.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('discounts')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
            section === 'discounts'
              ? 'bg-[#7C1D2E] text-white'
              : 'bg-white border border-[#E5E3DD] text-[#141413]'
          }`}
        >
          <Percent className="w-3.5 h-3.5" />
          <span>Cupões &amp; Descontos ({promotions.discounts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('popups')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
            section === 'popups'
              ? 'bg-[#7C1D2E] text-white'
              : 'bg-white border border-[#E5E3DD] text-[#141413]'
          }`}
        >
          <BellRing className="w-3.5 h-3.5" />
          <span>Popups ({promotions.popups.length})</span>
        </button>
      </div>

      {/* SLIDES */}
      {section === 'slides' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddSlide}
            className="lg:col-span-5 bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3"
          >
            <h2 className="font-serif text-lg font-semibold text-[#141413]">Novo Slide do Hero</h2>
            <input
              type="text"
              value={slideBadge}
              onChange={(e) => setSlideBadge(e.target.value)}
              placeholder="Etiqueta superior"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <input
              type="text"
              required
              value={slideHeadline}
              onChange={(e) => setSlideHeadline(e.target.value)}
              placeholder="Título principal do slide"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <input
              type="text"
              value={slideHighlight}
              onChange={(e) => setSlideHighlight(e.target.value)}
              placeholder="Frase em destaque dourado (itálico)"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <textarea
              rows={2}
              value={slideSubtitle}
              onChange={(e) => setSlideSubtitle(e.target.value)}
              placeholder="Descrição curta do slide"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={slideCtaLabel}
                onChange={(e) => setSlideCtaLabel(e.target.value)}
                placeholder="Texto do botão"
                className="px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
              />
              <select
                value={slideCtaSection}
                onChange={(e) => setSlideCtaSection(e.target.value as NavSection)}
                className="px-2.5 py-2 text-xs bg-white border border-[#E5E3DD] rounded-lg"
              >
                {TARGET_SECTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <select
              value={slideImage}
              onChange={(e) => setSlideImage(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white border border-[#E5E3DD] rounded-lg"
            >
              {SLIDE_IMAGES.map((img) => (
                <option key={img.value} value={img.value}>
                  Imagem: {img.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Slide</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#141413]">
              Slides Configurados ({promotions.slides.length})
            </h2>
            <div className="divide-y divide-[#E5E3DD]">
              {promotions.slides.map((sl) => (
                <div key={sl.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#7C1D2E]">{sl.badge}</p>
                    <p className="text-sm font-semibold text-[#141413]">
                      {sl.headline} <span className="italic">{sl.highlightText}</span>
                    </p>
                    <p className="text-xs text-[#5C5B57] line-clamp-1">{sl.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await toggleAdminSlide(adminToken, sl.id, !sl.active);
                        onPromotionsUpdated(res.promotions);
                      }}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                        sl.active
                          ? 'bg-[#166534]/10 text-[#166534]'
                          : 'bg-[#F2F1EE] text-[#5C5B57]'
                      }`}
                    >
                      {sl.active ? 'Ativo' : 'Pausado'}
                    </button>
                    <button
                      type="button"
                      aria-label="Eliminar slide"
                      onClick={async () => {
                        const res = await deleteAdminSlide(adminToken, sl.id);
                        onPromotionsUpdated(res.promotions);
                        onNotify('Slide removido.');
                      }}
                      className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CAMPAIGNS */}
      {section === 'campaigns' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddCampaign}
            className="lg:col-span-5 bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3"
          >
            <h2 className="font-serif text-lg font-semibold text-[#141413]">Nova Campanha</h2>
            <input
              type="text"
              required
              value={campTitle}
              onChange={(e) => setCampTitle(e.target.value)}
              placeholder="Título da campanha (Ex: Mês das Noivas Angola)"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <input
              type="text"
              value={campRibbon}
              onChange={(e) => setCampRibbon(e.target.value)}
              placeholder="Texto da barra superior do site"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <textarea
              rows={2}
              value={campDesc}
              onChange={(e) => setCampDesc(e.target.value)}
              placeholder="Descrição comercial"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={campLabel}
                onChange={(e) => setCampLabel(e.target.value)}
                placeholder="Selo (Ex: 15% OFF)"
                className="px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
              />
              <select
                value={campSection}
                onChange={(e) => setCampSection(e.target.value as NavSection)}
                className="px-2.5 py-2 text-xs bg-white border border-[#E5E3DD] rounded-lg"
              >
                {TARGET_SECTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2 text-xs font-semibold text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
            >
              Publicar Campanha
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#141413]">
              Campanhas Geridas ({promotions.campaigns.length})
            </h2>
            <div className="divide-y divide-[#E5E3DD]">
              {promotions.campaigns.map((c) => (
                <div key={c.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#141413]">
                      {c.title} · <span className="text-xs text-[#7C1D2E]">{c.discountLabel}</span>
                    </p>
                    <p className="text-xs text-[#5C5B57]">{c.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await toggleAdminCampaign(adminToken, c.id, !c.active);
                        onPromotionsUpdated(res.promotions);
                      }}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                        c.active ? 'bg-[#166534]/10 text-[#166534]' : 'bg-[#F2F1EE] text-[#5C5B57]'
                      }`}
                    >
                      {c.active ? 'Ativa' : 'Inativa'}
                    </button>
                    <button
                      type="button"
                      aria-label="Eliminar campanha"
                      onClick={async () => {
                        const res = await deleteAdminCampaign(adminToken, c.id);
                        onPromotionsUpdated(res.promotions);
                      }}
                      className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DISCOUNTS / COUPONS */}
      {section === 'discounts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddDiscount}
            className="lg:col-span-5 bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3"
          >
            <h2 className="font-serif text-lg font-semibold text-[#141413]">Novo Cupão de Desconto</h2>
            <input
              type="text"
              required
              value={discCode}
              onChange={(e) => setDiscCode(e.target.value.toUpperCase())}
              placeholder="Código (Ex: SAMAKAKA20)"
              className="w-full px-3 py-2 text-xs font-mono uppercase border border-[#E5E3DD] rounded-lg"
            />
            <input
              type="text"
              value={discDesc}
              onChange={(e) => setDiscDesc(e.target.value)}
              placeholder="Descrição do desconto"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-[#5C5B57] mb-1">Desconto (%)</label>
                <input
                  type="number"
                  min={1}
                  max={80}
                  value={discPct}
                  onChange={(e) => setDiscPct(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-xs font-mono border border-[#E5E3DD] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5C5B57] mb-1">Mínimo (Kz)</label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={discMinKz}
                  onChange={(e) => setDiscMinKz(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-xs font-mono border border-[#E5E3DD] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5C5B57] mb-1">Validade</label>
                <input
                  type="date"
                  value={discExpires}
                  onChange={(e) => setDiscExpires(e.target.value)}
                  className="w-full px-2 py-2 text-xs font-mono border border-[#E5E3DD] rounded-lg"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2 text-xs font-semibold text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
            >
              Criar Cupão Ativo
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#141413]">
              Cupões e Descontos ({promotions.discounts.length})
            </h2>
            <div className="divide-y divide-[#E5E3DD]">
              {promotions.discounts.map((d) => (
                <div key={d.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#7C1D2E]">
                      {d.code} · -{d.discountPercent}%
                    </p>
                    <p className="text-xs text-[#5C5B57]">
                      {d.description} · Mínimo: {formatKz(d.minOrderKz)} · Até {d.expiresAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await toggleAdminDiscount(adminToken, d.id, !d.active);
                        onPromotionsUpdated(res.promotions);
                      }}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                        d.active ? 'bg-[#166534]/10 text-[#166534]' : 'bg-[#F2F1EE] text-[#5C5B57]'
                      }`}
                    >
                      {d.active ? 'Ativo' : 'Pausado'}
                    </button>
                    <button
                      type="button"
                      aria-label="Eliminar cupão"
                      onClick={async () => {
                        const res = await deleteAdminDiscount(adminToken, d.id);
                        onPromotionsUpdated(res.promotions);
                      }}
                      className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* POPUPS */}
      {section === 'popups' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddPopup}
            className="lg:col-span-5 bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3"
          >
            <h2 className="font-serif text-lg font-semibold text-[#141413]">
              Novo Popup Promocional
            </h2>
            <input
              type="text"
              required
              value={popTitle}
              onChange={(e) => setPopTitle(e.target.value)}
              placeholder="Título do popup"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <textarea
              rows={3}
              required
              value={popMsg}
              onChange={(e) => setPopMsg(e.target.value)}
              placeholder="Mensagem promocional para os visitantes e clientes"
              className="w-full px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={popCoupon}
                onChange={(e) => setPopCoupon(e.target.value.toUpperCase())}
                placeholder="Cupão (opcional)"
                className="px-3 py-2 text-xs font-mono border border-[#E5E3DD] rounded-lg"
              />
              <input
                type="number"
                min={5}
                max={60}
                value={popDelay}
                onChange={(e) => setPopDelay(Number(e.target.value))}
                placeholder="Atraso (segundos)"
                className="px-3 py-2 text-xs font-mono border border-[#E5E3DD] rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={popCta}
                onChange={(e) => setPopCta(e.target.value)}
                placeholder="Texto do botão"
                className="px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg"
              />
              <select
                value={popSection}
                onChange={(e) => setPopSection(e.target.value as NavSection)}
                className="px-2.5 py-2 text-xs bg-white border border-[#E5E3DD] rounded-lg"
              >
                {TARGET_SECTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2 text-xs font-semibold text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
            >
              Publicar Popup
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#141413]">
              Popups Configurados ({promotions.popups.length})
            </h2>
            <div className="divide-y divide-[#E5E3DD]">
              {promotions.popups.map((p) => (
                <div key={p.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#141413]">
                      {p.title}{' '}
                      {p.couponCode && (
                        <span className="font-mono text-xs text-[#7C1D2E]">({p.couponCode})</span>
                      )}
                    </p>
                    <p className="text-xs text-[#5C5B57]">
                      {p.message} · Atraso: {p.delaySeconds}s
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await toggleAdminPopup(adminToken, p.id, !p.active);
                        onPromotionsUpdated(res.promotions);
                      }}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                        p.active ? 'bg-[#166534]/10 text-[#166534]' : 'bg-[#F2F1EE] text-[#5C5B57]'
                      }`}
                    >
                      {p.active ? 'Ativo' : 'Pausado'}
                    </button>
                    <button
                      type="button"
                      aria-label="Eliminar popup"
                      onClick={async () => {
                        const res = await deleteAdminPopup(adminToken, p.id);
                        onPromotionsUpdated(res.promotions);
                      }}
                      className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
