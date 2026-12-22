import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import {
  AlambamentoItem,
  CeremonyPhase,
  CoupleProfile,
  PackageRequest,
  PackageRequestStatus,
  ServicePackage,
} from '../types';
import { EXTRA_CUSTOM_SERVICES } from '../data/packages';
import {
  ANGOLA_PROVINCES,
  CEREMONY_ORDER,
  formatDatePt,
  formatKz,
  PACKAGE_REQUEST_STATUS_LABEL,
  PHASE_META,
} from '../utils/format';
import { SamakakaDiamondIcon } from './AfricanMotifs';

interface PackagesViewProps {
  packages: ServicePackage[];
  profile: CoupleProfile;
  alambamentoItems: AlambamentoItem[];
  requests: PackageRequest[];
  onSubmitRequest: (
    req: Omit<PackageRequest, 'id' | 'createdAt' | 'status'>
  ) => Promise<PackageRequest>;
  onUpdateRequestStatus: (id: string, status: PackageRequestStatus) => void;
  onDeleteRequest: (id: string) => void;
}

const REQUEST_STATUS_COLOR: Record<PackageRequestStatus, string> = {
  recebida: 'text-[#5C5B57]',
  em_analise: 'text-[#B45309]',
  proposta_enviada: 'text-[#7C1D2E]',
  aprovada: 'text-[#166534]',
};

