import { supabase, isSupabaseConfigured } from './supabase';
import { calculateStayPeriods } from './accommodation';
import {
  DEMO_INITIAL_SETTINGS,
  DEMO_INITIAL_REGISTRATIONS,
  DEMO_INITIAL_LOGS,
  buildDemoReceiptDataUrl,
} from './demoData';

const DEMO_STORAGE_KEYS = {
  regs: 'siet_syn27_demo_regs_v1',
  settings: 'siet_syn27_demo_settings_v1',
  logs: 'siet_syn27_demo_logs_v1',
  session: 'siet_syn27_demo_admin_v1',
};

// In-memory store for uploaded screenshots inside Preview Mode (never dumps raw images to localStorage)
const demoUploadedProofs = new Map();
const demoDeleteTokens = new Map();

function readDemoStore(key, fallback) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function writeDemoStore(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors in preview
  }
}

function mapDbRow(row) {
  return {
    id: row.id,
    regId: row.reg_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    category: row.category,
    organization: row.organization,
    roleDetail: row.role_detail,
    eventFeeInr: row.event_fee_inr,
    upiUtr: row.upi_utr,
    paymentProofPath: row.payment_proof_path,
    status: row.status,
    rejectionReason: row.rejection_reason,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    consentVersion: row.consent_version,
    consentAt: row.consent_at,
    needAccommodation: Boolean(row.need_accommodation),
    accommodationCheckIn: row.accommodation_check_in,
    accommodationCheckOut: row.accommodation_check_out,
    accommodationPeriods: row.accommodation_periods || 0,
    accommodationEstimatedInr: row.accommodation_estimated_inr || 0,
    accommodationStatus: row.accommodation_status || 'none',
    accommodationVerifiedInr: row.accommodation_verified_inr || 0,
    accommodationNote: row.accommodation_note || '',
    createdAt: row.created_at,
  };
}

function mapSettingsRow(row) {
  return {
    id: row.id,
    eventName: row.event_name,
    isOpen: Boolean(row.is_open),
    closedReason: row.closed_reason || '',
    opensAt: row.opens_at,
    closesAt: row.closes_at,
    seatCapacity: row.seat_capacity,
    eventFeeInr: row.event_fee_inr,
    accommodationEnabled: Boolean(row.accommodation_enabled),
    accommodationRatePer24h: row.accommodation_rate_per_24h,
    updatedAt: row.updated_at,
  };
}

function mapLogRow(row) {
  return {
    id: row.id,
    registrationCode: row.registration_code,
    actorEmail: row.actor_email,
    action: row.action,
    reason: row.reason,
    beforeStatus: row.before_status,
    afterStatus: row.after_status,
    createdAt: row.created_at,
  };
}

function computePublicStatus(settings, registrations) {
  const occupied = registrations.filter((r) => r.status === 'pending' || r.status === 'verified').length;
  const now = Date.now();
  const opens = new Date(settings.opensAt).getTime();
  const closes = new Date(settings.closesAt).getTime();

  let effectiveState = 'open';
  if (!settings.isOpen) effectiveState = 'closed_manual';
  else if (now < opens) effectiveState = 'scheduled';
  else if (now > closes) effectiveState = 'closed_deadline';
  else if (occupied >= settings.seatCapacity) effectiveState = 'full';

  const almostFull =
    effectiveState === 'open' &&
    (occupied / Math.max(settings.seatCapacity, 1) >= 25 / 30 ||
      Math.max(0, settings.seatCapacity - occupied) <= 5);

  return {
    eventName: settings.eventName,
    isOpen: settings.isOpen,
    effectiveState,
    closedReason: settings.closedReason,
    opensAt: settings.opensAt,
    closesAt: settings.closesAt,
    seatCapacity: settings.seatCapacity,
    almostFull,
    occupiedSeats: almostFull ? occupied : null,
    availableSeats: almostFull ? Math.max(0, settings.seatCapacity - occupied) : null,
    eventFeeInr: settings.eventFeeInr,
    accommodationEnabled: settings.accommodationEnabled,
    accommodationRatePer24h: settings.accommodationRatePer24h,
  };
}

/* =========================================================================
   PUBLIC API
   ========================================================================= */

export async function getPublicEventStatus() {
  if (!isSupabaseConfigured) {
    const settings = readDemoStore(DEMO_STORAGE_KEYS.settings, DEMO_INITIAL_SETTINGS);
    const regs = readDemoStore(DEMO_STORAGE_KEYS.regs, DEMO_INITIAL_REGISTRATIONS);
    return computePublicStatus(settings, regs);
  }
  const { data, error } = await supabase.rpc('get_public_event_status');
  if (error) throw new Error(error.message);
  return data;
}

