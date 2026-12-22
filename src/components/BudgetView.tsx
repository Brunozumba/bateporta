import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { BudgetItem, BudgetStatus, CeremonyPhase } from '../types';
import {
  BUDGET_STATUS_LABEL,
  CEREMONY_ORDER,
  formatKz,
  formatShortDate,
  PHASE_META,
} from '../utils/format';

interface BudgetViewProps {
  totalBudgetKz: number;
  items: BudgetItem[];
  onUpdateTotalBudget: (amount: number) => void;
  onAddBudgetItem: (item: Omit<BudgetItem, 'id'>) => void;
  onRecordPayment: (id: string, newPaidKz: number) => void;
  onDeleteBudgetItem: (id: string) => void;
}

const STATUS_TEXT_COLOR: Record<BudgetStatus, string> = {
  pago: 'text-[#166534]',
  parcial: 'text-[#B45309]',
  pendente: 'text-[#5C5B57]',
};

export const BudgetView: React.FC<BudgetViewProps> = ({
  totalBudgetKz,
  items,
  onUpdateTotalBudget,
  onAddBudgetItem,
  onRecordPayment,
  onDeleteBudgetItem,
}) => {
  const [phaseFilter, setPhaseFilter] = useState<'todas' | CeremonyPhase>('todas');
  const [editingCeiling, setEditingCeiling] = useState(false);
  const [ceilingInput, setCeilingInput] = useState(String(totalBudgetKz));
  const [showAddModal, setShowAddModal] = useState(false);
  const [paymentModalItem, setPaymentModalItem] = useState<BudgetItem | null>(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState('');

  // Add expense form state
  const [phase, setPhase] = useState<CeremonyPhase>('alambamento');
  const [category, setCategory] = useState('Fornecedor / Serviço');
  const [title, setTitle] = useState('');
  const [vendor, setVendor] = useState('');
  const [plannedKz, setPlannedKz] = useState(250000);
  const [paidKz, setPaidKz] = useState(0);
  const [dueDate, setDueDate] = useState('2026-09-15');

  const totals = useMemo(() => {
    const planned = items.reduce((sum, i) => sum + i.plannedKz, 0);
    const paid = items.reduce((sum, i) => sum + i.paidKz, 0);
    const remainingToPay = Math.max(0, planned - paid);
    const budgetDelta = totalBudgetKz - planned;
    const paidPct = totalBudgetKz > 0 ? Math.min(100, Math.round((paid / totalBudgetKz) * 100)) : 0;

    const byPhase = CEREMONY_ORDER.map((p) => {
      const pItems = items.filter((i) => i.phase === p);
      return {
        phase: p,
        planned: pItems.reduce((s, i) => s + i.plannedKz, 0),
        paid: pItems.reduce((s, i) => s + i.paidKz, 0),
      };
    });

    return { planned, paid, remainingToPay, budgetDelta, paidPct, byPhase };
  }, [items, totalBudgetKz]);

  const filteredItems = useMemo(() => {
    if (phaseFilter === 'todas') return items;
    return items.filter((i) => i.phase === phaseFilter);
  }, [items, phaseFilter]);

  const handleSaveCeiling = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(ceilingInput);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onUpdateTotalBudget(parsed);
    }
    setEditingCeiling(false);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const safePlanned = Math.max(0, Number(plannedKz) || 0);
    const safePaid = Math.max(0, Math.min(safePlanned, Number(paidKz) || 0));
    const status: BudgetStatus =
      safePaid >= safePlanned && safePlanned > 0
        ? 'pago'
        : safePaid > 0
        ? 'parcial'
        : 'pendente';

    onAddBudgetItem({
      phase,
      category: category.trim() || 'Geral',
      title: title.trim(),
      vendor: vendor.trim() || 'A definir',
      plannedKz: safePlanned,
      paidKz: safePaid,
      dueDate,
      status,
    });
    setTitle('');
    setVendor('');
    setPaidKz(0);
    setShowAddModal(false);
  };

  const openPaymentModal = (item: BudgetItem) => {
    setPaymentModalItem(item);
    setPaymentAmountInput(String(item.plannedKz));
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalItem) return;
    const amount = Math.max(0, Number(paymentAmountInput) || 0);
    onRecordPayment(paymentModalItem.id, amount);
    setPaymentModalItem(null);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5E3DD]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#7C1D2E] mb-2">
            Controlo Financeiro em Kwanzas (AOA)
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#141413] tracking-tight">
            Orçamento e Pagamentos
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#5C5B57] leading-relaxed">
            Gerencie os custos da Apresentação, Pedido, Alambamento e Casamento. Todas as encomendas realizadas na loja são lançadas automaticamente neste mapa.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Registar Despesa</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#5C5B57]">Orçamento Global</p>
            <button
              type="button"
              onClick={() => {
                setCeilingInput(String(totalBudgetKz));
                setEditingCeiling(true);
              }}
              className="text-xs text-[#7C1D2E] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3 h-3" aria-hidden="true" />
              <span>Editar</span>
            </button>
          </div>
          {editingCeiling ? (
            <form onSubmit={handleSaveCeiling} className="mt-2 flex items-center gap-2">
              <input
                type="number"
                min={0}
                step={50000}
                value={ceilingInput}
                onChange={(e) => setCeilingInput(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm font-mono border border-[#7C1D2E] rounded-md focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#7C1D2E] rounded-md cursor-pointer"
              >
                OK
              </button>
            </form>
          ) : (
            <p className="mt-2 font-mono text-2xl font-semibold text-[#141413] tabular-nums">
              {formatKz(totalBudgetKz)}
            </p>
          )}
          <p className="mt-1 text-xs text-[#5C5B57]">
            {totals.budgetDelta >= 0
              ? `Margem livre: ${formatKz(totals.budgetDelta)}`
              : `Acima do teto em ${formatKz(Math.abs(totals.budgetDelta))}`}
          </p>
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Total Previsto (Compromissos)</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#141413] tabular-nums">
            {formatKz(totals.planned)}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">{items.length} rubricas lançadas</p>
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Já Pago</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#166534] tabular-nums">
            {formatKz(totals.paid)}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57] font-mono tabular-nums">
            {totals.paidPct}% do orçamento global
          </p>
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Por Liquidar</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#7C1D2E] tabular-nums">
            {formatKz(totals.remainingToPay)}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">Sinais e saldos pendentes</p>
        </div>
      </div>

      {/* Breakdown by Ceremony */}
      <div className="bg-white border border-[#E5E3DD] rounded-xl p-6">
        <h2 className="font-serif text-lg font-semibold text-[#141413]">
          Distribuição por Cerimónia
        </h2>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {totals.byPhase.map((entry) => {
            const pct =
              entry.planned > 0 ? Math.min(100, Math.round((entry.paid / entry.planned) * 100)) : 0;
            return (
              <div key={entry.phase} className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#141413]">
                    {PHASE_META[entry.phase].label}
                  </span>
                  <span className="font-mono text-[#5C5B57] tabular-nums">{pct}% pago</span>
                </div>
                <div className="h-1.5 w-full bg-[#F2F1EE] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#7C1D2E] rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-[#5C5B57] tabular-nums">
                  <span>{formatKz(entry.paid)}</span>
                  <span>/ {formatKz(entry.planned)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Phase Filter */}
      <div className="inline-flex items-center p-1 bg-[#F2F1EE] rounded-lg overflow-x-auto max-w-full">
        <button
          type="button"
          onClick={() => setPhaseFilter('todas')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            phaseFilter === 'todas'
              ? 'bg-white text-[#141413] shadow-xs'
              : 'text-[#5C5B57] hover:text-[#141413]'
          }`}
        >
          Todas ({items.length})
        </button>
        {CEREMONY_ORDER.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPhaseFilter(p)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              phaseFilter === p
                ? 'bg-white text-[#141413] shadow-xs'
                : 'text-[#5C5B57] hover:text-[#141413]'
            }`}
          >
            {PHASE_META[p].shortLabel}
          </button>
        ))}
      </div>

      {/* Financial Ledger Table */}
      <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E3DD] bg-[#F9F9F8] text-xs font-medium text-[#5C5B57]">
                <th className="py-3.5 px-5">Descrição & Fornecedor</th>
                <th className="py-3.5 px-4">Cerimónia</th>
                <th className="py-3.5 px-4">Vencimento</th>
                <th className="py-3.5 px-4 text-right">Previsto</th>
                <th className="py-3.5 px-4 text-right">Pago</th>
                <th className="py-3.5 px-4">Estado</th>
                <th className="py-3.5 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E3DD]/70 text-sm">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#F9F9F8]/70 transition-colors">
                  <td className="py-3.5 px-5">
                    <p className="font-medium text-[#141413]">{item.title}</p>
                    <p className="text-xs text-[#5C5B57] mt-0.5">
                      {item.vendor} · {item.category}
                      {item.sourceOrderId ? ` · Loja #${item.sourceOrderId}` : ''}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#5C5B57] whitespace-nowrap">
                    {PHASE_META[item.phase].shortLabel}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-[#5C5B57] tabular-nums whitespace-nowrap">
                    {formatShortDate(item.dueDate)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-sm text-[#141413] tabular-nums whitespace-nowrap">
                    {formatKz(item.plannedKz)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-sm font-medium text-[#166534] tabular-nums whitespace-nowrap">
                    {formatKz(item.paidKz)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className={`text-xs font-semibold ${STATUS_TEXT_COLOR[item.status]}`}>
                      {BUDGET_STATUS_LABEL[item.status]}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openPaymentModal(item)}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#141413] bg-[#F2F1EE] hover:bg-[#7C1D2E] hover:text-white rounded-md transition-colors cursor-pointer"
                      >
                        Atualizar Pago
                      </button>
                      <button
                        type="button"
                        aria-label={`Remover ${item.title}`}
                        onClick={() => onDeleteBudgetItem(item.id)}
                        className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#5C5B57]">
                    Nenhuma rubrica registada para esta cerimónia.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Budget Item Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-budget-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/50 backdrop-blur-[2px]"
          onClick={() => setShowAddModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-lg w-full p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-budget-title" className="font-serif text-xl font-semibold text-[#141413]">
                Registar Nova Despesa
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
                  Descrição da Rubrica
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Taxas Conservatória do Registo Civil / Aluguer de Carros"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Cerimónia
                  </label>
                  <select
                    value={phase}
                    onChange={(e) => setPhase(e.target.value as CeremonyPhase)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  >
                    {CEREMONY_ORDER.map((p) => (
                      <option key={p} value={p}>
                        {PHASE_META[p].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Categoria
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Ex: Salão, Música, Documentos"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Fornecedor / Entidade
                  </label>
                  <input
                    type="text"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    placeholder="Ex: 2.ª Conservatória"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Data Limite de Pagamento
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Valor Previsto (Kz)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    required
                    value={plannedKz}
                    onChange={(e) => setPlannedKz(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Valor Já Pago (Kz)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={paidKz}
                    onChange={(e) => setPaidKz(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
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
                  Guardar Despesa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Payment Modal */}
      {paymentModalItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/50 backdrop-blur-[2px]"
          onClick={() => setPaymentModalItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="pay-modal-title" className="font-serif text-lg font-semibold text-[#141413]">
                Atualizar Valor Pago
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setPaymentModalItem(null)}
                className="p-1 text-[#5C5B57] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#5C5B57]">
              {paymentModalItem.title} — Previsto:{' '}
              <span className="font-mono font-medium text-[#141413]">
                {formatKz(paymentModalItem.plannedKz)}
              </span>
            </p>
            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Total Acumulado Pago (Kz)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={paymentAmountInput}
                  onChange={(e) => setPaymentAmountInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentModalItem(null)}
                  className="px-4 py-2 text-sm font-medium text-[#141413] bg-[#F2F1EE] rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
                >
                  Guardar Pagamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
