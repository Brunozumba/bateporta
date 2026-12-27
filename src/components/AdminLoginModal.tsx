import React, { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { fetchAdminStatus, loginAdmin, setupAdminPassword } from '../services/api';
import { BatePortaLogo } from './PatePortasLogo';

interface AdminLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAdminAuthenticated: (token: string) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  open,
  onClose,
  onAdminAuthenticated,
}) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [setupDisabled, setSetupDisabled] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSetupDisabled(false);
    setPassword('');
    setConfirmPassword('');
    setStatusLoading(true);
    fetchAdminStatus()
      .then((res) => {
        setConfigured(res.configured);
        setSetupDisabled(res.setupDisabledInProduction);
      })
      .catch(() => {
        setConfigured(true);
      })
      .finally(() => {
        setStatusLoading(false);
      });
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!configured) {
      if (password.length < 8) {
        setError('A senha de administrador deve ter pelo menos 8 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas não coincidem.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = configured
        ? await loginAdmin(password)
        : await setupAdminPassword(password);
      onAdminAuthenticated(res.token);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação de administrador.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E3DD] rounded-xl max-w-md w-full p-6 sm:p-7 space-y-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <BatePortaLogo size={40} inverted className="shrink-0" />
            <div>
              <p className="text-xs font-medium text-[#7C1D2E]">Acesso Restrito · BatePorta</p>
              <h2
                id="admin-login-title"
                className="font-serif text-xl font-semibold text-[#141413]"
              >
                {setupDisabled ? 'Acesso Admin por configurar' : configured ? 'Painel de Administração' : 'Configurar Acesso Admin'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5C5B57] hover:text-[#141413] hover:bg-[#F2F1EE] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {statusLoading ? (
          <p className="text-sm text-[#5C5B57] py-6 text-center">
            A verificar estado de acesso...
          </p>
        ) : (
          <>
            {setupDisabled ? (
              <div className="p-3.5 rounded-lg bg-[#F9F9F8] border border-[#E5E3DD] text-xs text-[#5C5B57] leading-relaxed">
                O acesso administrativo ainda não foi configurado. O primeiro acesso público está bloqueado por segurança. Defina a variável secreta ADMIN_PASSCODE no projecto BatePorta da Vercel e volte a tentar.
              </div>
            ) : (
              <>
                {!configured && (
                  <div className="p-3.5 rounded-lg bg-[#F9F9F8] border border-[#E5E3DD] text-xs text-[#5C5B57] leading-relaxed">
                    Primeiro acesso detetado. Defina a senha inicial de administrador para proteger o Painel Admin BatePorta.
                  </div>
                )}

                {error && (
              <div className="p-3 rounded-lg bg-[#B91C1C]/8 border border-[#B91C1C]/20 text-xs text-[#B91C1C]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  {configured ? 'Senha de Administrador' : 'Nova Senha de Administrador'}
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[#5C5B57] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="password"
                    required
                    minLength={configured ? 1 : 8}
                    autoComplete={configured ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={configured ? 'Introduza a senha' : 'Mínimo 8 caracteres'}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                    autoFocus
                  />
                </div>
              </div>

              {!configured && (
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Confirmar Senha
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a senha definida"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#141413] hover:bg-[#7C1D2E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'A autenticar...'
                  : configured
                  ? 'Aceder ao Painel Admin'
                  : 'Definir Senha e Entrar'}
              </button>
            </form>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