export const PackagesView: React.FC<PackagesViewProps> = ({
  packages,
  profile,
  alambamentoItems,
  requests,
  onSubmitRequest,
  onUpdateRequestStatus,
  onDeleteRequest,
}) => {
  const [subTab, setSubTab] = useState<'pacotes' | 'solicitacoes'>('pacotes');
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmedRequest, setConfirmedRequest] = useState<PackageRequest | null>(null);

  // Request modal form state
  const [selectedPackageId, setSelectedPackageId] = useState<string>('custom');
  const [selectedPackageName, setSelectedPackageName] = useState<string>(
    'Plano Personalizado PatePortas'
  );
  const [isCustomPlan, setIsCustomPlan] = useState<boolean>(true);
  const [ceremonies, setCeremonies] = useState<CeremonyPhase[]>([
    'apresentacao',
    'pedido',
    'alambamento',
    'casamento',
  ]);
  const [province, setProvince] = useState(profile.province || 'Luanda');
  const [municipality, setMunicipality] = useState(profile.municipality || 'Talatona');
  const [eventDate, setEventDate] = useState(profile.phases.alambamento.date);
  const [estimatedGuests, setEstimatedGuests] = useState(120);
  const [estimatedBudgetKz, setEstimatedBudgetKz] = useState(profile.totalBudgetKz || 3500000);
  const [includeDowryProcurement, setIncludeDowryProcurement] = useState(true);
  const [attachedListKind, setAttachedListKind] = useState<
    'apresentacao' | 'alambamento' | 'ambas' | 'nenhuma'
  >('ambas');
  const [extraServices, setExtraServices] = useState<string[]>([
    'Compra e entrega integral da Lista do Alambamento (Dote)',
    'Impressão de luxo das Cartas, Convites e Cartões',
  ]);
  const [customDowryNotes, setCustomDowryNotes] = useState('');
  const [clientName, setClientName] = useState(profile.groomName);
  const [clientPhone, setClientPhone] = useState('+244 923 410 822');
  const [clientEmail, setClientEmail] = useState('');

  const listCounts = useMemo(() => {
    const apres = alambamentoItems.filter((i) => i.listKind === 'apresentacao').length;
    const alamb = alambamentoItems.filter((i) => i.listKind === 'alambamento').length;
    return { apres, alamb, total: apres + alamb };
  }, [alambamentoItems]);

  const openForPackage = (pkg: ServicePackage) => {
    setConfirmedRequest(null);
    setSelectedPackageId(pkg.id);
    setSelectedPackageName(pkg.name);
    setIsCustomPlan(false);
    setCeremonies(pkg.ceremonies);
    setEstimatedBudgetKz(pkg.startingPriceKz);
    setIncludeDowryProcurement(pkg.includesDowryProcurement);
    setAttachedListKind(pkg.includesDowryProcurement ? 'ambas' : 'nenhuma');
    setEventDate(profile.phases[pkg.ceremonies[0]]?.date || profile.phases.alambamento.date);
    setModalOpen(true);
  };

  const openCustomPlan = () => {
    setConfirmedRequest(null);
    setSelectedPackageId('custom');
    setSelectedPackageName('Plano Personalizado (Dote & Cerimónias à Medida)');
    setIsCustomPlan(true);
    setCeremonies(['apresentacao', 'pedido', 'alambamento', 'casamento']);
    setEstimatedBudgetKz(profile.totalBudgetKz || 4000000);
    setIncludeDowryProcurement(true);
    setAttachedListKind('ambas');
    setModalOpen(true);
  };

  const toggleCeremony = (phase: CeremonyPhase) => {
    setCeremonies((prev) =>
      prev.includes(phase) ? prev.filter((p) => p !== phase) : [...prev, phase]
    );
  };

  const toggleExtraService = (service: string) => {
    setExtraServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientPhone.trim()) return;

    const attachedCount =
      attachedListKind === 'apresentacao'
        ? listCounts.apres
        : attachedListKind === 'alambamento'
        ? listCounts.alamb
        : attachedListKind === 'ambas'
        ? listCounts.total
        : 0;

    const created = await onSubmitRequest({
      packageId: selectedPackageId,
      packageName: selectedPackageName,
      isCustomPlan,
      ceremonies: ceremonies.length > 0 ? ceremonies : ['alambamento'],
      province,
      municipality: municipality.trim() || province,
      eventDate,
      estimatedGuests: Math.max(10, Number(estimatedGuests) || 50),
      estimatedBudgetKz: Math.max(0, Number(estimatedBudgetKz) || 0),
      includeDowryProcurement,
      attachedListKind,
      attachedItemsCount: attachedCount,
      customDowryNotes: customDowryNotes.trim(),
      extraServices,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientEmail: clientEmail.trim() || undefined,
    });
    setConfirmedRequest(created);
  };

  return (
    <div className="space-y-6">
      {/* Compact Institutional Packages Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#EAE1D5]">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F1239] mb-1.5">
            <SamakakaDiamondIcon size={15} />
            <span>Produção Integral &amp; Assessoria Cerimonial PatePortas</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#260A14] tracking-tight">
            Pacotes Cerimoniais e Planos Personalizados
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#66555A] leading-relaxed">
            Solicite à equipa PatePortas a realização integral da Apresentação, Pedido, Alambamento ou Casamento — ou apresente um plano personalizado com os dotes exatos requeridos pela família.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 bg-[#F6F0E6] border border-[#EAE1D5] rounded-full">
            <button
              type="button"
              onClick={() => setSubTab('pacotes')}
              className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'pacotes'
                  ? 'bg-[#260A14] text-[#E8C574]'
                  : 'text-[#66555A] hover:text-[#260A14]'
              }`}
            >
              Pacotes PatePortas
            </button>
            <button
              type="button"
              onClick={() => setSubTab('solicitacoes')}
              className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'solicitacoes'
                  ? 'bg-[#260A14] text-[#E8C574]'
                  : 'text-[#66555A] hover:text-[#260A14]'
              }`}
            >
              Solicitações ({requests.length})
            </button>
          </div>
        </div>
      </div>

      {subTab === 'pacotes' ? (
        <div className="space-y-6">
          {/* Compact Velvet Custom Plan Highlight Banner */}
          <div className="rounded-2xl overflow-hidden bg-[#260A14] text-white">
            <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />
            <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[#E8C574]">
                  Tradição Sob Medida · Cobertura nas 18 Províncias de Angola
                </p>
                <h2 className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-white">
                  Plano Personalizado com a Lista de Dote da Família
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-white/80 leading-relaxed">
                  Anexe a sua Lista de Apresentação ({listCounts.apres} itens) e Lista do Alambamento ({listCounts.alamb} itens) para receber uma proposta institucional fechada em Kwanzas.
                </p>
              </div>
              <button
                type="button"
                onClick={openCustomPlan}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Solicitar Plano Personalizado</span>
              </button>
            </div>
          </div>

          {/* Compact Turnkey Packages Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {packages.map((pkg) => (
              <article
                key={pkg.id}
                className="bg-white border border-[#EAE1D5] hover:border-[#C8942E] rounded-xl p-5 flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#66555A]">
                    <span className="text-[#9F1239] font-semibold">
                      {pkg.ceremonies.map((c) => PHASE_META[c].shortLabel).join(' · ')}
                    </span>
                    <span aria-hidden="true">/</span>
                    <span>{pkg.guestCapacity}</span>
                    <span aria-hidden="true">/</span>
                    <span>{pkg.deliveryLeadTime}</span>
                  </div>

                  <div className="mt-2 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-[#EAE1D5]">
                    <div>
                      <h3 className="font-serif text-xl font-semibold text-[#260A14]">
                        {pkg.name}
                      </h3>
                      <p className="text-xs text-[#66555A]">{pkg.subtitle}</p>
                    </div>
                    <div className="shrink-0 sm:text-right">
                      <span className="block text-[10px] text-[#66555A]">A partir de</span>
                      <span className="font-mono text-lg font-semibold text-[#9F1239] tabular-nums">
                        {formatKz(pkg.startingPriceKz)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-[#66555A]">
                    Indicado para: {pkg.idealFor}
                  </p>

                  <ul className="mt-3 space-y-1.5 text-xs text-[#1F1216]">
                    {pkg.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#C8942E] mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-[#EAE1D5] flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#66555A]">
                    {pkg.includesDowryProcurement
                      ? 'Inclui aquisição opcional da lista do dote'
                      : 'Assessoria completa e fornecedores certificados'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openForPackage(pkg)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Solicitar Proposta
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        /* My Package Requests Tracker */
        <div className="space-y-4">
          {requests.length === 0 ? (
            <div className="bg-white border border-[#E5E3DD] rounded-xl p-12 text-center">
              <p className="font-serif text-xl text-[#141413]">
                Ainda não enviou nenhuma solicitação
              </p>
              <p className="mt-2 text-sm text-[#5C5B57]">
                Escolha um pacote PatePortas ou monte um plano personalizado com a lista de dote da sua família.
              </p>
              <button
                type="button"
                onClick={openCustomPlan}
                className="mt-5 px-4 py-2.5 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
              >
                Criar Solicitação Personalizada
              </button>
            </div>
          ) : (
            requests.map((req) => (
              <div
                key={req.id}
                className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E5E3DD]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5C5B57]">
                      <span className="font-semibold text-[#141413]">Protocolo #{req.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>Enviada em {formatDatePt(req.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {req.municipality}, {req.province}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#141413]">
                      {req.packageName}
                    </h3>
                    <p className="mt-1 text-xs text-[#5C5B57]">
                      Cerimónias: {req.ceremonies.map((c) => PHASE_META[c].shortLabel).join(', ')} · Data prevista: {formatDatePt(req.eventDate)} · {req.estimatedGuests} convidados
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <select
                      aria-label={`Estado da solicitação ${req.id}`}
                      value={req.status}
                      onChange={(e) =>
                        onUpdateRequestStatus(req.id, e.target.value as PackageRequestStatus)
                      }
                      className={`px-3 py-1.5 text-xs font-semibold bg-[#F9F9F8] border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E] cursor-pointer ${REQUEST_STATUS_COLOR[req.status]}`}
                    >
                      {(Object.keys(PACKAGE_REQUEST_STATUS_LABEL) as PackageRequestStatus[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {PACKAGE_REQUEST_STATUS_LABEL[st]}
                          </option>
                        )
                      )}
                    </select>

                    <button
                      type="button"
                      aria-label={`Eliminar solicitação ${req.id}`}
                      onClick={() => onDeleteRequest(req.id)}
                      className="p-2 text-[#5C5B57] hover:text-[#B91C1C] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-[#5C5B57]">Orçamento Estimado</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#141413] tabular-nums">
                      {formatKz(req.estimatedBudgetKz)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5C5B57]">Lista de Dotes Anexada</p>
                    <p className="mt-0.5 text-[#141413]">
                      {req.attachedItemsCount > 0
                        ? `${req.attachedItemsCount} itens sincronizados (${req.attachedListKind})`
                        : 'Sem lista anexada'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5C5B57]">Contacto do Cliente</p>
                    <p className="mt-0.5 text-[#141413]">
                      {req.clientName} · <span className="font-mono">{req.clientPhone}</span>
                    </p>
                  </div>
                </div>

                {(req.extraServices.length > 0 || req.customDowryNotes || req.adminProposalKz || req.adminResponseNote) && (
                  <div className="pt-3 border-t border-[#E5E3DD]/70 space-y-2 text-xs text-[#5C5B57]">
                    {req.adminProposalKz && (
                      <p className="text-[#166534] font-medium">
                        Proposta Oficial PatePortas:{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {formatKz(req.adminProposalKz)}
                        </span>
                      </p>
                    )}
                    {req.adminResponseNote && (
                      <p className="text-[#141413]">
                        <span className="font-medium text-[#7C1D2E]">Nota da Equipa PatePortas:</span>{' '}
                        {req.adminResponseNote}
                      </p>
                    )}
                    {req.extraServices.length > 0 && (
                      <p>
                        <span className="font-medium text-[#141413]">Serviços incluídos:</span>{' '}
                        {req.extraServices.join(' · ')}
                      </p>
                    )}
                    {req.customDowryNotes && (
                      <p>
                        <span className="font-medium text-[#141413]">Notas de Dote &amp; Tradição:</span>{' '}
                        {req.customDowryNotes}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Package / Custom Plan Request Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pkg-req-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/55 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#E5E3DD] flex items-center justify-between">
              <div>
                <h2 id="pkg-req-title" className="font-serif text-xl font-semibold text-[#141413]">
                  {confirmedRequest ? 'Solicitação Enviada à PatePortas' : selectedPackageName}
                </h2>
                <p className="text-xs text-[#5C5B57]">
                  {confirmedRequest
                    ? `Protocolo #${confirmedRequest.id} registado com sucesso`
                    : 'Preencha os detalhes para receber a proposta da equipa PatePortas'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-[#5C5B57] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {confirmedRequest ? (
              <div className="p-6 space-y-5">
                <div className="p-5 rounded-xl bg-[#166534]/5 border border-[#166534]/20">
                  <div className="flex items-center gap-2 text-[#166534] text-sm font-semibold">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Solicitação #{confirmedRequest.id} Recebida</span>
                  </div>
                  <p className="mt-2 text-xs text-[#5C5B57] leading-relaxed">
                    A nossa equipa comercial e de protocolo em {confirmedRequest.province} analisará as cerimónias selecionadas e os itens de dote anexados para apresentar o orçamento fechado em Kwanzas.
                  </p>
                </div>

                <div className="space-y-2 text-sm border-t border-b border-[#E5E3DD] py-4">
                  <div className="flex justify-between">
                    <span className="text-[#5C5B57]">Plano</span>
                    <span className="font-medium text-[#141413]">{confirmedRequest.packageName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C5B57]">Cerimónias</span>
                    <span className="text-[#141413]">
                      {confirmedRequest.ceremonies.map((c) => PHASE_META[c].shortLabel).join(', ')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C5B57]">Orçamento Alvo</span>
                    <span className="font-mono font-semibold text-[#141413] tabular-nums">
                      {formatKz(confirmedRequest.estimatedBudgetKz)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C5B57]">Itens de Dote Anexados</span>
                    <span className="font-mono text-[#141413] tabular-nums">
                      {confirmedRequest.attachedItemsCount} itens
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setModalOpen(false);
                      setSubTab('solicitacoes');
                    }}
                    className="px-4 py-2.5 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
                  >
                    Acompanhar Minhas Solicitações
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
                {/* Ceremonies Included */}
                <div>
                  <span className="block text-xs font-medium text-[#141413] mb-2">
                    Cerimónias a Realizar pela PatePortas
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CEREMONY_ORDER.map((phase) => {
                      const active = ceremonies.includes(phase);
                      return (
                        <button
                          key={phase}
                          type="button"
                          onClick={() => toggleCeremony(phase)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#7C1D2E] bg-[#7C1D2E]/8 text-[#7C1D2E]'
                              : 'border-[#E5E3DD] text-[#5C5B57]'
                          }`}
                        >
                          {PHASE_META[phase].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Província
                    </label>
                    <select
                      value={province}
                      onChange={(e) => setProvince(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                    >
                      {ANGOLA_PROVINCES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Município / Zona
                    </label>
                    <input
                      type="text"
                      value={municipality}
                      onChange={(e) => setMunicipality(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Data Prevista
                    </label>
                    <input
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Nº Estimado de Convidados
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={1000}
                      value={estimatedGuests}
                      onChange={(e) => setEstimatedGuests(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Orçamento Disponível (Kz)
                    </label>
                    <input
                      type="number"
                      min={100000}
                      step={50000}
                      value={estimatedBudgetKz}
                      onChange={(e) => setEstimatedBudgetKz(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                    />
                  </div>
                </div>

                {/* Attach Dowry & Presentation Lists */}
                <div className="p-4 rounded-xl bg-[#F9F9F8] border border-[#E5E3DD] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#141413] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeDowryProcurement}
                        onChange={(e) => setIncludeDowryProcurement(e.target.checked)}
                        className="accent-[#7C1D2E]"
                      />
                      <span>Quero que a PatePortas trate da compra e entrega dos dotes</span>
                    </label>
                  </div>

                  {includeDowryProcurement && (
                    <div>
                      <label className="block text-xs text-[#5C5B57] mb-1.5">
                        Anexar listas já criadas na minha conta:
                      </label>
                      <select
                        value={attachedListKind}
                        onChange={(e) =>
                          setAttachedListKind(
                            e.target.value as 'apresentacao' | 'alambamento' | 'ambas' | 'nenhuma'
                          )
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                      >
                        <option value="ambas">
                          Ambas as listas (Apresentação: {listCounts.apres} + Alambamento: {listCounts.alamb})
                        </option>
                        <option value="alambamento">
                          Apenas Lista do Alambamento ({listCounts.alamb} itens)
                        </option>
                        <option value="apresentacao">
                          Apenas Lista de Apresentação ({listCounts.apres} itens)
                        </option>
                        <option value="nenhuma">Vou descrever os itens abaixo manualmente</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Extra Services Checklist */}
                <div>
                  <span className="block text-xs font-medium text-[#141413] mb-2">
                    Serviços Adicionais Pretendidos
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {EXTRA_CUSTOM_SERVICES.map((srv) => {
                      const checked = extraServices.includes(srv);
                      return (
                        <label
                          key={srv}
                          className={`flex items-start gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'border-[#7C1D2E] bg-[#7C1D2E]/5 text-[#141413]'
                              : 'border-[#E5E3DD] text-[#5C5B57]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleExtraService(srv)}
                            className="mt-0.5 accent-[#7C1D2E]"
                          />
                          <span>{srv}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Detalhes de Dotes Personalizados / Tradições Específicas da Família
                  </label>
                  <textarea
                    rows={3}
                    value={customDowryNotes}
                    onChange={(e) => setCustomDowryNotes(e.target.value)}
                    placeholder="Ex: A família pede panos específicos do Norte, 2 cabritos, fato sob medida para o pai, ou cerimónia combinada de Pedido e Alambamento no mesmo dia..."
                    className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E5E3DD]">
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Seu Nome
                    </label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      Telemóvel / WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1">
                      E-mail (opcional)
                    </label>
                    <input
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="nome@exemplo.ao"
                      className="w-full px-3 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-[#141413] bg-[#F2F1EE] hover:bg-[#E5E3DD] rounded-lg cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
                  >
                    Enviar Solicitação à PatePortas
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
