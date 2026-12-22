import React, { useState } from 'react';
import { Download, RotateCcw, X } from 'lucide-react';
import { CoupleProfile } from '../types';
import { ANGOLA_PROVINCES, CEREMONY_ORDER, PHASE_META } from '../utils/format';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  profile: CoupleProfile;
  onSave: (updated: CoupleProfile) => void;
  onExportBackup: () => void;
  onResetDemo: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  onClose,
  profile,
  onSave,
  onExportBackup,
  onResetDemo,
}) => {
  const [draft, setDraft] = useState<CoupleProfile>(profile);
  const [confirmReset, setConfirmReset] = useState(false);

  React.useEffect(() => {
    if (open) {
      setDraft(profile);
      setConfirmReset(false);
    }
  }, [open, profile]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E3DD] rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#E5E3DD] flex items-center justify-between">
          <div>
            <h2 id="profile-modal-title" className="font-serif text-xl font-semibold text-[#141413]">
              Dados do Casal e Cerimónias
            </h2>
            <p className="text-xs text-[#5C5B57]">
              Atualize nomes, pais, porta-vozes, datas e locais em Angola
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5C5B57] hover:text-[#141413] hover:bg-[#F2F1EE] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">Nome do Noivo</label>
              <input
                type="text"
                required
                value={draft.groomName}
                onChange={(e) => setDraft({ ...draft, groomName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">Nome da Noiva</label>
              <input
                type="text"
                required
                value={draft.brideName}
                onChange={(e) => setDraft({ ...draft, brideName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">Pais do Noivo</label>
              <input
                type="text"
                value={draft.groomParents}
                onChange={(e) => setDraft({ ...draft, groomParents: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">Pais da Noiva</label>
              <input
                type="text"
                value={draft.brideParents}
                onChange={(e) => setDraft({ ...draft, brideParents: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">
                Porta-Voz (Família do Noivo)
              </label>
              <input
                type="text"
                value={draft.groomSpokesperson}
                onChange={(e) => setDraft({ ...draft, groomSpokesperson: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">
                Porta-Voz (Família da Noiva)
              </label>
              <input
                type="text"
                value={draft.brideSpokesperson}
                onChange={(e) => setDraft({ ...draft, brideSpokesperson: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">Província</label>
              <select
                value={draft.province}
                onChange={(e) => setDraft({ ...draft, province: e.target.value })}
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
              <label className="block text-xs font-medium text-[#141413] mb-1">Município</label>
              <input
                type="text"
                value={draft.municipality}
                onChange={(e) => setDraft({ ...draft, municipality: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5E3DD] space-y-4">
            <h3 className="font-serif text-base font-semibold text-[#141413]">
              Calendário e Locais das 4 Cerimónias
            </h3>
            {CEREMONY_ORDER.map((phase) => (
              <div key={phase} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <span className="sm:col-span-3 text-xs font-medium text-[#141413]">
                  {PHASE_META[phase].index}. {PHASE_META[phase].shortLabel}
                </span>
                <input
                  type="date"
                  value={draft.phases[phase].date}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      phases: {
                        ...draft.phases,
                        [phase]: { ...draft.phases[phase], date: e.target.value },
                      },
                    })
                  }
                  className="sm:col-span-3 px-2.5 py-2 text-xs font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
                <input
                  type="text"
                  value={draft.phases[phase].location}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      phases: {
                        ...draft.phases,
                        [phase]: { ...draft.phases[phase], location: e.target.value },
                      },
                    })
                  }
                  placeholder="Local da cerimónia"
                  className="sm:col-span-6 px-3 py-2 text-xs border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E5E3DD] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#141413] bg-[#F2F1EE] hover:bg-[#E5E3DD] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Exportar Cópia JSON</span>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#5C5B57] hover:text-[#B91C1C] border border-[#E5E3DD] rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Repor Exemplo</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#B91C1C] rounded-lg cursor-pointer"
                >
                  <span>Confirmar Reposição</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#141413] bg-[#F2F1EE] hover:bg-[#E5E3DD] rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg cursor-pointer"
              >
                Guardar Alterações
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
