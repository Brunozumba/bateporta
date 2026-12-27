import React, { useState } from 'react';
import { Store, Users, X } from 'lucide-react';
import { AppState, AuthUser, ProductCategory, UserAccountType } from '../types';
import {
  confirmPasswordReset,
  loginUser,
  registerUser,
  requestPasswordReset,
} from '../services/api';
import { ANGOLA_PROVINCES } from '../utils/format';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthenticated: (payload: { token: string; user: AuthUser; workspace: AppState }) => void;
}

const VENDOR_CATEGORIES: ProductCategory[] = [
  'Kits de Alambamento',
  'Panos & Samakaka',
  'Bebidas & Tradição',
  'Vestuário & Joias',
  'Serviços & Espaços',
];

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'login',
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(initialMode);
  const [accountType, setAccountType] = useState<UserAccountType>('cliente');
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [storeCategory, setStoreCategory] = useState<ProductCategory>('Kits de Alambamento');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+244 923 ');
  const [province, setProvince] = useState('Luanda');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError('');
      setNotice('');
      setPassword('');
      setResetToken('');
    }
  }, [open, initialMode]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'forgot') {
        const res = await requestPasswordReset(email.trim());
        setNotice(res.message);
        setMode('reset');
        return;
      }
      if (mode === 'reset') {
        const res = await confirmPasswordReset(resetToken.trim(), password);
        setNotice(res.message);
        setMode('login');
        setPassword('');
        setResetToken('');
        return;
      }
      if (mode === 'login') {
        const res = await loginUser({ email: email.trim(), password });
        onAuthenticated(res);
      } else {
        const res = await registerUser({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          province,
          accountType,
          storeName: accountType === 'vendedor' ? storeName.trim() : undefined,
          storeCategory: accountType === 'vendedor' ? storeCategory : undefined,
        });
        onAuthenticated(res);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#260A14]/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#EAE1D5] rounded-2xl max-w-md w-full max-h-[92vh] overflow-y-auto p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#9F1239]">Conta BatePorta Angola</p>
            <h2 id="auth-modal-title" className="mt-0.5 font-serif text-2xl font-semibold text-[#260A14]">
              {mode === 'login' ? 'Entrar no Seu Painel' : mode === 'register' ? 'Criar Conta BatePorta' : mode === 'forgot' ? 'Recuperar Palavra-passe' : 'Definir Nova Palavra-passe'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#66555A] hover:text-[#260A14] hover:bg-[#F6F0E6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        {mode === 'login' || mode === 'register' ? (
          <div className="grid grid-cols-2 p-1 bg-[#F6F0E6] rounded-xl">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setNotice(''); }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${mode === 'login' ? 'bg-white text-[#260A14] shadow-xs' : 'text-[#66555A] hover:text-[#260A14]'}`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); setNotice(''); }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${mode === 'register' ? 'bg-white text-[#260A14] shadow-xs' : 'text-[#66555A] hover:text-[#260A14]'}`}
            >
              Criar Conta
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setNotice(''); }}
            className="text-xs font-semibold text-[#9F1239] hover:underline"
          >
            Voltar ao início de sessão
          </button>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-[#B91C1C]/8 border border-[#B91C1C]/20 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-3 rounded-lg bg-[#166534]/5 border border-[#166534]/20 text-xs text-[#166534]">
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              {/* Account Role Selector: Cliente vs Vendedor */}
              <div>
                <span className="block text-xs font-semibold text-[#260A14] mb-1.5">
                  Tipo de Utilizador
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAccountType('cliente')}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      accountType === 'cliente'
                        ? 'border-[#9F1239] bg-[#9F1239]/5'
                        : 'border-[#EAE1D5] hover:border-[#C8942E]'
                    }`}
                  >
                    <Users
                      className={`w-4 h-4 ${
                        accountType === 'cliente' ? 'text-[#9F1239]' : 'text-[#66555A]'
                      }`}
                    />
                    <p className="mt-1.5 text-xs font-semibold text-[#260A14]">Cliente / Casal</p>
                    <p className="text-[10px] text-[#66555A] leading-snug mt-0.5">
                      Criar e gerir cerimónias, cartas, listas e compras.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountType('vendedor')}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      accountType === 'vendedor'
                        ? 'border-[#9F1239] bg-[#9F1239]/5'
                        : 'border-[#EAE1D5] hover:border-[#C8942E]'
                    }`}
                  >
                    <Store
                      className={`w-4 h-4 ${
                        accountType === 'vendedor' ? 'text-[#9F1239]' : 'text-[#66555A]'
                      }`}
                    />
                    <p className="mt-1.5 text-xs font-semibold text-[#260A14]">
                      Vendedor / Parceiro
                    </p>
                    <p className="text-[10px] text-[#66555A] leading-snug mt-0.5">
                      Vender na loja, comprar e gerir intermediários.
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#260A14] mb-1">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Manuel Eduardo"
                  className="w-full px-3.5 py-2 text-sm border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
                />
              </div>

              {accountType === 'vendedor' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[#FDFBF7] border border-[#EAE1D5]">
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">
                      Nome da Loja / Empresa
                    </label>
                    <input
                      type="text"
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Ex: Atelier Kianda Noivas"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#260A14] mb-1">
                      Especialidade
                    </label>
                    <select
                      value={storeCategory}
                      onChange={(e) => setStoreCategory(e.target.value as ProductCategory)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-[#EAE1D5] rounded-lg"
                    >
                      {VENDOR_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#260A14] mb-1">Telemóvel</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+244 923 000 000"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#260A14] mb-1">Província</label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
                  >
                    {ANGOLA_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {mode === 'reset' ? (
            <p className="text-xs text-[#66555A]">
              Código solicitado para <strong>{email}</strong>
            </p>
          ) : (
            <div>
              <label className="block text-xs font-medium text-[#260A14] mb-1">
                Endereço de E-mail
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@exemplo.ao"
                className="w-full px-3.5 py-2 text-sm border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          )}

          {mode === 'reset' && (
            <div>
              <label className="block text-xs font-medium text-[#260A14] mb-1">Código recebido por e-mail</label>
              <input
                type="text"
                required
                autoComplete="one-time-code"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Cole o código de 64 caracteres"
                className="w-full px-3.5 py-2 text-sm font-mono border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'reset') && (
            <div>
              <label className="block text-xs font-medium text-[#260A14] mb-1">Palavra-passe</label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="w-full px-3.5 py-2 text-sm border border-[#EAE1D5] rounded-lg focus:outline-none focus:border-[#9F1239]"
              />
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}
                  className="mt-2 text-xs font-medium text-[#9F1239] hover:underline"
                >
                  Esqueceu-se da palavra-passe?
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#881337] disabled:opacity-60 rounded-full transition-colors cursor-pointer"
          >
            {loading
              ? 'A processar...'
              : mode === 'login'
                ? 'Entrar no Painel'
                : mode === 'register'
                  ? accountType === 'vendedor' ? 'Criar Conta de Vendedor' : 'Criar Conta de Cliente'
                  : mode === 'forgot' ? 'Enviar código de recuperação' : 'Alterar palavra-passe'}
          </button>
        </form>
      </div>
    </div>
  );
};
