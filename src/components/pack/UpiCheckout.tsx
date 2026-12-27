"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Landmark,
  MessageCircle,
  Phone,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import {
  MERCHANT,
  buildUpiUri,
  buildWhatsAppOrderUrl,
  formatInr,
  makeOrderRef,
  type UpiOrderItem,
} from "@/lib/pack/services";

interface UpiCheckoutProps {
  open: boolean;
  onClose: () => void;
  items: UpiOrderItem[];
  onEmptyAction?: () => void;
  emptyActionLabel?: string;
  defaultName?: string;
  onPaymentConfirm?: (info: {
    orderRef: string;
    utr: string;
    amountInr: number;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
  }) => void;
  confirmLabel?: string;
}

function cleanPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function UpiCheckout({
  open,
  onClose,
  items,
  onEmptyAction,
  emptyActionLabel = "Browse scopes",
  defaultName = "",
  onPaymentConfirm,
  confirmLabel = "I've paid — unlock downloads",
}: UpiCheckoutProps) {
  const [step, setStep] = useState<"details" | "pay">("pay");
  const [orderRef, setOrderRef] = useState(() => makeOrderRef());
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [utr, setUtr] = useState("");
  const [touched, setTouched] = useState({ name: false, phone: false, utr: false });
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<"upi" | "bank">("upi");
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.priceInr * (item.qty ?? 1), 0),
    [items],
  );
  const upiUri = useMemo(() => buildUpiUri({ amountInr: total, orderRef }), [total, orderRef]);
  const whatsappHref = useMemo(
    () =>
      buildWhatsAppOrderUrl({
        items,
        totalInr: total,
        orderRef,
        customerName: name,
        customerPhone: phone,
        utrNumber: utr,
        note,
      }),
    [items, total, orderRef, name, phone, utr, note],
  );

  const nameError = name.trim().length < 2 ? "Enter your name so we know who to confirm." : "";
  const phoneError = cleanPhone(phone).length !== 10 ? "Enter a 10-digit mobile number." : "";
  const utrError =
    utr.trim().length > 0 && utr.trim().length < 6
      ? "A UTR / reference is at least 6 characters."
      : "";

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOrderRef(makeOrderRef());
      setStep("pay");
      setPayMethod("upi");
      setCopied("idle");
      setCopiedField(null);
      setTouched({ name: false, phone: false, utr: false });
    }
  }

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const goToPay = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched({ name: true, phone: true, utr: false });
    if (nameError || phoneError) return;
    setStep("pay");
  };

  const copyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(MERCHANT.upiId);
      setCopied("copied");
    } catch {
      setCopied("failed");
    }
    window.setTimeout(() => setCopied("idle"), 2500);
  };

  const copyText = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
    } catch {
      setCopiedField(`${field}:failed`);
    }
    window.setTimeout(() => setCopiedField(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-[60]">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-ink/55 backdrop-blur-sm"
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="upi-checkout-title"
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-wash font-aero-sans text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            {step === "pay" && items.length > 0 && (
              <button
                type="button"
                onClick={() => setStep("details")}
                aria-label="Back to your details"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <p id="upi-checkout-title" className="font-aero text-2xl uppercase leading-none">
                {step === "pay" ? "Pay via UPI" : "Pay by UPI"}
              </p>
              <p className="mt-1 text-xs text-ink/60">
                {step === "pay" ? `Order ref ${orderRef}` : "GPay · PhonePe · Paytm · BHIM"}
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close UPI payment"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-ink shadow-sm">
                <QrCode className="h-7 w-7" />
              </span>
              <p className="mt-4 font-aero text-2xl uppercase">Nothing to pay yet</p>
              <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-ink/65">
                Pick a service scope or a pack from your brief, then come back here to pay by
                UPI.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEmptyAction?.();
                }}
                className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-wash transition-colors hover:bg-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {emptyActionLabel} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : step === "details" ? (
            <form onSubmit={goToPay} noValidate>
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-4 rounded-2xl border border-ink/10 bg-white p-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{item.title}</p>
                      {item.subtitle && (
                        <p className="mt-0.5 text-xs leading-relaxed text-ink/60">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-sm font-semibold">
                      {formatInr(item.priceInr * (item.qty ?? 1))}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-wash">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-wash/60">
                  Amount to pay
                </span>
                <span className="font-aero text-3xl leading-none">{formatInr(total)}</span>
              </div>

              <div className="mt-5 grid gap-4">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                    Your name *
                  </span>
                  <input
                    type="text"
                    autoComplete="name"
                    value={name}
                    aria-invalid={touched.name && !!nameError}
                    aria-describedby={touched.name && nameError ? "upi-name-error" : undefined}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    placeholder="Ananya Sharma"
                    className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-accent focus:ring-2 focus:ring-accent/25"
                  />
                  {touched.name && nameError && (
                    <span id="upi-name-error" className="mt-1.5 block text-xs font-medium text-[#a12a10]">
                      {nameError}
                    </span>
                  )}
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                    Mobile number *
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    value={phone}
                    aria-invalid={touched.phone && !!phoneError}
                    aria-describedby={touched.phone && phoneError ? "upi-phone-error" : undefined}
                    onChange={(e) => setPhone(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                    placeholder="98765 43210"
                    className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-accent focus:ring-2 focus:ring-accent/25"
                  />
                  {touched.phone && phoneError && (
                    <span id="upi-phone-error" className="mt-1.5 block text-xs font-medium text-[#a12a10]">
                      {phoneError}
                    </span>
                  )}
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                    Brand / notes <span className="font-normal normal-case tracking-normal">(optional)</span>
                  </span>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Brand name, pack format, deadline…"
                    className="w-full resize-y rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm leading-relaxed outline-none transition-colors placeholder:text-ink/40 focus:border-accent focus:ring-2 focus:ring-accent/25"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="mt-5 inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-wash transition-colors hover:bg-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Continue to UPI payment <ArrowRight className="h-4 w-4" />
              </button>
              <p className="mt-3 text-center text-xs leading-relaxed text-ink/60">
                No card needed. You&apos;ll scan a UPI QR or open your UPI app, then confirm the
                order on WhatsApp.
              </p>
            </form>
          ) : (
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/60">
                    Amount to pay
                  </p>
                  <p className="mt-1 font-aero text-5xl leading-none">{formatInr(total)}</p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink/70">
                  {orderRef}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-full border border-ink/10 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setPayMethod("upi")}
                  className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors ${
                    payMethod === "upi"
                      ? "bg-ink text-wash"
                      : "text-ink/70 hover:text-ink"
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5" /> UPI QR
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod("bank")}
                  className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors ${
                    payMethod === "bank"
                      ? "bg-ink text-wash"
                      : "text-ink/70 hover:text-ink"
                  }`}
                >
                  <Landmark className="h-3.5 w-3.5" /> Bank · ICICI
                </button>
              </div>

              {payMethod === "upi" ? (
                <div className="mt-3 flex flex-col items-center rounded-[1.6rem] border border-ink/10 bg-white p-5 text-center">
                  <span className="mb-3 rounded-full bg-emerald-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
                    MSME Registered · Direct UPI · 0% Fee
                  </span>
                  <div className="rounded-2xl border border-ink/10 bg-white p-3">
                    <QRCodeSVG
                      value={upiUri}
                      size={196}
                      level="M"
                      marginSize={0}
                      bgColor="#ffffff"
                      fgColor="#191410"
                      title={`UPI QR code to pay ${formatInr(total)} to ${MERCHANT.payeeName}`}
                    />
                  </div>
                  <p className="mt-3 text-sm font-semibold">Scan with any UPI app</p>
                  <p className="mt-1 max-w-[36ch] text-xs leading-relaxed text-ink/60">
                    GPay, PhonePe, Paytm, BHIM or your bank app. Check that the payee shows{" "}
                    <span className="font-semibold text-ink">{MERCHANT.payeeName}</span> before
                    paying.
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-ink/55">
                    {MERCHANT.bank.bankName} · {MERCHANT.bank.branch} (A/c ••{MERCHANT.bank.accountNumber.slice(-4)})
                  </p>

                  <div className="mt-4 flex w-full items-center justify-between gap-2 rounded-xl border border-ink/15 bg-wash/70 px-3 py-2">
                    <span className="truncate font-mono text-sm font-semibold">{MERCHANT.upiId}</span>
                    <button
                      type="button"
                      onClick={copyUpiId}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3 text-xs font-semibold transition-colors hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {copied === "copied" ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#1f7a4d]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy UPI ID
                        </>
                      )}
                    </button>
                  </div>
                  {copied === "failed" && (
                    <p role="status" className="mt-2 text-xs leading-relaxed text-[#a12a10]">
                      Clipboard is blocked here — select the UPI ID above and copy it manually.
                    </p>
                  )}

                  <a
                    href={upiUri}
                    className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-wash transition-colors hover:bg-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <Smartphone className="h-4 w-4" /> Open UPI app on this phone
                  </a>
                </div>
              ) : (
                <div className="mt-3 rounded-[1.6rem] border border-ink/10 bg-white p-5">
                  <span className="inline-block rounded-full bg-emerald-600/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
                    IMPS · NEFT · RTGS Direct Transfer
                  </span>
                  <dl className="mt-4 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-ink/10 bg-wash/50 px-3.5 py-2.5">
                      <div>
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                          Bank
                        </dt>
                        <dd className="font-semibold text-ink">{MERCHANT.bank.bankName}</dd>
                      </div>
                      <span className="text-[11px] font-medium text-ink/60">{MERCHANT.bank.branch}</span>
                    </div>
                    <div className="rounded-xl border border-ink/10 bg-wash/50 px-3.5 py-2.5">
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                        Account Name
                      </dt>
                      <dd className="font-semibold text-ink">{MERCHANT.bank.accountName}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-ink/15 bg-wash/70 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                          Account Number
                        </dt>
                        <dd className="truncate font-mono text-sm font-semibold text-ink">
                          {MERCHANT.bank.accountNumber}
                        </dd>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText("acct", MERCHANT.bank.accountNumber)}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-ink/15 bg-white px-2.5 text-[11px] font-semibold hover:border-ink/40"
                      >
                        {copiedField === "acct" ? (
                          <>
                            <Check className="h-3 w-3 text-[#1f7a4d]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-ink/15 bg-wash/70 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                          IFSC Code
                        </dt>
                        <dd className="truncate font-mono text-sm font-semibold text-ink">
                          {MERCHANT.bank.ifsc}
                        </dd>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText("ifsc", MERCHANT.bank.ifsc)}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-ink/15 bg-white px-2.5 text-[11px] font-semibold hover:border-ink/40"
                      >
                        {copiedField === "ifsc" ? (
                          <>
                            <Check className="h-3 w-3 text-[#1f7a4d]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <div className="rounded-xl border border-ink/10 bg-wash/50 px-3.5 py-2.5">
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                        Branch
                      </dt>
                      <dd className="font-semibold text-ink">{MERCHANT.bank.branch}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-center text-[11px] leading-relaxed text-ink/60">
                    Transfer <strong>{formatInr(total)}</strong> via IMPS/NEFT/RTGS, then enter the
                    bank reference / UTR below to unlock your files.
                  </p>
                </div>
              )}

              <div className="mt-5 grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                      Your name
                    </span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm outline-none placeholder:text-ink/40 focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                      WhatsApp / Mobile
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98765 43210"
                      className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm outline-none placeholder:text-ink/40 focus:border-accent"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                    Your email <span className="font-normal normal-case tracking-normal">(for invoice)</span>
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@brand.com"
                    className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm outline-none placeholder:text-ink/40 focus:border-accent"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                    UPI UTR / Bank Ref <span className="font-normal normal-case tracking-normal">(after paying)</span>
                  </span>
                  <input
                    type="text"
                    value={utr}
                    aria-invalid={touched.utr && !!utrError}
                    aria-describedby={touched.utr && utrError ? "upi-utr-error" : "upi-utr-hint"}
                    onChange={(e) => setUtr(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, utr: true }))}
                    placeholder="e.g. 402918376512"
                    className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-accent focus:ring-2 focus:ring-accent/25"
                  />
                  {touched.utr && utrError ? (
                    <span id="upi-utr-error" className="mt-1.5 block text-xs font-medium text-[#a12a10]">
                      {utrError}
                    </span>
                  ) : (
                    <span id="upi-utr-hint" className="mt-1.5 block text-xs leading-relaxed text-ink/60">
                      You&apos;ll find it in your UPI app under the payment details. Not paid yet?
                      Send the order on WhatsApp and share the UTR after paying.
                    </span>
                  )}
                </label>
              </div>

              {onPaymentConfirm && (
                <button
                  type="button"
                  onClick={() => {
                    setTouched((t) => ({ ...t, utr: true }));
                    if (utr.trim().length < 6) return;
                    onPaymentConfirm({
                      orderRef,
                      utr: utr.trim(),
                      amountInr: total,
                      customerName: name.trim(),
                      customerPhone: phone.trim(),
                      customerEmail: email.trim(),
                    });
                  }}
                  className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <Check className="h-4 w-4" /> {confirmLabel}
                </button>
              )}

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#1f7a4d] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#17603c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <MessageCircle className="h-4 w-4" /> Confirm order on WhatsApp
              </a>
              <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-ink/60">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                We confirm your slot on WhatsApp once the UPI payment is verified.
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-ink/10 px-5 py-3.5 text-center text-xs text-ink/65 sm:px-6">
          Need help?{" "}
          <a
            href={`tel:${MERCHANT.phoneTel}`}
            className="inline-flex items-center gap-1 font-semibold text-ink underline underline-offset-2 hover:text-accent-strong"
          >
            <Phone className="h-3.5 w-3.5" /> {MERCHANT.phoneDisplay}
          </a>
        </div>
      </aside>
    </div>
  );
}
