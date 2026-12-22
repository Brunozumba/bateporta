import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckSquare,
  FileText,
  Plus,
  Settings,
  Square,
  Store,
  Trash2,
} from 'lucide-react';
import {
  AlambamentoItem,
  AuthUser,
  BudgetItem,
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
  PhaseSchedule,
  SavedDocument,
  TaskCategory,
  TaskPriority,
} from '../types';
import { HERO_IMAGE_PATH } from '../data/catalog';
import {
  CEREMONY_ORDER,
  formatDatePt,
  formatKz,
  formatShortDate,
  PHASE_META,
} from '../utils/format';
import { SafeImage } from './SafeImage';
import { PensadorIcon, ProtocolScrollIcon, QuindaBasketIcon } from './AfricanMotifs';
import { EventAssistantPanel, getDaysUntil } from './EventAssistantPanel';
import { VendorHubView } from './VendorHubView';

interface DashboardViewProps {
  user: AuthUser;
  userToken: string;
  profile: CoupleProfile;
  tasks: CeremonyTask[];
  alambamentoItems: AlambamentoItem[];
  budgetItems: BudgetItem[];
  guests: Guest[];
  orders: Order[];
  packageRequests: PackageRequest[];
  savedDocuments: SavedDocument[];
  onCatalogChanged: (catalog: CatalogProduct[]) => void;
  onNotify: (msg: string) => void;
  onNavigate: (section: NavSection, managementTab?: ManagementTab) => void;
  onOpenStationery: (docType: DocumentType) => void;
  onOpenProfileModal: () => void;
  onLogoutUser: () => void;
  onToggleTask: (id: string) => void;
  onAddTask: (task: Omit<CeremonyTask, 'id'>) => void;
  onDeleteTask: (id: string) => void;
  onUpdatePhaseStatus: (phase: CeremonyPhase, status: PhaseSchedule['status']) => void;
}

const PHASE_STATUS_LABEL: Record<PhaseSchedule['status'], string> = {
  planeado: 'Planeado',
  em_curso: 'Em Curso',
  concluido: 'Concluído',
};

const PHASE_STATUS_COLOR: Record<PhaseSchedule['status'], string> = {
  planeado: 'text-[#66555A]',
  em_curso: 'text-[#9F1239]',
  concluido: 'text-[#166534]',
};

const PHASE_DOC_LINK: Record<CeremonyPhase, { docType: DocumentType; label: string }> = {
  apresentacao: { docType: 'carta_apresentacao', label: 'Criar Carta de Apresentação' },
  pedido: { docType: 'carta_pedido_alambamento', label: 'Criar Carta de Pedido' },
  alambamento: { docType: 'convite_pedido', label: 'Criar Convite de Alambamento' },
  casamento: { docType: 'convite_casamento', label: 'Criar Convite de Casamento' },
};

const TASK_CATEGORY_LABEL: Record<TaskCategory, string> = {
  protocolo: 'Protocolo',
  compras: 'Compras',
  contactos: 'Contactos',
  local: 'Local',
  documentos: 'Documentos',
};

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa',
};

