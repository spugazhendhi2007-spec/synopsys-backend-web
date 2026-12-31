import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  RefreshCw,
  FileSpreadsheet,
  LogOut,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  Trash2,
  BedDouble,
  Settings,
  Loader2,
  Info,
  AlertCircle,
  ArrowLeft,
  Users,
  Mail,
  Copy,
  Check,
} from 'lucide-react';
import { WORKSHOP, formatINR } from '../data/workshop';
import { isSupabaseConfigured } from '../lib/supabase';
import { formatDateTimeIST, toDatetimeLocalValue } from '../lib/accommodation';
import { buildOfficialEmailDraft, copyRichEmail } from '../lib/emailDraft';
import {
  getAdminSession,
  signInAdmin,
  signOutAdmin,
  enterLocalPreviewMode,
  fetchAdminDashboard,
  updateRegistrationStatus,
  updateAccommodationRecord,
  updateEventSettings,
} from '../lib/workshopApi';
import { InspectDrawer } from '../components/admin/InspectDrawer';
import { DeleteConfirmDialog } from '../components/admin/DeleteConfirmDialog';
import { ExportExcelModal } from '../components/admin/ExportExcelModal';
import { BrandMark } from '../components/BrandMark';
import { attachLiquidGlass } from '../lib/liquidGlass';

const TABS = [
  { id: 'all', label: 'All', icon: Users },
  { id: 'pending', label: 'Pending', icon: Clock },
  { id: 'verified', label: 'Verified', icon: CheckCircle2 },
  { id: 'rejected', label: 'Rejected', icon: XCircle },
  { id: 'accommodation', label: 'Stay', icon: BedDouble },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ACCOM_BADGE = {
  requested: 'bg-[#F2ECF8] text-[#5A2982] border-[#D7C1F0]',
  contacted: 'bg-[#FEF6E7] text-[#9A5B00] border-[#F2D399]',
  confirmed: 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]',
  cancelled: 'bg-[#F4F3F7] text-[#686178] border-[#DCD9E3]',
};