export async function submitRegistration(payload, proofFile) {
  if (!proofFile) throw new Error('Attach your UPI payment screenshot before submitting.');

  if (!isSupabaseConfigured) {
    // Preview Mode: honest local persistence (sessionStorage) + in-memory proof URL
    await new Promise((r) => setTimeout(r, 450));
    const settings = readDemoStore(DEMO_STORAGE_KEYS.settings, DEMO_INITIAL_SETTINGS);
    const regs = readDemoStore(DEMO_STORAGE_KEYS.regs, DEMO_INITIAL_REGISTRATIONS);
    const status = computePublicStatus(settings, regs);
    if (status.effectiveState !== 'open') {
      throw new Error('Registrations are currently closed.');
    }

    const dupEmail = regs.some(
      (r) => r.status !== 'rejected' && r.email.toLowerCase() === payload.email.toLowerCase()
    );
    if (dupEmail) {
      throw new Error('An active registration already exists for this email address.');
    }
    const dupUtr = regs.some(
      (r) => r.status !== 'rejected' && r.upiUtr.toUpperCase() === payload.upiUtr.toUpperCase()
    );
    if (dupUtr) {
      throw new Error('This UPI Transaction ID / UTR has already been submitted.');
    }

    let stay = { periods: 0, estimatedFee: 0 };
    if (payload.needAccommodation && settings.accommodationEnabled) {
      stay = calculateStayPeriods(payload.accommodationCheckIn, payload.accommodationCheckOut);
      if (!stay.valid) throw new Error(stay.error);
    }

    const nextNum = regs.length + 1;
    const regId = `SIET-SYN27-${String(nextNum).padStart(4, '0')}`;
    const proofKey = `demo-upload-${Date.now()}`;
    const objectUrl = URL.createObjectURL(proofFile);
    demoUploadedProofs.set(proofKey, objectUrl);

    const newRecord = {
      id: `demo-reg-${Date.now()}`,
      regId,
      fullName: payload.fullName,
      email: payload.email.toLowerCase(),
      phone: payload.phone,
      category: payload.category,
      organization: payload.organization,
      roleDetail: payload.roleDetail,
      eventFeeInr: settings.eventFeeInr,
      upiUtr: payload.upiUtr.toUpperCase(),
      paymentProofPath: proofKey,
      status: 'pending',
      rejectionReason: null,
      reviewedBy: null,
      reviewedAt: null,
      consentVersion: payload.consentVersion || 'v1.0-2027',
      consentAt: new Date().toISOString(),
      needAccommodation: Boolean(payload.needAccommodation && settings.accommodationEnabled),
      accommodationCheckIn: payload.needAccommodation ? payload.accommodationCheckIn : null,
      accommodationCheckOut: payload.needAccommodation ? payload.accommodationCheckOut : null,
      accommodationPeriods: payload.needAccommodation ? stay.periods : 0,
      accommodationEstimatedInr: payload.needAccommodation ? stay.estimatedFee : 0,
      accommodationStatus: payload.needAccommodation ? 'requested' : 'none',
      accommodationVerifiedInr: 0,
      accommodationNote: '',
      createdAt: new Date().toISOString(),
    };

    writeDemoStore(DEMO_STORAGE_KEYS.regs, [newRecord, ...regs]);
    return { ...newRecord, isDemo: true };
  }

  // Live Supabase: upload receipt to private `payment-proofs/pending/<random>.<ext>`
  const ext = (proofFile.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const randomName = `${crypto.randomUUID()}.${ext || 'png'}`;
  const proofPath = `pending/${randomName}`;

  const { error: uploadError } = await supabase.storage
    .from('payment-proofs')
    .upload(proofPath, proofFile, {
      contentType: proofFile.type,
      upsert: false,
    });
  if (uploadError) {
    throw new Error(`Could not upload payment screenshot: ${uploadError.message}`);
  }

  const { data, error: rpcError } = await supabase.rpc('submit_registration', {
    p_full_name: payload.fullName,
    p_email: payload.email,
    p_phone: payload.phone,
    p_category: payload.category,
    p_organization: payload.organization,
    p_role_detail: payload.roleDetail,
    p_upi_utr: payload.upiUtr,
    p_payment_proof_path: proofPath,
    p_consent_version: payload.consentVersion || 'v1.0-2027',
    p_need_accommodation: Boolean(payload.needAccommodation),
    p_accommodation_check_in: payload.needAccommodation ? new Date(payload.accommodationCheckIn).toISOString() : null,
    p_accommodation_check_out: payload.needAccommodation ? new Date(payload.accommodationCheckOut).toISOString() : null,
  });

  if (rpcError) {
    // Cleanup orphaned upload cleanly if DB insert rejected
    await supabase.storage.from('payment-proofs').remove([proofPath]).catch(() => {});
    throw new Error(rpcError.message);
  }

  return {
    ...payload,
    ...data,
    eventFeeInr: data.eventFeeInr,
    isDemo: false,
  };
}

/* =========================================================================
   ADMIN AUTH API
   ========================================================================= */

export async function getAdminSession() {
  if (!isSupabaseConfigured) {
    const raw = sessionStorage.getItem(DEMO_STORAGE_KEYS.session);
    return raw ? JSON.parse(raw) : null;
  }
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data: adminRow, error } = await supabase
    .from('admin_users')
    .select('email, display_name, role')
    .eq('user_id', session.user.id)
    .maybeSingle();

  if (error || !adminRow) {
    // Strictly sign out non-allowlisted authenticated accounts so no session lingers
    await supabase.auth.signOut().catch(() => {});
    return null;
  }
  return {
    email: adminRow.email,
    displayName: adminRow.display_name,
    role: adminRow.role,
    isDemo: false,
  };
}

