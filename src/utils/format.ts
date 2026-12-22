import {
  AlambamentoStatus,
  BudgetStatus,
  CeremonyPhase,
  DocumentType,
  GuestSide,
  PackageRequestStatus,
  PaymentMethod,
  RsvpStatus,
  StationeryTheme,
} from '../types';

export function formatKz(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('pt-PT')} Kz`;
}

export function formatDatePt(isoDate: string): string {
  if (!isoDate) return 'Por definir';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const PHASE_META: Record<
  CeremonyPhase,
  { index: string; label: string; shortLabel: string; summary: string }
> = {
  apresentacao: {
    index: '01',
    label: 'Apresentação',
    shortLabel: 'Apresentação',
    summary: 'Encontro formal de conhecimento entre as duas famílias, carta de apresentação e lista de cortesia caso a tradição exija.',
  },
  pedido: {
    index: '02',
    label: 'Pedido & Carta',
    shortLabel: 'Pedido',
    summary: 'Entrega solene da Carta de Pedido aos mais-velhos e receção oficial da lista do dote.',
  },
  alambamento: {
    index: '03',
    label: 'Alambamento',
    shortLabel: 'Alambamento',
    summary: 'Cerimónia tradicional angolana de entrega do dote, bênção familiar e celebração das famílias.',
  },
  casamento: {
    index: '04',
    label: 'Casamento',
    shortLabel: 'Casamento',
    summary: 'Registo civil, bênção religiosa e receção de copo-d’água com todos os convidados.',
  },
};

export const CEREMONY_ORDER: CeremonyPhase[] = [
  'apresentacao',
  'pedido',
  'alambamento',
  'casamento',
];

export const ANGOLA_PROVINCES: string[] = [
  'Luanda',
  'Benguela',
  'Huíla',
  'Huambo',
  'Cabinda',
  'Namibe',
  'Cuanza Sul',
  'Cuanza Norte',
  'Malanje',
  'Uíge',
  'Bié',
  'Zaire',
  'Lunda Norte',
  'Lunda Sul',
  'Moxico',
  'Cunene',
  'Cuando Cubango',
  'Bengo',
];

export function getDeliveryFeeKz(province: string, subtotalKz: number): number {
  if (subtotalKz <= 0) return 0;
  if (province === 'Luanda') {
    return subtotalKz >= 500000 ? 0 : 15000;
  }
  if (['Benguela', 'Huambo', 'Huíla', 'Cabinda', 'Namibe', 'Bengo'].includes(province)) {
    return subtotalKz >= 1200000 ? 0 : 35000;
  }
  return 45000;
}

export const ALAMBAMENTO_STATUS_LABEL: Record<AlambamentoStatus, string> = {
  por_comprar: 'Por Comprar',
  comprado: 'Comprado',
  entregue: 'Entregue',
};

export const BUDGET_STATUS_LABEL: Record<BudgetStatus, string> = {
  pendente: 'Pendente',
  parcial: 'Parcial',
  pago: 'Pago',
};

export const GUEST_SIDE_LABEL: Record<GuestSide, string> = {
  noivo: 'Família do Noivo',
  noiva: 'Família da Noiva',
  mais_velhos: 'Mais-Velhos & Protocolo',
  amigos: 'Amigos & Padrinhos',
};

export const RSVP_STATUS_LABEL: Record<RsvpStatus, string> = {
  confirmado: 'Confirmado',
  pendente: 'Pendente',
  recusado: 'Não Comparece',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  multicaixa_express: 'Multicaixa Express',
  referencia_bancaria: 'Referência Bancária (BAI / BFA)',
  transferencia_iban: 'Transferência IBAN',
  pagamento_entrega: 'Pagamento na Entrega',
};

export const DOCUMENT_TYPE_META: Record<
  DocumentType,
  { label: string; category: 'Cartas Oficiais' | 'Convites' | 'Cartões'; description: string }
> = {
  carta_apresentacao: {
    label: 'Carta de Apresentação',
    category: 'Cartas Oficiais',
    description: 'Comunicação formal da família do noivo solicitando data para o encontro de apresentação.',
  },
  carta_pedido_alambamento: {
    label: 'Carta de Pedido & Alambamento',
    category: 'Cartas Oficiais',
    description: 'Carta protocolar dirigida aos pais e mais-velhos para pedido de noivado e dote.',
  },
  carta_casamento: {
    label: 'Carta de Participação de Casamento',
    category: 'Cartas Oficiais',
    description: 'Carta solene de participação e bênção familiar para a cerimónia civil e religiosa.',
  },
  convite_pedido: {
    label: 'Convite de Pedido / Alambamento',
    category: 'Convites',
    description: 'Convite elegante para familiares e amigos com data, local, traje e confirmação.',
  },
  convite_casamento: {
    label: 'Convite de Casamento',
    category: 'Convites',
    description: 'Convite completo para cerimónia civil, religiosa e copo-d’água.',
  },
  cartao_agradecimento: {
    label: 'Cartão de Agradecimento',
    category: 'Cartões',
    description: 'Cartão de gratidão às famílias, mais-velhos, padrinhos e convidados presentes.',
  },
};

export const STATIONERY_THEME_LABEL: Record<StationeryTheme, string> = {
  bordo_ouro: 'Bordô Real & Ouro',
  marfim_classico: 'Marfim Minimalista',
  samakaka_tradicional: 'Samakaka Tradicional',
};

export const PACKAGE_REQUEST_STATUS_LABEL: Record<PackageRequestStatus, string> = {
  recebida: 'Solicitação Recebida',
  em_analise: 'Em Análise pela Equipa',
  proposta_enviada: 'Proposta Enviada',
  aprovada: 'Aprovada & Em Produção',
};

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
