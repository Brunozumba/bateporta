import React from 'react';
import { ArrowRight, ArrowUpRight, Check, Lock } from 'lucide-react';
import { DocumentType, NavSection } from '../types';
import { DOCUMENT_TYPE_META } from '../utils/format';
import {
  AfricanMotifDivider,
  ImbondeiroIcon,
  NgomaDrumIcon,
  PensadorIcon,
  ProtocolScrollIcon,
  QuindaBasketIcon,
  SamakakaDiamondIcon,
} from './AfricanMotifs';
import { PatePortasLogo } from './PatePortasLogo';

interface IntroNavigationProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
  onNavigate: (section: NavSection) => void;
}

const DOC_ORDER: DocumentType[] = [
  'carta_apresentacao',
  'carta_pedido_alambamento',
  'carta_casamento',
  'convite_pedido',
  'convite_casamento',
  'cartao_agradecimento',
];

/**
 * Página explicativa pública: Protocolo & Documentação Oficial
 */
export const DocumentacaoIntroView: React.FC<IntroNavigationProps> = ({
  onOpenAuth,
  onNavigate,
}) => {
  return (
    <div className="space-y-8">
      {/* Compact Institutional Banner */}
      <section className="rounded-2xl overflow-hidden bg-[#260A14] text-white border border-[#EAE1D5]">
        <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />
        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E8C574]">
              <ProtocolScrollIcon size={18} className="text-[#E8C574]" />
              <span>Protocolo &amp; Documentação Oficial · PatePortas</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Correspondência Familiar, Convites Oficiais e Cartões de Agradecimento
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              O módulo de Documentação Oficial permite às famílias angolanas redigir, personalizar e
              imprimir toda a correspondência solene exigida no percurso matrimonial — respeitando o
              tratamento devido aos Pais, Tios Porta-Vozes e Mais-Velhos.
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#BE123C] rounded-full transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Iniciar Registo para Emitir</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] rounded-full transition-colors whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Aceder à Minha Conta</span>
            </button>
          </div>
        </div>
      </section>

      {/* What it includes — Compact 3-Column Explanation */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#EAE1D5] rounded-xl p-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
            <PensadorIcon size={18} />
            <span>01. Rigor Protocolar</span>
          </div>
          <h2 className="font-serif text-lg font-semibold text-[#260A14]">
            Linguagem Solene e Respeitosa
          </h2>
          <p className="text-xs text-[#66555A] leading-relaxed">
            Modelos redigidos em português formal de Angola, com preenchimento automático dos nomes
            dos noivos, progenitores, porta-vozes, datas e província.
          </p>
        </div>

        <div className="bg-white border border-[#EAE1D5] rounded-xl p-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
            <SamakakaDiamondIcon size={18} />
            <span>02. Acabamentos Culturais</span>
          </div>
          <h2 className="font-serif text-lg font-semibold text-[#260A14]">
            Três Estilos Editoriais Exclusivos
          </h2>
          <p className="text-xs text-[#66555A] leading-relaxed">
            Escolha entre Bordô Real &amp; Ouro, Marfim Clássico ou Samakaka Tradicional para
            impressão em papel nobre ou envio formal em PDF.
          </p>
        </div>

        <div className="bg-white border border-[#EAE1D5] rounded-xl p-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
            <ProtocolScrollIcon size={18} />
            <span>03. Arquivo Privado</span>
          </div>
          <h2 className="font-serif text-lg font-semibold text-[#260A14]">
            Edição e Reimpressão Contínua
          </h2>
          <p className="text-xs text-[#66555A] leading-relaxed">
            Guarde todas as versões das cartas, convites e cartões na conta privada do casal para
            revisão com as famílias antes da entrega oficial.
          </p>
        </div>
      </section>

      <AfricanMotifDivider />

      {/* Compact 6-Document Catalogue */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#9F1239]">
              Modelos Disponíveis Após Autenticação
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[#260A14] mt-0.5">
              Os 6 Documentos Oficiais do Percurso Matrimonial
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pacotes')}
            className="text-xs font-semibold text-[#260A14] hover:text-[#9F1239] transition-colors cursor-pointer"
          >
            Solicitar impressão profissional em pacote →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DOC_ORDER.map((type, idx) => {
            const meta = DOCUMENT_TYPE_META[type];
            return (
              <div
                key={type}
                className="bg-white border border-[#EAE1D5] hover:border-[#C8942E] rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
              >
                <div>
                  <p className="text-[11px] font-medium text-[#9F1239]">
                    0{idx + 1}. {meta.category}
                  </p>
                  <h3 className="mt-1 font-serif text-base font-semibold text-[#260A14]">
                    {meta.label}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#66555A] leading-relaxed">
                    {meta.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="text-xs font-semibold text-[#9F1239] hover:text-[#260A14] inline-flex items-center gap-1 self-start cursor-pointer"
                >
                  <span>Personalizar este documento</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA Strip */}
      <section className="bg-[#F6F0E6] border border-[#EAE1D5] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-serif text-lg font-semibold text-[#260A14]">
            Pretende emitir as cartas e convites da sua família hoje?
          </p>
          <p className="text-xs text-[#66555A] mt-0.5">
            Crie a conta do casal para aceder ao estúdio completo ou solicite o Kit de Carta
            Impressa na nossa Boutique.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full transition-colors whitespace-nowrap cursor-pointer"
          >
            Criar Conta do Casal
          </button>
          <button
            type="button"
            onClick={() => onNavigate('loja')}
            className="px-5 py-2.5 text-xs font-semibold text-[#260A14] bg-white hover:bg-[#260A14] hover:text-white border border-[#EAE1D5] rounded-full transition-colors whitespace-nowrap cursor-pointer"
          >
            Ver Kits na Loja
          </button>
        </div>
      </section>
    </div>
  );
};

/**
 * Página explicativa pública: Gestão Cerimonial & Patrimonial
 */
export const GestaoIntroView: React.FC<IntroNavigationProps> = ({
  onOpenAuth,
  onNavigate,
}) => {
  return (
    <div className="space-y-8">
      {/* Compact Institutional Banner */}
      <section className="rounded-2xl overflow-hidden bg-[#260A14] text-white border border-[#EAE1D5]">
        <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />
        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E8C574]">
              <ImbondeiroIcon size={18} className="text-[#E8C574]" />
              <span>Gestão Cerimonial &amp; Patrimonial · PatePortas</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              O Centro de Controlo das Listas, do Orçamento e dos Convidados
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              A Gestão Cerimonial centraliza a organização prática de todas as etapas matrimoniais
              em Angola. Num ambiente privado e seguro, os noivos e as famílias acompanham o
              cumprimento das listas tradicionais, a execução financeira em Kwanzas e a receção dos
              convidados.
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#BE123C] rounded-full transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Registar Casal e Gerir</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] rounded-full transition-colors whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Entrar na Conta</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3 Core Pillars of Gestão */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#EAE1D5] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
              <QuindaBasketIcon size={18} />
              <span>Pilar 01 · Listas de Tradição</span>
            </div>
            <h2 className="font-serif text-lg font-semibold text-[#260A14]">
              Lista de Apresentação &amp; Lista do Alambamento
            </h2>
            <p className="text-xs text-[#66555A] leading-relaxed">
              Registe item a item todas as solicitações da carta do Alambamento e ative a Lista de
              Apresentação caso o costume da família assim o exija.
            </p>
            <ul className="pt-2 space-y-1.5 text-xs text-[#1F1216]">
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#C8942E] shrink-0 mt-0.5" />
                <span>Estados: Por Comprar, Comprado e Entregue</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#C8942E] shrink-0 mt-0.5" />
                <span>Compra direta na Loja ou envio para orçamento de pacote</span>
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="text-xs font-semibold text-[#9F1239] hover:text-[#260A14] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Organizar listas familiares</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-white border border-[#EAE1D5] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
              <SamakakaDiamondIcon size={18} />
              <span>Pilar 02 · Finanças em Kwanzas</span>
            </div>
            <h2 className="font-serif text-lg font-semibold text-[#260A14]">
              Controlo Orçamental em AOA
            </h2>
            <p className="text-xs text-[#66555A] leading-relaxed">
              Defina o teto global do casal e compare valores planeados com montantes efetivamente
              pagos em cada etapa cerimonial.
            </p>
            <ul className="pt-2 space-y-1.5 text-xs text-[#1F1216]">
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#C8942E] shrink-0 mt-0.5" />
                <span>Sincronização automática das encomendas da Loja</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#C8942E] shrink-0 mt-0.5" />
                <span>Visão clara de saldos pendentes por fornecedor</span>
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="text-xs font-semibold text-[#9F1239] hover:text-[#260A14] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Definir orçamento do casal</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-white border border-[#EAE1D5] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
              <NgomaDrumIcon size={18} />
              <span>Pilar 03 · Protocolo &amp; Mesas</span>
            </div>
            <h2 className="font-serif text-lg font-semibold text-[#260A14]">
              Convidados, RSVP e Mapa de Mesas
            </h2>
            <p className="text-xs text-[#66555A] leading-relaxed">
              Organize os convidados respeitando a precedência familiar: Família do Noivo, Família
              da Noiva, Mais-Velhos, Padrinhos e Amigos.
            </p>
            <ul className="pt-2 space-y-1.5 text-xs text-[#1F1216]">
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#C8942E] shrink-0 mt-0.5" />
                <span>Confirmação de presença e acompanhantes por cerimónia</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#C8942E] shrink-0 mt-0.5" />
                <span>Distribuição organizada para Mesa de Honra e receção</span>
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="text-xs font-semibold text-[#9F1239] hover:text-[#260A14] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Gerir lista de convidados</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Bottom CTA Strip */}
      <section className="bg-[#F6F0E6] border border-[#EAE1D5] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-serif text-lg font-semibold text-[#260A14]">
            Deseja acompanhamento profissional na gestão do seu processo?
          </p>
          <p className="text-xs text-[#66555A] mt-0.5">
            A equipa PatePortas pode assumir integralmente a compra do dote e a coordenação
            protocolar das cerimónias.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('pacotes')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Solicitar Assessoria Completa</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="px-5 py-2.5 text-xs font-semibold text-[#260A14] bg-white hover:bg-[#260A14] hover:text-white border border-[#EAE1D5] rounded-full transition-colors whitespace-nowrap cursor-pointer"
          >
            Criar Conta Familiar
          </button>
        </div>
      </section>
    </div>
  );
};

/**
 * Página institucional dedicada: Quem Somos — A Casa PatePortas
 */
export const QuemSomosView: React.FC<IntroNavigationProps> = ({
  onOpenAuth,
  onNavigate,
}) => {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl overflow-hidden bg-[#260A14] text-white border border-[#EAE1D5]">
        <div className="h-[3px] w-full samakaka-accent-rule" aria-hidden="true" />
        <div className="p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#E8C574]">
              <PatePortasLogo size={26} inverted />
              <span>Quem Somos · Instituição PatePortas Angola</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-4xl font-semibold text-white leading-tight">
              Preservamos a solenidade das tradições angolanas com excelência na realização.
            </h1>
            <p className="text-sm text-white/80 leading-relaxed max-w-2xl">
              A <strong className="text-white">PatePortas</strong> nasceu em Angola com o propósito
              de dignificar e simplificar o percurso matrimonial tradicional e civil. Inspirados no
              gesto ancestral de bater às portas da família da noiva com respeito, unimos
              planeamento digital, documentação protocolar, fornecedores certificados e produção
              completa de cerimónias nas 18 províncias.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('pacotes')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] rounded-full transition-colors cursor-pointer"
            >
              <span>Solicitar Proposta Institucional</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#BE123C] rounded-full transition-colors cursor-pointer"
            >
              <span>Iniciar Registo do Casal</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#EAE1D5] rounded-xl p-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
            <ImbondeiroIcon size={18} />
            <span>A Nossa Missão</span>
          </div>
          <h2 className="font-serif text-lg font-semibold text-[#260A14]">
            Honrar a Tradição com Organização
          </h2>
          <p className="text-xs text-[#66555A] leading-relaxed">
            Apoiar noivos, pais e mais-velhos desde a Apresentação e o Pedido até ao Alambamento e
            Casamento, garantindo transparência orçamental em Kwanzas e respeito pelos costumes de
            cada região.
          </p>
        </div>

        <div className="bg-white border border-[#EAE1D5] rounded-xl p-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
            <PensadorIcon size={18} />
            <span>Os Nossos Valores</span>
          </div>
          <h2 className="font-serif text-lg font-semibold text-[#260A14]">
            Respeito, Pontualidade e Rigor
          </h2>
          <p className="text-xs text-[#66555A] leading-relaxed">
            Cada carta, cada pano Samakaka e cada entrega de dote representa o bom nome de duas
            famílias. Trabalhamos apenas com parceiros verificados e acompanhamento dedicado.
          </p>
        </div>

        <div className="bg-white border border-[#EAE1D5] rounded-xl p-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9F1239]">
            <QuindaBasketIcon size={18} />
            <span>Cobertura Nacional</span>
          </div>
          <h2 className="font-serif text-lg font-semibold text-[#260A14]">
            Presença nas 18 Províncias
          </h2>
          <p className="text-xs text-[#66555A] leading-relaxed">
            Com operação central em Luanda e rede logística nacional para Benguela, Huíla, Huambo,
            Cabinda, Namibe e todas as províncias, atendemos famílias residentes em Angola e na
            diáspora.
          </p>
        </div>
      </section>

      <AfricanMotifDivider />

      <section className="bg-white border border-[#EAE1D5] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-xs font-semibold text-[#C8942E]">Atendimento PatePortas Angola</p>
          <h2 className="font-serif text-xl font-semibold text-[#260A14] mt-1">
            Explore a nossa Boutique Oficial ou solicite um plano personalizado.
          </h2>
          <p className="text-xs text-[#66555A] mt-1">
            Luanda · Talatona · Benguela · Lubango · Atendimento institucional para famílias em
            Angola e na diáspora.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('loja')}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#260A14] hover:bg-[#9F1239] rounded-full transition-colors cursor-pointer"
          >
            Consultar Boutique Oficial
          </button>
          <button
            type="button"
            onClick={() => onNavigate('papelaria')}
            className="px-5 py-2.5 text-xs font-semibold text-[#260A14] bg-[#F6F0E6] hover:bg-[#EAE1D5] rounded-full transition-colors cursor-pointer"
          >
            Conhecer Documentação
          </button>
        </div>
      </section>
    </div>
  );
};
