import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  FileUp,
  ImagePlus,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  CoupleProfile,
  DocumentArtworkStyle,
  DocumentFontStyle,
  DocumentOrientation,
  DocumentType,
  SavedDocument,
  StationeryTheme,
} from '../types';
import {
  DOCUMENT_TYPE_META,
  formatDatePt,
  formatShortDate,
  STATIONERY_THEME_LABEL,
} from '../utils/format';
import {
  ImbondeiroIcon,
  PensadorIcon,
  ProtocolScrollIcon,
  SamakakaDiamondIcon,
} from './AfricanMotifs';

interface PapelariaViewProps {
  profile: CoupleProfile;
  savedDocuments: SavedDocument[];
  initialDocType?: DocumentType;
  onSaveDocument: (doc: Omit<SavedDocument, 'id' | 'updatedAt'>) => void;
  onDeleteDocument: (id: string) => void;
}

interface LetterPreset {
  id: string;
  label: string;
  subtitle: string;
  theme: StationeryTheme;
  fontStyle: DocumentFontStyle;
  artworkStyle: DocumentArtworkStyle;
}

const DOC_TYPES: DocumentType[] = [
  'carta_apresentacao',
  'carta_pedido_alambamento',
  'carta_casamento',
  'convite_pedido',
  'convite_casamento',
  'cartao_agradecimento',
];

const LETTER_PRESETS: LetterPreset[] = [
  {
    id: 'preset-real',
    label: 'Modelo Nobreza Dourada',
    subtitle: 'Moldura de ouro · Letra clássica',
    theme: 'bordo_ouro',
    fontStyle: 'classico',
    artworkStyle: 'moldura_ouro',
  },
  {
    id: 'preset-samakaka',
    label: 'Modelo Samakaka Real',
    subtitle: 'Desenho geométrico angolano · Caligráfica',
    theme: 'samakaka_tradicional',
    fontStyle: 'caligrafico',
    artworkStyle: 'samakaka',
  },
  {
    id: 'preset-imbondeiro',
    label: 'Modelo Raízes do Imbondeiro',
    subtitle: 'Brasão Imbondeiro · Editorial moderna',
    theme: 'marfim_classico',
    fontStyle: 'moderno',
    artworkStyle: 'imbondeiro',
  },
  {
    id: 'preset-pensador',
    label: 'Modelo Diplomático O Pensador',
    subtitle: 'Emblema O Pensador · Letra diplomática',
    theme: 'marfim_classico',
    fontStyle: 'diplomatico',
    artworkStyle: 'pensador',
  },
];

const FONT_STYLE_META: Record<
  DocumentFontStyle,
  { label: string; titleClass: string; bodyClass: string; canvasTitleFont: string; canvasBodyFont: string }
> = {
  classico: {
    label: 'Clássica (Playfair)',
    titleClass: 'font-serif',
    bodyClass: 'font-serif',
    canvasTitleFont: '700 44px "Playfair Display", Georgia, serif',
    canvasBodyFont: '400 22px Georgia, serif',
  },
  caligrafico: {
    label: 'Caligráfica (Gala)',
    titleClass: 'font-calligraphy-title text-3xl sm:text-4xl',
    bodyClass: 'font-cormorant text-base',
    canvasTitleFont: '400 62px "Great Vibes", Georgia, cursive',
    canvasBodyFont: '500 25px "Cormorant Garamond", Georgia, serif',
  },
  moderno: {
    label: 'Moderna (Jakarta)',
    titleClass: 'font-sans tracking-tight',
    bodyClass: 'font-sans',
    canvasTitleFont: '700 40px "Plus Jakarta Sans", sans-serif',
    canvasBodyFont: '400 21px "Plus Jakarta Sans", sans-serif',
  },
  diplomatico: {
    label: 'Diplomática (Protocolo)',
    titleClass: 'font-mono tracking-tight uppercase',
    bodyClass: 'font-mono text-xs sm:text-[13px]',
    canvasTitleFont: '600 32px "IBM Plex Mono", monospace',
    canvasBodyFont: '400 18px "IBM Plex Mono", monospace',
  },
};

const ARTWORK_STYLE_LABEL: Record<DocumentArtworkStyle, string> = {
  moldura_ouro: 'Moldura Real Dourada',
  samakaka: 'Faixas Samakaka',
  imbondeiro: 'Brasão Imbondeiro',
  pensador: 'Emblema O Pensador',
};

type ToneVariant = 'solene' | 'conciso';