export async function signInAdmin(email, password) {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase authentication is not connected yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY) in .env.local or Vercel environment variables.'
    );
  }
  const cleanEmail = email?.trim() || '';
  if (!cleanEmail || !password) {
    throw new Error('Enter both supervisor email and password.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (error) throw new Error(error.message);

  const { data: adminRow, error: roleErr } = await supabase
    .from('admin_users')
    .select('email, display_name, role')
    .eq('user_id', data.user.id)
    .maybeSingle();

  if (roleErr) {
    await supabase.auth.signOut().catch(() => {});
    throw new Error(`Admin lookup failed: ${roleErr.message}`);
  }
  if (!adminRow) {
    await supabase.auth.signOut().catch(() => {});
    throw new Error('This account is not authorized in admin_users.');
  }
  return {
    email: adminRow.email,
    displayName: adminRow.display_name,
    role: adminRow.role,
    isDemo: false,
  };
}

export function enterLocalPreviewMode() {
  if (isSupabaseConfigured) {
    throw new Error('Preview mode is disabled when live Supabase is connected.');
  }
  const demoUser = {
    email: 'supervisor@siet.ac.in',
    displayName: 'EE (VDT) Supervisor (Preview)',
    role: 'supervisor',
    isDemo: true,
  };
  sessionStorage.setItem(DEMO_STORAGE_KEYS.session, JSON.stringify(demoUser));
  return demoUser;
}

export async function signOutAdmin() {
  if (!isSupabaseConfigured) {
    sessionStorage.removeItem(DEMO_STORAGE_KEYS.session);
    return;
  }
  await supabase.auth.signOut();
}

/* =========================================================================
   ADMIN DATA & OPERATIONS API
   ========================================================================= */

export async function fetchAdminDashboard() {
  if (!isSupabaseConfigured) {
    return {
      registrations: readDemoStore(DEMO_STORAGE_KEYS.regs, DEMO_INITIAL_REGISTRATIONS),
      settings: readDemoStore(DEMO_STORAGE_KEYS.settings, DEMO_INITIAL_SETTINGS),
      logs: readDemoStore(DEMO_STORAGE_KEYS.logs, DEMO_INITIAL_LOGS),
    };
  }

  const [regsRes, settingsRes, logsRes] = await Promise.all([
    supabase
      .from('registrations')
      .select('*')
      .eq('event_id', 'synopsys-2027')
      .order('created_at', { ascending: false }),
    supabase
      .from('event_settings')
      .select('*')
      .eq('id', 'synopsys-2027')
      .single(),
    supabase
      .from('admin_activity_log')
      .select('*')
      .eq('event_id', 'synopsys-2027')
      .order('created_at', { ascending: false })
      .limit(80),
  ]);

  if (regsRes.error) throw new Error(regsRes.error.message);
  if (settingsRes.error) throw new Error(settingsRes.error.message);

  return {
    registrations: (regsRes.data || []).map(mapDbRow),
    settings: mapSettingsRow(settingsRes.data),
    logs: (logsRes.data || []).map(mapLogRow),
  };
}

export async function getPaymentProofUrl(record) {
  if (!record?.paymentProofPath) return '';
  if (!isSupabaseConfigured) {
    if (demoUploadedProofs.has(record.paymentProofPath)) {
      return demoUploadedProofs.get(record.paymentProofPath);
    }
    return buildDemoReceiptDataUrl({
      name: record.fullName,
      utr: record.upiUtr,
      amount: record.eventFeeInr || 1000,
      dateLabel: new Date(record.createdAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  }
  const { data, error } = await supabase.storage
    .from('payment-proofs')
    .createSignedUrl(record.paymentProofPath, 300);
  if (error) throw new Error(`Could not load payment proof: ${error.message}`);
  return data.signedUrl;
}

export async function logAdminActivity({ actorEmail, registrationCode = null, action, reason = '', beforeStatus = null, afterStatus = null }) {
  if (!isSupabaseConfigured) {
    const logs = readDemoStore(DEMO_STORAGE_KEYS.logs, DEMO_INITIAL_LOGS);
    const entry = {
      id: `log-${Date.now()}`,
      registrationCode,
      actorEmail,
      action,
      reason,
      beforeStatus,
      afterStatus,
      createdAt: new Date().toISOString(),
    };
    writeDemoStore(DEMO_STORAGE_KEYS.logs, [entry, ...logs].slice(0, 80));
    return entry;
  }
  await supabase.from('admin_activity_log').insert({
    event_id: 'synopsys-2027',
    registration_code: registrationCode,
    actor_email: actorEmail,
    action,
    reason,
    before_status: beforeStatus,
    after_status: afterStatus,
  });
}

export async function updateRegistrationStatus(record, nextStatus, { reason = '', actorEmail }) {
  const nowIso = new Date().toISOString();
  const cleanReason = nextStatus === 'rejected' ? reason.trim() : null;

  if (!isSupabaseConfigured) {
    const regs = readDemoStore(DEMO_STORAGE_KEYS.regs, DEMO_INITIAL_REGISTRATIONS);
    const updated = regs.map((r) =>
      r.id === record.id
        ? {
            ...r,
            status: nextStatus,
            rejectionReason: cleanReason,
            reviewedBy: actorEmail,
            reviewedAt: nowIso,
          }
        : r
    );
    writeDemoStore(DEMO_STORAGE_KEYS.regs, updated);
    await logAdminActivity({
      actorEmail,
      registrationCode: record.regId,
      action:
        nextStatus === 'verified'
          ? 'verify_payment'
          : nextStatus === 'rejected'
          ? 'reject_payment'
          : 'set_pending',
      reason: cleanReason || `Status changed to ${nextStatus}`,
      beforeStatus: record.status,
      afterStatus: nextStatus,
    });
    return updated.find((r) => r.id === record.id);
  }

  const { data, error } = await supabase
    .from('registrations')
    .update({
      status: nextStatus,
      rejection_reason: cleanReason,
      reviewed_by: actorEmail,
      reviewed_at: nowIso,
      updated_at: nowIso,
    })
    .eq('id', record.id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);

  await logAdminActivity({
    actorEmail,
    registrationCode: record.regId,
    action:
      nextStatus === 'verified'
        ? 'verify_payment'
        : nextStatus === 'rejected'
        ? 'reject_payment'
        : 'set_pending',
    reason: cleanReason || `Status changed to ${nextStatus}`,
    beforeStatus: record.status,
    afterStatus: nextStatus,
  });
  return mapDbRow(data);
}

export async function updateAccommodationRecord(record, updates, actorEmail) {
  const nowIso = new Date().toISOString();
  if (!isSupabaseConfigured) {
    const regs = readDemoStore(DEMO_STORAGE_KEYS.regs, DEMO_INITIAL_REGISTRATIONS);
    const updated = regs.map((r) =>
      r.id === record.id
        ? {
            ...r,
            accommodationStatus: updates.accommodationStatus ?? r.accommodationStatus,
            accommodationVerifiedInr:
              updates.accommodationVerifiedInr !== undefined
                ? Number(updates.accommodationVerifiedInr)
                : r.accommodationVerifiedInr,
            accommodationNote:
              updates.accommodationNote !== undefined
                ? updates.accommodationNote
                : r.accommodationNote,
          }
        : r
    );
    writeDemoStore(DEMO_STORAGE_KEYS.regs, updated);
    await logAdminActivity({
      actorEmail,
      registrationCode: record.regId,
      action: 'accommodation_update',
      reason: updates.accommodationNote || `Accommodation set to ${updates.accommodationStatus}`,
      beforeStatus: record.accommodationStatus,
      afterStatus: updates.accommodationStatus ?? record.accommodationStatus,
    });
    return updated.find((r) => r.id === record.id);
  }

  const { data, error } = await supabase
    .from('registrations')
    .update({
      accommodation_status: updates.accommodationStatus ?? record.accommodationStatus,
      accommodation_verified_inr:
        updates.accommodationVerifiedInr !== undefined
          ? Number(updates.accommodationVerifiedInr)
          : record.accommodationVerifiedInr,
      accommodation_note:
        updates.accommodationNote !== undefined
          ? updates.accommodationNote
          : record.accommodationNote,
      updated_at: nowIso,
    })
    .eq('id', record.id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);

  await logAdminActivity({
    actorEmail,
    registrationCode: record.regId,
    action: 'accommodation_update',
    reason: updates.accommodationNote || `Accommodation set to ${updates.accommodationStatus}`,
    beforeStatus: record.accommodationStatus,
    afterStatus: updates.accommodationStatus ?? record.accommodationStatus,
  });
  return mapDbRow(data);
}

/**
 * Issues a record-bound delete token whose timestamp enforces the non-skippable 3-second hold.
 */
export async function requestDeleteToken(registrationId) {
  if (!isSupabaseConfigured) {
    const token = `demo-del-${registrationId}-${Date.now()}`;
    demoDeleteTokens.set(token, { registrationId, issuedAt: Date.now() });
    return { token, issuedAt: new Date().toISOString(), readyAfterMs: 3000 };
  }
  const { data, error } = await supabase.rpc('request_delete_token', {
    p_registration_id: registrationId,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteRegistrationPermanently(record, token, reason, actorEmail) {
  if (!isSupabaseConfigured) {
    const meta = demoDeleteTokens.get(token);
    if (!meta || meta.registrationId !== record.id) {
      throw new Error('Invalid deletion confirmation token. Reopen the dialog and try again.');
    }
    if (Date.now() - meta.issuedAt < 3000) {
      throw new Error('Please wait for the full 3-second confirmation countdown.');
    }
    demoDeleteTokens.delete(token);
    const regs = readDemoStore(DEMO_STORAGE_KEYS.regs, DEMO_INITIAL_REGISTRATIONS);
    writeDemoStore(
      DEMO_STORAGE_KEYS.regs,
      regs.filter((r) => r.id !== record.id)
    );
    await logAdminActivity({
      actorEmail,
      registrationCode: record.regId,
      action: 'delete_permanent',
      reason: reason?.trim() || 'Supervisor permanent delete',
      beforeStatus: record.status,
      afterStatus: 'deleted',
    });
    return { ok: true, regId: record.regId };
  }

  const { data, error } = await supabase.rpc('delete_registration_permanently', {
    p_registration_id: record.id,
    p_token: token,
    p_reason: reason?.trim() || null,
  });
  if (error) throw new Error(error.message);

  // Best-effort cleanup of the private receipt image after DB deletion succeeds
  if (data?.paymentProofPath) {
    await supabase.storage.from('payment-proofs').remove([data.paymentProofPath]).catch(() => {});
  }
  return data;
}

export async function updateEventSettings(nextSettings, actorEmail) {
  if (!isSupabaseConfigured) {
    const merged = {
      ...readDemoStore(DEMO_STORAGE_KEYS.settings, DEMO_INITIAL_SETTINGS),
      ...nextSettings,
      updatedAt: new Date().toISOString(),
    };
    writeDemoStore(DEMO_STORAGE_KEYS.settings, merged);
    await logAdminActivity({
      actorEmail,
      action: 'settings_update',
      reason: `Open: ${merged.isOpen ? 'Yes' : 'No'}, Capacity: ${merged.seatCapacity}`,
    });
    return merged;
  }

  const { data, error } = await supabase
    .from('event_settings')
    .update({
      is_open: Boolean(nextSettings.isOpen),
      closed_reason: nextSettings.closedReason || null,
      closes_at: nextSettings.closesAt,
      seat_capacity: Number(nextSettings.seatCapacity),
      accommodation_enabled: Boolean(nextSettings.accommodationEnabled),
      updated_at: new Date().toISOString(),
    })
    .eq('id', 'synopsys-2027')
    .select('*')
    .single();
  if (error) throw new Error(error.message);

  await logAdminActivity({
    actorEmail,
    action: 'settings_update',
    reason: `Open: ${data.is_open ? 'Yes' : 'No'}, Capacity: ${data.seat_capacity}`,
  });
  return mapSettingsRow(data);
}
