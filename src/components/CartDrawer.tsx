import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, Tag, Trash2, X } from 'lucide-react';
import { CartItem, CatalogProduct, CoupleProfile, Order, PaymentMethod } from '../types';
import { validateCoupon } from '../services/api';
import {
  ANGOLA_PROVINCES,
  formatKz,
  getDeliveryFeeKz,
  PAYMENT_METHOD_LABEL,
} from '../utils/format';

function getEffectiveUnitPrice(p: CatalogProduct): number {
  const pct = p.discountPercent && p.discountPercent > 0 ? p.discountPercent : 0;
  return Math.max(1000, Math.round(p.priceKz * (1 - pct / 100)));
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  catalog: CatalogProduct[];
  cart: CartItem[];
  profile: CoupleProfile;
  onUpdateQuantity: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onPlaceOrder: (payload: {
    deliveryProvince: string;
    deliveryAddress: string;
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
    couponCode?: string;
    notes?: string;
  }) => Promise<Order>;
  onNavigateToStore: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  catalog,
  cart,
  profile,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
  onNavigateToStore,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [deliveryProvince, setDeliveryProvince] = useState(profile.province || 'Luanda');
  const [deliveryAddress, setDeliveryAddress] = useState(`${profile.municipality || 'Talatona'}, Luanda`);
  const [customerName, setCustomerName] = useState(profile.groomName);
  const [customerPhone, setCustomerPhone] = useState('+244 923 000 000');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('multicaixa_express');
  const [notes, setNotes] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountKz: number; percent: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const enrichedItems = useMemo(() => {
    return cart
      .map((item) => {
        const product = catalog.find((p) => p.id === item.productId);
        if (!product) return null;
        return { ...item, product, effectiveUnitPriceKz: getEffectiveUnitPrice(product) };
      })
      .filter((x): x is CartItem & { product: CatalogProduct; effectiveUnitPriceKz: number } => x !== null);
  }, [cart, catalog]);

  const subtotalKz = useMemo(
    () => enrichedItems.reduce((sum, item) => sum + item.effectiveUnitPriceKz * item.quantity, 0),
    [enrichedItems]
  );

  const discountKz = appliedCoupon ? Math.min(subtotalKz, appliedCoupon.discountKz) : 0;
  const discountedSubtotal = Math.max(0, subtotalKz - discountKz);
  const deliveryFeeKz = getDeliveryFeeKz(deliveryProvince, discountedSubtotal);
  const totalKz = discountedSubtotal + deliveryFeeKz;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponMsg('');
    try {
      const res = await validateCoupon(couponInput.trim(), subtotalKz);
      setAppliedCoupon({
        code: res.coupon.code,
        discountKz: res.discountKz,
        percent: res.coupon.discountPercent,
      });
      setCouponMsg(`Cupão ${res.coupon.code} aplicado (-${res.coupon.discountPercent}%).`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMsg(err instanceof Error ? err.message : 'Cupão inválido.');
    }
  };

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponMsg('');
    }
    onClose();
  };

  const handleSubmitCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim()) {
      setFormError('Preencha o nome completo, número de telefone (+244) e morada de entrega.');
      return;
    }
    setFormError('');
    try {
      const created = await onPlaceOrder({
        deliveryProvince,
        deliveryAddress: deliveryAddress.trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        paymentMethod,
        couponCode: appliedCoupon?.code,
        notes: notes.trim() || undefined,
      });
      setConfirmedOrder(created);
      setStep('confirmed');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao confirmar encomenda.');
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cesto de compras"
      className="fixed inset-0 z-50 flex justify-end bg-[#141413]/45 backdrop-blur-[2px]"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white h-full flex flex-col border-l border-[#E5E3DD]"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E5E3DD] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#141413]">
              {step === 'cart' && 'Cesto de Compras'}
              {step === 'checkout' && 'Finalizar Encomenda'}
              {step === 'confirmed' && 'Encomenda Registada'}
            </h2>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              {step === 'cart' && 'Entrega grátis em Luanda acima de 500.000 Kz'}
              {step === 'checkout' && 'Seleccione o método de pagamento'}
              {step === 'confirmed' && 'Aguarda validação do pagamento'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar cesto"
            onClick={handleClose}
            className="p-2 rounded-lg text-[#5C5B57] hover:text-[#141413] hover:bg-[#F2F1EE] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="space-y-6 py-4">
              <div className="p-5 rounded-xl bg-[#166534]/5 border border-[#166534]/20">
                <div className="flex items-center gap-2 text-[#166534] text-sm font-semibold">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Encomenda #{confirmedOrder.id} registada — pagamento pendente</span>
                </div>
                <p className="mt-2 text-xs text-[#5C5B57] leading-relaxed">
                  A encomenda foi registada, mas o pagamento ainda não foi confirmado. Não considere os artigos pagos nem adquiridos até a equipa validar o recebimento.
                </p>
              </div>

              <div className="space-y-2 text-sm border-t border-b border-[#E5E3DD] py-4">
                <div className="flex justify-between">
                  <span className="text-[#5C5B57]">Destinatário</span>
                  <span className="font-medium text-[#141413]">{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C5B57]">Telefone</span>
                  <span className="font-mono text-[#141413]">{confirmedOrder.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C5B57]">Entrega</span>
                  <span className="text-[#141413] text-right">
                    {confirmedOrder.deliveryAddress}, {confirmedOrder.deliveryProvince}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C5B57]">Método de pagamento</span>
                  <span className="text-[#141413]">
                    {PAYMENT_METHOD_LABEL[confirmedOrder.paymentMethod]}
                  </span>
                </div>
                {confirmedOrder.paymentReference && (
                  <div className="flex justify-between">
                    <span className="text-[#5C5B57]">Referência</span>
                    <span className="font-mono font-semibold text-[#7C1D2E]">
                      {confirmedOrder.paymentReference}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#5C5B57]">Resumo dos Artigos</p>
                {confirmedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <span className="text-[#141413]">
                      {item.quantity}x {item.name}
                    </span>
                    <span className="font-mono tabular-nums text-[#141413]">
                      {formatKz(item.unitPriceKz * item.quantity)}
                    </span>
                  </div>
                ))}
                {confirmedOrder.discountKz && confirmedOrder.discountKz > 0 ? (
                  <div className="flex justify-between text-xs text-[#166534]">
                    <span>
                      Desconto {confirmedOrder.couponCode ? `(${confirmedOrder.couponCode})` : ''}
                    </span>
                    <span className="font-mono tabular-nums">
                      -{formatKz(confirmedOrder.discountKz)}
                    </span>
                  </div>
                ) : null}
                <div className="pt-3 border-t border-[#E5E3DD] flex justify-between font-semibold text-base">
                  <span>Total Pago / Comprometido</span>
                  <span className="font-mono tabular-nums text-[#141413]">
                    {formatKz(confirmedOrder.totalKz)}
                  </span>
                </div>
              </div>
            </div>
          ) : enrichedItems.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="font-serif text-xl text-[#141413]">O seu cesto está vazio</p>
              <p className="text-sm text-[#5C5B57] max-w-xs mx-auto">
                Explore panos de Samakaka, kits de Alambamento, bebidas tradicionais e serviços de cerimónia.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToStore();
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg transition-colors cursor-pointer"
              >
                Ir para a Loja
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="divide-y divide-[#E5E3DD]">
              {enrichedItems.map((item) => (
                <div
                  key={`${item.productId}-${item.variant}`}
                  className="py-4 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#141413] leading-snug">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-[#5C5B57] mt-0.5">
                      {item.variant} · {item.product.vendor}
                    </p>
                    <div className="mt-2 flex items-baseline gap-2">
                      <p className="font-mono text-sm font-medium text-[#141413] tabular-nums">
                        {formatKz(item.effectiveUnitPriceKz * item.quantity)}
                      </p>
                      {item.product.discountPercent && item.product.discountPercent > 0 ? (
                        <span className="font-mono text-[11px] text-[#5C5B57] line-through tabular-nums">
                          {formatKz(item.product.priceKz * item.quantity)}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="inline-flex items-center border border-[#E5E3DD] rounded-lg">
                        <button
                          type="button"
                          aria-label="Diminuir quantidade"
                          onClick={() => onUpdateQuantity(item.productId, item.variant, -1)}
                          className="p-1.5 text-[#5C5B57] hover:text-[#141413] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 font-mono text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Aumentar quantidade"
                          onClick={() => onUpdateQuantity(item.productId, item.variant, 1)}
                          className="p-1.5 text-[#5C5B57] hover:text-[#141413] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId, item.variant)}
                        className="inline-flex items-center gap-1 text-xs text-[#5C5B57] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remover</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Checkout Form */
            <form id="checkout-form" onSubmit={handleSubmitCheckout} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-[#B91C1C]/8 border border-[#B91C1C]/20 text-xs text-[#B91C1C]">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Nome Completo do Responsável
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Telemóvel / WhatsApp (Angola)
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+244 923 000 000"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Província de Entrega
                  </label>
                  <select
                    value={deliveryProvince}
                    onChange={(e) => setDeliveryProvince(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  >
                    {ANGOLA_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Bairro / Morada / Ponto de Referência
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Ex: Talatona, Rua 4"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-2">
                  Método de Pagamento
                  <p className="mt-1 mb-3 text-xs leading-relaxed text-[#8A5A12]">
                    O método escolhido será registado na encomenda. O pagamento só será considerado concluído depois da confirmação pela equipa BatePorta; não é gerada uma referência automática.
                  </p>
                </label>
                <div className="space-y-2">
                  {(Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).map((method) => (
                    <label
                      key={method}
                      className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                        paymentMethod === method
                          ? 'border-[#7C1D2E] bg-[#7C1D2E]/5'
                          : 'border-[#E5E3DD] hover:border-[#141413]/30'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === method}
                          onChange={() => setPaymentMethod(method)}
                          className="accent-[#7C1D2E]"
                        />
                        <span className="text-sm font-medium text-[#141413]">
                          {PAYMENT_METHOD_LABEL[method]}
                        </span>
                      </div>
                      <span className="text-xs text-[#5C5B57]">
                        {method === 'pagamento_entrega' ? 'Numerário / TPA' : 'AOA'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Observações de Protocolo ou Entrega (opcional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Entregar ao Tio Mateus no dia anterior ao Alambamento"
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals & Actions */}
        {step === 'confirmed' ? (
          <div className="px-6 py-5 border-t border-[#E5E3DD] bg-[#F9F9F8]">
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#141413] hover:bg-[#141413]/90 rounded-lg transition-colors cursor-pointer"
            >
              Concluir e Voltar
            </button>
          </div>
        ) : enrichedItems.length > 0 ? (
          <div className="px-6 py-5 border-t border-[#E5E3DD] bg-[#F9F9F8] space-y-4">
            {/* Coupon Input */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Tag
                    className="w-3.5 h-3.5 text-[#5C5B57] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Código promocional (ex: PATE10)"
                    aria-label="Código promocional"
                    className="w-full pl-8 pr-3 py-2 text-xs font-mono uppercase bg-white border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#7C1D2E]"
                  />
                </div>
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                      setCouponMsg('');
                    }}
                    className="px-3 py-2 text-xs font-medium text-[#B91C1C] bg-white border border-[#E5E3DD] hover:border-[#B91C1C]/40 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Remover
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 text-xs font-medium text-[#141413] bg-white border border-[#E5E3DD] hover:border-[#7C1D2E] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Aplicar
                  </button>
                )}
              </div>
              {couponMsg && (
                <p
                  className={`text-[11px] font-medium ${
                    appliedCoupon ? 'text-[#166534]' : 'text-[#B91C1C]'
                  }`}
                >
                  {couponMsg}
                </p>
              )}
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C5B57]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatKz(subtotalKz)}</span>
              </div>
              {discountKz > 0 && appliedCoupon && (
                <div className="flex justify-between text-[#166534] font-medium">
                  <span>
                    Desconto ({appliedCoupon.code} · -{appliedCoupon.percent}%)
                  </span>
                  <span className="font-mono tabular-nums">-{formatKz(discountKz)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C5B57]">
                <span>Entrega ({deliveryProvince})</span>
                <span className="font-mono tabular-nums">
                  {deliveryFeeKz === 0 ? 'Grátis' : formatKz(deliveryFeeKz)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#E5E3DD] flex justify-between font-semibold text-base text-[#141413]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatKz(totalKz)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg transition-colors cursor-pointer"
              >
                Avançar para dados de pagamento
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-2.5 text-sm font-medium text-[#141413] bg-white border border-[#E5E3DD] hover:bg-[#F2F1EE] rounded-lg transition-colors cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  className="flex-1 py-2.5 px-4 text-sm font-medium text-white bg-[#7C1D2E] hover:bg-[#5F1422] rounded-lg transition-colors cursor-pointer"
                >
                  Registar encomenda · {formatKz(totalKz)}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
