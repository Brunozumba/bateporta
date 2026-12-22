import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { CeremonyPhase, Guest, GuestSide, RsvpStatus } from '../types';
import {
  CEREMONY_ORDER,
  GUEST_SIDE_LABEL,
  PHASE_META,
  RSVP_STATUS_LABEL,
} from '../utils/format';

interface GuestsViewProps {
  guests: Guest[];
  onAddGuest: (guest: Omit<Guest, 'id'>) => void;
  onUpdateRsvp: (id: string, status: RsvpStatus) => void;
  onDeleteGuest: (id: string) => void;
}

const RSVP_STYLE: Record<RsvpStatus, string> = {
  confirmado: 'text-[#166534]',
  pendente: 'text-[#B45309]',
  recusado: 'text-[#B91C1C]',
};

export const GuestsView: React.FC<GuestsViewProps> = ({
  guests,
  onAddGuest,
  onUpdateRsvp,
  onDeleteGuest,
}) => {
  const [viewMode, setViewMode] = useState<'lista' | 'mesas'>('lista');
  const [sideFilter, setSideFilter] = useState<'todos' | GuestSide>('todos');
  const [ceremonyFilter, setCeremonyFilter] = useState<'todas' | CeremonyPhase>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // New guest form state
  const [fullName, setFullName] = useState('');
  const [side, setSide] = useState<GuestSide>('noivo');
  const [selectedCeremonies, setSelectedCeremonies] = useState<CeremonyPhase[]>([
    'alambamento',
    'casamento',
  ]);
  const [tableName, setTableName] = useState('Mesa 05');
  const [companions, setCompanions] = useState(1);
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const summary = useMemo(() => {
    const totalPeople = guests.reduce((sum, g) => sum + 1 + g.companions, 0);
    const confirmedPeople = guests
      .filter((g) => g.status === 'confirmado')
      .reduce((sum, g) => sum + 1 + g.companions, 0);
    const pendingPeople = guests
      .filter((g) => g.status === 'pendente')
      .reduce((sum, g) => sum + 1 + g.companions, 0);
    const tablesCount = new Set(guests.map((g) => g.tableName).filter(Boolean)).size;
    return { totalPeople, confirmedPeople, pendingPeople, tablesCount };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return guests.filter((g) => {
      if (sideFilter !== 'todos' && g.side !== sideFilter) return false;
      if (ceremonyFilter !== 'todas' && !g.ceremonies.includes(ceremonyFilter)) return false;
      if (
        q &&
        !g.fullName.toLowerCase().includes(q) &&
        !g.tableName.toLowerCase().includes(q) &&
        !(g.notes || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [guests, sideFilter, ceremonyFilter, searchQuery]);

  const groupedByTable = useMemo(() => {
    const map = new Map<string, Guest[]>();
    filteredGuests.forEach((guest) => {
      const key = guest.tableName || 'Sem Mesa Atribuída';
      const existing = map.get(key) || [];
      existing.push(guest);
      map.set(key, existing);
    });
    return Array.from(map.entries());
  }, [filteredGuests]);

  const toggleCeremonyChoice = (phase: CeremonyPhase) => {
    setSelectedCeremonies((prev) =>
      prev.includes(phase) ? prev.filter((p) => p !== phase) : [...prev, phase]
    );
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    onAddGuest({
      fullName: fullName.trim(),
      side,
      ceremonies: selectedCeremonies.length > 0 ? selectedCeremonies : ['casamento'],
      tableName: tableName.trim() || 'Por Atribuir',
      companions: Math.max(0, Number(companions) || 0),
      status: 'pendente',
      phone: phone.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setFullName('');
    setPhone('');
    setNotes('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5E3DD]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#7C1D2E] mb-2">
            Protocolo de Famílias & Mapa de Mesas
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#141413] tracking-tight">
            Convidados e Acolhimento
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#5C5B57] leading-relaxed">
            Organize os convidados da família do noivo, da noiva, mais-velhos e padrinhos por cerimónia e mesa de receção.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center p-1 bg-[#F2F1EE] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('lista')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'lista'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#5C5B57] hover:text-[#141413]'
              }`}
            >
              Lista Completa
            </button>
            <button
              type="button"
              onClick={() => setViewMode('mesas')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'mesas'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#5C5B57] hover:text-[#141413]'
              }`}
            >
              Por Mesa
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Adicionar Convidado</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Total de Lugares</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#141413] tabular-nums">
            {summary.totalPeople}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">{guests.length} convites registados</p>
        </div>
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Confirmados</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#166534] tabular-nums">
            {summary.confirmedPeople}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">Presença garantida</p>
        </div>
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Aguardam Resposta</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#B45309] tabular-nums">
            {summary.pendingPeople}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">Por confirmar</p>
        </div>
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Mesas Organizadas</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#141413] tabular-nums">
            {summary.tablesCount}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">Incluindo Mais-Velhos</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#5C5B57] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Procurar convidado, família ou mesa..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filtrar por lado familiar"
            value={sideFilter}
            onChange={(e) => setSideFilter(e.target.value as 'todos' | GuestSide)}
            className="px-3.5 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
          >
            <option value="todos">Todas as Famílias</option>
            {(Object.keys(GUEST_SIDE_LABEL) as GuestSide[]).map((s) => (
              <option key={s} value={s}>
                {GUEST_SIDE_LABEL[s]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por cerimónia"
            value={ceremonyFilter}
            onChange={(e) => setCeremonyFilter(e.target.value as 'todas' | CeremonyPhase)}
            className="px-3.5 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
          >
            <option value="todas">Todas as Cerimónias</option>
            {CEREMONY_ORDER.map((p) => (
              <option key={p} value={p}>
                {PHASE_META[p].shortLabel}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Guest List or Table View */}
      {viewMode === 'lista' ? (
        <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E3DD] bg-[#F9F9F8] text-xs font-medium text-[#5C5B57]">
                  <th className="py-3.5 px-5">Convidado / Família</th>
                  <th className="py-3.5 px-4">Grupo</th>
                  <th className="py-3.5 px-4">Cerimónias</th>
                  <th className="py-3.5 px-4">Mesa</th>
                  <th className="py-3.5 px-4 text-right">Lugares</th>
                  <th className="py-3.5 px-4">Presença</th>
                  <th className="py-3.5 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DD]/70 text-sm">
                {filteredGuests.map((guest) => (
                  <tr key={guest.id} className="hover:bg-[#F9F9F8]/70 transition-colors">
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-[#141413]">{guest.fullName}</p>
                      {(guest.phone || guest.notes) && (
                        <p className="text-xs text-[#5C5B57] mt-0.5">
                          {[guest.phone, guest.notes].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5C5B57] whitespace-nowrap">
                      {GUEST_SIDE_LABEL[guest.side]}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5C5B57]">
                      {guest.ceremonies.map((c) => PHASE_META[c].shortLabel).join(' · ')}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#141413] whitespace-nowrap">
                      {guest.tableName}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#141413] tabular-nums whitespace-nowrap">
                      {1 + guest.companions}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <select
                        aria-label={`Confirmação de ${guest.fullName}`}
                        value={guest.status}
                        onChange={(e) =>
                          onUpdateRsvp(guest.id, e.target.value as RsvpStatus)
                        }
                        className={`text-xs font-semibold bg-transparent border border-[#E5E3DD] rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#7C1D2E] cursor-pointer ${RSVP_STYLE[guest.status]}`}
                      >
                        {(Object.keys(RSVP_STATUS_LABEL) as RsvpStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {RSVP_STATUS_LABEL[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={`Remover ${guest.fullName}`}
                        onClick={() => onDeleteGuest(guest.id)}
                        className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredGuests.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-[#5C5B57]">
                      Nenhum convidado encontrado para os critérios selecionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Grouped by Table */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {groupedByTable.map(([table, tableGuests]) => {
            const seats = tableGuests.reduce((s, g) => s + 1 + g.companions, 0);
            return (
              <div
                key={table}
                className="bg-white border border-[#E5E3DD] rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DD]">
                    <h3 className="font-serif text-lg font-semibold text-[#141413]">{table}</h3>
                    <span className="font-mono text-xs text-[#5C5B57] tabular-nums">
                      {seats} {seats === 1 ? 'lugar' : 'lugares'}
                    </span>
                  </div>
                  <ul className="mt-3 divide-y divide-[#E5E3DD]/60">
                    {tableGuests.map((g) => (
                      <li key={g.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-[#141413] truncate">{g.fullName}</p>
                          <p className="text-xs text-[#5C5B57]">
                            {GUEST_SIDE_LABEL[g.side]} · {1 + g.companions} lug.
                          </p>
                        </div>
                        <span className={`text-xs font-medium shrink-0 ${RSVP_STYLE[g.status]}`}>
                          {RSVP_STATUS_LABEL[g.status]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Guest Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-guest-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/50 backdrop-blur-[2px]"
          onClick={() => setShowAddModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-lg w-full p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-guest-title" className="font-serif text-xl font-semibold text-[#141413]">
                Adicionar Convidado
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-[#5C5B57] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Nome Completo / Família
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Tio Alberto & Esposa"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Grupo Familiar
                  </label>
                  <select
                    value={side}
                    onChange={(e) => setSide(e.target.value as GuestSide)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  >
                    {(Object.keys(GUEST_SIDE_LABEL) as GuestSide[]).map((s) => (
                      <option key={s} value={s}>
                        {GUEST_SIDE_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Mesa Atribuída
                  </label>
                  <input
                    type="text"
                    value={tableName}
                    onChange={(e) => setTableName(e.target.value)}
                    placeholder="Ex: Mesa 05 — Amigos"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#141413] mb-2">
                  Cerimónias em que participa
                </span>
                <div className="flex flex-wrap gap-2">
                  {CEREMONY_ORDER.map((phase) => {
                    const checked = selectedCeremonies.includes(phase);
                    return (
                      <button
                        key={phase}
                        type="button"
                        onClick={() => toggleCeremonyChoice(phase)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#7C1D2E] bg-[#7C1D2E]/8 text-[#7C1D2E]'
                            : 'border-[#E5E3DD] text-[#5C5B57]'
                        }`}
                      >
                        {PHASE_META[phase].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Acompanhantes Extras
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={companions}
                    onChange={(e) => setCompanions(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Telefone (opcional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+244 923 ..."
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Observações (opcional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Vem de Benguela / Sem marisco"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-[#141413] bg-[#F2F1EE] hover:bg-[#E5E3DD] rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
                >
                  Guardar Convidado
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
