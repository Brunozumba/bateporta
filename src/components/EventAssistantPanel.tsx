import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  PhoneCall,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  AlambamentoItem,
  BudgetItem,
  CeremonyTask,
  CoupleProfile,
  DocumentType,
  Guest,
  ManagementTab,
  NavSection,
  PackageRequest,
  SavedDocument,
} from '../types';
import { CEREMONY_ORDER, formatKz, formatShortDate, PHASE_META } from '../utils/format';

interface EventAssistantPanelProps {
  profile: CoupleProfile;
  tasks: CeremonyTask[];
  alambamentoItems: AlambamentoItem[];
  budgetItems: BudgetItem[];
  guests: Guest[];
  packageRequests: PackageRequest[];
  savedDocuments: SavedDocument[];
  onToggleTask: (id: string) => void;
  onNavigate: (section: NavSection, managementTab?: ManagementTab) => void;
  onOpenStationery: (docType: DocumentType) => void;
}

export function getDaysUntil(isoDate: string): number {
  if (!isoDate) return 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  const target = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export const EventAssistantPanel: React.FC<EventAssistantPanelProps> = ({
  profile,
  tasks,
  alambamentoItems,
  budgetItems,
  guests,
  packageRequests,
  savedDocuments,
  onToggleTask,
  onNavigate,
  onOpenStationery,
}) => {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const analytics = useMemo(() => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.completed).length;

    const overdueTasks = tasks.filter((t) => !t.completed && getDaysUntil(t.dueDate) < 0);
    const approachingTasks = tasks.filter((t) => {
      if (t.completed) return false;
      const days = getDaysUntil(t.dueDate);
      const lead = t.reminderDaysBefore ?? 7;
      return days >= 0 && days <= lead;
    });

    const totalDoteItems = alambamentoItems.length;
    const unboughtItems = alambamentoItems.filter((i) => i.status === 'por_comprar');
    const unboughtValueKz = unboughtItems.reduce((sum, i) => sum + i.estimatedPriceKz, 0);
    const acquiredDoteItems = totalDoteItems - unboughtItems.length;

    const plannedBudgetKz = budgetItems.reduce((sum, b) => sum + b.plannedKz, 0);
    const paidBudgetKz = budgetItems.reduce((sum, b) => sum + b.paidKz, 0);
    const remainingBudgetKz = Math.max(0, plannedBudgetKz - paidBudgetKz);

    const pendingGuests = guests.filter((g) => g.status === 'pendente');
    const pendingContactTasks = tasks.filter(
      (t) => !t.completed && (t.category === 'contactos' || t.title.toLowerCase().includes('contact'))
    );
    const totalContactsRemaining = pendingGuests.length + pendingContactTasks.length;

    const confirmedGuestsCount = guests.filter((g) => g.status === 'confirmado').length;
    const totalGuestsCount = guests.length;

    // Next upcoming ceremony & final Casamento countdown
    const upcomingPhases = CEREMONY_ORDER.map((phase) => ({
      phase,
      days: getDaysUntil(profile.phases[phase].date),
      status: profile.phases[phase].status,
      date: profile.phases[phase].date,
    })).filter((p) => p.status !== 'concluido');

    const nextCeremony = upcomingPhases[0] || {
      phase: 'casamento' as const,
      days: getDaysUntil(profile.phases.casamento.date),
      status: profile.phases.casamento.status,
      date: profile.phases.casamento.date,
    };
    const daysToCasamento = getDaysUntil(profile.phases.casamento.date);

    // Weighted overall readiness progress (0 - 100)
    const taskScore = totalTasks > 0 ? completedTasks / totalTasks : 1;
    const doteScore = totalDoteItems > 0 ? acquiredDoteItems / totalDoteItems : 1;
    const budgetScore = plannedBudgetKz > 0 ? Math.min(1, paidBudgetKz / plannedBudgetKz) : 1;
    const guestScore = totalGuestsCount > 0 ? confirmedGuestsCount / totalGuestsCount : 1;
    const overallProgress = Math.round(
      (taskScore * 0.35 + doteScore * 0.25 + budgetScore * 0.25 + guestScore * 0.15) * 100
    );

    // Proactive Assistant Recommendations
    const recommendations: Array<{
      id: string;
      urgency: 'critico' | 'atencao' | 'info';
      title: string;
      detail: string;
      actionLabel: string;
      onAction: () => void;
    }> = [];

    if (overdueTasks.length > 0) {
      recommendations.push({
        id: 'rec-overdue',
        urgency: 'critico',
        title: `${overdueTasks.length} ${overdueTasks.length === 1 ? 'tarefa em atraso' : 'tarefas em atraso'} requerem atenção imediata`,
        detail: `Mais urgente: "${overdueTasks[0].title}" (prazo ${formatShortDate(overdueTasks[0].dueDate)}).`,
        actionLabel: 'Ver Notificações',
        onAction: () => setNotificationsOpen(true),
      });
    }

    if (unboughtItems.length > 0) {
      recommendations.push({
        id: 'rec-dote',
        urgency: unboughtItems.length >= 4 ? 'atencao' : 'info',
        title: `Faltam adquirir ${unboughtItems.length} itens das Listas de Apresentação & Dote`,
        detail: `Estimativa restante de ${formatKz(unboughtValueKz)}. Pode adquirir na Boutique ou solicitar compra integral à PatePortas.`,
        actionLabel: 'Ir à Boutique',
        onAction: () => onNavigate('loja'),
      });
    }

    if (totalContactsRemaining > 0) {
      recommendations.push({
        id: 'rec-contacts',
        urgency: 'atencao',
        title: `${totalContactsRemaining} contacto(s) e confirmações de presença pendentes`,
        detail: `${pendingGuests.length} convidado(s) aguardam confirmação RSVP e ${pendingContactTasks.length} tarefa(s) de contacto estão abertas.`,
        actionLabel: 'Gerir Convidados',
        onAction: () => onNavigate('gestao', 'convidados'),
      });
    }

    if (remainingBudgetKz > 0) {
      recommendations.push({
        id: 'rec-budget',
        urgency: 'info',
        title: `Saldo orçamental por liquidar: ${formatKz(remainingBudgetKz)}`,
        detail: `Já liquidou ${formatKz(paidBudgetKz)} de ${formatKz(plannedBudgetKz)} planeados até ao momento.`,
        actionLabel: 'Abrir Orçamento',
        onAction: () => onNavigate('gestao', 'orcamento'),
      });
    }

    if (!savedDocuments.some((d) => d.type === 'carta_casamento' || d.type === 'convite_casamento')) {
      recommendations.push({
        id: 'rec-docs',
        urgency: 'info',
        title: 'Convites e Carta de Casamento ainda não emitidos',
        detail: 'Utilize o Estúdio de Documentação Oficial para gerar e descarregar os seus modelos.',
        actionLabel: 'Emitir Documentos',
        onAction: () => onOpenStationery('carta_casamento'),
      });
    }

    if (packageRequests.length === 0) {
      recommendations.push({
        id: 'rec-pkg',
        urgency: 'info',
        title: 'Precisa de apoio operacional da equipa PatePortas?',
        detail: 'Solicite um pacote chave-na-mão ou plano personalizado com entrega do dote.',
        actionLabel: 'Ver Pacotes',
        onAction: () => onNavigate('pacotes'),
      });
    }

    return {
      totalTasks,
      completedTasks,
      overdueTasks,
      approachingTasks,
      unboughtItems,
      unboughtValueKz,
      totalDoteItems,
      plannedBudgetKz,
      paidBudgetKz,
      remainingBudgetKz,
      pendingGuests,
      pendingContactTasks,
      totalContactsRemaining,
      nextCeremony,
      daysToCasamento,
      overallProgress,
      recommendations: recommendations.slice(0, 4),
    };
  }, [profile, tasks, alambamentoItems, budgetItems, guests, packageRequests, savedDocuments]);

  const activeAlerts = useMemo(() => {
    const list = [
      ...analytics.overdueTasks.map((t) => ({
        task: t,
        kind: 'overdue' as const,
        days: getDaysUntil(t.dueDate),
      })),
      ...analytics.approachingTasks.map((t) => ({
        task: t,
        kind: 'approaching' as const,
        days: getDaysUntil(t.dueDate),
      })),
    ];
    return list.filter((item) => !dismissedIds.includes(item.task.id));
  }, [analytics.overdueTasks, analytics.approachingTasks, dismissedIds]);

  return (
    <section className="space-y-4">
      {/* Urgent Unfinished Tasks Alert Strip */}
      {activeAlerts.length > 0 && (
        <div
          role="alert"
          className="bg-[#9F1239]/8 border border-[#9F1239]/30 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#9F1239] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div className="text-xs sm:text-sm text-[#260A14]">
              <span className="font-semibold text-[#9F1239]">
                Alerta de Tarefas ({activeAlerts.length}):
              </span>{' '}
              {analytics.overdueTasks.length > 0 && (
                <span>
                  <strong>{analytics.overdueTasks.length}</strong> em atraso
                  {analytics.approachingTasks.length > 0 ? ' e ' : '.'}
                </span>
              )}
              {analytics.approachingTasks.length > 0 && (
                <span>
                  <strong>{analytics.approachingTasks.length}</strong> a aproximar-se do prazo sem
                  conclusão.
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNotificationsOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {notificationsOpen ? 'Ocultar Notificações' : `Ver Lembretes (${activeAlerts.length})`}
            </span>
          </button>
        </div>
      )}

      {/* Expandable Reminders & Notifications Drawer */}
      {notificationsOpen && (
        <div className="bg-white border border-[#C8942E]/50 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#EAE1D5]">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
              <h3 className="font-serif text-base font-semibold text-[#260A14]">
                Central de Notificações e Lembretes de Prazo
              </h3>
            </div>
            <button
              type="button"
              aria-label="Fechar notificações"
              onClick={() => setNotificationsOpen(false)}
              className="p-1 text-[#66555A] hover:text-[#260A14] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activeAlerts.length === 0 ? (
            <p className="text-xs text-[#166534] py-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Todas as tarefas prioritárias estão dentro do prazo ou concluídas.</span>
            </p>
          ) : (
            <div className="divide-y divide-[#EAE1D5]">
              {activeAlerts.map(({ task, kind, days }) => (
                <div
                  key={task.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`font-semibold ${
                          kind === 'overdue' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                        }`}
                      >
                        {kind === 'overdue'
                          ? `Atrasada há ${Math.abs(days)} dia(s)`
                          : days === 0
                          ? 'Vence hoje'
                          : `Faltam ${days} dia(s)`}
                      </span>
                      <span className="text-[#66555A]">·</span>
                      <span className="text-[#66555A]">{PHASE_META[task.phase].shortLabel}</span>
                      <span className="text-[#66555A]">·</span>
                      <span className="text-[#66555A]">Responsável: {task.assignee}</span>
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-[#260A14]">{task.title}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-full cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Concluir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDismissedIds((prev) => [...prev, task.id])}
                      className="px-2.5 py-1.5 text-[11px] font-medium text-[#66555A] hover:text-[#260A14] bg-[#F6F0E6] rounded-full cursor-pointer"
                    >
                      Adiar aviso
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Progress Bar + Remaining Breakdown + Event Assistant */}
      <div className="bg-white border border-[#EAE1D5] rounded-2xl p-5 sm:p-6 space-y-5">
        {/* Top Progress Header & Bar */}
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F1239]">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>Assistente de Eventos &amp; Progresso Geral</span>
              </div>
              <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-semibold text-[#260A14]">
                Estado de Preparação até à Conclusão do Evento
              </h2>
            </div>

            <div className="flex items-baseline gap-2 shrink-0">
              <span className="font-mono text-2xl sm:text-3xl font-bold text-[#260A14] tabular-nums">
                {analytics.overallProgress}%
              </span>
              <span className="text-xs text-[#66555A]">concluído</span>
            </div>
          </div>

          {/* Segmented Progress Track */}
          <div
            role="progressbar"
            aria-valuenow={analytics.overallProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progresso global do evento"
            className="w-full h-3.5 bg-[#F6F0E6] rounded-full overflow-hidden border border-[#EAE1D5]"
          >
            <div
              className="h-full bg-gradient-to-r from-[#9F1239] via-[#B45309] to-[#C8942E] rounded-full transition-all duration-500"
              style={{ width: `${Math.max(4, analytics.overallProgress)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#66555A]">
            <span>
              Tarefas: <strong className="text-[#260A14]">{analytics.completedTasks}/{analytics.totalTasks}</strong>
            </span>
            <span>
              Dote: <strong className="text-[#260A14]">{analytics.totalDoteItems - analytics.unboughtItems.length}/{analytics.totalDoteItems}</strong>
            </span>
            <span>
              Pago: <strong className="text-[#260A14] font-mono">{formatKz(analytics.paidBudgetKz)}</strong>
            </span>
            <span>
              Próxima etapa:{' '}
              <strong className="text-[#9F1239]">
                {PHASE_META[analytics.nextCeremony.phase].shortLabel} ({formatShortDate(analytics.nextCeremony.date)})
              </strong>
            </span>
          </div>
        </div>

        {/* 4 Concrete "What Remains" Cards: Time, Money, Items to Buy, Contacts */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-[#FDFBF7] border border-[#EAE1D5] space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#66555A]">
              <span>Tempo Restante</span>
              <CalendarClock className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
            </div>
            <p className="font-mono text-lg font-bold text-[#260A14] tabular-nums">
              {analytics.nextCeremony.days > 0
                ? `${analytics.nextCeremony.days} dias`
                : analytics.nextCeremony.days === 0
                ? 'Hoje'
                : 'Em curso'}
            </p>
            <p className="text-[11px] text-[#66555A]">
              Para {PHASE_META[analytics.nextCeremony.phase].shortLabel} · Casamento em{' '}
              {Math.max(0, analytics.daysToCasamento)} d
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('gestao', 'orcamento')}
            className="text-left p-3.5 rounded-xl bg-[#FDFBF7] border border-[#EAE1D5] hover:border-[#C8942E] transition-colors space-y-1 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#66555A]">
              <span>Dinheiro em Falta</span>
              <Coins className="w-4 h-4 text-[#C8942E]" aria-hidden="true" />
            </div>
            <p className="font-mono text-lg font-bold text-[#260A14] tabular-nums truncate">
              {formatKz(analytics.remainingBudgetKz)}
            </p>
            <p className="text-[11px] text-[#66555A]">
              Por liquidar de {formatKz(analytics.plannedBudgetKz)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('gestao', 'listas')}
            className="text-left p-3.5 rounded-xl bg-[#FDFBF7] border border-[#EAE1D5] hover:border-[#C8942E] transition-colors space-y-1 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#66555A]">
              <span>Falta Comprar</span>
              <ShoppingBag className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
            </div>
            <p className="font-mono text-lg font-bold text-[#260A14] tabular-nums">
              {analytics.unboughtItems.length} itens
            </p>
            <p className="text-[11px] text-[#9F1239] font-mono tabular-nums">
              Est. {formatKz(analytics.unboughtValueKz)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('gestao', 'convidados')}
            className="text-left p-3.5 rounded-xl bg-[#FDFBF7] border border-[#EAE1D5] hover:border-[#C8942E] transition-colors space-y-1 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#66555A]">
              <span>Falta Contactar</span>
              <PhoneCall className="w-4 h-4 text-[#260A14]" aria-hidden="true" />
            </div>
            <p className="font-mono text-lg font-bold text-[#260A14] tabular-nums">
              {analytics.totalContactsRemaining} pendentes
            </p>
            <p className="text-[11px] text-[#66555A]">
              {analytics.pendingGuests.length} RSVP · {analytics.pendingContactTasks.length} tarefas
            </p>
          </button>
        </div>

        {/* Event Assistant Actionable Next Steps */}
        {analytics.recommendations.length > 0 && (
          <div className="pt-4 border-t border-[#EAE1D5] space-y-2.5">
            <p className="text-xs font-semibold text-[#260A14]">
              Recomendações do Assistente de Eventos (Próximos Passos)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {analytics.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className={`p-3 rounded-xl border flex items-start justify-between gap-3 ${
                    rec.urgency === 'critico'
                      ? 'bg-[#9F1239]/5 border-[#9F1239]/25'
                      : rec.urgency === 'atencao'
                      ? 'bg-[#C8942E]/6 border-[#C8942E]/30'
                      : 'bg-[#FDFBF7] border-[#EAE1D5]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#260A14] leading-snug">{rec.title}</p>
                    <p className="text-[11px] text-[#66555A] mt-0.5 leading-relaxed">{rec.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={rec.onAction}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#260A14] bg-white border border-[#EAE1D5] hover:border-[#9F1239] hover:text-[#9F1239] rounded-full whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{rec.actionLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