export function AdminPage() {
  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [registrations, setRegistrations] = useState([]);
  const [settings, setSettings] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');

  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [inspectRecord, setInspectRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [copiedEmailRowId, setCopiedEmailRowId] = useState('');

  // Editable settings state
  const [draftSettings, setDraftSettings] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    setDataError('');
    try {
      const data = await fetchAdminDashboard();
      setRegistrations(data.registrations);
      setSettings(data.settings);
      setLogs(data.logs);
      setDraftSettings({
        isOpen: data.settings.isOpen,
        closedReason: data.settings.closedReason || '',
        closesAt: toDatetimeLocalValue(data.settings.closesAt),
        seatCapacity: data.settings.seatCapacity,
        accommodationEnabled: data.settings.accommodationEnabled,
      });
    } catch (err) {
      setDataError(err?.message || 'Unable to load registration records.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    // Hard-block search engine indexing on hidden admin route
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);

    let alive = true;
    getAdminSession()
      .then((s) => {
        if (alive) setSession(s);
      })
      .finally(() => {
        if (alive) setAuthChecking(false);
      });
    return () => {
      alive = false;
      meta.remove();
    };
  }, []);

  useEffect(() => {
    if (session) loadDashboard();
  }, [session, loadDashboard]);

  // Attach pure Apple-style Liquid Glass refraction to admin chrome after sign-in
  useEffect(() => {
    if (!session) return undefined;
    const lg = attachLiquidGlass();
    const t = setTimeout(() => lg.refresh(), 120);
    return () => {
      clearTimeout(t);
      lg.destroy();
    };
  }, [Boolean(session)]);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setLoginError('');
    setSigningIn(true);
    try {
      const user = await signInAdmin(loginEmail, loginPassword);
      setSession(user);
    } catch (err) {
      setLoginError(err?.message || 'Invalid credentials.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setSession(null);
    setRegistrations([]);
    setInspectRecord(null);
    setDeleteTarget(null);
  };

  const handleStatusChange = async (record, nextStatus, reason = '') => {
    try {
      const updated = await updateRegistrationStatus(record, nextStatus, {
        reason,
        actorEmail: session.email,
      });
      setRegistrations((prev) => prev.map((r) => (r.id === record.id ? updated : r)));
      if (inspectRecord?.id === record.id) setInspectRecord(updated);
      const label = nextStatus === 'verified' ? 'Verified' : nextStatus === 'rejected' ? 'Rejected' : 'Pending';
      showToast(`${record.regId} moved to ${label}`);
      // Refresh activity log lightly
      const fresh = await fetchAdminDashboard();
      setLogs(fresh.logs);
    } catch (err) {
      showToast(`Failed: ${err?.message || 'Could not update status'}`);
    }
  };

  const handleAccommodationSave = async (record, updates) => {
    try {
      const updated = await updateAccommodationRecord(record, updates, session.email);
      setRegistrations((prev) => prev.map((r) => (r.id === record.id ? updated : r)));
      if (inspectRecord?.id === record.id) setInspectRecord(updated);
      showToast(`Updated stay status for ${record.regId}`);
      const fresh = await fetchAdminDashboard();
      setLogs(fresh.logs);
    } catch (err) {
      showToast(`Failed: ${err?.message || 'Could not update stay'}`);
    }
  };

  const handleQuickSendEmail = useCallback(
    async (record) => {
      if (record.status !== 'verified') return;
      const draft = buildOfficialEmailDraft(record);
      const win = window.open(draft.gmailComposeUrl, '_blank', 'noopener,noreferrer');
      const mode = await copyRichEmail(draft);
      if (mode === 'rich') {
        showToast(`Formatted email copied for ${record.regId} — press Ctrl+V in Gmail`);
      } else if (mode === 'plain') {
        showToast(`Email text copied for ${record.regId} — paste into Gmail`);
      } else {
        showToast(
          win
            ? 'Gmail opened — click Inspect → Preview email to copy formatted text'
            : 'Allow popups for Gmail, or use Copy Email button'
        );
      }
    },
    [showToast]
  );

  const handleCopyEmail = useCallback(
    async (record) => {
      if (record.status !== 'verified') return;
      const draft = buildOfficialEmailDraft(record);
      const mode = await copyRichEmail(draft);
      if (mode === 'rich' || mode === 'plain') {
        setCopiedEmailRowId(record.id);
        window.setTimeout(() => {
          setCopiedEmailRowId((prev) => (prev === record.id ? '' : prev));
        }, 2000);
        showToast(`Confirmation email copied for ${record.fullName}`);
      } else {
        showToast('Clipboard blocked — open Inspect → Preview email to copy manually');
      }
    },
    [showToast]
  );

  const handleDeleted = async (deletedRecord) => {
    setDeleteTarget(null);
    if (inspectRecord?.id === deletedRecord.id) setInspectRecord(null);
    setRegistrations((prev) => prev.filter((r) => r.id !== deletedRecord.id));
    showToast(`Permanently deleted ${deletedRecord.regId}`);
    try {
      const fresh = await fetchAdminDashboard();
      setLogs(fresh.logs);
    } catch {
      // ignore log refresh failure
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!draftSettings) return;
    const occupied = registrations.filter((r) => r.status === 'pending' || r.status === 'verified').length;
    if (Number(draftSettings.seatCapacity) < occupied) {
      showToast(`Capacity cannot be lower than ${occupied} active registrations.`);
      return;
    }
    setSavingSettings(true);
    try {
      const saved = await updateEventSettings(
        {
          isOpen: draftSettings.isOpen,
          closedReason: draftSettings.closedReason.trim(),
          closesAt: new Date(draftSettings.closesAt).toISOString(),
          seatCapacity: Number(draftSettings.seatCapacity),
          accommodationEnabled: draftSettings.accommodationEnabled,
        },
        session.email
      );
      setSettings(saved);
      showToast('Event settings saved');
      const fresh = await fetchAdminDashboard();
      setLogs(fresh.logs);
    } catch (err) {
      showToast(`Failed: ${err?.message || 'Could not save settings'}`);
    } finally {
      setSavingSettings(false);
    }
  };

  const metrics = useMemo(() => {
    const pending = registrations.filter((r) => r.status === 'pending');
    const verified = registrations.filter((r) => r.status === 'verified');
    const rejected = registrations.filter((r) => r.status === 'rejected');
    const accom = registrations.filter((r) => r.needAccommodation);
    const activeAccom = accom.filter((r) => r.accommodationStatus !== 'cancelled');
    const occupied = pending.length + verified.length;
    const capacity = settings?.seatCapacity ?? WORKSHOP.event.seatsTotal;

    return {
      total: registrations.length,
      pendingCount: pending.length,
      verifiedCount: verified.length,
      rejectedCount: rejected.length,
      occupied,
      capacity,
      available: Math.max(0, capacity - occupied),
      verifiedRevenue: verified.reduce((s, r) => s + Number(r.eventFeeInr || 0), 0),
      pendingRevenue: pending.reduce((s, r) => s + Number(r.eventFeeInr || 0), 0),
      accomCount: accom.length,
      accomEstTotal: activeAccom.reduce((s, r) => s + Number(r.accommodationEstimatedInr || 0), 0),
      accomVerifiedTotal: accom.reduce((s, r) => s + Number(r.accommodationVerifiedInr || 0), 0),
    };
  }, [registrations, settings]);

  const filteredList = useMemo(() => {
    let base = registrations;
    if (activeTab === 'pending') base = registrations.filter((r) => r.status === 'pending');
    else if (activeTab === 'verified') base = registrations.filter((r) => r.status === 'verified');
    else if (activeTab === 'rejected') base = registrations.filter((r) => r.status === 'rejected');
    else if (activeTab === 'accommodation') base = registrations.filter((r) => r.needAccommodation);

    if (categoryFilter !== 'All') {
      base = base.filter((r) => r.category === categoryFilter);
    }

    const q = search.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (r) =>
          r.regId.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.phone.toLowerCase().includes(q) ||
          r.organization.toLowerCase().includes(q) ||
          r.upiUtr.toLowerCase().includes(q)
      );
    }
    return base;
  }, [registrations, activeTab, categoryFilter, search]);

  const canDelete = session?.role === 'supervisor';
  const canExport = session?.role === 'supervisor';

  if (authChecking) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#F7F6FA]">
        <Loader2 className="w-6 h-6 animate-spin text-[#5A2982]" />
      </main>
    );
  }

  /* =========================================================================
     ADMIN SIGN-IN SCREEN
     ========================================================================= */
  if (!session) {
    return (
      <main className="min-h-screen bg-[#F7F6FA] px-4 py-16 sm:py-24 flex flex-col items-center justify-center">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[0.86rem] font-medium text-[#5A5368] hover:text-[#5A2982] mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to workshop site
          </Link>

          <div className="rounded-[28px] overflow-hidden bg-white border border-[#120F1A]/12 shadow-[0_24px_60px_rgba(35,15,53,0.1)]">
            <div className="h-1.5 bg-gradient-to-r from-[#3B185A] via-[#5A2982] to-[#9158C7]" />
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-5">
                <BrandMark size={34} />
                <div>
                  <h1 className="font-display text-[1.28rem] font-semibold tracking-[-0.025em] text-[#120F1A]">
                    Admin Portal
                  </h1>
                  <p className="text-[0.8rem] text-[#5A5368]">
                    SIET EE (VDT) · ASIC Physical Design Workshop Using Synopsys EDA Tools
                  </p>
                </div>
              </div>

              {!isSupabaseConfigured && (
                <div className="mb-5 rounded-2xl border border-[#F7D794] bg-[#FEF6E7] p-3.5 text-[0.82rem] leading-relaxed text-[#7A4800] flex items-start gap-2.5">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9A5B00]" />
                  <span>
                    <strong>Live auth not connected:</strong> Add <span className="font-mono-code">VITE_SUPABASE_URL</span> and <span className="font-mono-code">VITE_SUPABASE_ANON_KEY</span> (or <span className="font-mono-code">VITE_SUPABASE_PUBLISHABLE_KEY</span>) to enable real password login.
                  </span>
                </div>
              )}

              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label htmlFor="admin-email" className="block text-[0.82rem] font-medium text-[#2E293B] mb-1.5">
                    Supervisor email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="supervisor@siet.ac.in"
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="admin-pass" className="block text-[0.82rem] font-medium text-[#2E293B] mb-1.5">
                    Password
                  </label>
                  <input
                    id="admin-pass"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="field-input"
                  />
                </div>

                {loginError && (
                  <p className="text-[0.82rem] text-[#B42318] font-medium">{loginError}</p>
                )}

                <button
                  type="submit"
                  disabled={signingIn}
                  className="btn-primary-violet w-full py-3 text-[0.94rem]"
                >
                  {signingIn ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Sign in to portal
                    </>
                  )}
                </button>
              </form>

              {!isSupabaseConfigured && (
                <div className="mt-4 pt-4 border-t border-[#120F1A]/10 text-center">
                  <button
                    type="button"
                    onClick={() => setSession(enterLocalPreviewMode())}
                    className="btn-secondary-quiet w-full py-2.5 text-[0.84rem]"
                  >
                    Open Local Preview (Sample Data Only)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    );
  }

  /* =========================================================================
     AUTHENTICATED MOBILE-FIRST ADMIN DASHBOARD
     ========================================================================= */
  const tabCount = (id) => {
    if (id === 'all') return metrics.total;
    if (id === 'pending') return metrics.pendingCount;
    if (id === 'verified') return metrics.verifiedCount;
    if (id === 'rejected') return metrics.rejectedCount;
    if (id === 'accommodation') return metrics.accomCount;
    return null;
  };

  return (
    <div className="min-h-screen bg-[#F7F6FA] pb-28 lg:pb-16">
      {/* Compact Sticky Apple-Style Clear Liquid Glass Header */}
      <header className="sticky top-0 z-40 px-3 pt-2.5 sm:px-6 sm:pt-3 pointer-events-none">
        <div className="mx-auto max-w-7xl pointer-events-auto">
          <div
            data-refract
            data-chromatic="false"
            data-blur="0"
            data-saturate="150"
            data-bezel="14"
            data-scale="24"
            className="lg-header-clear rounded-full px-3 py-2 sm:px-4 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandMark size={28} />
              <div className="min-w-0 leading-tight">
                <div className="font-display text-[0.9rem] font-semibold text-[#120F1A] truncate">
                  Admin Portal
                </div>
                <div className="text-[0.7rem] text-[#5A5368] truncate hidden sm:block">
                  {session.email} · {session.role}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={loadDashboard}
                aria-label="Refresh records"
                className="h-9 w-9 sm:w-auto sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-[0.82rem] font-medium text-[#211C2C] hover:bg-black/5 press-tactile"
              >
                <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin text-[#5A2982]' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              {canExport && (
                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="btn-primary-violet h-9 px-3.5 sm:px-4 text-[0.8rem] sm:text-[0.84rem]"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span className="hidden min-[380px]:inline">Excel</span>
                  <span className="hidden md:inline">Export</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="h-9 w-9 rounded-full inline-flex items-center justify-center text-[#484256] hover:bg-black/5 hover:text-[#B42318] press-tactile"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 sm:pt-7 space-y-5">
        {/* Preview Banner */}
        {session.isDemo && (
          <div className="rounded-2xl border border-[#5A2982]/22 bg-[#F6F1FC] px-4 py-2.5 text-[0.8rem] text-[#361751] flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#5A2982]" />
            <span>
              <strong>Preview mode (synthetic data):</strong> Test Inspect, Verify, Pending, Reject, Accommodation, real <strong>.xlsx</strong> export, and the 3-second Delete dialog freely. Connect Supabase via <span className="font-mono-code">.env.local</span> for live data.
            </span>
          </div>
        )}

        {/* Overview Header + Metrics (Mobile 2x2 first, Desktop 4-col) */}
        <section className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-[1.45rem] sm:text-[1.8rem] font-semibold tracking-[-0.03em] text-[#120F1A]">
                {WORKSHOP.brand.title}
              </h1>
              <p className="text-[0.82rem] text-[#5A5368]">
                {WORKSHOP.event.datesDisplay} · {WORKSHOP.event.timeRange} · dc_shell &amp; icc2_shell
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.76rem] font-semibold border ${
                settings?.isOpen
                  ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
                  : 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${settings?.isOpen ? 'bg-[#12B76A]' : 'bg-[#F04438]'}`} />
              {settings?.isOpen ? 'Registration Open' : 'Registration Closed'}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white border border-[#120F1A]/10 p-4">
              <div className="text-[0.74rem] font-medium text-[#686178]">Pending Verification</div>
              <div className="font-display text-[1.85rem] font-semibold text-[#9A5B00] tabular-nums leading-tight mt-1">
                {metrics.pendingCount}
              </div>
              <div className="text-[0.72rem] text-[#686178] mt-1 tabular-nums">
                {formatINR(metrics.pendingRevenue)} awaiting check
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#120F1A]/10 p-4">
              <div className="text-[0.74rem] font-medium text-[#686178]">Verified Seats</div>
              <div className="font-display text-[1.85rem] font-semibold text-[#067647] tabular-nums leading-tight mt-1">
                {metrics.verifiedCount}
              </div>
              <div className="text-[0.72rem] text-[#686178] mt-1 tabular-nums">
                {formatINR(metrics.verifiedRevenue)} verified
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#120F1A]/10 p-4">
              <div className="text-[0.74rem] font-medium text-[#686178]">Seat Capacity</div>
              <div className="font-display text-[1.85rem] font-semibold text-[#120F1A] tabular-nums leading-tight mt-1">
                {metrics.occupied}<span className="text-[1rem] text-[#686178] font-medium">/{metrics.capacity}</span>
              </div>
              <div className="text-[0.72rem] text-[#686178] mt-1">
                {metrics.available} remaining
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#5A2982]/18 p-4">
              <div className="text-[0.74rem] font-medium text-[#5A2982]">Stay Requests</div>
              <div className="font-display text-[1.85rem] font-semibold text-[#5A2982] tabular-nums leading-tight mt-1">
                {metrics.accomCount}
              </div>
              <div className="text-[0.72rem] text-[#686178] mt-1 tabular-nums">
                {formatINR(metrics.accomEstTotal)} est. (separate)
              </div>
            </div>
          </div>
        </section>

        {/* Desktop Pill Tabs */}
        <div className="hidden lg:flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#120F1A]/10 p-1.5">
            {TABS.map((t) => {
              const Icon = t.icon;
              const selected = activeTab === t.id;
              const count = tabCount(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[0.86rem] font-medium transition-all press-tactile ${
                    selected
                      ? 'bg-[#5A2982] text-white shadow-[0_6px_16px_rgba(90,41,130,0.28)]'
                      : 'text-[#3A3348] hover:text-[#5A2982] hover:bg-[#F6F1FC]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.id === 'accommodation' ? 'Accommodation' : t.label}</span>
                  {count !== null && (
                    <span
                      className={`text-[0.72rem] font-mono-code px-1.5 py-0.5 rounded-full ${
                        selected ? 'bg-white/20 text-white' : 'bg-[#F2ECF8] text-[#5A2982]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <Link to="/register" className="text-[0.84rem] font-medium text-[#5A2982] hover:underline">
            Open public /register →
          </Link>
        </div>

        {/* Search & Filter (shown on registration / accommodation tabs) */}
        {activeTab !== 'settings' && (
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#686178] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, name, email, phone, college, UTR..."
                className="field-input pl-10 py-2.5 text-[0.88rem] bg-white"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by participant category"
              className="field-input sm:w-48 py-2.5 text-[0.88rem] bg-white"
            >
              <option value="All">All categories</option>
              <option value="Student">Students</option>
              <option value="Faculty">Faculty</option>
              <option value="Industry Professional">Industry</option>
            </select>
          </div>
        )}

        {dataError && (
          <div className="rounded-2xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3 text-[0.86rem] text-[#912018] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{dataError}</span>
          </div>
        )}

        {/* =================================================================
            SETTINGS & ACTIVITY LOG TAB
           ================================================================= */}
        {activeTab === 'settings' && draftSettings && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-6 rounded-[24px] bg-white border border-[#120F1A]/10 p-5 sm:p-7 space-y-5"
            >
              <div>
                <h2 className="font-display text-[1.18rem] font-semibold text-[#120F1A]">
                  Registration controls
                </h2>
                <p className="text-[0.82rem] text-[#5A5368] mt-0.5">
                  Manual close takes immediate effect on <span className="font-mono-code">/register</span>.
                </p>
              </div>

              <label className="flex items-center justify-between gap-4 rounded-2xl border border-[#120F1A]/10 bg-[#FAF9FC] p-4 cursor-pointer">
                <div>
                  <div className="text-[0.92rem] font-semibold text-[#120F1A]">Accept new registrations</div>
                  <div className="text-[0.76rem] text-[#686178]">Toggle off to close registration immediately</div>
                </div>
                <input
                  type="checkbox"
                  checked={draftSettings.isOpen}
                  onChange={(e) => setDraftSettings((s) => ({ ...s, isOpen: e.target.checked }))}
                  className="h-5 w-5 accent-[#5A2982]"
                />
              </label>

              <div>
                <label className="block text-[0.82rem] font-medium text-[#2E293B] mb-1.5">
                  Closed notice message (shown if closed)
                </label>
                <input
                  type="text"
                  value={draftSettings.closedReason}
                  onChange={(e) => setDraftSettings((s) => ({ ...s, closedReason: e.target.value }))}
                  placeholder="e.g., Registrations closed — seats full."
                  className="field-input py-2.5 text-[0.88rem]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[0.82rem] font-medium text-[#2E293B] mb-1.5">
                    Seat capacity
                  </label>
                  <input
                    type="number"
                    min={metrics.occupied}
                    value={draftSettings.seatCapacity}
                    onChange={(e) => setDraftSettings((s) => ({ ...s, seatCapacity: e.target.value }))}
                    className="field-input py-2.5 text-[0.88rem]"
                  />
                  <span className="text-[0.72rem] text-[#686178] mt-1 block">
                    Minimum {metrics.occupied} (active occupied seats)
                  </span>
                </div>
                <div>
                  <label className="block text-[0.82rem] font-medium text-[#2E293B] mb-1.5">
                    Registration deadline
                  </label>
                  <input
                    type="datetime-local"
                    value={draftSettings.closesAt}
                    onChange={(e) => setDraftSettings((s) => ({ ...s, closesAt: e.target.value }))}
                    className="field-input py-2.5 text-[0.88rem]"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-4 rounded-2xl border border-[#120F1A]/10 bg-[#FAF9FC] p-4 cursor-pointer">
                <div>
                  <div className="text-[0.9rem] font-semibold text-[#120F1A]">Show optional accommodation checkbox</div>
                  <div className="text-[0.76rem] text-[#686178]">₹500 / 24h request-only (separate from event fee)</div>
                </div>
                <input
                  type="checkbox"
                  checked={draftSettings.accommodationEnabled}
                  onChange={(e) => setDraftSettings((s) => ({ ...s, accommodationEnabled: e.target.checked }))}
                  className="h-5 w-5 accent-[#5A2982]"
                />
              </label>

              <button
                type="submit"
                disabled={savingSettings}
                className="btn-primary-violet w-full sm:w-auto px-6 py-3 text-[0.9rem]"
              >
                {savingSettings ? 'Saving...' : 'Save settings'}
              </button>
            </form>

            {/* Append-only Activity Log */}
            <section className="lg:col-span-6 rounded-[24px] bg-white border border-[#120F1A]/10 p-5 sm:p-7">
              <h2 className="font-display text-[1.18rem] font-semibold text-[#120F1A] mb-1">
                Recent admin activity
              </h2>
              <p className="text-[0.82rem] text-[#5A5368] mb-4">
                Traceable record of approvals, rejections, exports, and permanent deletions.
              </p>
              <div className="divide-y divide-[#120F1A]/8 max-h-[420px] overflow-y-auto">
                {logs.length === 0 ? (
                  <p className="text-[0.86rem] text-[#686178] py-8 text-center">No activity logged yet.</p>
                ) : (
                  logs.map((log) => (
                    <div key={log.id} className="py-3 text-[0.83rem]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#120F1A]">
                          {log.action.replace(/_/g, ' ')}
                          {log.registrationCode && (
                            <span className="font-mono-code text-[#5A2982] ml-2 text-[0.76rem]">
                              {log.registrationCode}
                            </span>
                          )}
                        </span>
                        <span className="text-[0.72rem] text-[#686178] shrink-0">
                          {formatDateTimeIST(log.createdAt)}
                        </span>
                      </div>
                      {log.reason && <p className="text-[#484256] mt-0.5">{log.reason}</p>}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* =================================================================
            REGISTRATIONS & ACCOMMODATION LIST (Mobile Cards FIRST, Desktop Table)
           ================================================================= */}
        {activeTab !== 'settings' && (
          <>
            {loadingData && registrations.length === 0 ? (
              <div className="rounded-[24px] bg-white border border-[#120F1A]/10 py-16 flex items-center justify-center gap-2 text-[0.9rem] text-[#5A5368]">
                <Loader2 className="w-5 h-5 animate-spin text-[#5A2982]" />
                Loading registrations...
              </div>
            ) : filteredList.length === 0 ? (
              <div className="rounded-[24px] bg-white border border-[#120F1A]/10 py-14 px-5 text-center">
                <p className="font-display text-[1.08rem] font-semibold text-[#120F1A]">
                  No records in this view
                </p>
                <p className="text-[0.86rem] text-[#686178] mt-1">
                  Try clearing your search or switching to another tab.
                </p>
              </div>
            ) : (
              <>
                {/* MOBILE CARD STACK (Primary Priority) */}
                <div className="lg:hidden space-y-3">
                  {filteredList.map((r) => (
                    <article
                      key={r.id}
                      className="rounded-2xl bg-white border border-[#120F1A]/10 p-4 space-y-3 shadow-[0_4px_14px_rgba(20,10,36,0.04)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono-code text-[0.74rem] font-semibold text-[#5A2982]">
                            {r.regId}
                          </div>
                          <h3 className="font-display text-[1.04rem] font-semibold text-[#120F1A] truncate">
                            {r.fullName}
                          </h3>
                          <p className="text-[0.8rem] text-[#5A5368] truncate">
                            {r.category} · {r.organization}
                          </p>
                        </div>

                        {activeTab === 'accommodation' ? (
                          <span className={`shrink-0 text-[0.7rem] font-semibold px-2.5 py-1 rounded-full border capitalize ${ACCOM_BADGE[r.accommodationStatus] || ACCOM_BADGE.requested}`}>
                            {r.accommodationStatus}
                          </span>
                        ) : (
                          <span
                            className={`shrink-0 text-[0.7rem] font-semibold px-2.5 py-1 rounded-full border ${
                              r.status === 'verified'
                                ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
                                : r.status === 'rejected'
                                ? 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]'
                                : 'bg-[#FEF6E7] text-[#9A5B00] border-[#F2D399]'
                            }`}
                          >
                            {r.status}
                          </span>
                        )}
                      </div>

                      {activeTab === 'accommodation' ? (
                        <div className="rounded-xl bg-[#F6F1FC] px-3 py-2 text-[0.78rem] text-[#35184D] space-y-1">
                          <div>In: <strong>{formatDateTimeIST(r.accommodationCheckIn)}</strong></div>
                          <div>Out: <strong>{formatDateTimeIST(r.accommodationCheckOut)}</strong></div>
                          <div className="flex justify-between pt-1 border-t border-[#5A2982]/15">
                            <span>{r.accommodationPeriods} × 24h</span>
                            <strong className="text-[#5A2982]">{formatINR(r.accommodationEstimatedInr)} est.</strong>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8rem] pt-2 border-t border-[#120F1A]/8">
                          <span className="font-mono-code text-[#393446]">UTR: {r.upiUtr}</span>
                          <div className="flex items-center gap-2">
                            {r.needAccommodation && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#F2ECF8] text-[#5A2982] px-2 py-0.5 text-[0.7rem] font-semibold">
                                <BedDouble className="w-3 h-3" />
                                Stay
                              </span>
                            )}
                            <span className="font-semibold text-[#120F1A] tabular-nums">
                              {formatINR(r.eventFeeInr)}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Clear Mobile Action Row (≥ 40px touch height) */}
                      <div className="space-y-2 pt-1">
                        <div className="grid grid-cols-4 gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectRecord(r)}
                            className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F2ECF8] text-[#4A206D] py-2.5 text-[0.82rem] font-semibold press-tactile"
                          >
                            <Eye className="w-4 h-4" />
                            Inspect
                          </button>
                          {r.status !== 'verified' ? (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(r, 'verified')}
                              aria-label={`Verify ${r.fullName}`}
                              title="Verify payment"
                              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6] py-2.5 text-[0.76rem] font-semibold press-tactile"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(r, 'pending')}
                              aria-label={`Mark ${r.fullName} as pending`}
                              title="Mark pending"
                              className="inline-flex items-center justify-center rounded-xl bg-[#FEF6E7] text-[#9A5B00] border border-[#F2D399] py-2.5 press-tactile"
                            >
                              <Clock className="w-4 h-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(r)}
                              aria-label={`Delete ${r.fullName}`}
                              title="Delete permanently"
                              className="inline-flex items-center justify-center rounded-xl bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA] py-2.5 press-tactile"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {r.status === 'verified' && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleQuickSendEmail(r)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5A2982] text-white py-2.5 text-[0.8rem] font-semibold press-tactile"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              Send Email
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyEmail(r)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-[#5A2982] border border-[#5A2982]/30 py-2.5 text-[0.8rem] font-semibold press-tactile"
                            >
                              {copiedEmailRowId === r.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#067647]" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  Copy Email
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>

                {/* DESKTOP TABLE */}
                <div className="hidden lg:block rounded-[24px] bg-white border border-[#120F1A]/10 overflow-hidden shadow-[0_8px_28px_rgba(20,10,36,0.05)]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#FAF9FC] border-b border-[#120F1A]/10 text-[0.74rem] font-semibold text-[#5A5368]">
                          <th className="py-3 px-4">Reg ID</th>
                          <th className="py-3 px-3">Participant</th>
                          <th className="py-3 px-3">Organization</th>
                          {activeTab === 'accommodation' ? (
                            <>
                              <th className="py-3 px-3">Planned Stay (IST)</th>
                              <th className="py-3 px-3">Est. Stay Fee</th>
                              <th className="py-3 px-3">Stay Status</th>
                            </>
                          ) : (
                            <>
                              <th className="py-3 px-3">UTR / Proof</th>
                              <th className="py-3 px-2.5">Stay</th>
                              <th className="py-3 px-3 hidden xl:table-cell">Submitted</th>
                            </>
                          )}
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#120F1A]/8 text-[0.84rem]">
                        {filteredList.map((r) => (
                          <tr key={r.id} className="hover:bg-[#FAF7FD] transition-colors">
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-mono-code text-[0.78rem] font-semibold text-[#5A2982]">
                                {r.regId}
                              </div>
                              {activeTab === 'all' && (
                                <span
                                  className={`mt-1 inline-flex px-2 py-0.5 rounded-full text-[0.66rem] font-semibold border capitalize ${
                                    r.status === 'verified'
                                      ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
                                      : r.status === 'rejected'
                                      ? 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]'
                                      : 'bg-[#FEF6E7] text-[#9A5B00] border-[#F2D399]'
                                  }`}
                                >
                                  {r.status}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-3 max-w-[165px]">
                              <div className="font-semibold text-[#120F1A] truncate">{r.fullName}</div>
                              <div className="text-[0.74rem] text-[#686178] truncate">{r.category}</div>
                            </td>
                            <td className="py-3.5 px-3 max-w-[185px]">
                              <div className="text-[#2E293B] truncate">{r.organization}</div>
                              <div className="text-[0.74rem] text-[#686178] truncate">{r.roleDetail}</div>
                            </td>
                            {activeTab === 'accommodation' ? (
                              <>
                                <td className="py-3.5 px-3 text-[0.78rem] text-[#332E40] whitespace-nowrap">
                                  <div>{formatDateTimeIST(r.accommodationCheckIn)}</div>
                                  <div className="text-[#686178]">to {formatDateTimeIST(r.accommodationCheckOut)}</div>
                                </td>
                                <td className="py-3.5 px-3 whitespace-nowrap">
                                  <div className="font-semibold text-[#5A2982] tabular-nums">
                                    {formatINR(r.accommodationEstimatedInr)}
                                  </div>
                                  <div className="text-[0.72rem] text-[#686178]">
                                    {r.accommodationPeriods} × 24h
                                  </div>
                                </td>
                                <td className="py-3.5 px-3 whitespace-nowrap">
                                  <span className={`inline-flex px-2.5 py-1 rounded-full text-[0.72rem] font-semibold border capitalize ${ACCOM_BADGE[r.accommodationStatus] || ACCOM_BADGE.requested}`}>
                                    {r.accommodationStatus}
                                  </span>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="py-3.5 px-3 whitespace-nowrap">
                                  <div className="font-mono-code text-[0.78rem] font-medium text-[#120F1A]">
                                    {r.upiUtr}
                                  </div>
                                  <div className="text-[0.72rem] text-[#686178] tabular-nums">
                                    {formatINR(r.eventFeeInr)}
                                  </div>
                                </td>
                                <td className="py-3.5 px-2.5 whitespace-nowrap">
                                  {r.needAccommodation ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F2ECF8] text-[#5A2982] px-2 py-0.5 text-[0.72rem] font-semibold">
                                      <BedDouble className="w-3 h-3" />
                                      Yes
                                    </span>
                                  ) : (
                                    <span className="text-[#8B859A] text-[0.78rem]">No</span>
                                  )}
                                </td>
                                <td className="py-3.5 px-3 text-[0.76rem] text-[#5A5368] whitespace-nowrap hidden xl:table-cell">
                                  {formatDateTimeIST(r.createdAt)}
                                </td>
                              </>
                            )}

                            <td className="py-3.5 px-4 whitespace-nowrap text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setInspectRecord(r)}
                                  title="Inspect screenshot and details"
                                  className="inline-flex items-center gap-1 rounded-full bg-[#F2ECF8] hover:bg-[#E7DBF5] text-[#4A206D] px-2.5 py-1.5 text-[0.75rem] font-semibold press-tactile"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Inspect
                                </button>
                                {r.status === 'verified' ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleQuickSendEmail(r)}
                                      title="Open Gmail & copy rich confirmation email"
                                      className="inline-flex items-center gap-1 rounded-full bg-[#5A2982] hover:bg-[#491F6B] text-white px-2.5 py-1.5 text-[0.75rem] font-semibold press-tactile"
                                    >
                                      <Mail className="w-3.5 h-3.5" />
                                      Send Email
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyEmail(r)}
                                      title="Copy formatted confirmation email to clipboard"
                                      className="inline-flex items-center gap-1 rounded-full bg-white hover:bg-[#F6F1FC] text-[#5A2982] border border-[#5A2982]/30 px-2.5 py-1.5 text-[0.75rem] font-semibold press-tactile"
                                    >
                                      {copiedEmailRowId === r.id ? (
                                        <>
                                          <Check className="w-3.5 h-3.5 text-[#067647]" />
                                          Copied
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3.5 h-3.5" />
                                          Copy
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleStatusChange(r, 'pending')}
                                      title="Move back to Pending"
                                      aria-label={`Mark ${r.fullName} pending`}
                                      className="inline-flex items-center justify-center rounded-full bg-[#FEF6E7] hover:bg-[#FDECC8] text-[#9A5B00] border border-[#F2D399] h-7 w-7 press-tactile"
                                    >
                                      <Clock className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleStatusChange(r, 'verified')}
                                    title="Verify payment"
                                    className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] hover:bg-[#D1FADF] text-[#067647] border border-[#ABEFC6] px-2.5 py-1.5 text-[0.75rem] font-semibold press-tactile"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Verify
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(r)}
                                    title="Delete permanently"
                                    aria-label={`Delete ${r.fullName}`}
                                    className={`inline-flex items-center justify-center rounded-full bg-[#FEF3F2] hover:bg-[#FEE4E2] text-[#B42318] border border-[#FECDCA] press-tactile ${
                                      r.status === 'verified' ? 'h-7 w-7' : 'gap-1 px-2.5 py-1.5 text-[0.75rem] font-semibold'
                                    }`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    {r.status !== 'verified' && <span>Delete</span>}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>

      {/* Mobile Floating Bottom Liquid Glass Tab Bar (Priority #1 Navigation) */}
      <nav
        aria-label="Admin views"
        className="lg:hidden fixed bottom-3 left-3 right-3 z-40 pointer-events-none"
      >
        <div
          data-refract
          data-bezel="14"
          data-scale="22"
          className="lg-surface pointer-events-auto rounded-full px-1 py-1.5 grid grid-cols-6 gap-0.5 bg-white/85"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const selected = activeTab === t.id;
            const count = tabCount(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative flex flex-col items-center justify-center rounded-full py-1.5 text-[0.64rem] font-semibold transition-all press-tactile ${
                  selected ? 'bg-[#5A2982] text-white shadow-[0_4px_12px_rgba(90,41,130,0.3)]' : 'text-[#2C2538]'
                }`}
              >
                <span className="relative inline-flex">
                  <Icon className="w-4 h-4 mb-0.5" />
                  {count !== null && count > 0 && !selected && (
                    <span className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-[#5A2982] ring-2 ring-white" />
                  )}
                </span>
                <span className="leading-none">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Inspection Drawer (Mobile bottom sheet / Desktop side drawer) */}
      <InspectDrawer
        record={inspectRecord}
        canDelete={canDelete}
        onClose={() => setInspectRecord(null)}
        onStatusChange={handleStatusChange}
        onAccommodationSave={handleAccommodationSave}
        onRequestDelete={(rec) => setDeleteTarget(rec)}
      />

      {/* Non-Skippable 3-Second Permanent Delete Dialog */}
      <DeleteConfirmDialog
        record={deleteTarget}
        actorEmail={session.email}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleDeleted}
      />

      {/* Real .xlsx Export Modal */}
      <ExportExcelModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        allRecords={registrations}
        filteredRecords={filteredList}
        settings={settings}
        actorEmail={session.email}
        onExported={showToast}
      />

      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[100] rounded-full bg-[#180E25] text-white px-5 py-2.5 text-[0.84rem] font-medium shadow-[0_14px_38px_rgba(0,0,0,0.3)] max-w-[90vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default AdminPage;