function buildTemplate(type: DocumentType, profile: CoupleProfile, variant: ToneVariant = 'solene') {
  switch (type) {
    case 'carta_apresentacao':
      return {
        title: `Carta de Apresentação — ${profile.groomName} & ${profile.brideName}`,
        eventDate: profile.phases.apresentacao.date,
        eventTime: '16:00',
        venue: profile.phases.apresentacao.location,
        dressCode: 'Traje Social / Elegante',
        rsvpContact: profile.groomSpokesperson,
        recipientLabel: `À Distinta Família de ${profile.brideName} (${profile.brideParents})`,
        bodyText:
          variant === 'solene'
            ? `Excelentíssimos Senhores Pais e Mais-Velhos,\n\nCom os nossos mais respeitosos cumprimentos, a família de ${profile.groomName}, representada por ${profile.groomParents} e pelo porta-voz ${profile.groomSpokesperson}, dirige-se com elevada estima à Vossa honrada casa.\n\nÉ com alegria e senso de responsabilidade familiar que manifestamos o propósito de nos apresentarmos formalmente aos pais e mais-velhos da estimada filha ${profile.brideName}, dando início ao percurso tradicional de aproximação entre as nossas famílias. Propomos a realização do encontro de Apresentação no dia ${formatDatePt(profile.phases.apresentacao.date)}, colocando-nos inteiramente disponíveis para observar os costumes da Vossa casa.\n\nCom elevada consideração e respeito,\nFamília de ${profile.groomName}`
            : `Estimados Senhores ${profile.brideParents},\n\nA família de ${profile.groomName} solicita respeitosamente a honra de visitar a Vossa residência no dia ${formatDatePt(profile.phases.apresentacao.date)} para a cerimónia formal de Apresentação Familiar, sob condução do nosso porta-voz ${profile.groomSpokesperson}.\n\nAgradecemos desde já a Vossa distinta acolhida.\n\nAtenciosamente,\n${profile.groomParents}`,
      };
    case 'carta_pedido_alambamento':
      return {
        title: `Carta de Pedido de Noivado (Alambamento) — ${profile.groomName} & ${profile.brideName}`,
        eventDate: profile.phases.pedido.date,
        eventTime: '15:00',
        venue: profile.phases.pedido.location,
        dressCode: 'Traje Tradicional / Samakaka',
        rsvpContact: profile.groomSpokesperson,
        recipientLabel: `Excelentíssimos Pais e Mais-Velhos de ${profile.brideName}`,
        bodyText:
          variant === 'solene'
            ? `Excelentíssimos Pais e Mais-Velhos da Família de ${profile.brideName},\n\nCom a mais elevada consideração e profundo respeito pelos laços familiares e pelas nobres tradições da nossa terra angolana, a família de ${profile.groomName}, representada por ${profile.groomParents} e por ${profile.groomSpokesperson}, vem formalmente dirigir-se à Vossa distinta casa.\n\nTendo testemunhado o amor sincero e o firme propósito de constituir lar entre o nosso filho ${profile.groomName} e a Vossa estimada filha ${profile.brideName}, vimos solicitar formalmente a sua mão em noivado e requerer a honra da realização da cerimónia tradicional de Alambamento, prevista para ${formatDatePt(profile.phases.alambamento.date)}.\n\nColocamo-nos à inteira disposição de ${profile.brideSpokesperson} e dos Vossos mais-velhos para receber a lista oficial do dote e cumpri-la com dignidade, transparência e gratidão.\n\nPela Família do Noivo,\n${profile.groomParents}`
            : `Distinta Família de ${profile.brideName},\n\nVimos por este meio oficializar o Pedido de Noivado e Alambamento de ${profile.brideName} para o nosso filho ${profile.groomName}. Solicitamos a confirmação da data de ${formatDatePt(profile.phases.alambamento.date)} e a entrega da lista protocolar do dote junto ao nosso porta-voz ${profile.groomSpokesperson}.\n\nCom profundo respeito,\n${profile.groomParents}`,
      };
    case 'carta_casamento':
      return {
        title: `Carta de Casamento — ${profile.groomName} & ${profile.brideName}`,
        eventDate: profile.phases.casamento.date,
        eventTime: '11:00',
        venue: profile.phases.casamento.location,
        dressCode: 'Traje de Gala / Formal',
        rsvpContact: `${profile.groomName} & ${profile.brideName}`,
        recipientLabel: 'Aos Estimados Familiares, Padrinhos e Convidados de Honra',
        bodyText:
          variant === 'solene'
            ? `Estimados Familiares, Padrinhos e Amigos,\n\nÉ com imensa alegria e gratidão a Deus e às nossas famílias que ${profile.groomParents} e ${profile.brideParents} têm a honra de participar oficialmente a celebração do Casamento Civil e Religioso dos seus filhos ${profile.groomName} e ${profile.brideName}.\n\nDepois de selada a união tradicional na cerimónia de Alambamento, contamos com a Vossa bênção e presença solene neste novo capítulo que se inicia no dia ${formatDatePt(profile.phases.casamento.date)}, em ${profile.phases.casamento.location}.\n\nCom estima e profundo reconhecimento,\nFamílias dos Noivos`
            : `Temos a elevada honra de participar o Casamento de ${profile.groomName} e ${profile.brideName}, a celebrar-se no dia ${formatDatePt(profile.phases.casamento.date)}, em ${profile.phases.casamento.location}.\n\nA Vossa presença será motivo de grande regozijo para ambas as famílias.\n\nCom consideração,\n${profile.groomParents} & ${profile.brideParents}`,
      };
    case 'convite_pedido':
      return {
        title: `Convite de Pedido & Alambamento — ${profile.groomName} & ${profile.brideName}`,
        eventDate: profile.phases.alambamento.date,
        eventTime: '13:00',
        venue: profile.phases.alambamento.location,
        dressCode: 'Traje Tradicional Angolano / Samakaka',
        rsvpContact: 'Confirmar presença até 10 dias antes · +244 923 410 822',
        recipientLabel: 'Com a bênção das nossas famílias',
        bodyText: `Honrando as raízes da nossa terra angolana, temos a honra de convidar V. Ex.ª e família para celebrar o nosso Pedido de Noivado e Cerimónia Tradicional de Alambamento.\n\nA sua presença tornará este encontro das nossas famílias ainda mais solene e memorável.`,
      };
    case 'convite_casamento':
      return {
        title: `Convite de Casamento — ${profile.groomName} & ${profile.brideName}`,
        eventDate: profile.phases.casamento.date,
        eventTime: '11:30',
        venue: profile.phases.casamento.location,
        dressCode: 'Traje Formal / Gala',
        rsvpContact: 'Confirmação de Presença (RSVP) · +244 923 410 822',
        recipientLabel: 'Juntamente com os nossos pais',
        bodyText: `Com a bênção de Deus e o carinho das nossas famílias, convidamos V. Ex.ª para testemunhar a celebração do nosso Casamento e brindar connosco na receção festiva.\n\nSerá uma honra partilhar este dia inesquecível ao seu lado em ${profile.province}.`,
      };
    case 'cartao_agradecimento':
      return {
        title: `Cartão de Agradecimento — ${profile.groomName} & ${profile.brideName}`,
        eventDate: profile.phases.casamento.date,
        eventTime: '',
        venue: `${profile.municipality}, ${profile.province}`,
        dressCode: '',
        rsvpContact: `${profile.groomName} & ${profile.brideName}`,
        recipientLabel: 'O nosso mais profundo reconhecimento',
        bodyText: `Agradecemos sinceramente aos nossos pais, mais-velhos, padrinhos, familiares e amigos que caminharam connosco desde a Apresentação, pelo Pedido e Alambamento até ao nosso Casamento.\n\nCada gesto, bênção e presença permanecerá gravado para sempre na história do nosso lar.`,
      };
  }
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export const PapelariaView: React.FC<PapelariaViewProps> = ({
  profile,
  savedDocuments,
  initialDocType,
  onSaveDocument,
  onDeleteDocument,
}) => {
  const [docType, setDocType] = useState<DocumentType>(
    initialDocType || 'carta_pedido_alambamento'
  );
  const [toneVariant, setToneVariant] = useState<ToneVariant>('solene');
  const [theme, setTheme] = useState<StationeryTheme>('bordo_ouro');
  const [orientation, setOrientation] = useState<DocumentOrientation>('vertical');
  const [fontStyle, setFontStyle] = useState<DocumentFontStyle>('classico');
  const [artworkStyle, setArtworkStyle] = useState<DocumentArtworkStyle>('moldura_ouro');
  const [isCustomUpload, setIsCustomUpload] = useState(false);

  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [venue, setVenue] = useState('');
  const [dressCode, setDressCode] = useState('');
  const [rsvpContact, setRsvpContact] = useState('');
  const [recipientLabel, setRecipientLabel] = useState('');
  const [bodyText, setBodyText] = useState('');

  // Optional custom uploaded crest/monogram image (validated MIME, max 2MB)
  const [customCrestDataUrl, setCustomCrestDataUrl] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const textFileInputRef = useRef<HTMLInputElement | null>(null);
  const crestFileInputRef = useRef<HTMLInputElement | null>(null);

  const applyTemplate = (type: DocumentType, variant: ToneVariant = toneVariant) => {
    const tpl = buildTemplate(type, profile, variant);
    setDocType(type);
    setToneVariant(variant);
    setIsCustomUpload(false);
    setTitle(tpl.title);
    setEventDate(tpl.eventDate);
    setEventTime(tpl.eventTime);
    setVenue(tpl.venue);
    setDressCode(tpl.dressCode);
    setRsvpContact(tpl.rsvpContact);
    setRecipientLabel(tpl.recipientLabel);
    setBodyText(tpl.bodyText);
  };

  useEffect(() => {
    applyTemplate(initialDocType || 'carta_pedido_alambamento', 'solene');
  }, [initialDocType]);

  const applyPreset = (preset: LetterPreset) => {
    setTheme(preset.theme);
    setFontStyle(preset.fontStyle);
    setArtworkStyle(preset.artworkStyle);
  };

  const handleLoadSaved = (doc: SavedDocument) => {
    setDocType(doc.type);
    setTheme(doc.theme);
    setOrientation(doc.orientation || 'vertical');
    setFontStyle(doc.fontStyle || 'classico');
    setArtworkStyle(doc.artworkStyle || 'moldura_ouro');
    setIsCustomUpload(Boolean(doc.isCustomUpload));
    setTitle(doc.title);
    setEventDate(doc.eventDate);
    setEventTime(doc.eventTime);
    setVenue(doc.venue);
    setDressCode(doc.dressCode);
    setRsvpContact(doc.rsvpContact);
    setRecipientLabel(doc.recipientLabel);
    setBodyText(doc.bodyText);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = () => {
    onSaveDocument({
      type: docType,
      title: title.trim() || DOCUMENT_TYPE_META[docType].label,
      theme,
      orientation,
      fontStyle,
      artworkStyle,
      isCustomUpload,
      eventDate,
      eventTime,
      venue,
      dressCode,
      rsvpContact,
      recipientLabel,
      bodyText,
    });
  };

  // Safe custom letter text import (.txt / .md, max 150 KB)
  const handleCustomLetterFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 150 * 1024) {
      setUploadNotice('O ficheiro de carta excede 150 KB. Utilize um ficheiro .txt ou .md mais leve.');
      return;
    }
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.txt') && !lower.endsWith('.md')) {
      setUploadNotice('Formato suportado para importação de texto: .txt ou .md.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result.trim() : '';
      if (!content) {
        setUploadNotice('O ficheiro selecionado não contém texto.');
        return;
      }
      setBodyText(content.slice(0, 6000));
      setTitle(file.name.replace(/\.(txt|md)$/i, ''));
      setIsCustomUpload(true);
      setUploadNotice(`Carta personalizada "${file.name}" carregada com sucesso.`);
    };
    reader.readAsText(file, 'utf-8');
  };

  // Safe optional custom crest/seal image upload (.png / .jpg / .webp, max 2MB)
  const handleCustomCrestFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const allowedMimes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedMimes.includes(file.type)) {
      setUploadNotice('Para o brasão ou selo, utilize apenas imagem PNG, JPG ou WebP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadNotice('A imagem do brasão deve ter no máximo 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        setCustomCrestDataUrl(reader.result);
        setUploadNotice('Brasão/logótipo personalizado aplicado ao cabeçalho da carta.');
      }
    };
    reader.readAsDataURL(file);
  };

  const isInvitation = docType === 'convite_pedido' || docType === 'convite_casamento';
  const isThankYou = docType === 'cartao_agradecimento';
  const isLetter = !isInvitation && !isThankYou;

  const formattedPlainText = [
    `${DOCUMENT_TYPE_META[docType].label.toUpperCase()} — ${profile.groomName} & ${profile.brideName}`,
    recipientLabel ? `${recipientLabel}` : '',
    '',
    bodyText,
    '',
    eventDate ? `Data: ${formatDatePt(eventDate)}${eventTime ? ` às ${eventTime}` : ''}` : '',
    venue ? `Local: ${venue}` : '',
    dressCode ? `Traje: ${dressCode}` : '',
    rsvpContact ? `Contacto / RSVP: ${rsvpContact}` : '',
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formattedPlainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handlePrint = () => {
    // Inject dynamic @page orientation before triggering browser print dialog
    const styleId = 'pateportas-dynamic-print-orientation';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: A4 ${
      orientation === 'horizontal' ? 'landscape' : 'portrait'
    }; margin: 10mm; } }`;
    window.print();
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([formattedPlainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = (title || docType).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
    link.download = `pateportas-${slug}-${orientation}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const width = orientation === 'horizontal' ? 1754 : 1240;
      const height = orientation === 'horizontal' ? 1240 : 1754;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Background paper fill
      const bg =
        theme === 'marfim_classico' ? '#FAF7F0' : theme === 'bordo_ouro' ? '#FFFFFF' : '#FDFBF7';
      const primaryColor =
        theme === 'bordo_ouro' ? '#7C1D2E' : theme === 'samakaka_tradicional' ? '#9F1239' : '#260A14';
      const goldColor = '#C8942E';
      const inkColor = '#1F1216';
      const mutedColor = '#66555A';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Decorative artwork bands / frames
      if (artworkStyle === 'samakaka' || theme === 'samakaka_tradicional') {
        const bandH = 26;
        const step = 44;
        for (const yPos of [0, height - bandH]) {
          ctx.fillStyle = '#260A14';
          ctx.fillRect(0, yPos, width, bandH);
          for (let x = 0; x < width; x += step) {
            ctx.fillStyle = '#9F1239';
            ctx.beginPath();
            ctx.moveTo(x + step / 2, yPos + 3);
            ctx.lineTo(x + step - 4, yPos + bandH / 2);
            ctx.lineTo(x + step / 2, yPos + bandH - 3);
            ctx.lineTo(x + 4, yPos + bandH / 2);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#E8C574';
            ctx.beginPath();
            ctx.arc(x + step / 2, yPos + bandH / 2, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Outer & inner ceremonial frame
      const margin = 64;
      ctx.strokeStyle = artworkStyle === 'moldura_ouro' ? goldColor : primaryColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

      ctx.strokeStyle = goldColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(margin + 14, margin + 14, width - (margin + 14) * 2, height - (margin + 14) * 2);

      // Decorative corner diamonds
      const corners = [
        [margin + 14, margin + 14],
        [width - margin - 14, margin + 14],
        [margin + 14, height - margin - 14],
        [width - margin - 14, height - margin - 14],
      ];
      ctx.fillStyle = goldColor;
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 10);
        ctx.lineTo(cx + 10, cy);
        ctx.lineTo(cx, cy + 10);
        ctx.lineTo(cx - 10, cy);
        ctx.closePath();
        ctx.fill();
      }

      let cursorY = margin + 68;
      const contentX = margin + 66;
      const contentW = width - (margin + 66) * 2;
      const centerX = width / 2;

      // Optional uploaded custom crest
      if (customCrestDataUrl) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const drawH = 74;
            const drawW = Math.min(180, (img.width / img.height) * drawH);
            ctx.drawImage(img, centerX - drawW / 2, cursorY - 10, drawW, drawH);
            cursorY += drawH + 20;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = customCrestDataUrl;
        });
      } else {
        // Draw stylized African emblem crest
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, cursorY + 14, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = goldColor;
        ctx.beginPath();
        ctx.moveTo(centerX, cursorY + 2);
        ctx.lineTo(centerX + 12, cursorY + 14);
        ctx.lineTo(centerX, cursorY + 26);
        ctx.lineTo(centerX - 12, cursorY + 14);
        ctx.closePath();
        ctx.fill();
        cursorY += 56;
      }

      // Eyebrow metadata
      ctx.fillStyle = primaryColor;
      ctx.font = '600 17px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `REPÚBLICA DE ANGOLA · ${profile.province.toUpperCase()} · ${DOCUMENT_TYPE_META[docType].category.toUpperCase()}`,
        centerX,
        cursorY
      );
      cursorY += 46;

      // Document Title
      const fontMeta = FONT_STYLE_META[fontStyle];
      ctx.fillStyle = inkColor;
      ctx.font = fontMeta.canvasTitleFont;
      const mainHeading = isLetter
        ? DOCUMENT_TYPE_META[docType].label
        : `${profile.groomName} & ${profile.brideName}`;
      ctx.fillText(mainHeading, centerX, cursorY);
      cursorY += 34;

      if (!isLetter) {
        ctx.fillStyle = primaryColor;
        ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(DOCUMENT_TYPE_META[docType].label, centerX, cursorY);
        cursorY += 30;
      }

      if (recipientLabel) {
        ctx.fillStyle = mutedColor;
        ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(recipientLabel, centerX, cursorY + 6);
        cursorY += 36;
      }

      // Divider rule
      ctx.strokeStyle = '#EAE1D5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(contentX, cursorY);
      ctx.lineTo(width - contentX, cursorY);
      ctx.stroke();
      cursorY += 44;

      // Body Text
      ctx.fillStyle = inkColor;
      ctx.font = fontMeta.canvasBodyFont;
      ctx.textAlign = isLetter ? 'left' : 'center';
      const bodyX = isLetter ? contentX : centerX;
      const lineHeight = orientation === 'horizontal' ? 32 : 36;
      const maxBodyBottom = height - margin - 205;
      const wrapped = wrapCanvasLines(ctx, bodyText, contentW);

      for (const line of wrapped) {
        if (cursorY > maxBodyBottom) break;
        if (line === '') {
          cursorY += Math.round(lineHeight * 0.55);
        } else {
          ctx.fillText(line, bodyX, cursorY);
          cursorY += lineHeight;
        }
      }

      // Metadata block near bottom
      const metaTop = height - margin - 170;
      ctx.strokeStyle = '#EAE1D5';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(contentX, metaTop);
      ctx.lineTo(width - contentX, metaTop);
      ctx.stroke();

      ctx.textAlign = 'left';
      const col1X = contentX;
      const col2X = width / 2 + 20;
      let metaY = metaTop + 34;

      if (eventDate) {
        ctx.fillStyle = mutedColor;
        ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('DATA E HORA', col1X, metaY);
        ctx.fillStyle = inkColor;
        ctx.font = '600 19px "IBM Plex Mono", monospace';
        ctx.fillText(
          `${formatDatePt(eventDate)}${eventTime ? ` · ${eventTime}` : ''}`,
          col1X,
          metaY + 24
        );
      }

      if (venue) {
        ctx.fillStyle = mutedColor;
        ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('LOCAL', col2X, metaY);
        ctx.fillStyle = inkColor;
        ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(venue.slice(0, 56), col2X, metaY + 24);
      }

      metaY += 58;
      if (rsvpContact) {
        ctx.fillStyle = mutedColor;
        ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(isInvitation ? 'CONFIRMAÇÃO (RSVP)' : 'SUBSCRIÇÃO / CONTACTO', col1X, metaY);
        ctx.fillStyle = primaryColor;
        ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(rsvpContact.slice(0, 60), col1X, metaY + 24);
      }
      if (dressCode && isInvitation) {
        ctx.fillStyle = mutedColor;
        ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('TRAJE SUGERIDO', col2X, metaY);
        ctx.fillStyle = inkColor;
        ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(dressCode.slice(0, 50), col2X, metaY + 24);
      }

      // Signature footer
      ctx.fillStyle = mutedColor;
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${profile.groomName} & ${profile.brideName}`, contentX, height - margin - 26);
      ctx.textAlign = 'right';
      ctx.fillText('PatePortas · Angola', width - contentX, height - margin - 26);

      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const slug = (title || docType).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
        link.download = `pateportas-${slug}-${orientation}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      }, 'image/png');
    } finally {
      setDownloading(false);
    }
  };

  const themeFrameClasses: Record<StationeryTheme, string> = {
    bordo_ouro: 'bg-white border-[#7C1D2E]/40 text-[#1F1216]',
    marfim_classico: 'bg-[#FAF7F0] border-[#C8942E]/55 text-[#1F1216]',
    samakaka_tradicional: 'bg-[#FDFBF7] border-[#260A14]/35 text-[#1F1216]',
  };

  const currentFont = FONT_STYLE_META[fontStyle];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#EAE1D5] no-print">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F1239] mb-1.5">
            <ProtocolScrollIcon size={16} />
            <span>Protocolo &amp; Documentação Oficial PatePortas</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#260A14] tracking-tight">
            Estúdio de Cartas Oficiais, Convites e Cartões
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#66555A] leading-relaxed">
            Escolha modelos pré-prontos de Carta de Apresentação, Pedido de Noivado (Alambamento) ou
            Casamento, selecione desenhos cerimoniais, tipos de letra, formato vertical ou
            horizontal, ou importe a sua própria carta para imprimir e descarregar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#260A14] bg-white border border-[#EAE1D5] hover:border-[#C8942E] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Guardar</span>
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#260A14] bg-[#F6F0E6] hover:bg-[#EAE1D5] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#260A14] bg-[#E8C574] hover:bg-[#F3D58D] disabled:opacity-60 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{downloading ? 'A gerar...' : 'Descarregar PNG'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* Primary Combo Box + Orientation + Preset Strip */}
      <section className="bg-white border border-[#EAE1D5] rounded-2xl p-4 sm:p-5 space-y-4 no-print">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          {/* Combo Box for Letter/Document Category */}
          <div className="md:col-span-5">
            <label
              htmlFor="doc-type-combobox"
              className="block text-xs font-semibold text-[#260A14] mb-1.5"
            >
              Tipo de Carta ou Documento (Combo Box)
            </label>
            <select
              id="doc-type-combobox"
              value={docType}
              onChange={(e) => applyTemplate(e.target.value as DocumentType, toneVariant)}
              className="w-full px-3.5 py-2.5 text-sm font-medium bg-[#FDFBF7] border border-[#EAE1D5] rounded-xl text-[#260A14] focus:outline-none focus:border-[#9F1239] cursor-pointer"
            >
              <optgroup label="Cartas Oficiais">
                <option value="carta_apresentacao">Carta de Apresentação</option>
                <option value="carta_pedido_alambamento">
                  Carta de Pedido de Noivado (Alambamento)
                </option>
                <option value="carta_casamento">Carta de Casamento (Participação)</option>
              </optgroup>
              <optgroup label="Convites & Cartões">
                <option value="convite_pedido">Convite de Pedido &amp; Alambamento</option>
                <option value="convite_casamento">Convite de Casamento</option>
                <option value="cartao_agradecimento">Cartão de Agradecimento</option>
              </optgroup>
            </select>
          </div>

          {/* Pre-made Text Model Tone */}
          {isLetter && (
            <div className="md:col-span-3">
              <label
                htmlFor="tone-variant-select"
                className="block text-xs font-semibold text-[#260A14] mb-1.5"
              >
                Redação Pré-Pronta
              </label>
              <select
                id="tone-variant-select"
                value={toneVariant}
                onChange={(e) => applyTemplate(docType, e.target.value as ToneVariant)}
                className="w-full px-3 py-2.5 text-sm bg-[#FDFBF7] border border-[#EAE1D5] rounded-xl text-[#260A14] focus:outline-none focus:border-[#9F1239] cursor-pointer"
              >
                <option value="solene">Protocolo Solene Completo</option>
                <option value="conciso">Modelo Conciso &amp; Direto</option>
              </select>
            </div>
          )}

          {/* Orientation Vertical / Horizontal */}
          <div className={isLetter ? 'md:col-span-4' : 'md:col-span-7'}>
            <span className="block text-xs font-semibold text-[#260A14] mb-1.5">
              Orientação da Folha
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrientation('vertical')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  orientation === 'vertical'
                    ? 'bg-[#260A14] text-[#E8C574] border-[#260A14]'
                    : 'bg-[#FDFBF7] text-[#66555A] border-[#EAE1D5] hover:border-[#C8942E]'
                }`}
              >
                <RectangleVertical className="w-4 h-4" aria-hidden="true" />
                <span>Vertical (Retrato)</span>
              </button>
              <button
                type="button"
                onClick={() => setOrientation('horizontal')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  orientation === 'horizontal'
                    ? 'bg-[#260A14] text-[#E8C574] border-[#260A14]'
                    : 'bg-[#FDFBF7] text-[#66555A] border-[#EAE1D5] hover:border-[#C8942E]'
                }`}
              >
                <RectangleHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Horizontal (Paisagem)</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Pre-Ready Visual Models (Drawings + Typography) */}
        <div className="pt-3 border-t border-[#EAE1D5]">
          <p className="text-xs font-semibold text-[#260A14] mb-2">
            Modelos Pré-Prontos com Desenhos e Tipos de Letra
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {LETTER_PRESETS.map((preset) => {
              const selected =
                theme === preset.theme &&
                fontStyle === preset.fontStyle &&
                artworkStyle === preset.artworkStyle;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#260A14] text-white border-[#C8942E]'
                      : 'bg-[#FDFBF7] text-[#1F1216] border-[#EAE1D5] hover:border-[#C8942E]'
                  }`}
                >
                  <p className={`text-xs font-semibold ${selected ? 'text-[#E8C574]' : 'text-[#260A14]'}`}>
                    {preset.label}
                  </p>
                  <p className={`text-[11px] mt-0.5 ${selected ? 'text-white/75' : 'text-[#66555A]'}`}>
                    {preset.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Editor + Live Preview Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Editor Panel */}
        <div className="lg:col-span-5 bg-white border border-[#EAE1D5] rounded-2xl p-5 space-y-4 no-print">
          <div className="flex items-center justify-between pb-3 border-b border-[#EAE1D5]">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#260A14]">
                Personalização &amp; Importação
              </h2>
              <p className="text-xs text-[#66555A]">
                {isCustomUpload
                  ? 'A editar carta personalizada importada'
                  : DOCUMENT_TYPE_META[docType].description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => applyTemplate(docType, toneVariant)}
              title="Repor modelo oficial"
              className="p-2 rounded-lg text-[#66555A] hover:text-[#260A14] hover:bg-[#F6F0E6] cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Custom Letter & Crest Upload Bar */}
          <div className="p-3.5 rounded-xl bg-[#FDFBF7] border border-[#EAE1D5] space-y-2.5">
            <p className="text-xs font-semibold text-[#260A14]">
              Adicionar a Sua Própria Carta ou Brasão Familiar
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                ref={textFileInputRef}
                type="file"
                accept=".txt,.md,text/plain"
                onChange={handleCustomLetterFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => textFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#260A14] bg-white border border-[#EAE1D5] hover:border-[#9F1239] rounded-lg cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
                <span>Importar Carta (.txt)</span>
              </button>

              <input
                ref={crestFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleCustomCrestFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => crestFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#260A14] bg-white border border-[#EAE1D5] hover:border-[#C8942E] rounded-lg cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#C8942E]" aria-hidden="true" />
                <span>Carregar Brasão/Selo</span>
              </button>

              {customCrestDataUrl && (
                <button
                  type="button"
                  onClick={() => setCustomCrestDataUrl(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#9F1239] hover:underline cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Remover Selo</span>
                </button>
              )}
            </div>
            {uploadNotice && (
              <p className="text-[11px] text-[#166534] font-medium">{uploadNotice}</p>
            )}
          </div>

          {/* Fine Controls: Font, Artwork, Paper Theme */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#260A14] mb-1">
                Tipo de Letra
              </label>
              <select
                value={fontStyle}
                onChange={(e) => setFontStyle(e.target.value as DocumentFontStyle)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              >
                {(Object.keys(FONT_STYLE_META) as DocumentFontStyle[]).map((f) => (
                  <option key={f} value={f}>
                    {FONT_STYLE_META[f].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#260A14] mb-1">
                Desenho / Moldura
              </label>
              <select
                value={artworkStyle}
                onChange={(e) => setArtworkStyle(e.target.value as DocumentArtworkStyle)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              >
                {(Object.keys(ARTWORK_STYLE_LABEL) as DocumentArtworkStyle[]).map((art) => (
                  <option key={art} value={art}>
                    {ARTWORK_STYLE_LABEL[art]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#260A14] mb-1">
                Cor do Papel
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as StationeryTheme)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              >
                {(Object.keys(STATIONERY_THEME_LABEL) as StationeryTheme[]).map((t) => (
                  <option key={t} value={t}>
                    {STATIONERY_THEME_LABEL[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#260A14] mb-1">
                Título / Referência
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#260A14] mb-1">
                Destinatário / Cabeçalho
              </label>
              <input
                type="text"
                value={recipientLabel}
                onChange={(e) => setRecipientLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#260A14] mb-1">Data</label>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
                />
              </div>
              {!isThankYou && (
                <div>
                  <label className="block text-xs font-medium text-[#260A14] mb-1">Hora</label>
                  <input
                    type="time"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#260A14] mb-1">
                Local / Província
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              />
            </div>

            {isInvitation && (
              <div>
                <label className="block text-xs font-medium text-[#260A14] mb-1">
                  Código de Vestuário
                </label>
                <input
                  type="text"
                  value={dressCode}
                  onChange={(e) => setDressCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#260A14] mb-1">
                {isInvitation ? 'Confirmação (RSVP)' : 'Subscrição / Contacto'}
              </label>
              <input
                type="text"
                value={rsvpContact}
                onChange={(e) => setRsvpContact(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#260A14]">
                  Corpo da Carta (editável ou colado)
                </label>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9F1239] hover:underline cursor-pointer"
                >
                  <FileText className="w-3 h-3" />
                  <span>Baixar .TXT</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full px-3 py-2 text-sm leading-relaxed border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          </div>
        </div>

        {/* Right Live Print & Download Preview */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[11px] text-[#66555A] mb-2 no-print">
            <span>
              Pré-visualização Real · Formato{' '}
              <strong className="text-[#260A14]">
                {orientation === 'vertical' ? 'Vertical (A4 Retrato)' : 'Horizontal (A4 Paisagem)'}
              </strong>
            </span>
            <span>
              {ARTWORK_STYLE_LABEL[artworkStyle]} · {currentFont.label}
            </span>
          </div>

          <div
            className={`printable-document-sheet w-full rounded-xl border-2 relative overflow-hidden shadow-[0_14px_34px_-18px_rgba(38,10,20,0.28)] transition-all ${
              themeFrameClasses[theme]
            } ${
              orientation === 'vertical'
                ? 'max-w-[660px] p-6 sm:p-10'
                : 'max-w-full p-6 sm:p-8'
            }`}
          >
            {/* Samakaka Decorative Top & Bottom Bands */}
            {(artworkStyle === 'samakaka' || theme === 'samakaka_tradicional') && (
              <>
                <svg
                  aria-hidden="true"
                  className="w-full h-3.5 absolute top-0 left-0 right-0"
                  preserveAspectRatio="none"
                  viewBox="0 0 400 14"
                >
                  <defs>
                    <pattern id="samakaka-strip-v2" width="24" height="14" patternUnits="userSpaceOnUse">
                      <rect width="24" height="14" fill="#260A14" />
                      <polygon points="12,1 22,7 12,13 2,7" fill="#9F1239" />
                      <circle cx="12" cy="7" r="2.2" fill="#E8C574" />
                    </pattern>
                  </defs>
                  <rect width="400" height="14" fill="url(#samakaka-strip-v2)" />
                </svg>
                <svg
                  aria-hidden="true"
                  className="w-full h-3.5 absolute bottom-0 left-0 right-0"
                  preserveAspectRatio="none"
                  viewBox="0 0 400 14"
                >
                  <rect width="400" height="14" fill="url(#samakaka-strip-v2)" />
                </svg>
              </>
            )}

            {/* Inner Ceremonial Frame */}
            <div
              className={`border-2 p-5 sm:p-8 relative ${
                artworkStyle === 'moldura_ouro' || theme === 'bordo_ouro'
                  ? 'border-[#C8942E]/65'
                  : 'border-[#EAE1D5]'
              } ${
                orientation === 'horizontal'
                  ? 'grid grid-cols-1 md:grid-cols-12 gap-6 items-start'
                  : 'space-y-5'
              }`}
            >
              {/* Decorative Corner Diamonds */}
              <SamakakaDiamondIcon
                size={12}
                className="text-[#C8942E] absolute top-2 left-2 opacity-80"
              />
              <SamakakaDiamondIcon
                size={12}
                className="text-[#C8942E] absolute top-2 right-2 opacity-80"
              />
              <SamakakaDiamondIcon
                size={12}
                className="text-[#C8942E] absolute bottom-2 left-2 opacity-80"
              />
              <SamakakaDiamondIcon
                size={12}
                className="text-[#C8942E] absolute bottom-2 right-2 opacity-80"
              />

              {/* Header / Left Column in Landscape */}
              <div
                className={`${
                  orientation === 'horizontal'
                    ? 'md:col-span-4 md:border-r md:border-[#EAE1D5] md:pr-5 text-center space-y-3'
                    : 'text-center pb-4 border-b border-[#EAE1D5] space-y-2'
                }`}
              >
                {/* Emblem / Custom Crest */}
                <div className="flex justify-center">
                  {customCrestDataUrl ? (
                    <img
                      src={customCrestDataUrl}
                      alt="Brasão familiar"
                      className="h-14 w-auto object-contain"
                    />
                  ) : artworkStyle === 'imbondeiro' ? (
                    <ImbondeiroIcon size={34} className="text-[#9F1239]" />
                  ) : artworkStyle === 'pensador' ? (
                    <PensadorIcon size={34} className="text-[#260A14]" />
                  ) : artworkStyle === 'samakaka' ? (
                    <SamakakaDiamondIcon size={30} className="text-[#9F1239]" />
                  ) : (
                    <ProtocolScrollIcon size={32} className="text-[#C8942E]" />
                  )}
                </div>

                <p className="text-[10px] font-mono tracking-wider uppercase text-[#9F1239]">
                  República de Angola · {profile.province}
                </p>

                <h3 className={`${currentFont.titleClass} text-2xl sm:text-3xl font-semibold text-[#260A14] leading-tight`}>
                  {isLetter
                    ? DOCUMENT_TYPE_META[docType].label
                    : `${profile.groomName} & ${profile.brideName}`}
                </h3>

                {!isLetter && (
                  <p className="text-xs font-semibold text-[#9F1239]">
                    {DOCUMENT_TYPE_META[docType].label}
                  </p>
                )}

                {recipientLabel && (
                  <p className="text-xs sm:text-sm font-medium text-[#66555A]">
                    {recipientLabel}
                  </p>
                )}

                {orientation === 'horizontal' && (eventDate || venue) && (
                  <div className="pt-3 border-t border-[#EAE1D5] space-y-2 text-[11px]">
                    {eventDate && (
                      <div>
                        <p className="text-[#66555A]">Data e Hora</p>
                        <p className="font-mono font-semibold text-[#260A14]">
                          {formatDatePt(eventDate)}
                          {eventTime ? ` · ${eventTime}` : ''}
                        </p>
                      </div>
                    )}
                    {venue && (
                      <div>
                        <p className="text-[#66555A]">Local</p>
                        <p className="font-medium text-[#260A14]">{venue}</p>
                      </div>
                    )}
                    {rsvpContact && (
                      <div>
                        <p className="text-[#66555A]">Contacto</p>
                        <p className="font-medium text-[#9F1239]">{rsvpContact}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Body & Footer / Right Column in Landscape */}
              <div className={orientation === 'horizontal' ? 'md:col-span-8 space-y-4' : 'space-y-5'}>
                <div
                  className={`whitespace-pre-line leading-7 text-[#1F1216] ${currentFont.bodyClass} ${
                    isLetter ? 'text-left text-sm' : 'text-center text-sm max-w-xl mx-auto'
                  }`}
                >
                  {bodyText}
                </div>

                {orientation === 'vertical' && (eventDate || venue || dressCode || rsvpContact) && (
                  <div
                    className={`pt-4 border-t border-[#EAE1D5] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs ${
                      isLetter ? '' : 'text-center'
                    }`}
                  >
                    {eventDate && (
                      <div>
                        <p className="text-[#66555A]">Data e Hora</p>
                        <p className="mt-0.5 font-mono font-semibold text-[#260A14]">
                          {formatDatePt(eventDate)}
                          {eventTime ? ` · ${eventTime}` : ''}
                        </p>
                      </div>
                    )}
                    {venue && (
                      <div>
                        <p className="text-[#66555A]">Local</p>
                        <p className="mt-0.5 font-medium text-[#260A14]">{venue}</p>
                      </div>
                    )}
                    {dressCode && isInvitation && (
                      <div>
                        <p className="text-[#66555A]">Vestuário Sugerido</p>
                        <p className="mt-0.5 font-medium text-[#260A14]">{dressCode}</p>
                      </div>
                    )}
                    {rsvpContact && (
                      <div>
                        <p className="text-[#66555A]">
                          {isInvitation ? 'Confirmação (RSVP)' : 'Subscrição / Contacto'}
                        </p>
                        <p className="mt-0.5 font-medium text-[#9F1239]">{rsvpContact}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-3 border-t border-[#EAE1D5]/80 flex items-center justify-between text-[11px] text-[#66555A]">
                  <span>
                    {profile.groomName} &amp; {profile.brideName}
                  </span>
                  <span className="font-mono">PatePortas · Angola</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Documents Library */}
      <section className="space-y-3 pt-2 no-print">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-[#260A14]">
            Documentos e Cartões Guardados ({savedDocuments.length})
          </h2>
          <p className="text-xs text-[#66555A]">
            Clique num registo guardado para editar, imprimir ou descarregar.
          </p>
        </div>

        {savedDocuments.length === 0 ? (
          <div className="bg-white border border-[#EAE1D5] rounded-xl p-8 text-center text-sm text-[#66555A]">
            Ainda não guardou nenhum documento. Personalize acima e clique em Guardar.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedDocuments.map((doc) => (
              <div
                key={doc.id}
                className="bg-white border border-[#EAE1D5] rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-[#C8942E] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#66555A]">
                    <span className="text-[#9F1239] font-semibold">
                      {DOCUMENT_TYPE_META[doc.type].label}
                    </span>
                    <span className="font-mono">{formatShortDate(doc.updatedAt)}</span>
                  </div>
                  <h3 className="mt-1.5 font-sans text-sm font-semibold text-[#260A14]">
                    {doc.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#66555A] line-clamp-2">{doc.bodyText}</p>
                </div>

                <div className="pt-2.5 border-t border-[#EAE1D5]/80 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleLoadSaved(doc)}
                    className="text-xs font-semibold text-[#9F1239] hover:underline cursor-pointer"
                  >
                    Abrir no Editor
                  </button>
                  <button
                    type="button"
                    aria-label={`Remover ${doc.title}`}
                    onClick={() => onDeleteDocument(doc.id)}
                    className="p-1.5 text-[#66555A] hover:text-[#B91C1C] rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
