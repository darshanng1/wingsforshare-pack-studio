"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Box,
  Check,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/brandlogo";
import { DEMO_ACCOUNT, signInAsDemo } from "@/lib/pack/userStore";
import { createFullBleedArtDoc, createStarterLayeredDoc } from "@/lib/pack/designLayers";
import { formatInr } from "@/lib/pack/services";

const ADMIN_SESSION_KEY = "wfs.admin.session.v1";
const ADMIN_PIN_KEY = "wfs.admin.pin.hash.v1";
const ADMIN_BYPASS_KEY = "wfs.admin.bypass.v1";
const SHOWCASE_ORDERS_KEY = "wfs.showcase.orders.v1";
const STUDIO_ORDERS_KEY = "wfs.orders.v1";
const USERS_KEY = "wfs.users";

interface ShowcaseOrderRow {
  id: string;
  brand: string;
  subtitle?: string;
  weight?: string;
  labelLang?: string;
  extraRows?: string[];
  tier: string;
  amountPaid: number;
  orderRef: string;
  utr: string;
  customerName: string;
  customerEmail: string;
  createdAt: number;
}

interface StudioUnlockRow {
  id: string;
  tier: string;
  orderRef: string;
  utr: string;
  amountInr: number;
  packLabel: string;
  unlockedAt: number;
}