type TaskFilter = 'etapa' | 'todas' | 'pendentes' | 'alertas' | 'concluidas';

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  userToken,
  profile,
  tasks,
  alambamentoItems,
  budgetItems,
  guests,
  orders,
  packageRequests,
  savedDocuments,
  onCatalogChanged,
  onNotify,
  onNavigate,
  onOpenStationery,
  onOpenProfileModal,
  onLogoutUser,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onUpdatePhaseStatus,
}) => {
  const [dashboardMode, setDashboardMode] = useState<'evento' | 'vendedor'>(
    user.accountType === 'vendedor' ? 'vendedor' : 'evento'
  );
  const [selectedPhase, setSelectedPhase] = useState<CeremonyPhase>('alambamento');
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('etapa');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState(profile.groomName);
  const [newTaskDueDate, setNewTaskDueDate] = useState(profile.phases.alambamento.date);
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('media');
  const [newTaskCategory, setNewTaskCategory] = useState<TaskCategory>('protocolo');
  const [newTaskReminderDays, setNewTaskReminderDays] = useState(7);

  const metrics = useMemo(() => {
    const paidBudget = budgetItems.reduce((sum, i) => sum + i.paidKz, 0);
    const alambDone = alambamentoItems.filter((i) => i.status !== 'por_comprar').length;
    const confirmedPeople = guests
      .filter((g) => g.status === 'confirmado')
      .reduce((sum, g) => sum + 1 + g.companions, 0);
    const totalPeople = guests.reduce((sum, g) => sum + 1 + g.companions, 0);

    return {
      paidBudget,
      alambDone,
      alambTotal: alambamentoItems.length,
      confirmedPeople,
      totalPeople,
      ordersCount: orders.length,
    };
  }, [budgetItems, alambamentoItems, guests, orders]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (taskFilter === 'etapa') return t.phase === selectedPhase;
      if (taskFilter === 'pendentes') return !t.completed;
      if (taskFilter === 'concluidas') return t.completed;
      if (taskFilter === 'alertas') {
        if (t.completed) return false;
        const d = getDaysUntil(t.dueDate);
        return d <= (t.reminderDaysBefore ?? 7);
      }
      return true;
    });
  }, [tasks, taskFilter, selectedPhase]);

  const handleSelectPhase = (phase: CeremonyPhase) => {
    setSelectedPhase(phase);
    setTaskFilter('etapa');
    setNewTaskDueDate(profile.phases[phase].date);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    onAddTask({
      phase: selectedPhase,
      title: newTaskTitle.trim(),
      assignee: newTaskAssignee.trim() || 'Noivos',
      dueDate: newTaskDueDate || profile.phases[selectedPhase].date,
      completed: false,
      priority: newTaskPriority,
      category: newTaskCategory,
      reminderDaysBefore: newTaskReminderDays,
    });
    setNewTaskTitle('');
    onNotify('Tarefa e lembrete adicionados à agenda.');
  };

  const currentPhaseSchedule = profile.phases[selectedPhase];

  return (
    <div className="space-y-6">
      {/* Authenticated User Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EAE1D5]">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#66555A]">
          <span>
            {user.accountType === 'vendedor' ? 'Conta de Vendedor' : 'Conta Familiar'} de{' '}
            <span className="font-semibold text-[#260A14]">{user.name}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>{user.email}</span>
          {user.accountType === 'vendedor' && user.storeName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#9F1239]">{user.storeName}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {user.accountType === 'vendedor' && (
            <div className="inline-flex items-center p-0.5 bg-[#F6F0E6] border border-[#EAE1D5] rounded-full">
              <button
                type="button"
                onClick={() => setDashboardMode('vendedor')}
                className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-full cursor-pointer ${
                  dashboardMode === 'vendedor'
                    ? 'bg-[#260A14] text-[#E8C574]'
                    : 'text-[#66555A] hover:text-[#260A14]'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Minha Loja</span>
              </button>
              <button
                type="button"
                onClick={() => setDashboardMode('evento')}
                className={`px-3 py-1 text-xs font-semibold rounded-full cursor-pointer ${
                  dashboardMode === 'evento'
                    ? 'bg-[#260A14] text-[#E8C574]'
                    : 'text-[#66555A] hover:text-[#260A14]'
                }`}
              >
                <span>Planeamento &amp; Compras</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onLogoutUser}
            className="text-xs font-semibold text-[#66555A] hover:text-[#9F1239] transition-colors cursor-pointer"
          >
            Terminar Sessão
          </button>
        </div>
      </div>

      {/* VENDOR MODE */}
      {user.accountType === 'vendedor' && dashboardMode === 'vendedor' ? (
        <VendorHubView
          user={user}
          userToken={userToken}
          onCatalogChanged={onCatalogChanged}
          onNavigateToStore={() => onNavigate('loja')}
          onNotify={onNotify}
        />
      ) : (
        <>
          {/* Compact Celebratory Couple Hero Banner */}
          <section className="relative rounded-2xl overflow-hidden border border-[#EAE1D5] bg-[#260A14]">
            <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />
            <div className="relative min-h-[215px] flex flex-col justify-between p-5 sm:p-7">
              <div className="absolute inset-0">
                <SafeImage
                  src={HERO_IMAGE_PATH}
                  alt="Mesa cerimonial de Alambamento e Casamento em Angola com panos de Samakaka e flores brancas"
                  title="Cerimónia Tradicional e Casamento"
                  subtitle="PatePortas · Angola"
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-r from-[#260A14]/94 via-[#260A14]/76 to-[#260A14]/30"
                  aria-hidden="true"
                />
              </div>

              <div className="relative z-10 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#E8C574] font-medium">
                  <span>
                    {profile.municipality}, {profile.province}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Alambamento {formatShortDate(profile.phases.alambamento.date)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Casamento {formatShortDate(profile.phases.casamento.date)}</span>
                </div>

                <h1 className="mt-2 font-serif text-2xl sm:text-4xl font-semibold text-white tracking-tight leading-tight">
                  {profile.groomName}{' '}
                  <span className="italic text-[#E8C574] font-medium">&amp;</span>{' '}
                  {profile.brideName}
                </h1>

                <p className="mt-2 text-xs sm:text-sm text-white/85 leading-relaxed max-w-xl">
                  Etapa em foco:{' '}
                  <strong className="text-white font-semibold">
                    {PHASE_META[selectedPhase].label}
                  </strong>{' '}
                  ({formatDatePt(currentPhaseSchedule.date)}) · Porta-vozes:{' '}
                  {profile.groomSpokesperson} &amp; {profile.brideSpokesperson}
                </p>
              </div>

              <div className="relative z-10 mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('pacotes')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#BE123C] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Solicitar Pacote PatePortas</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('papelaria')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Documentação Oficial</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenProfileModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-white/12 hover:bg-white/22 backdrop-blur-sm border border-white/25 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-[#E8C574]" aria-hidden="true" />
                  <span>Dados do Casal</span>
                </button>
              </div>
            </div>
          </section>

          {/* Event Assistant + Progress Bar + Unfinished Task Alerts */}
          <EventAssistantPanel
            profile={profile}
            tasks={tasks}
            alambamentoItems={alambamentoItems}
            budgetItems={budgetItems}
            guests={guests}
            packageRequests={packageRequests}
            savedDocuments={savedDocuments}
            onToggleTask={onToggleTask}
            onNavigate={onNavigate}
            onOpenStationery={onOpenStationery}
          />

          {/* Compact 4-Column KPI Strip */}
          <section aria-label="Indicadores principais" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('gestao', 'listas')}
              className="text-left bg-white border border-[#EAE1D5] hover:border-[#C8942E] rounded-xl p-4 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#66555A]">
                <span>Listas de Dote</span>
                <QuindaBasketIcon size={15} className="text-[#9F1239]" />
              </div>
              <p className="mt-1.5 font-mono text-lg font-semibold text-[#260A14] tabular-nums">
                {metrics.alambDone} de {metrics.alambTotal} itens
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#9F1239]">
                {metrics.alambTotal - metrics.alambDone} por adquirir
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('gestao', 'orcamento')}
              className="text-left bg-white border border-[#EAE1D5] hover:border-[#C8942E] rounded-xl p-4 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <p className="text-xs font-medium text-[#66555A]">Orçamento Executado</p>
              <p className="mt-1.5 font-mono text-lg font-semibold text-[#260A14] tabular-nums">
                {formatKz(metrics.paidBudget)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#66555A] font-mono tabular-nums">
                Teto: {formatKz(profile.totalBudgetKz)}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('gestao', 'convidados')}
              className="text-left bg-white border border-[#EAE1D5] hover:border-[#C8942E] rounded-xl p-4 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <p className="text-xs font-medium text-[#66555A]">Convidados Confirmados</p>
              <p className="mt-1.5 font-mono text-lg font-semibold text-[#260A14] tabular-nums">
                {metrics.confirmedPeople} / {metrics.totalPeople}
              </p>
              <p className="mt-0.5 text-[11px] text-[#66555A]">Famílias e mais-velhos</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('pacotes')}
              className="text-left bg-white border border-[#EAE1D5] hover:border-[#C8942E] rounded-xl p-4 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#66555A]">
                <span>Pedidos &amp; Registos</span>
                <ProtocolScrollIcon size={15} className="text-[#C8942E]" />
              </div>
              <p className="mt-1.5 font-mono text-lg font-semibold text-[#260A14] tabular-nums">
                {packageRequests.length} {packageRequests.length === 1 ? 'pedido' : 'pedidos'} ·{' '}
                {savedDocuments.length} docs
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#C8942E]">
                {metrics.ordersCount} encomenda(s) na loja
              </p>
            </button>
          </section>

          {/* 4 Ceremonies Journey & Full Tasks + Reminders App */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F1239]">
                  <PensadorIcon size={16} />
                  <span>Gestão de Tarefas, Lembretes e 4 Cerimónias</span>
                </div>
                <h2 className="mt-0.5 text-2xl font-semibold text-[#260A14]">
                  Agenda Protocolar &amp; Controlo de Tarefas
                </h2>
              </div>
              <p className="text-xs text-[#66555A]">
                Adicione tarefas com prioridade, categoria e dias de lembrete antecipado.
              </p>
            </div>

            {/* Compact 4-Phase Interactive Selector Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {CEREMONY_ORDER.map((phase) => {
                const meta = PHASE_META[phase];
                const sched = profile.phases[phase];
                const phaseList = tasks.filter((t) => t.phase === phase);
                const doneCount = phaseList.filter((t) => t.completed).length;
                const overdueInPhase = phaseList.filter(
                  (t) => !t.completed && getDaysUntil(t.dueDate) < 0
                ).length;
                const active = selectedPhase === phase;

                return (
                  <button
                    key={phase}
                    type="button"
                    onClick={() => handleSelectPhase(phase)}
                    className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#260A14] text-white border-[#260A14]'
                        : 'bg-white text-[#1F1216] border-[#EAE1D5] hover:border-[#C8942E]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-mono font-semibold ${active ? 'text-[#E8C574]' : 'text-[#9F1239]'}`}>
                        {meta.index}.
                      </span>
                      <span className={`font-medium ${active ? 'text-[#E8C574]' : PHASE_STATUS_COLOR[sched.status]}`}>
                        {PHASE_STATUS_LABEL[sched.status]}
                      </span>
                    </div>
                    <h3 className={`mt-1.5 font-serif text-base font-semibold ${active ? 'text-white' : 'text-[#260A14]'}`}>
                      {meta.label}
                    </h3>
                    <p className={`mt-0.5 text-[11px] font-mono tabular-nums ${active ? 'text-white/75' : 'text-[#66555A]'}`}>
                      {formatShortDate(sched.date)}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums">
                      <span className={active ? 'text-white/80' : 'text-[#66555A]'}>
                        {doneCount}/{phaseList.length} tarefas
                      </span>
                      {overdueInPhase > 0 && (
                        <span className={active ? 'text-[#FCA5A5] font-semibold' : 'text-[#B91C1C] font-semibold'}>
                          {overdueInPhase} atraso
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Phase & Full Tasks + Reminders Workspace */}
            <div className="bg-white border border-[#EAE1D5] rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#EAE1D5]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#66555A]">
                    <span className="font-mono font-semibold text-[#9F1239]">
                      Etapa {PHASE_META[selectedPhase].index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDatePt(currentPhaseSchedule.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{currentPhaseSchedule.location}</span>
                  </div>
                  <h3 className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-[#260A14]">
                    {PHASE_META[selectedPhase].label}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenStationery(PHASE_DOC_LINK[selectedPhase].docType)}
                    className="px-3.5 py-2 text-xs font-semibold text-[#9F1239] bg-[#9F1239]/8 hover:bg-[#9F1239] hover:text-white rounded-full transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {PHASE_DOC_LINK[selectedPhase].label}
                  </button>

                  <select
                    aria-label="Estado da etapa"
                    value={currentPhaseSchedule.status}
                    onChange={(e) =>
                      onUpdatePhaseStatus(selectedPhase, e.target.value as PhaseSchedule['status'])
                    }
                    className="px-3 py-2 text-xs font-medium bg-[#FDFBF7] border border-[#EAE1D5] rounded-full text-[#260A14] focus:outline-none focus:border-[#9F1239]"
                  >
                    <option value="planeado">Estado: Planeado</option>
                    <option value="em_curso">Estado: Em Curso</option>
                    <option value="concluido">Estado: Concluído</option>
                  </select>
                </div>
              </div>

              {/* Add Task + Reminder Form */}
              <form
                onSubmit={handleCreateTask}
                className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center bg-[#FDFBF7] p-3.5 rounded-xl border border-[#EAE1D5]"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder={`Nova tarefa para ${PHASE_META[selectedPhase].label}...`}
                  className="md:col-span-4 px-3 py-2 text-xs sm:text-sm bg-white border border-[#EAE1D5] rounded-lg text-[#260A14] focus:outline-none focus:border-[#9F1239]"
                />
                <input
                  type="text"
                  value={newTaskAssignee}
                  onChange={(e) => setNewTaskAssignee(e.target.value)}
                  placeholder="Responsável"
                  className="md:col-span-2 px-3 py-2 text-xs sm:text-sm bg-white border border-[#EAE1D5] rounded-lg text-[#260A14] focus:outline-none focus:border-[#9F1239]"
                />
                <select
                  aria-label="Categoria da tarefa"
                  value={newTaskCategory}
                  onChange={(e) => setNewTaskCategory(e.target.value as TaskCategory)}
                  className="md:col-span-2 px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg text-[#260A14]"
                >
                  {(Object.keys(TASK_CATEGORY_LABEL) as TaskCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {TASK_CATEGORY_LABEL[cat]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Prioridade e lembrete"
                  value={`${newTaskPriority}:${newTaskReminderDays}`}
                  onChange={(e) => {
                    const [prio, rem] = e.target.value.split(':');
                    setNewTaskPriority(prio as TaskPriority);
                    setNewTaskReminderDays(Number(rem));
                  }}
                  className="md:col-span-2 px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg text-[#260A14]"
                >
                  <option value="alta:7">Alta · Avisar 7d antes</option>
                  <option value="alta:3">Alta · Avisar 3d antes</option>
                  <option value="media:7">Média · Avisar 7d antes</option>
                  <option value="baixa:14">Baixa · Avisar 14d antes</option>
                </select>
                <input
                  type="date"
                  aria-label="Data limite"
                  value={newTaskDueDate}
                  onChange={(e) => setNewTaskDueDate(e.target.value)}
                  className="md:col-span-1 px-2 py-2 text-xs font-mono bg-white border border-[#EAE1D5] rounded-lg text-[#260A14]"
                />
                <button
                  type="submit"
                  className="md:col-span-1 inline-flex items-center justify-center gap-1 py-2 px-3 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-lg transition-colors cursor-pointer"
                  aria-label="Adicionar tarefa"
                >
                  <Plus className="w-4 h-4" />
                  <span className="md:hidden">Adicionar</span>
                </button>
              </form>

              {/* Task Filter Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['etapa', `Etapa: ${PHASE_META[selectedPhase].shortLabel}`],
                      ['todas', `Todas (${tasks.length})`],
                      ['alertas', 'Alertas & Prazos'],
                      ['pendentes', 'Por Concluir'],
                      ['concluidas', 'Concluídas'],
                    ] as Array<[TaskFilter, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTaskFilter(key)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                        taskFilter === key
                          ? 'bg-[#260A14] text-[#E8C574]'
                          : 'bg-[#F6F0E6] text-[#66555A] hover:text-[#260A14]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-mono text-[#66555A] tabular-nums">
                  {filteredTasks.filter((t) => t.completed).length}/{filteredTasks.length} concluídas
                </span>
              </div>

              {/* Task List */}
              {filteredTasks.length === 0 ? (
                <div className="py-8 text-center border border-dashed border-[#EAE1D5] rounded-xl text-xs text-[#66555A]">
                  Nenhuma tarefa neste filtro. Adicione uma nova tarefa e lembrete acima.
                </div>
              ) : (
                <div className="divide-y divide-[#EAE1D5]/80 border-t border-b border-[#EAE1D5]/80">
                  {filteredTasks.map((task) => {
                    const daysLeft = getDaysUntil(task.dueDate);
                    const isOverdue = !task.completed && daysLeft < 0;
                    const isSoon = !task.completed && daysLeft >= 0 && daysLeft <= (task.reminderDaysBefore ?? 7);

                    return (
                      <div
                        key={task.id}
                        className={`py-3 flex items-start justify-between gap-3 px-2 rounded-lg transition-colors ${
                          isOverdue
                            ? 'bg-[#B91C1C]/4'
                            : isSoon
                            ? 'bg-[#C8942E]/6'
                            : 'hover:bg-[#FDFBF7]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          className="flex items-start gap-3 text-left flex-1 cursor-pointer min-w-0"
                        >
                          {task.completed ? (
                            <CheckSquare
                              className="w-5 h-5 text-[#166534] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Square
                              className={`w-5 h-5 shrink-0 mt-0.5 ${
                                isOverdue ? 'text-[#B91C1C]' : 'text-[#66555A]'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium ${
                                task.completed
                                  ? 'line-through text-[#66555A]'
                                  : 'text-[#260A14]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#66555A] mt-0.5">
                              <span>{PHASE_META[task.phase].shortLabel}</span>
                              <span>·</span>
                              <span>{task.assignee}</span>
                              <span>·</span>
                              <span className="font-mono">Prazo: {formatShortDate(task.dueDate)}</span>
                              {task.category && (
                                <>
                                  <span>·</span>
                                  <span>{TASK_CATEGORY_LABEL[task.category]}</span>
                                </>
                              )}
                              {task.priority && (
                                <>
                                  <span>·</span>
                                  <span
                                    className={
                                      task.priority === 'alta'
                                        ? 'font-semibold text-[#9F1239]'
                                        : ''
                                    }
                                  >
                                    Prioridade {PRIORITY_LABEL[task.priority]}
                                  </span>
                                </>
                              )}
                              {isOverdue && (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C]">
                                  <AlertCircle className="w-3 h-3" />
                                  Atrasada ({Math.abs(daysLeft)}d)
                                </span>
                              )}
                              {isSoon && (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
                                  <Bell className="w-3 h-3" />
                                  Lembrete: {daysLeft === 0 ? 'Hoje' : `em ${daysLeft}d`}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          aria-label={`Remover tarefa ${task.title}`}
                          onClick={() => onDeleteTask(task.id)}
                          className="p-1.5 text-[#66555A] hover:text-[#B91C1C] rounded-md cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
