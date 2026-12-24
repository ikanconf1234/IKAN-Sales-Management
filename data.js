/* IKAN Sales & Employee Management System — Data, Policies & Sync Layer */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'ikan_sales_system_state_v2';
  const PORTAL_MODE = global.__IKAN_PORTAL_MODE__ || 'unified'; // 'sales' | 'management' | 'unified'
  const SESSION_KEY = 'ikan_sales_system_session_v2_' + PORTAL_MODE;

  const ASSETS = global.__IKAN_ASSETS__ || {};
  const SEED_VISITS = Array.isArray(global.__IKAN_VISITS__) ? global.__IKAN_VISITS__ : [];

  const SALES_TEAM = [
    { id: 'adil', name: 'Adil', email: 'Ikansales@ikaninc.com', joiningDate: '2023-01-06', department: 'Sales Department' },
    { id: 'ajay', name: 'Ajay', email: 'Ajay@ikaninc.com', joiningDate: '2006-08-19', department: 'Sales Department' },
    { id: 'jenny', name: 'Jenny', email: 'Jenny@ikaninc.com', joiningDate: '2023-06-13', department: 'Sales Department' }
  ];

  const MANAGEMENT_USERS = [
    {
      id: 'shylesh', name: 'Shylesh', email: 'shylesh@ikaninc.com', role: 'manager', title: 'Manager',
      canApproveLeave: true, canAssignTasks: true, canConductReviews: true
    },
    {
      id: 'binoy', name: 'Binoy', email: 'binoy@ikaninc.com', role: 'owner', title: 'Owner',
      canApproveLeave: false, canAssignTasks: false, canConductReviews: false
    }
  ];

  const DEFAULT_PASSWORDS = {
    adil: 'ikan123',
    ajay: 'ikan123',
    jenny: 'ikan123',
    shylesh: 'ikan123',
    binoy: 'ikan123',
    // Private Admin credential — NEVER displayed in any user-facing UI, report, export, or TV screen
    ikan_sysadmin: 'IkanAdmin#2027'
  };

  const DEFAULT_SETTINGS = {
    brandName: 'IKAN',
    officeName: 'IKAN Office',
    officeLat: 25.1080264,
    officeLng: 55.2265437,
    officeMapsUrl: 'https://maps.app.goo.gl/sozUuRMbMfYdmkyz6',
    geofenceRadiusM: 100,
    shiftStart: '07:00',
    shiftEnd: '16:30',
    graceMinutes: 15,
    lunchIncluded: true,
    weeklyOffDays: [0, 6], // Sunday (0) & Saturday (6)
    cutoverDate: '2027-01-01',
    appsScriptUrl: 'https://script.google.com/macros/s/AKfycbwE1AAreRnaV2mNgY96K6FYloCDDNwsLWLkUZt3y4XuQUNbEXIEujwTSrfPPdtFoyWl/exec',
    autoSyncEnabled: true,
    tvRotationSeconds: 15,
    gpsRetentionDays: 90,
    notificationsConfig: {
      forgottenCheckIn: true,
      forgottenCheckOut: true,
      gpsDisabled: true,
      pendingReports: true,
      tasks: true,
      leave: true,
      syncFailure: true
    }
  };

  const COMPANY_TYPES = [
    'Applicator / Installer',
    'Building Materials Supplier',
    'Building Materials Trading Company',
    'Client / Owner',
    'Consultant',
    'Developer',
    'Facility Management Company',
    'Fit-Out Contractor',
    'Flooring Contractor',
    'Interior Designer',
    'Landscape Contractor',
    'Main Contractor',
    'Marble Factory',
    'Project Management Consultant (PMC)',
    'Stone Factory',
    'Sub-Contractor',
    'Tile Factory',
    'Other'
  ];

  const MEETING_TYPES = [
    'New Lead',
    'Follow-up Required',
    'Technical Discussion',
    'Quotation Requested',
    'Sample Requested',
    'LPO Expected',
    'Order Received',
    'Project Site Visit',
    'Product Introduction',
    'Other'
  ];

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // UAE time helpers (UTC+4, no DST)
  function nowUae() {
    return new Date(Date.now() + 4 * 3600 * 1000);
  }
  function todayIso() {
    return nowUae().toISOString().slice(0, 10);
  }
  function nowTimeHm() {
    return nowUae().toISOString().slice(11, 16);
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso.slice(0, 10) + 'T00:00:00Z');
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-GB', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' });
  }
  function fmtDateFull(iso) {
    if (!iso) return '—';
    const d = new Date(iso.slice(0, 10) + 'T00:00:00Z');
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  }
  function fmtAed(v) {
    if (v === null || v === undefined || v === '' || isNaN(Number(v))) return 'Not entered';
    return 'AED ' + Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtNum(v) {
    if (v === null || v === undefined || v === '' || isNaN(Number(v))) return 'Not entered';
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
  }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  // Exact 15-minute grace rule: <= 07:15 -> 0 min; >= 07:16 -> full minutes from 07:00
  function calcLateMinutes(arrivalHm, settings) {
    if (!arrivalHm || !/^\d{2}:\d{2}$/.test(arrivalHm)) return 0;
    const cfg = settings || DEFAULT_SETTINGS;
    const [sh, sm] = cfg.shiftStart.split(':').map(Number);
    const [ah, am] = arrivalHm.split(':').map(Number);
    const diff = (ah * 60 + am) - (sh * 60 + sm);
    return diff > cfg.graceMinutes ? diff : 0;
  }

  function minsBetween(startHm, endHm) {
    if (!startHm || !endHm) return 0;
    const [h1, m1] = startHm.split(':').map(Number);
    const [h2, m2] = endHm.split(':').map(Number);
    return Math.max(0, (h2 * 60 + m2) - (h1 * 60 + m1));
  }

  function fmtDuration(mins) {
    const m = Math.max(0, Math.round(mins || 0));
    const h = Math.floor(m / 60);
    const r = m % 60;
    return h + 'h ' + String(r).padStart(2, '0') + 'm';
  }

  // Haversine distance in metres
  function distanceMetres(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  // UAE Labour Law entitlement based on joining date
  function uaeAnnualEntitlement(joiningDate, refIso) {
    if (!joiningDate) return 30;
    const join = new Date(joiningDate + 'T00:00:00Z');
    const ref = new Date((refIso || todayIso()) + 'T00:00:00Z');
    const months = (ref.getUTCFullYear() - join.getUTCFullYear()) * 12 + (ref.getUTCMonth() - join.getUTCMonth());
    if (months >= 12) return 30;
    if (months >= 6) return months * 2;
    return 0;
  }

  // Inclusive calendar days (includes Sat/Sun and public holidays per UAE rule)
  function calendarDays(startIso, endIso) {
    if (!startIso || !endIso) return 0;
    const a = Date.parse(startIso + 'T00:00:00Z');
    const b = Date.parse(endIso + 'T00:00:00Z');
    if (isNaN(a) || isNaN(b) || b < a) return 0;
    return Math.round((b - a) / 86400000) + 1;
  }

  function normalizeVisit(v, idx) {
    const canonical = SALES_TEAM.find(s => s.name.toUpperCase() === String(v.salespersonName || v.name || '').toUpperCase());
    if (!canonical) return null; // Excludes archived/non-active users (e.g. Essam)
    return {
      recordId: v.recordId || uid('visit'),
      id: idx,
      salespersonId: canonical.id,
      salespersonName: canonical.name,
      date: (v.date || '').slice(0, 10) || todayIso(),
      companyName: v.companyName || '',
      companyType: v.companyType || '',
      otherCompanyType: v.otherCompanyType || '',
      personName: v.personName || '',
      designation: v.designation || '',
      countryCode: v.countryCode || '+971',
      contactNumber: v.contactNumber || '',
      emailId: v.emailId || '',
      meetingType: v.meetingType || 'Other',
      description: v.description || '',
      remarks: v.remarks || '',
      latitude: v.latitude || '',
      longitude: v.longitude || '',
      googleMapsLink: v.googleMapsLink || (v.latitude && v.longitude ? `https://www.google.com/maps?q=${v.latitude},${v.longitude}` : ''),
      startTime: v.startTime || '',
      endTime: v.endTime || '',
      timestamp: v.timestamp || new Date().toISOString()
    };
  }

  function createEmptySalesYear() {
    const obj = {};
    SALES_TEAM.forEach(s => {
      obj[s.id] = {
        annualTarget: null,
        monthlyTargets: Array(12).fill(null),
        monthlyActuals: Array(12).fill(null)
      };
    });
    return obj;
  }

  function createDefaultState() {
    const visits = SEED_VISITS.map((v, i) => normalizeVisit(v, i)).filter(Boolean);
    const leaveBalances = {};
    SALES_TEAM.forEach(s => {
      leaveBalances[s.id] = {
        entitlement: uaeAnnualEntitlement(s.joiningDate, '2027-01-01'),
        carryForward: 0,
        usedOpening: 0,
        hrConfirmed: false,
        hrNote: 'Opening balances pending HR confirmation'
      };
    });
    return {
      version: 2,
      settings: { ...DEFAULT_SETTINGS },
      passwords: { ...DEFAULT_PASSWORDS },
      visits,
      attendance: [], // { id, salespersonId, date, startTime, endTime, lateMinutes, workLocation, breaks:[{start,end}], events:[{time,label,mode,lat,lng,durationMins,status}], officeMinutes, travelMinutes, meetingMinutes, outsideMinutes, travelDistanceM, lastLat, lastLng, lastLocationLabel, lastGpsAt, correctedByAdmin, correctionReason }
      gpsLogs: [],    // { id, salespersonId, date, time, lat, lng, accuracyM, insideOffice, distanceM, label }
      activeMeetings: {}, // { [salespersonId]: { id, startedAtMs, startTime, customerName, lat, lng } }
      pendingReports: [], // Saved draft meeting reports waiting for submission
      leaveRequests: [], // { id, salespersonId, type, startDate, endDate, days, reason, handover, status, decidedByName, decisionRemarks, createdAt }
      leaveBalances,
      tasks: [],      // { id, salespersonId, title, description, priority, dueDate, status, completionRemarks, source, createdAt }
      reviews: [],    // { id, date, attendees:[ids], scope, notes, actionItems:[{salespersonId,title,dueDate,priority,taskId}], nextMeetingDate, createdByName, createdAt }
      salesData: {
        '2026': createEmptySalesYear(),
        '2027': createEmptySalesYear()
      },
      notifications: [], // { id, targetRole, targetUserId, text, createdAt, read }
      auditLog: [],   // Private Admin-only log; never shown to salespeople/management/TV
      lastSyncAt: '',
      lastSyncError: '',
      syncPending: false
    };
  }

  function pruneOldGpsLogs(stateObj) {
    const days = Math.max(7, Number((stateObj.settings && stateObj.settings.gpsRetentionDays) || 90));
    const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    if (Array.isArray(stateObj.gpsLogs)) {
      stateObj.gpsLogs = stateObj.gpsLogs.filter(g => !g.date || g.date >= cutoff);
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const base = createDefaultState();
      const merged = {
        ...base,
        ...parsed,
        settings: {
          ...base.settings,
          ...(parsed.settings || {}),
          notificationsConfig: { ...base.settings.notificationsConfig, ...((parsed.settings && parsed.settings.notificationsConfig) || {}) }
        },
        passwords: { ...base.passwords, ...(parsed.passwords || {}) },
        leaveBalances: { ...base.leaveBalances, ...(parsed.leaveBalances || {}) },
        salesData: { ...base.salesData, ...(parsed.salesData || {}) },
        activeMeetings: parsed.activeMeetings || {},
        pendingReports: Array.isArray(parsed.pendingReports) ? parsed.pendingReports : []
      };
      pruneOldGpsLogs(merged);
      // Guarantee all 175 historical visits are present and Essam never leaks in
      const existingIds = new Set((merged.visits || []).map(v => v.recordId));
      const cleanVisits = (merged.visits || []).filter(v => SALES_TEAM.some(s => s.id === v.salespersonId));
      base.visits.forEach(sv => {
        if (!existingIds.has(sv.recordId)) cleanVisits.push(sv);
      });
      merged.visits = cleanVisits;
      return merged;
    } catch (e) {
      return createDefaultState();
    }
  }

  let STATE = loadState();

  function saveState(auditAction, actorRole) {
    pruneOldGpsLogs(STATE);
    if (auditAction) {
      STATE.auditLog.unshift({
        id: uid('aud'),
        at: nowUae().toISOString().replace('T', ' ').slice(0, 19) + ' UAE',
        actor: actorRole === 'admin' ? 'System Administrator' : (actorRole || 'User'),
        action: auditAction
      });
      if (STATE.auditLog.length > 500) STATE.auditLog.length = 500;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE));
    } catch (e) {
      console.warn('Local storage quota warning:', e);
    }
    if (STATE.settings.appsScriptUrl && STATE.settings.autoSyncEnabled) {
      if (navigator.onLine === false) {
        STATE.syncPending = true;
        STATE.lastSyncError = 'Offline — saved locally, will sync automatically when online.';
      } else {
        void pushSyncPayload(actorRole === 'admin');
      }
    }
  }

  function resetDemoState() {
    localStorage.removeItem(STORAGE_KEY);
    STATE = createDefaultState();
    saveState('Reset local preview state to verified baseline', 'admin');
    return STATE;
  }

  function authenticate(identifier, password) {
    const id = String(identifier || '').trim().toLowerCase();
    const pw = String(password || '');
    if (!id || !pw) return { user: null, error: 'Please enter your username/email and password.' };

    // 1. Check Hidden Admin (never listed anywhere in UI; allowed on management & unified portals)
    if (id === 'ikan_sysadmin' || id === 'sysadmin') {
      if (PORTAL_MODE === 'sales') return { user: null, error: 'Invalid username/email or password.' };
      if (pw === STATE.passwords.ikan_sysadmin) {
        return { user: { id: 'ikan_sysadmin', name: 'Administrator', role: 'admin', isHiddenAdmin: true }, error: '' };
      }
      return { user: null, error: 'Invalid username/email or password.' };
    }

    // 2. Check Sales Team
    const sp = SALES_TEAM.find(s => s.id === id || s.name.toLowerCase() === id || s.email.toLowerCase() === id);
    if (sp && pw === STATE.passwords[sp.id]) {
      if (PORTAL_MODE === 'management') {
        return { user: null, error: 'This is the Management Dashboard. Please sign in using the Sales Portal link.' };
      }
      return { user: { ...sp, role: 'salesperson' }, error: '' };
    }

    // 3. Check Management (Shylesh & Binoy)
    const mg = MANAGEMENT_USERS.find(m => m.id === id || m.name.toLowerCase() === id || m.email.toLowerCase() === id);
    if (mg && pw === STATE.passwords[mg.id]) {
      if (PORTAL_MODE === 'sales') {
        return { user: null, error: 'This is the Sales Team Portal. Please sign in using the Management Dashboard link.' };
      }
      return { user: { ...mg }, error: '' };
    }

    return { user: null, error: 'Invalid username/email or password. Please try again.' };
  }

  function quickLoginUser(userId) {
    // Only non-admin roles matching this portal are ever allowed via local preview quick-switch
    if (PORTAL_MODE !== 'management') {
      const sp = SALES_TEAM.find(s => s.id === userId);
      if (sp) return { ...sp, role: 'salesperson' };
    }
    if (PORTAL_MODE !== 'sales') {
      const mg = MANAGEMENT_USERS.find(m => m.id === userId);
      if (mg) return { ...mg };
    }
    return null;
  }

  // Optional Google Apps Script live sync (multi-device merge-safe)
  async function pushSyncPayload(isAdminOverwrite) {
    const url = (STATE.settings.appsScriptUrl || '').trim();
    if (!url) return { ok: false, message: 'No Apps Script URL configured.' };
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'syncState',
          isAdminOverwrite: Boolean(isAdminOverwrite),
          payload: {
            visits: STATE.visits,
            attendance: STATE.attendance,
            gpsLogs: STATE.gpsLogs,
            activeMeetings: STATE.activeMeetings,
            pendingReports: STATE.pendingReports,
            leaveRequests: STATE.leaveRequests,
            leaveBalances: STATE.leaveBalances,
            tasks: STATE.tasks,
            reviews: STATE.reviews,
            salesData: STATE.salesData,
            settings: STATE.settings,
            passwords: STATE.passwords
          }
        })
      });
      const json = await res.json();
      if (json && json.ok && json.data) {
        const next = json.data;
        STATE.lastSyncAt = nowUae().toISOString().slice(11, 16) + ' UAE';
        STATE.lastSyncError = '';
        STATE.syncPending = false;
        Object.assign(STATE, next, {
          settings: { ...DEFAULT_SETTINGS, ...(STATE.settings || {}), ...(next.settings || {}), notificationsConfig: { ...DEFAULT_SETTINGS.notificationsConfig, ...((next.settings && next.settings.notificationsConfig) || {}) } },
          passwords: { ...DEFAULT_PASSWORDS, ...(STATE.passwords || {}), ...(next.passwords || {}) },
          leaveBalances: { ...(STATE.leaveBalances || {}), ...(next.leaveBalances || {}) },
          activeMeetings: next.activeMeetings || STATE.activeMeetings || {},
          pendingReports: Array.isArray(next.pendingReports) ? next.pendingReports : (STATE.pendingReports || [])
        });
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE)); } catch {}
      }
      return { ok: Boolean(json && json.ok), message: json.message || 'Synced to Google Sheets.' };
    } catch (err) {
      STATE.syncPending = true;
      STATE.lastSyncError = 'Sync failed: ' + err.message;
      return { ok: false, message: 'Sync failed: ' + err.message };
    }
  }

  let LAST_CLOUD_SIG = '';
  function computeStateSig(s) {
    return [
      (s.visits || []).length,
      (s.attendance || []).length,
      (s.gpsLogs || []).length,
      (s.pendingReports || []).length,
      Object.keys(s.activeMeetings || {}).length,
      (s.leaveRequests || []).length,
      (s.tasks || []).length,
      (s.reviews || []).length,
      JSON.stringify(s.salesData || {}),
      JSON.stringify(s.leaveBalances || {}),
      JSON.stringify(s.leaveRequests || []).length,
      JSON.stringify(s.tasks || []).length
    ].join('|');
  }

  async function pullSyncPayload(silent) {
    const url = (STATE.settings.appsScriptUrl || '').trim();
    if (!url) return { ok: false, message: 'No Apps Script URL configured.' };
    try {
      const res = await fetch(url + '?action=getAll');
      const json = await res.json();
      if (json && json.ok && json.data) {
        const next = json.data;
        const newSig = computeStateSig(next);
        const changed = newSig !== LAST_CLOUD_SIG;
        LAST_CLOUD_SIG = newSig;
        STATE.lastSyncAt = nowUae().toISOString().slice(11, 16) + ' UAE';
        STATE.lastSyncError = '';
        Object.assign(STATE, next, {
          settings: { ...DEFAULT_SETTINGS, ...(STATE.settings || {}), ...(next.settings || {}), notificationsConfig: { ...DEFAULT_SETTINGS.notificationsConfig, ...((next.settings && next.settings.notificationsConfig) || {}) } },
          passwords: { ...DEFAULT_PASSWORDS, ...(STATE.passwords || {}), ...(next.passwords || {}) },
          leaveBalances: { ...(STATE.leaveBalances || {}), ...(next.leaveBalances || {}) },
          activeMeetings: next.activeMeetings || {},
          pendingReports: Array.isArray(next.pendingReports) ? next.pendingReports : []
        });
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE)); } catch {}
        const activeTag = document.activeElement && document.activeElement.tagName;
        const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
        if ((changed || !silent) && !isTyping && global.IKAN_APP && global.IKAN_APP.render) {
          global.IKAN_APP.render();
        }
        return { ok: true, message: 'Loaded latest records from Google Sheets.' };
      }
      return { ok: false, message: json.message || 'Unexpected cloud response.' };
    } catch (err) {
      if (!silent) console.warn('Cloud pull failed:', err);
      STATE.lastSyncError = 'Connection issue — using offline cache.';
      return { ok: false, message: 'Cloud load failed: ' + err.message };
    }
  }

  // Automatic reconnect sync when internet returns
  global.addEventListener && global.addEventListener('online', function () {
    if (STATE.settings.appsScriptUrl && STATE.settings.autoSyncEnabled) {
      if (STATE.syncPending) void pushSyncPayload(false);
      else void pullSyncPayload(true);
    }
  });

  // Auto-pull live cloud data on startup and every 45s (only re-renders when data actually changes)
  if (STATE.settings.appsScriptUrl && STATE.settings.autoSyncEnabled) {
    setTimeout(() => { void pullSyncPayload(true); }, 400);
    setInterval(() => {
      if (document.visibilityState === 'visible') void pullSyncPayload(true);
    }, 45000);
  }

  // Leave calculations for a salesperson
  function getLeaveSummary(salespersonId, yearStr) {
    const yr = String(yearStr || '2027');
    const bal = STATE.leaveBalances[salespersonId] || { entitlement: 30, carryForward: 0, usedOpening: 0, hrConfirmed: false };
    const reqs = STATE.leaveRequests.filter(r => r.salespersonId === salespersonId && (r.startDate || '').startsWith(yr));
    const today = todayIso();
    let annualUsed = Number(bal.usedOpening || 0);
    let annualReserved = 0;
    let sickDays = 0;
    let emergencyDays = 0;
    let unpaidDays = 0;
    let pendingCount = 0;

    reqs.forEach(r => {
      if (r.status === 'Pending') pendingCount++;
      if (r.status === 'Approved') {
        if (r.type === 'Annual Leave') {
          if (r.endDate < today) annualUsed += r.days;
          else annualReserved += r.days;
        } else if (r.type === 'Sick Leave') {
          sickDays += r.days;
        } else if (r.type === 'Emergency Leave') {
          emergencyDays += r.days;
        } else if (r.type === 'Unpaid Leave') {
          unpaidDays += r.days;
        }
      }
    });

    const entitlement = Number(bal.entitlement || 30) + Math.min(15, Number(bal.carryForward || 0));
    const available = Math.max(0, entitlement - annualUsed - annualReserved);

    // UAE Sick leave tiers (1-15 full, 16-45 half, 46-90 unpaid)
    const sickFull = Math.min(15, sickDays);
    const sickHalf = Math.min(30, Math.max(0, sickDays - 15));
    const sickUnpaid = Math.min(45, Math.max(0, sickDays - 45));

    return {
      entitlement,
      carryForward: Math.min(15, Number(bal.carryForward || 0)),
      annualUsed,
      annualReserved,
      available,
      sickDays, sickFull, sickHalf, sickUnpaid,
      emergencyDays,
      unpaidDays,
      pendingCount,
      hrConfirmed: Boolean(bal.hrConfirmed)
    };
  }

  // Sales calculation logic (Page 15: missing months stay "Not entered", never 0)
  function getSalesMetrics(salespersonId, yearStr, period) {
    const yr = String(yearStr || '2027');
    if (!STATE.salesData[yr]) STATE.salesData[yr] = createEmptySalesYear();
    const rec = STATE.salesData[yr][salespersonId] || { annualTarget: null, monthlyTargets: Array(12).fill(null), monthlyActuals: Array(12).fill(null) };

    const ranges = {
      'Full year': [0, 11],
      'Q1': [0, 2],
      'Q2': [3, 5],
      'Q3': [6, 8],
      'Q4': [9, 11]
    };
    const [mStart, mEnd] = ranges[period || 'Full year'] || [0, 11];

    let targetSum = 0, targetCount = 0;
    let actualSum = 0, actualCount = 0;
    const rows = [];

    for (let m = mStart; m <= mEnd; m++) {
      const mt = rec.monthlyTargets[m];
      const ma = rec.monthlyActuals[m];
      const hasT = mt !== null && mt !== '' && !isNaN(Number(mt));
      const hasA = ma !== null && ma !== '' && !isNaN(Number(ma));
      if (hasT) { targetSum += Number(mt); targetCount++; }
      if (hasA) { actualSum += Number(ma); actualCount++; }
      const ach = (hasT && hasA && Number(mt) > 0) ? (Number(ma) / Number(mt)) * 100 : null;
      rows.push({
        monthIndex: m,
        month: MONTHS[m],
        target: hasT ? Number(mt) : null,
        actual: hasA ? Number(ma) : null,
        achievement: ach
      });
    }

    const totalTarget = (period === 'Full year' && rec.annualTarget !== null && rec.annualTarget !== '')
      ? Number(rec.annualTarget)
      : (targetCount > 0 ? targetSum : null);
    const totalActual = actualCount > 0 ? actualSum : null;
    const remaining = (totalTarget !== null && totalActual !== null) ? totalTarget - totalActual : null;
    const achievement = (totalTarget !== null && totalActual !== null && totalTarget > 0)
      ? (totalActual / totalTarget) * 100
      : null;

    return { totalTarget, totalActual, remaining, achievement, recordedMonths: actualCount, rows };
  }

  function getTodayAttendance(salespersonId) {
    const today = todayIso();
    return STATE.attendance.find(a => a.salespersonId === salespersonId && a.date === today) || null;
  }

  // 9 Automatic Employee Statuses:
  // Not Started | In Office | Field Work | In Meeting | On Break | On Leave | Work Completed | GPS Unavailable | Offline
  function getEmployeeStatus(salespersonId, liveGpsState) {
    const today = todayIso();
    const onLeave = STATE.leaveRequests.find(r => r.salespersonId === salespersonId && r.status === 'Approved' && r.startDate <= today && r.endDate >= today);
    if (onLeave) return { code: 'leave', label: 'On Leave', detail: onLeave.type, dot: 'dot-amber', badge: 'badge-amber' };

    const att = getTodayAttendance(salespersonId);
    if (!att) return { code: 'not_started', label: 'Not Started', detail: 'No check-in today', dot: 'dot-slate', badge: 'badge-slate' };
    if (att.endTime) return { code: 'done', label: 'Work Completed', detail: `${att.startTime} – ${att.endTime}`, dot: 'dot-slate', badge: 'badge-slate' };

    if (navigator.onLine === false) return { code: 'offline', label: 'Offline', detail: 'Last sync: ' + (STATE.lastSyncAt || 'Local'), dot: 'dot-slate', badge: 'badge-slate' };

    const openBreak = (att.breaks || []).find(b => !b.end);
    if (openBreak) return { code: 'break', label: 'On Break', detail: 'Since ' + openBreak.start, dot: 'dot-amber', badge: 'badge-amber' };

    const activeMtg = STATE.activeMeetings && STATE.activeMeetings[salespersonId];
    if (activeMtg) return { code: 'meeting', label: 'In Meeting', detail: activeMtg.customerName || ('Since ' + activeMtg.startTime), dot: 'dot-blue', badge: 'badge-blue' };

    if (liveGpsState && (liveGpsState.status === 'denied' || liveGpsState.status === 'unavailable')) {
      return { code: 'gps_unavailable', label: 'GPS Unavailable', detail: att.lastLocationLabel || 'Permission/signal needed', dot: 'dot-amber', badge: 'badge-red' };
    }

    const isField = att.workLocation === 'Field' || att.insideOffice === false;
    if (isField) return { code: 'field', label: 'Field Work', detail: att.lastLocationLabel || ('Since ' + att.startTime), dot: 'dot-green', badge: 'badge-green' };
    return { code: 'office', label: 'In Office', detail: 'Checked in ' + att.startTime, dot: 'dot-green', badge: 'badge-green' };
  }

  // Non-overlapping daily duration calculation (Office + Travel + Meeting + Break <= Elapsed)
  function computeWorkdaySummary(att) {
    if (!att || !att.startTime) {
      return { elapsed: 0, office: 0, outside: 0, travel: 0, meeting: 0, breakMins: 0, net: 0, travelKm: 0 };
    }
    const endRef = att.endTime || nowTimeHm();
    const elapsed = Math.max(0, minsBetween(att.startTime, endRef));
    const breakMins = Math.min(elapsed, (att.breaks || []).reduce((acc, b) => acc + minsBetween(b.start, b.end || endRef), 0));
    const meetingMins = Math.min(Math.max(0, elapsed - breakMins), Number(att.meetingMinutes || 0));
    const rawOutside = Math.min(elapsed, Number(att.outsideMinutes || 0) + meetingMins);
    const outside = Math.min(elapsed, Math.max(meetingMins, rawOutside));
    const travel = Math.max(0, Math.min(outside - meetingMins, Number(att.travelMinutes || (outside - meetingMins))));
    const office = Math.max(0, elapsed - outside - Math.max(0, breakMins - Math.max(0, outside - meetingMins - travel)));
    const travelKm = Number(((Number(att.travelDistanceM || 0)) / 1000).toFixed(2));
    // Per IKAN policy: flexible lunch break is included in working hours (zero lunch deduction)
    const net = elapsed;
    return { elapsed, office, outside, travel, meeting: meetingMins, breakMins, net, travelKm };
  }

  // Smart Notifications Engine
  function getSmartAlerts(user, liveGpsState) {
    if (!user) return [];
    const cfg = (STATE.settings && STATE.settings.notificationsConfig) || DEFAULT_SETTINGS.notificationsConfig;
    const alerts = [];
    const today = todayIso();
    const hm = nowTimeHm();
    const dayOfWeek = nowUae().getUTCDay();
    const isWorkday = !(STATE.settings.weeklyOffDays || [0, 6]).includes(dayOfWeek);
    const isStaff = user.role === 'salesperson';
    const scopeIds = isStaff ? [user.id] : SALES_TEAM.map(s => s.id);

    if (cfg.syncFailure && STATE.lastSyncError) {
      alerts.push({ level: 'red', title: 'Sync Notice', text: STATE.lastSyncError });
    }

    scopeIds.forEach(spId => {
      const sp = SALES_TEAM.find(s => s.id === spId);
      const name = sp ? sp.name : spId;
      const onLeave = STATE.leaveRequests.some(r => r.salespersonId === spId && r.status === 'Approved' && r.startDate <= today && r.endDate >= today);
      const att = getTodayAttendance(spId);

      if (cfg.forgottenCheckIn && isWorkday && !onLeave && !att && hm > '07:15' && hm < '16:30') {
        alerts.push({ level: 'amber', title: isStaff ? 'Check-In Reminder' : `${name} Not Checked In`, text: isStaff ? 'Shift started at 07:00 — remember to tap Start Work.' : `${name} has not started work today (after 07:15).` });
      }
      if (cfg.forgottenCheckOut && att && !att.endTime && hm > '16:45') {
        alerts.push({ level: 'amber', title: isStaff ? 'Check-Out Reminder' : `${name} Still Checked In`, text: isStaff ? 'Shift ended at 16:30 — remember to tap End Work.' : `${name} has not ended work yet (past 16:45).` });
      }
      if (cfg.gpsDisabled && isStaff && att && !att.endTime && liveGpsState && (liveGpsState.status === 'denied' || liveGpsState.status === 'unavailable')) {
        alerts.push({ level: 'red', title: 'GPS Disabled / Unavailable', text: liveGpsState.note || 'Enable location permissions for live geofence tracking.' });
      }
      const pendReps = (STATE.pendingReports || []).filter(r => r.salespersonId === spId);
      if (cfg.pendingReports && pendReps.length) {
        alerts.push({ level: 'blue', title: isStaff ? `${pendReps.length} Pending Meeting Report(s)` : `${name}: ${pendReps.length} Pending Report(s)`, text: 'Unfinished meeting draft waiting to be submitted.' });
      }
    });

    if (cfg.tasks) {
      const in2Days = new Date(Date.parse(today + 'T00:00:00Z') + 2 * 86400000).toISOString().slice(0, 10);
      const myTasks = STATE.tasks.filter(t => scopeIds.includes(t.salespersonId) && t.status !== 'Completed');
      const overdue = myTasks.filter(t => t.dueDate && t.dueDate < today);
      const upcoming = myTasks.filter(t => t.dueDate && t.dueDate >= today && t.dueDate <= in2Days);
      if (overdue.length) alerts.push({ level: 'red', title: `${overdue.length} Overdue Task(s)`, text: overdue.slice(0, 2).map(t => t.title).join(' · ') });
      if (upcoming.length) alerts.push({ level: 'blue', title: `${upcoming.length} Upcoming Task(s)`, text: upcoming.slice(0, 2).map(t => `${t.title} (${fmtDate(t.dueDate)})`).join(' · ') });
    }

    if (cfg.leave) {
      const recentNtf = STATE.notifications.filter(n =>
        (isStaff && n.targetRole === 'salesperson' && n.targetUserId === user.id) ||
        (!isStaff && n.targetRole === 'management')
      ).slice(0, 4);
      recentNtf.forEach(n => alerts.push({ level: 'green', title: 'Update', text: `${n.text} (${n.createdAt})` }));
    }

    return alerts;
  }

  function addNotification(targetRole, targetUserId, text) {
    STATE.notifications.unshift({
      id: uid('ntf'),
      targetRole,
      targetUserId: targetUserId || '',
      text,
      createdAt: nowUae().toISOString().replace('T', ' ').slice(0, 16) + ' UAE',
      read: false
    });
    if (STATE.notifications.length > 100) STATE.notifications.length = 100;
  }

  function saveSession(user) {
    if (!user) { sessionStorage.removeItem(SESSION_KEY); return; }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }
  function loadSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
  }

  // Live cross-tab sync when Sales Portal and Management Dashboard are open side by side
  global.addEventListener && global.addEventListener('storage', function (ev) {
    if (ev.key === STORAGE_KEY) {
      STATE = loadState();
      if (global.IKAN_APP && global.IKAN_APP.render) global.IKAN_APP.render();
    }
  });

  global.IKAN_DATA = {
    PORTAL_MODE,
    ASSETS,
    SALES_TEAM,
    MANAGEMENT_USERS,
    COMPANY_TYPES,
    MEETING_TYPES,
    MONTHS,
    getState: () => STATE,
    saveState,
    resetDemoState,
    authenticate,
    quickLoginUser,
    saveSession,
    loadSession,
    pushSyncPayload,
    pullSyncPayload,
    todayIso,
    nowTimeHm,
    fmtDate,
    fmtDateFull,
    fmtAed,
    fmtNum,
    esc,
    uid,
    calcLateMinutes,
    minsBetween,
    fmtDuration,
    distanceMetres,
    uaeAnnualEntitlement,
    calendarDays,
    getLeaveSummary,
    getSalesMetrics,
    getTodayAttendance,
    getEmployeeStatus,
    computeWorkdaySummary,
    getSmartAlerts,
    addNotification,
    createEmptySalesYear
  };
})(window);
