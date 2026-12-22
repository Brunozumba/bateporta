import React, { useMemo, useState } from 'react';
import { Briefcase, FileText, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  AlambamentoCategory,
  AlambamentoItem,
  AlambamentoStatus,
  CeremonyListKind,
  DocumentType,
} from '../types';
import { ALAMBAMENTO_STATUS_LABEL, formatKz } from '../utils/format';

interface AlambamentoViewProps {
  items: AlambamentoItem[];
  requiresApresentacaoList: boolean;
  onToggleRequiresApresentacaoList: (enabled: boolean) => void;
  onAddItem: (item: Omit<AlambamentoItem, 'id'>) => void;
  onUpdateStatus: (id: string, status: AlambamentoStatus) => void;
  onDeleteItem: (id: string) => void;
  onBuyInStore: (productId?: string) => void;
  onOpenStationery: (docType: DocumentType) => void;
  onRequestPackage: () => void;
}

const CATEGORIES: AlambamentoCategory[] = [
  'Vestuário dos Pais',
  'Panos & Samakaka',
  'Bebidas & Tradição',
  'Joias & Enxoval',
  'Géneros Alimentares',
  'Dote Simbólico',
  'Cortesia & Apresentação',
];

const STATUS_STYLE: Record<AlambamentoStatus, string> = {
  por_comprar: 'text-[#B45309]',
  comprado: 'text-[#7C1D2E]',
  entregue: 'text-[#166534]',
};