function hashPin(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 16777619);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${h1 >>> 0}-${h2 >>> 0}-${text.length}`;
}

function getExpectedPinHash(): string {
  if (typeof window === "undefined") return hashPin("12345");
  return window.localStorage.getItem(ADMIN_PIN_KEY) || hashPin("12345");
}

export function AdminPanel() {
  const [authed, setAuthed] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [tab, setTab] = useState<"overview" | "generate" | "orders" | "verify" | "security">("overview");
  const [orders, setOrders] = useState<ShowcaseOrderRow[]>([]);
  const [unlocks, setUnlocks] = useState<StudioUnlockRow[]>([]);
  const [userList, setUserList] = useState<Array<{ email: string; name: string }>>([]);
  const [bypassOn, setBypassOn] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Live OpenAI Studio Photo Generator (owner-only, inside /admin)
  const [genSecret, setGenSecret] = useState("");
  const [genMode, setGenMode] = useState<"clean-bg" | "photo">("clean-bg");
  const [genProduct, setGenProduct] = useState("South Indian filter coffee");
  const [genBrand, setGenBrand] = useState("COORG ESTATE");
  const [genSubtitle, setGenSubtitle] = useState("Degree Filter Coffee");
  const [genNotes, setGenNotes] = useState("Jaggery · Hazelnut · Spice");
  const [genWeight, setGenWeight] = useState("250 g");
  const [genShape, setGenShape] = useState("stand-up coffee pouch with matte teal finish and gold foil accents");
  const [genStyle, setGenStyle] = useState<"modern-cream" | "kraft-topo" | "navy-copper" | "emerald-crest" | "bold-pop">("emerald-crest");
  const [genScene, setGenScene] = useState<"cafe" | "marble" | "kitchen" | "wood" | "white">("cafe");
  const [genBusy, setGenBusy] = useState(false);
  const [genImage, setGenImage] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);

  // Change PIN form
  const [currPin, setCurrPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPins, setShowPins] = useState(false);
  const [pinFeedback, setPinFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Server UTR verify form
  const [adminSecret, setAdminSecret] = useState("");
  const [vOrderRef, setVOrderRef] = useState("");
  const [vUtr, setVUtr] = useState("");
  const [vTier, setVTier] = useState<"front99" | "full499" | "combo799" | "agency">("full499");
  const [vCustomer, setVCustomer] = useState("");
  const [vResult, setVResult] = useState<string | null>(null);
  const [vBusy, setVBusy] = useState(false);

  // Cloud vault / server readiness status
  const [vaultStatus, setVaultStatus] = useState<{
    serverAdminSecretReady: boolean;
    serverAdminAuthenticated: boolean;
    supabaseVaultReady: boolean;
    resendEmailReady: boolean;
    razorpayReady: boolean;
  } | null>(null);
  const [srvSecret, setSrvSecret] = useState("");
  const [srvMsg, setSrvMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [srvBusy, setSrvBusy] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3500);
  };

  const refreshData = () => {
    try {
      const oRaw = window.localStorage.getItem(SHOWCASE_ORDERS_KEY);
      setOrders(oRaw ? (JSON.parse(oRaw) as ShowcaseOrderRow[]) : []);
    } catch {
      setOrders([]);
    }
    try {
      const uRaw = window.localStorage.getItem(STUDIO_ORDERS_KEY);
      setUnlocks(uRaw ? (JSON.parse(uRaw) as StudioUnlockRow[]) : []);
    } catch {
      setUnlocks([]);
    }
    try {
      const usersRaw = window.localStorage.getItem(USERS_KEY);
      const map = usersRaw ? (JSON.parse(usersRaw) as Record<string, { name: string }>) : {};
      setUserList(Object.entries(map).map(([email, v]) => ({ email, name: v.name })));
    } catch {
      setUserList([]);
    }
    try {
      setBypassOn(window.localStorage.getItem(ADMIN_BYPASS_KEY) === "1");
    } catch {
      setBypassOn(false);
    }
    try {
      const savedSec = window.sessionStorage.getItem("wfs.admin.secret.tmp");
      if (savedSec) {
        setGenSecret(savedSec);
        setAdminSecret(savedSec);
      }
    } catch {
      // ignore
    }
    void fetch("/api/vault/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setVaultStatus(d);
      })
      .catch(() => null);
  };

  const exportVaultBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: "wingsforshare-pack-studio",
      showcaseOrders: orders,
      studioUnlocks: unlocks,
      registeredUsersRaw: (() => {
        try {
          return JSON.parse(window.localStorage.getItem(USERS_KEY) || "{}");
        } catch {
          return {};
        }
      })(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wfs-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Vault backup (.JSON) downloaded.");
  };

  const importVaultBackup = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}")) as {
          showcaseOrders?: ShowcaseOrderRow[];
          studioUnlocks?: StudioUnlockRow[];
          registeredUsersRaw?: Record<string, unknown>;
        };
        if (Array.isArray(parsed.showcaseOrders)) {
          window.localStorage.setItem(SHOWCASE_ORDERS_KEY, JSON.stringify(parsed.showcaseOrders));
        }
        if (Array.isArray(parsed.studioUnlocks)) {
          window.localStorage.setItem(STUDIO_ORDERS_KEY, JSON.stringify(parsed.studioUnlocks));
        }
        if (parsed.registeredUsersRaw && typeof parsed.registeredUsersRaw === "object") {
          window.localStorage.setItem(USERS_KEY, JSON.stringify(parsed.registeredUsersRaw));
        }
        refreshData();
        notify("Vault backup restored cleanly.");
      } catch {
        notify("Invalid backup JSON file.");
      }
    };
    reader.readAsText(file);
  };

  const handleServerAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSrvBusy(true);
    setSrvMsg(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: srvSecret.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setSrvMsg({ ok: false, text: data.error || "Failed to authenticate." });
      } else {
        setSrvMsg({ ok: true, text: "Signed in with secure HttpOnly cookie (12h)." });
        setSrvSecret("");
        refreshData();
      }
    } catch {
      setSrvMsg({ ok: false, text: "Could not reach /api/admin/auth." });
    } finally {
      setSrvBusy(false);
    }
  };

  const handleServerAdminLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" }).catch(() => null);
    setSrvMsg({ ok: true, text: "Server admin session cleared." });
    refreshData();
  };

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      const isOk = window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "1";
      setAuthed(isOk);
      if (isOk) refreshData();
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (hashPin(pinInput.trim()) === getExpectedPinHash()) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
      setAuthed(true);
      setPinInput("");
      refreshData();
    } else {
      setLoginError("Incorrect password / PIN.");
    }
  };

  const handleLogout = () => {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.localStorage.removeItem(ADMIN_BYPASS_KEY);
    setBypassOn(false);
    setAuthed(false);
  };

  const toggleBypass = () => {
    const next = !bypassOn;
    if (next) {
      window.localStorage.setItem(ADMIN_BYPASS_KEY, "1");
      notify("Test Bypass ON — payment skipped on / & /studio in this browser.");
    } else {
      window.localStorage.removeItem(ADMIN_BYPASS_KEY);
      notify("Test Bypass OFF — normal payment gates restored.");
    }
    setBypassOn(next);
  };

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinFeedback(null);
    const nextVal = newPin.trim();
    const confirmVal = confirmPin.trim();
    if (currPin.trim() && hashPin(currPin.trim()) !== getExpectedPinHash()) {
      setPinFeedback({ ok: false, text: "Current PIN did not match. Leave it blank (you are already unlocked) or enter your current PIN." });
      return;
    }
    if (nextVal.length < 4) {
      setPinFeedback({ ok: false, text: "New PIN / password must be at least 4 characters." });
      return;
    }
    if (nextVal !== confirmVal) {
      setPinFeedback({ ok: false, text: "New PIN and confirmation do not match." });
      return;
    }
    try {
      window.localStorage.setItem(ADMIN_PIN_KEY, hashPin(nextVal));
      setCurrPin("");
      setNewPin("");
      setConfirmPin("");
      setPinFeedback({ ok: true, text: `Admin PIN updated successfully! Use your new PIN (${nextVal.length} chars) next time you unlock /admin.` });
      notify("Admin PIN / password updated!");
    } catch {
      setPinFeedback({ ok: false, text: "Browser blocked saving to localStorage." });
    }
  };

  const launchDemoUser = () => {
    signInAsDemo();
    window.localStorage.setItem(ADMIN_BYPASS_KEY, "1");
    setBypassOn(true);
    refreshData();
    notify(`Signed in as ${DEMO_ACCOUNT.email} with Test Bypass ON — opening /.`);
    window.location.href = "/";
  };

  const createTestBundleUnlock = () => {
    const ts = Date.now();
    const rec: StudioUnlockRow = {
      id: `test-${ts}`,
      tier: "bundle",
      orderRef: `TEST-${String(ts).slice(-5)}`,
      utr: "TEST-ADMIN",
      amountInr: 499,
      packLabel: "ADMIN TEST · Full Bundle",
      unlockedAt: ts,
    };
    const next = [rec, ...unlocks].slice(0, 50);
    window.localStorage.setItem(STUDIO_ORDERS_KEY, JSON.stringify(next));
    refreshData();
    notify("Test Full Bundle unlocked in /studio for this browser!");
  };

  const clearTestData = () => {
    window.localStorage.removeItem(SHOWCASE_ORDERS_KEY);
    window.localStorage.removeItem(STUDIO_ORDERS_KEY);
    window.localStorage.removeItem(USERS_KEY);
    window.localStorage.removeItem("wfs.session");
    window.localStorage.removeItem(ADMIN_BYPASS_KEY);
    setBypassOn(false);
    refreshData();
    notify("All local test orders, accounts & bypass cleared.");
  };

  const handleLiveGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError(null);
    setGenImage(null);
    setGenBusy(true);
    try {
      if (genSecret.trim()) {
        window.sessionStorage.setItem("wfs.admin.secret.tmp", genSecret.trim());
        setAdminSecret(genSecret.trim());
      }
      const res = await fetch("/api/ai-mockup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminSecret: genSecret.trim(),
          mode: genMode,
          productType: genProduct.trim(),
          brandName: genBrand.trim(),
          subtitle: genSubtitle.trim(),
          notes: genNotes.trim(),
          weight: genWeight.trim(),
          packShape: genShape.trim(),
          styleId: genStyle,
          sceneId: genScene,
          size: "1024x1024",
          quality: "high",
        }),
      });
      const data = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !data.imageUrl) {
        setGenError(data.error || `Request failed (${res.status}). Check your ADMIN_SECRET & OpenAI API key.`);
      } else {
        setGenImage(data.imageUrl);
        notify("Live commercial studio photo generated!");
      }
    } catch {
      setGenError("Could not reach /api/ai-mockup.");
    } finally {
      setGenBusy(false);
    }
  };

  const handleServerVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setVResult(null);
    setVBusy(true);
    try {
      const res = await fetch("/api/orders/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminSecret: adminSecret.trim(),
          orderRef: vOrderRef.trim() || undefined,
          utr: vUtr.trim(),
          tier: vTier,
          customerName: vCustomer.trim() || "Customer",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; receiptText?: string; error?: string };
      if (!res.ok || !data.ok) {
        setVResult(`ERROR: ${data.error || "Verification failed."}`);
      } else {
        setVResult(data.receiptText || "Verified.");
        notify("Order verified & signed token generated!");
      }
    } catch {
      setVResult("ERROR: Could not reach /api/orders/verify.");
    } finally {
      setVBusy(false);
    }
  };

  const totalRevenue = orders.reduce((acc, o) => acc + (Number(o.amountPaid) || 0), 0);

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141210] px-4 text-[#f4efe7]">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm space-y-4 rounded-3xl border border-white/15 bg-[#1c1917] p-7 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <BrandLogo className="h-7 w-auto" />
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#ff8f66]">
              <Lock className="h-3 w-3" /> Private
            </span>
          </div>
          <div>
            <h1 className="font-aero text-3xl uppercase">Admin Access</h1>
            <p className="mt-1 text-xs text-white/60">
              Private dashboard — not linked publicly. Enter your admin password/PIN to continue.
            </p>
          </div>
          <input
            type="password"
            required
            autoFocus
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter admin PIN / password"
            className="h-11 w-full rounded-xl border border-white/15 bg-black/40 px-4 text-sm text-white outline-none focus:border-[#e85a2a]"
          />
          {loginError && (
            <p className="rounded-lg bg-red-500/20 px-3 py-2 text-xs text-red-200">{loginError}</p>
          )}
          <button
            type="submit"
            className="h-11 w-full rounded-full bg-[#e85a2a] text-xs font-bold uppercase tracking-wider text-[#141210] hover:bg-white"
          >
            Unlock Admin Panel
          </button>
          <p className="text-center text-[11px] text-white/45">
            Default first-time PIN: <span className="font-mono text-white/75">12345</span> (change inside Security tab)
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#141210] text-[#f4efe7]">
      <header className="border-b border-white/10 bg-[#1a1816]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-7 w-auto" />
            <span className="rounded-full bg-[#e85a2a]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ff8f66]">
              Private Admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/studio"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-white/20 px-3 text-xs font-semibold text-white/85 hover:border-[#e85a2a] sm:inline-flex"
            >
              <Box className="h-3.5 w-3.5" /> Open /studio
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 px-3.5 text-xs font-semibold text-white/80 hover:border-red-400 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" /> Lock
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-2">
          {(
            [
              ["overview", "Overview & Test"],
              ["generate", "Live Studio Photo (API)"],
              ["orders", `Orders & Users (${orders.length})`],
              ["verify", "Verify UTR (API)"],
              ["security", "Change PIN / Security"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                refreshData();
              }}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                tab === id
                  ? "bg-[#e85a2a] text-[#141210]"
                  : "border border-white/15 bg-white/[0.03] text-white/80 hover:border-white/40"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW & PRIVATE TESTING */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Orders (this browser)", value: String(orders.length) },
                { label: "Studio Unlocks", value: String(unlocks.length) },
                { label: "Registered Users", value: String(userList.length) },
                { label: "Recorded Value", value: formatInr(totalRevenue) },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-white/10 bg-[#1c1917] p-5">
                  <p className="text-[11px] uppercase tracking-wider text-white/55">{stat.label}</p>
                  <p className="mt-2 font-aero text-4xl text-white">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-3xl border border-[#e85a2a]/35 bg-[#1c1917] p-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff8f66]">
                Private Testing Controls (Hidden From Public)
              </p>
              <h2 className="mt-1 text-xl font-bold text-white">Test Your Full Flow in 1 Click</h2>
              <p className="mt-1 text-xs text-white/65">
                Use these buttons exclusively for your own QA testing. Public customers never see them.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setTab("generate")}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#e85a2a] px-5 text-xs font-bold text-[#141210] hover:bg-white"
                >
                  <ArrowRight className="h-4 w-4" /> Test Live OpenAI Photo Generator
                </button>
                <button
                  type="button"
                  onClick={toggleBypass}
                  className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-bold transition-colors ${
                    bypassOn
                      ? "border border-emerald-400 bg-emerald-500 text-[#141210]"
                      : "border border-white/25 bg-white/10 text-white hover:border-[#e85a2a]"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {bypassOn ? "Payment Bypass: ON (Testing)" : "Enable Payment Bypass (Admin Test)"}
                </button>
                <button
                  type="button"
                  onClick={launchDemoUser}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-xs font-bold text-white hover:border-[#e85a2a]"
                >
                  <UserCheck className="h-4 w-4" /> Sign In as Test Account &amp; Bypass Payment
                </button>
                <button
                  type="button"
                  onClick={createTestBundleUnlock}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-emerald-500/50 bg-emerald-500/15 px-5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <Check className="h-4 w-4" /> Unlock Test ₹499 Bundle in /studio
                </button>
                <button
                  type="button"
                  onClick={clearTestData}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-red-500/40 px-4 text-xs font-semibold text-red-300 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Reset Local Test Data
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#1c1917] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                    Cloud Vault &amp; Server Readiness
                  </p>
                  <h2 className="mt-1 text-base font-bold text-white">
                    Live Backend Status &amp; Data Backup
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportVaultBackup}
                    className="h-9 rounded-full border border-white/20 bg-white/5 px-4 text-xs font-semibold text-white hover:border-emerald-400"
                  >
                    Download Backup (.JSON)
                  </button>
                  <label className="inline-flex h-9 cursor-pointer items-center rounded-full border border-white/20 bg-white/5 px-4 text-xs font-semibold text-white hover:border-[#e85a2a]">
                    Restore (.JSON)
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        importVaultBackup(e.target.files?.[0] ?? null);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Server Admin Auth",
                    on: Boolean(vaultStatus?.serverAdminAuthenticated),
                    hint: vaultStatus?.serverAdminSecretReady
                      ? vaultStatus.serverAdminAuthenticated
                        ? "HttpOnly cookie active"
                        : "Sign in under Security tab"
                      : "Set ADMIN_SECRET in Vercel",
                  },
                  {
                    label: "Supabase Cloud Vault",
                    on: Boolean(vaultStatus?.supabaseVaultReady),
                    hint: vaultStatus?.supabaseVaultReady ? "Connected" : "See PHASE2_SETUP.md",
                  },
                  {
                    label: "Invoice Email (Resend)",
                    on: Boolean(vaultStatus?.resendEmailReady),
                    hint: vaultStatus?.resendEmailReady ? "Connected" : "Set RESEND_API_KEY",
                  },
                  {
                    label: "Razorpay Webhook",
                    on: Boolean(vaultStatus?.razorpayReady),
                    hint: vaultStatus?.razorpayReady ? "Connected" : "Optional (UPI active)",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-3 text-xs"
                  >
                    <p className="font-semibold text-white">{item.label}</p>
                    <p
                      className={`mt-1 text-[11px] font-medium ${
                        item.on ? "text-emerald-300" : "text-amber-300/90"
                      }`}
                    >
                      {item.on ? "● READY" : "○ Pending Env"} — {item.hint}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Storefront", href: "/" },
                { label: "3D & Dieline Studio", href: "/studio" },
                { label: "Pricing & Glossary", href: "/pricing" },
                { label: "Services Page", href: "/services/3d-packaging-design" },
              ].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#1c1917] px-4 py-3 text-xs font-semibold text-white hover:border-[#e85a2a]"
                >
                  <span>{l.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#ff8f66]" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* LIVE STUDIO PHOTO GENERATOR (OWNER API TEST) */}
        {tab === "generate" && (
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <form
              onSubmit={handleLiveGenerate}
              className="space-y-3 rounded-3xl border border-white/10 bg-[#1c1917] p-6"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff8f66]">
                Direct Live OpenAI Image API Test
              </p>
              <h2 className="text-xl font-bold text-white">Generate Real Studio Photo</h2>
              <p className="text-xs text-white/60">
                Uses your configured Vercel <code className="font-mono">OPENAI_API_KEY</code> (gpt-image-2.6-sunburst).
                Requires your <code className="font-mono">ADMIN_SECRET</code> so public users can never spend your credits.
              </p>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-white/60">
                  <span>Vercel ADMIN_SECRET (not 12345)</span>
                  <button
                    type="button"
                    onClick={() => setShowPins((s) => !s)}
                    className="underline hover:text-white"
                  >
                    {showPins ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  type={showPins ? "text" : "password"}
                  name="wfs-vercel-admin-secret"
                  autoComplete="new-password"
                  required
                  value={genSecret}
                  onChange={(e) => setGenSecret(e.target.value)}
                  placeholder="Paste exact ADMIN_SECRET from Vercel → Environment Variables"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#e85a2a]"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5 rounded-full border border-white/15 bg-black/40 p-1 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setGenMode("clean-bg")}
                  className={`rounded-full py-1.5 transition-colors ${
                    genMode === "clean-bg"
                      ? "bg-[#e85a2a] text-[#141210]"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  Clean Text-Free BG (Recommended)
                </button>
                <button
                  type="button"
                  onClick={() => setGenMode("photo")}
                  className={`rounded-full py-1.5 transition-colors ${
                    genMode === "photo"
                      ? "bg-[#e85a2a] text-[#141210]"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  Full Mockup Photo
                </button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={genBrand}
                  onChange={(e) => setGenBrand(e.target.value)}
                  placeholder="Brand Name"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
                />
                <input
                  type="text"
                  required
                  value={genWeight}
                  onChange={(e) => setGenWeight(e.target.value)}
                  placeholder="Weight (e.g. 250 g)"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
                />
              </div>
              <input
                type="text"
                required
                value={genProduct}
                onChange={(e) => setGenProduct(e.target.value)}
                placeholder="Product (e.g. Masala Chai, Mango Jelly, Serum)"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
              />
              <input
                type="text"
                value={genSubtitle}
                onChange={(e) => setGenSubtitle(e.target.value)}
                placeholder="Subtitle / Variant"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
              />
              <input
                type="text"
                value={genNotes}
                onChange={(e) => setGenNotes(e.target.value)}
                placeholder="Tasting notes / key claim"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
              />
              <input
                type="text"
                value={genShape}
                onChange={(e) => setGenShape(e.target.value)}
                placeholder="Pack shape & material"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
              />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <select
                  value={genStyle}
                  onChange={(e) => setGenStyle(e.target.value as typeof genStyle)}
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#e85a2a]"
                >
                  <option value="emerald-crest">Emerald Arch Crest</option>
                  <option value="modern-cream">Sunlit Cream Pop</option>
                  <option value="kraft-topo">Earth Kraft Minimal</option>
                  <option value="navy-copper">Navy &amp; Copper Foil</option>
                  <option value="bold-pop">Bold Retail Pop</option>
                </select>
                <select
                  value={genScene}
                  onChange={(e) => setGenScene(e.target.value as typeof genScene)}
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#e85a2a]"
                >
                  <option value="cafe">Warm Café Counter</option>
                  <option value="marble">Sunlit Marble</option>
                  <option value="kitchen">Modern Kitchen</option>
                  <option value="wood">Dark Wood Studio</option>
                  <option value="white">Clean Amazon White</option>
                </select>
              </div>
              {genError && (
                <p className="rounded-xl bg-red-500/20 px-3 py-2 text-xs text-red-200">{genError}</p>
              )}
              <button
                type="submit"
                disabled={genBusy}
                className="h-11 w-full rounded-full bg-[#e85a2a] text-xs font-bold uppercase tracking-wider text-[#141210] hover:bg-white disabled:opacity-50"
              >
                {genBusy ? "Generating via OpenAI (~15–25s)…" : "Generate Live Commercial Photo"}
              </button>
            </form>

            <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#1c1917] p-6">
              {genImage ? (
                <div className="w-full space-y-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={genImage}
                    alt={genBrand}
                    className="aspect-square w-full rounded-2xl border border-white/15 object-cover"
                  />
                  <div className="flex gap-2">
                    <a
                      href={genImage}
                      download={`${genBrand.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "studio"}-photo.png`}
                      className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      Download Clean PNG
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        let handoffImg = genImage;
                        // Shrink large PNGs to JPEG q=0.9 so sessionStorage never silently drops the handoff
                        if (genImage.length > 900_000) {
                          handoffImg = await new Promise<string>((resolve) => {
                            const img = new window.Image();
                            img.onload = () => {
                              const max = 1024;
                              const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
                              const c = document.createElement("canvas");
                              c.width = Math.round(img.naturalWidth * scale);
                              c.height = Math.round(img.naturalHeight * scale);
                              const cx = c.getContext("2d");
                              if (!cx) return resolve(genImage);
                              cx.drawImage(img, 0, 0, c.width, c.height);
                              resolve(c.toDataURL("image/jpeg", 0.9));
                            };
                            img.onerror = () => resolve(genImage);
                            img.src = genImage;
                          });
                        }
                        try {
                          window.sessionStorage.setItem(
                            "wfs.studio.handoff",
                            JSON.stringify({
                              brandName: genBrand,
                              subtitle: genSubtitle,
                              weightText: genWeight,
                              accentHex: "#0f2e28",
                              layeredDoc:
                                genMode === "photo"
                                  ? createFullBleedArtDoc({
                                      imageUrl: handoffImg,
                                      brandName: genBrand,
                                      weightText: genWeight,
                                      accentHex: "#0f2e28",
                                    })
                                  : createStarterLayeredDoc({
                                      brandName: genBrand,
                                      subtitle: genSubtitle,
                                      weightText: genWeight,
                                      bgImageUrl: handoffImg,
                                    }),
                            }),
                          );
                          window.location.href = "/studio";
                        } catch {
                          notify("Image too large for browser handoff — click Download Clean PNG and upload it inside /studio.");
                        }
                      }}
                      className="inline-flex h-10 items-center justify-center rounded-full border border-white/20 px-4 text-xs font-semibold text-white hover:border-[#e85a2a]"
                    >
                      {genMode === "photo" ? "Wrap Photo in /studio" : "Open in /studio"}
                    </button>
                  </div>
                  {genMode === "photo" && (
                    <p className="text-[11px] leading-relaxed text-amber-200/85">
                      Tip: Full Mockup Photos are ready to download &amp; share as-is. For wrapping onto a 3D pouch without a pouch-inside-a-pouch look, switch to{" "}
                      <strong>Clean Text-Free BG</strong>.
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center text-xs text-white/50">
                  <p className="text-sm font-semibold text-white/80">Your Live Output Appears Here</p>
                  <p className="mt-1">Enter your ADMIN_SECRET on the left and click Generate.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORDERS & USERS */}
        {tab === "orders" && (
          <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-[#1c1917] p-5">
              <h2 className="text-base font-bold text-white">Storefront Orders ({orders.length})</h2>
              {orders.length === 0 ? (
                <p className="mt-3 text-xs text-white/50">No orders recorded in this browser yet.</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-[10px] uppercase text-white/50">
                        <th className="py-2 pr-3">Ref</th>
                        <th className="py-2 pr-3">Brand / Copy</th>
                        <th className="py-2 pr-3">Tier</th>
                        <th className="py-2 pr-3">Paid</th>
                        <th className="py-2 pr-3">UTR</th>
                        <th className="py-2">Customer</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2 pr-3 font-mono text-[#ff8f66]">{o.orderRef}</td>
                          <td className="py-2 pr-3">
                            <strong>{o.brand}</strong>
                            {o.labelLang ? ` (${o.labelLang})` : ""}
                            {o.extraRows?.length ? ` · +${o.extraRows.length} rows` : ""}
                          </td>
                          <td className="py-2 pr-3">{o.tier}</td>
                          <td className="py-2 pr-3 font-semibold text-emerald-300">
                            {formatInr(o.amountPaid)}
                          </td>
                          <td className="py-2 pr-3 font-mono">{o.utr}</td>
                          <td className="py-2 text-white/70">
                            {o.customerName} ({o.customerEmail || "—"})
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#1c1917] p-5">
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-white">
                <Users className="h-4 w-4 text-[#ff8f66]" /> Registered Users ({userList.length})
              </h2>
              {userList.length === 0 ? (
                <p className="mt-3 text-xs text-white/50">No user accounts on this browser yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {userList.map((u) => (
                    <li
                      key={u.email}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2"
                    >
                      <span className="font-semibold text-white">{u.name}</span>
                      <span className="font-mono text-white/65">{u.email}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* SERVER UTR VERIFY */}
        {tab === "verify" && (
          <form
            onSubmit={handleServerVerify}
            className="max-w-xl space-y-3 rounded-3xl border border-white/10 bg-[#1c1917] p-6"
          >
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-400" /> Verify Payment &amp; Mint Signed Tokens
            </h2>
            <p className="text-xs text-white/60">
              After confirming a UPI/bank transfer in your ICICI app, submit the UTR here to generate
              a tamper-proof server unlock token &amp; custom studio render token via{" "}
              <code className="font-mono">/api/orders/verify</code>.
            </p>
            <input
              type="password"
              required
              value={adminSecret}
              onChange={(e) => setAdminSecret(e.target.value)}
              placeholder="Server ADMIN_SECRET (from Vercel env)"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
            />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={vOrderRef}
                onChange={(e) => setVOrderRef(e.target.value)}
                placeholder="Order Ref (e.g. WFS-123456)"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
              />
              <input
                type="text"
                required
                value={vUtr}
                onChange={(e) => setVUtr(e.target.value)}
                placeholder="Bank UTR Reference"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
              />
              <input
                type="text"
                value={vCustomer}
                onChange={(e) => setVCustomer(e.target.value)}
                placeholder="Customer Name"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
              />
              <select
                value={vTier}
                onChange={(e) => setVTier(e.target.value as typeof vTier)}
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#e85a2a]"
              >
                <option value="front99">₹99 Front Design</option>
                <option value="full499">₹499 Full Launch + Video</option>
                <option value="combo799">₹799 Brand Combo</option>
                <option value="agency">₹2,499/mo Agency</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={vBusy}
              className="h-10 rounded-full bg-emerald-600 px-6 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {vBusy ? "Verifying…" : "Verify & Mint Tokens"}
            </button>
            {vResult && (
              <pre className="whitespace-pre-wrap break-all rounded-2xl border border-white/10 bg-black/50 p-4 font-mono text-[11px] text-emerald-200">
                {vResult}
              </pre>
            )}
          </form>
        )}

        {/* SECURITY / CHANGE PIN */}
        {tab === "security" && (
          <>
          <form
            onSubmit={handleChangePin}
            className="max-w-md space-y-3 rounded-3xl border border-white/10 bg-[#1c1917] p-6"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-white">
                <KeyRound className="h-5 w-5 text-[#ff8f66]" /> Change Admin PIN / Password
              </h2>
              <button
                type="button"
                onClick={() => setShowPins((s) => !s)}
                className="rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold text-white/75 hover:border-white/40"
              >
                {showPins ? "Hide" : "Show"}
              </button>
            </div>
            <p className="text-xs text-white/60">
              Updates the PIN used to unlock <code className="font-mono">/admin</code> in this browser
              (default starts at <strong className="text-white">12345</strong>).
            </p>
            <input
              type={showPins ? "text" : "password"}
              value={currPin}
              onChange={(e) => setCurrPin(e.target.value)}
              placeholder="Current PIN (optional since unlocked)"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
            />
            <input
              type={showPins ? "text" : "password"}
              required
              minLength={4}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="New PIN / Password (min 4 chars)"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
            />
            <input
              type={showPins ? "text" : "password"}
              required
              minLength={4}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              placeholder="Confirm new PIN / Password"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
            />
            {pinFeedback && (
              <p
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  pinFeedback.ok
                    ? "bg-emerald-500/20 text-emerald-200"
                    : "bg-red-500/20 text-red-200"
                }`}
              >
                {pinFeedback.text}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="h-10 rounded-full bg-[#e85a2a] px-6 text-xs font-bold text-[#141210] hover:bg-white"
              >
                Update Admin PIN
              </button>
              <button
                type="button"
                onClick={() => {
                  window.localStorage.removeItem(ADMIN_PIN_KEY);
                  setCurrPin("");
                  setNewPin("");
                  setConfirmPin("");
                  setPinFeedback({ ok: true, text: "PIN reset back to default: 12345" });
                }}
                className="h-10 rounded-full border border-white/20 px-4 text-xs font-semibold text-white/80 hover:border-white/50"
              >
                Reset to 12345
              </button>
            </div>
          </form>

          <form
            onSubmit={handleServerAdminLogin}
            className="mt-5 max-w-md space-y-3 rounded-3xl border border-emerald-500/25 bg-[#1c1917] p-6"
          >
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-300" /> Server Admin Session
            </h2>
            <p className="text-xs text-white/60">
              Sign in with Vercel&apos;s <code className="font-mono">ADMIN_SECRET</code> to issue a
              signed <strong>HttpOnly cookie</strong> for <code className="font-mono">/api/vault/*</code>{" "}
              and <code className="font-mono">/api/email/invoice</code>.
            </p>
            <input
              type="password"
              autoComplete="new-password"
              value={srvSecret}
              onChange={(e) => setSrvSecret(e.target.value)}
              placeholder="Enter server ADMIN_SECRET (not 12345)"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
            />
            {srvMsg && (
              <p
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  srvMsg.ok ? "bg-emerald-500/20 text-emerald-200" : "bg-red-500/20 text-red-200"
                }`}
              >
                {srvMsg.text}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={srvBusy || !srvSecret.trim()}
                className="h-10 rounded-full bg-emerald-500 px-6 text-xs font-bold text-[#141210] hover:bg-emerald-400 disabled:opacity-50"
              >
                {srvBusy ? "Verifying…" : "Start Server Session"}
              </button>
              {vaultStatus?.serverAdminAuthenticated && (
                <button
                  type="button"
                  onClick={handleServerAdminLogout}
                  className="h-10 rounded-full border border-white/20 px-4 text-xs font-semibold text-white/80 hover:border-red-400"
                >
                  Clear Cookie
                </button>
              )}
            </div>
          </form>
          </>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#141210] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