export const AlambamentoView: React.FC<AlambamentoViewProps> = ({
  items,
  requiresApresentacaoList,
  onToggleRequiresApresentacaoList,
  onAddItem,
  onUpdateStatus,
  onDeleteItem,
  onBuyInStore,
  onOpenStationery,
  onRequestPackage,
}) => {
  const [activeListKind, setActiveListKind] = useState<CeremonyListKind>('alambamento');
  const [statusFilter, setStatusFilter] = useState<'todos' | AlambamentoStatus>('todos');
  const [categoryFilter, setCategoryFilter] = useState<'todas' | AlambamentoCategory>('todas');
  const [showAddModal, setShowAddModal] = useState(false);

  // Add item form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AlambamentoCategory>('Panos & Samakaka');
  const [recipient, setRecipient] = useState('Família da Noiva');
  const [quantity, setQuantity] = useState(1);
  const [unitLabel, setUnitLabel] = useState('unidade');
  const [estimatedPriceKz, setEstimatedPriceKz] = useState(100000);
  const [notes, setNotes] = useState('');

  const alambCount = useMemo(
    () => items.filter((i) => i.listKind === 'alambamento').length,
    [items]
  );
  const apresCount = useMemo(
    () => items.filter((i) => i.listKind === 'apresentacao').length,
    [items]
  );

  const currentListItems = useMemo(
    () => items.filter((i) => i.listKind === activeListKind),
    [items, activeListKind]
  );

  const summary = useMemo(() => {
    const totalCount = currentListItems.length;
    const completedCount = currentListItems.filter((i) => i.status !== 'por_comprar').length;
    const estimatedTotal = currentListItems.reduce((sum, i) => sum + i.estimatedPriceKz, 0);
    const fulfilledTotal = currentListItems
      .filter((i) => i.status !== 'por_comprar')
      .reduce((sum, i) => sum + (i.actualPriceKz || i.estimatedPriceKz), 0);
    return {
      totalCount,
      completedCount,
      percent: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
      estimatedTotal,
      fulfilledTotal,
    };
  }, [currentListItems]);

  const filteredItems = useMemo(() => {
    return currentListItems.filter((item) => {
      if (statusFilter !== 'todos' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'todas' && item.category !== categoryFilter) return false;
      return true;
    });
  }, [currentListItems, statusFilter, categoryFilter]);

  const handleOpenAddModal = () => {
    setCategory(
      activeListKind === 'apresentacao' ? 'Cortesia & Apresentação' : 'Panos & Samakaka'
    );
    setShowAddModal(true);
  };

  const handleSubmitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddItem({
      listKind: activeListKind,
      name: name.trim(),
      category,
      recipient: recipient.trim() || 'Família da Noiva',
      quantity: Math.max(1, Number(quantity) || 1),
      unitLabel: unitLabel.trim() || 'unid.',
      estimatedPriceKz: Math.max(0, Number(estimatedPriceKz) || 0),
      actualPriceKz: 0,
      status: 'por_comprar',
      notes: notes.trim() || undefined,
    });
    setName('');
    setNotes('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5E3DD]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#7C1D2E] mb-2">
            Tradição &amp; Protocolo Familiar Angolano
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#141413] tracking-tight">
            {activeListKind === 'alambamento'
              ? 'Lista do Alambamento e Dote'
              : 'Lista de Apresentação Familiar'}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#5C5B57] leading-relaxed">
            {activeListKind === 'alambamento'
              ? 'Registe e acompanhe todos os itens da carta de Alambamento, compre diretamente na loja ou solicite à equipa PatePortas a aquisição integral do dote.'
              : 'Para famílias cuja tradição exige itens específicos na Apresentação (vinhos de abertura, lembranças aos pais ou cabaz de cortesia).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              onOpenStationery(
                activeListKind === 'apresentacao'
                  ? 'carta_apresentacao'
                  : 'carta_pedido_alambamento'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#141413] bg-white border border-[#E5E3DD] hover:bg-[#F2F1EE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>
              {activeListKind === 'apresentacao'
                ? 'Carta de Apresentação'
                : 'Carta de Pedido'}
            </span>
          </button>

          <button
            type="button"
            onClick={onRequestPackage}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#141413] bg-[#F2F1EE] hover:bg-[#E5E3DD] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Briefcase className="w-4 h-4" aria-hidden="true" />
            <span>Pedir Orçamento à PatePortas</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Adicionar Item</span>
          </button>
        </div>
      </div>

      {/* List Kind Switcher (Alambamento vs Apresentação) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-[#F2F1EE] rounded-lg self-start">
          <button
            type="button"
            onClick={() => {
              setActiveListKind('alambamento');
              setCategoryFilter('todas');
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeListKind === 'alambamento'
                ? 'bg-white text-[#141413] shadow-xs'
                : 'text-[#5C5B57] hover:text-[#141413]'
            }`}
          >
            Lista do Alambamento ({alambCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveListKind('apresentacao');
              setCategoryFilter('todas');
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeListKind === 'apresentacao'
                ? 'bg-white text-[#141413] shadow-xs'
                : 'text-[#5C5B57] hover:text-[#141413]'
            }`}
          >
            Lista de Apresentação ({apresCount})
          </button>
        </div>

        <label className="inline-flex items-center gap-2.5 text-xs text-[#5C5B57] cursor-pointer">
          <input
            type="checkbox"
            checked={requiresApresentacaoList}
            onChange={(e) => onToggleRequiresApresentacaoList(e.target.checked)}
            className="accent-[#7C1D2E]"
          />
          <span>A tradição familiar exige lista na Apresentação</span>
        </label>
      </div>

      {activeListKind === 'apresentacao' && !requiresApresentacaoList && (
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#5C5B57]">
            A Lista de Apresentação está marcada como opcional para este casal. Pode ativá-la a qualquer momento caso os mais-velhos solicitem itens específicos para o primeiro encontro.
          </p>
          <button
            type="button"
            onClick={() => onToggleRequiresApresentacaoList(true)}
            className="px-4 py-2 text-xs font-medium text-white bg-[#7C1D2E] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ativar Lista de Apresentação
          </button>
        </div>
      )}

      {/* 4-column Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Cumprimento da Lista</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#141413] tabular-nums">
            {summary.completedCount} / {summary.totalCount}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">{summary.percent}% concluído</p>
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Estimativa Total</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#141413] tabular-nums">
            {formatKz(summary.estimatedTotal)}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">Soma de todos os itens</p>
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Já Adquirido / Reservado</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#166534] tabular-nums">
            {formatKz(summary.fulfilledTotal)}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">Comprado ou entregue</p>
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-xl p-5">
          <p className="text-xs text-[#5C5B57]">Saldo Por Adquirir</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#7C1D2E] tabular-nums">
            {formatKz(Math.max(0, summary.estimatedTotal - summary.fulfilledTotal))}
          </p>
          <p className="mt-1 text-xs text-[#5C5B57]">
            {summary.totalCount - summary.completedCount} itens pendentes
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-[#F2F1EE] rounded-lg self-start">
          {(['todos', 'por_comprar', 'comprado', 'entregue'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === status
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#5C5B57] hover:text-[#141413]'
              }`}
            >
              {status === 'todos' ? 'Todos' : ALAMBAMENTO_STATUS_LABEL[status]}
            </button>
          ))}
        </div>

        <select
          aria-label="Filtrar por categoria"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'todas' | AlambamentoCategory)}
          className="px-3.5 py-2 text-sm bg-white border border-[#E5E3DD] rounded-lg text-[#141413] focus:outline-none focus:border-[#7C1D2E] self-start sm:self-auto"
        >
          <option value="todas">Todas as Categorias</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Checklist Table */}
      <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-serif text-lg text-[#141413]">
              Nenhum item corresponde ao filtro selecionado
            </p>
            <p className="mt-1 text-sm text-[#5C5B57]">
              Adicione um item solicitado pela família ou limpe o filtro ativo.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E3DD] bg-[#F9F9F8] text-xs font-medium text-[#5C5B57]">
                  <th className="py-3.5 px-5">Item &amp; Destinatário</th>
                  <th className="py-3.5 px-4">Categoria</th>
                  <th className="py-3.5 px-4 text-right">Qtd</th>
                  <th className="py-3.5 px-4 text-right">Valor Estimado</th>
                  <th className="py-3.5 px-4">Estado</th>
                  <th className="py-3.5 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DD]/70 text-sm">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F9F9F8]/70 transition-colors">
                    <td className="py-4 px-5">
                      <p className="font-medium text-[#141413]">{item.name}</p>
                      <p className="text-xs text-[#5C5B57] mt-0.5">
                        Para: {item.recipient}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#5C5B57] whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs text-[#141413] tabular-nums whitespace-nowrap">
                      {item.quantity} {item.unitLabel}
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-sm font-medium text-[#141413] tabular-nums whitespace-nowrap">
                      {formatKz(item.actualPriceKz || item.estimatedPriceKz)}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <select
                        aria-label={`Estado de ${item.name}`}
                        value={item.status}
                        onChange={(e) =>
                          onUpdateStatus(item.id, e.target.value as AlambamentoStatus)
                        }
                        className={`text-xs font-semibold bg-transparent border border-[#E5E3DD] rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#7C1D2E] cursor-pointer ${STATUS_STYLE[item.status]}`}
                      >
                        <option value="por_comprar">Por Comprar</option>
                        <option value="comprado">Comprado</option>
                        <option value="entregue">Entregue</option>
                      </select>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {item.status === 'por_comprar' && (
                          <button
                            type="button"
                            onClick={() => onBuyInStore(item.linkedProductId)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#7C1D2E] bg-[#7C1D2E]/8 hover:bg-[#7C1D2E] hover:text-white rounded-md transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Comprar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Eliminar ${item.name}`}
                          onClick={() => onDeleteItem(item.id)}
                          className="p-1.5 text-[#5C5B57] hover:text-[#B91C1C] rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Item Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-alamb-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/50 backdrop-blur-[2px]"
          onClick={() => setShowAddModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E3DD] rounded-xl max-w-lg w-full p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-alamb-title" className="font-serif text-xl font-semibold text-[#141413]">
                {activeListKind === 'apresentacao'
                  ? 'Novo Item da Lista de Apresentação'
                  : 'Novo Item da Lista do Alambamento'}
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-[#5C5B57] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Descrição do Item
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    activeListKind === 'apresentacao'
                      ? 'Ex: 2 Garrafas de Vinho Tinto + Caixa de Bombons'
                      : 'Ex: Relógio para o Tio da Noiva / Grade de Vinho'
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AlambamentoCategory)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Destinatário
                  </label>
                  <input
                    type="text"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="Ex: Mãe da Noiva"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Quantidade
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Unidade
                  </label>
                  <input
                    type="text"
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    placeholder="panos, grades..."
                    className="w-full px-3 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Estimativa (Kz)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={estimatedPriceKz}
                    onChange={(e) => setEstimatedPriceKz(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Notas / Medidas (opcional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Cor preferida, número de calçado ou marca"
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
                  Guardar Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
