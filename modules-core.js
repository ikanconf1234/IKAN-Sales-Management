/* IKAN Sales & Employee Management System — Core Modules (00–05) */
(function (global) {
  'use strict';

  const D = global.IKAN_DATA;

  function toast(msg, isErr) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'toast' + (isErr ? ' err' : '');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 220); }, 3400);
  }

  function openModal(title, bodyHtml) {
    const dlg = document.getElementById('ikan-modal');
    if (!dlg) return;
    dlg.innerHTML = `
      <div class="between mb-12">
        <h2>${D.esc(title)}</h2>
        <button type="button" class="btn-sm" onclick="document.getElementById('ikan-modal').close()">Close</button>
      </div>
      <div style="border-top:1px solid var(--border);padding-top:14px">${bodyHtml}</div>
    `;
    dlg.showModal();
  }

  function avatarHtml(salespersonId, sizeClass) {
    const sp = D.SALES_TEAM.find(s => s.id === salespersonId);
    const src = D.ASSETS && D.ASSETS['photo_' + salespersonId];
    if (src) return `<img class="avatar ${sizeClass || ''}" src="${src}" alt="${D.esc(sp ? sp.name : salespersonId)}">`;
    const initials = sp ? sp.name.slice(0, 2).toUpperCase() : 'IK';
    return `<span class="avatar-initials ${sizeClass || ''}">${initials}</span>`;
  }

  function logoHtml(heightPx) {
    const src = D.ASSETS && D.ASSETS.logo;
    if (src) return `<img class="logo-img" style="height:${heightPx || 28}px" src="${src}" alt="IKAN">`;
    return `<strong style="font-size:20px;letter-spacing:1px;color:#ca1933">IKAN</strong>`;
  }

  // Interactive SVG GPS Coordinate Map (works online and offline, plots IKAN Office + geofence + real pins)
  function renderGeoMap(points, opts) {
    const st = D.getState();
    const o = opts || {};
    const officeLat = Number(st.settings.officeLat || 25.1080264);
    const officeLng = Number(st.settings.officeLng || 55.2265437);
    const radiusM = Number(st.settings.geofenceRadiusM || 100);

    const validPts = (points || []).filter(p => p.lat && p.lng && !isNaN(Number(p.lat)) && !isNaN(Number(p.lng))).slice(0, 14);
    const all = [{ lat: officeLat, lng: officeLng, isOffice: true, label: st.settings.officeName || 'IKAN Office' }, ...validPts];

    let minLat = Math.min(...all.map(p => Number(p.lat)));
    let maxLat = Math.max(...all.map(p => Number(p.lat)));
    let minLng = Math.min(...all.map(p => Number(p.lng)));
    let maxLng = Math.max(...all.map(p => Number(p.lng)));

    const padLat = Math.max(0.012, (maxLat - minLat) * 0.25);
    const padLng = Math.max(0.018, (maxLng - minLng) * 0.25);
    minLat -= padLat; maxLat += padLat;
    minLng -= padLng; maxLng += padLng;

    const W = 640, H = 290;
    const proj = (lat, lng) => ({
      x: 42 + ((Number(lng) - minLng) / Math.max(0.0001, maxLng - minLng)) * (W - 84),
      y: H - 40 - ((Number(lat) - minLat) / Math.max(0.0001, maxLat - minLat)) * (H - 80)
    });

    const offXY = proj(officeLat, officeLng);
    const pinXYs = validPts.map(p => ({ ...p, ...proj(p.lat, p.lng) }));

    // Decorative road grid blocks matching PDF style
    const blockColor = o.dark ? 'rgba(255,255,255,0.045)' : 'rgba(148,176,204,0.22)';
    const roadColor = o.dark ? 'rgba(148,184,218,0.16)' : 'rgba(255,255,255,0.72)';
    const routeColor = o.dark ? '#60a5fa' : '#2563eb';

    let routePath = '';
    if (pinXYs.length) {
      const seq = [offXY, ...pinXYs.slice(0, 6)];
      routePath = seq.map((pt, i) => (i === 0 ? 'M' : 'L') + pt.x.toFixed(1) + ',' + pt.y.toFixed(1)).join(' ');
    }

    const labelFill = o.dark ? '#0b1f34' : '#ffffff';
    const labelText = o.dark ? '#e6f1fc' : '#0f253a';
    const labelStroke = o.dark ? 'rgba(148,184,218,0.35)' : '#cfdbe8';

    return `
      <div class="map-canvas ${o.dark ? 'dark-map' : ''}" style="${o.height ? 'height:' + o.height + 'px' : ''}">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-label="IKAN Location Map">
          <g fill="${blockColor}">
            <rect x="24" y="22" width="135" height="68" rx="8"/>
            <rect x="180" y="22" width="150" height="68" rx="8"/>
            <rect x="352" y="22" width="140" height="68" rx="8"/>
            <rect x="512" y="22" width="104" height="68" rx="8"/>
            <rect x="24" y="110" width="135" height="72" rx="8"/>
            <rect x="180" y="110" width="150" height="72" rx="8"/>
            <rect x="352" y="110" width="140" height="72" rx="8"/>
            <rect x="512" y="110" width="104" height="72" rx="8"/>
            <rect x="24" y="202" width="135" height="64" rx="8"/>
            <rect x="180" y="202" width="150" height="64" rx="8"/>
            <rect x="352" y="202" width="140" height="64" rx="8"/>
            <rect x="512" y="202" width="104" height="64" rx="8"/>
          </g>
          <g stroke="${roadColor}" stroke-width="5">
            <line x1="0" y1="100" x2="${W}" y2="100"/>
            <line x1="0" y1="192" x2="${W}" y2="192"/>
            <line x1="170" y1="0" x2="170" y2="${H}"/>
            <line x1="342" y1="0" x2="342" y2="${H}"/>
            <line x1="502" y1="0" x2="502" y2="${H}"/>
          </g>
          ${routePath ? `<path d="${routePath}" fill="none" stroke="${routeColor}" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>` : ''}
          <!-- IKAN Office Geofence Ring -->
          <circle cx="${offXY.x.toFixed(1)}" cy="${offXY.y.toFixed(1)}" r="34" fill="rgba(22,163,74,0.13)" stroke="#16a34a" stroke-width="2" stroke-dasharray="5 4"/>
          <circle cx="${offXY.x.toFixed(1)}" cy="${offXY.y.toFixed(1)}" r="7" fill="#16a34a" stroke="#ffffff" stroke-width="2.5"/>
          <g transform="translate(${Math.min(W - 110, Math.max(10, offXY.x - 46)).toFixed(1)}, ${Math.min(H - 36, offXY.y + 13).toFixed(1)})">
            <rect width="98" height="21" rx="5" fill="${labelFill}" stroke="${labelStroke}"/>
            <text x="49" y="14" text-anchor="middle" font-size="10" font-weight="700" fill="${labelText}">IKAN OFFICE</text>
          </g>
          ${pinXYs.map((p, idx) => {
            const safeLabel = D.esc((p.label || 'Visit').slice(0, 18));
            const bx = Math.min(W - 122, Math.max(8, p.x - 54));
            const by = Math.max(8, p.y - 31);
            return `
              <g>
                <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${idx < 3 ? 6.5 : 4.8}" fill="${p.color || '#2563eb'}" stroke="#ffffff" stroke-width="2"/>
                ${idx < 4 ? `
                  <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="112" height="20" rx="5" fill="${labelFill}" stroke="${labelStroke}"/>
                  <text x="${(bx + 56).toFixed(1)}" y="${(by + 13.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${labelText}">${safeLabel}</text>
                ` : ''}
              </g>
            `;
          }).join('')}
        </svg>
        <div class="map-legend">
          <span class="map-chip">Office geofence: ${radiusM}m (${officeLat.toFixed(4)}, ${officeLng.toFixed(4)})</span>
          <a class="map-chip" target="_blank" rel="noreferrer" href="${D.esc(st.settings.officeMapsUrl)}">Open Google Maps ↗</a>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 00 · ANIMATED LOGIN SCREEN (Page 3 & 4)
  // =========================================================
  function renderLogin(ctx) {
    const err = ctx.loginError || '';
    const isCloudLive = Boolean(D.getState().settings.appsScriptUrl);
    const mode = D.PORTAL_MODE || 'unified';
    const isSalesOnly = mode === 'sales';
    const isMgmtOnly = mode === 'management';
    const portalHeading = isSalesOnly
      ? 'Sales Team<br>Portal'
      : (isMgmtOnly ? 'Management<br>Dashboard' : 'Sales &amp; Employee<br>Management System');
    const portalDesc = isSalesOnly
      ? 'Less Manual Work. More Productivity.'
      : (isMgmtOnly
        ? 'One Platform. Complete Tracking.'
        : 'One connected workspace for daily sales activity, attendance, GPS visits, leave management, and team performance.');
    const signInSub = isSalesOnly
      ? 'Sign in with your IKAN salesperson credentials'
      : (isMgmtOnly ? 'Sign in with your IKAN management credentials' : 'Sign in to your IKAN workspace');

    return `
      <div class="login-shell">
        <div class="login-bg-orb a"></div>
        <div class="login-bg-orb b"></div>
        <div class="login-card">
          <div class="login-brand-pane">
            <div>
              <div class="logo-box">${logoHtml(32)}</div>
              <div class="login-accent-line"></div>
              <h1>${portalHeading}</h1>
              <p>${portalDesc}</p>
            </div>
            <div class="login-bars" aria-hidden="true">
              ${[28, 44, 34, 60, 52, 78, 96].map((h, i) => `<span style="height:${h}%;animation-delay:${i * 70}ms"></span>`).join('')}
            </div>
          </div>
          <div class="login-form-pane">
            <h2>Welcome back</h2>
            <p class="sub">${signInSub}</p>
            ${err ? `<div class="login-error" role="alert">${D.esc(err)}</div>` : ''}
            <form id="ikan-login-form" onsubmit="IKAN_APP.handleLogin(event)">
              <div class="field">
                <label for="login-id">${isMgmtOnly ? 'Management ID / Email' : 'Employee ID / Email'}</label>
                <input id="login-id" name="identifier" type="text" autocomplete="username" placeholder="Enter email or username" required>
              </div>
              <div class="field">
                <label for="login-pw">Password</label>
                <input id="login-pw" name="password" type="password" autocomplete="current-password" placeholder="Enter password" required>
              </div>
              <div class="between mb-16" style="font-size:12.5px;color:#9eb8d2">
                <label class="row" style="gap:6px;cursor:pointer;color:#b8cfe5">
                  <input type="checkbox" name="remember" checked style="width:auto;margin:0"> Remember me
                </label>
                <span>${isSalesOnly ? 'Sales team access' : (isMgmtOnly ? 'Authorized management' : 'Role detected automatically')}</span>
              </div>
              <button type="submit" class="btn-red btn-lg" style="width:100%">Sign In</button>
            </form>
            ${!isCloudLive ? `
              <div class="login-preview-bar">
                <small style="color:#96b2ce;display:block">Local preview quick switch (demo password: <code>ikan123</code>)</small>
                ${!isMgmtOnly ? `
                  <div class="quick-role-grid">
                    ${D.SALES_TEAM.map(s => `
                      <button type="button" class="quick-role-btn" onclick="IKAN_APP.quickSwitch('${s.id}')">
                        ${avatarHtml(s.id, 'avatar-sm')}
                        <span>${D.esc(s.name)}</span>
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
                ${!isSalesOnly ? `
                  <div class="quick-mgmt-row">
                    <button type="button" class="quick-role-btn" style="flex-direction:row" onclick="IKAN_APP.quickSwitch('shylesh')">Shylesh · Manager</button>
                    <button type="button" class="quick-role-btn" style="flex-direction:row" onclick="IKAN_APP.quickSwitch('binoy')">Binoy · Owner</button>
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>
        </div>
        <p class="login-footer-note">IKAN Internal Workspace · ${isSalesOnly ? 'Sales Team Portal' : (isMgmtOnly ? 'Management Portal' : 'Authorized employees &amp; management only')}</p>
      </div>
    `;
  }

  // =========================================================
  // SALESPERSON OVERVIEW (4-Action Dynamic Employee Dashboard — Sections 1–4)
  // =========================================================
  function fmtElapsedLive(startHm, endHm) {
    if (!startHm) return '00:00:00';
    const [h1, m1] = startHm.split(':').map(Number);
    const nowU = new Date(Date.now() + 4 * 3600 * 1000);
    let totalSec;
    if (endHm) {
      const [h2, m2] = endHm.split(':').map(Number);
      totalSec = Math.max(0, ((h2 * 60 + m2) - (h1 * 60 + m1)) * 60);
    } else {
      const curSec = nowU.getUTCHours() * 3600 + nowU.getUTCMinutes() * 60 + nowU.getUTCSeconds();
      totalSec = Math.max(0, curSec - (h1 * 3600 + m1 * 60));
    }
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  function fmtMeetingElapsed(startedAtMs) {
    if (!startedAtMs) return '00:00:00';
    const sec = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
    const hh = String(Math.floor(sec / 3600)).padStart(2, '0');
    const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  let LIVE_CLOCK_TIMER = null;
  function startLiveTimers() {
    if (LIVE_CLOCK_TIMER) return;
    LIVE_CLOCK_TIMER = setInterval(() => {
      const user = global.IKAN_APP && global.IKAN_APP.getUser();
      if (!user || user.role !== 'salesperson') return;
      const att = D.getTodayAttendance(user.id);
      const wt = document.getElementById('live-work-timer');
      if (wt && att && !att.endTime) wt.textContent = fmtElapsedLive(att.startTime, '');
      const mt = document.getElementById('live-meeting-timer');
      const activeMtg = D.getState().activeMeetings && D.getState().activeMeetings[user.id];
      if (mt && activeMtg) mt.textContent = fmtMeetingElapsed(activeMtg.startedAtMs);
    }, 1000);
  }

  function renderSalesOverview(ctx) {
    startLiveTimers();
    const st = D.getState();
    const spId = ctx.user.id;
    const spName = ctx.user.name;
    const today = D.todayIso();
    const att = D.getTodayAttendance(spId);
    const activeMtg = st.activeMeetings && st.activeMeetings[spId];
    const openBreak = att && !att.endTime && (att.breaks || []).find(b => !b.end);
    const status = D.getEmployeeStatus(spId, LAST_GPS_STATE);
    const todayVisits = st.visits.filter(v => v.salespersonId === spId && v.date === today);
    const pendingReps = (st.pendingReports || []).filter(r => r.salespersonId === spId);
    const openTasks = st.tasks.filter(t => t.salespersonId === spId && t.status !== 'Completed');
    const leaveSum = D.getLeaveSummary(spId, '2027');
    const summary = D.computeWorkdaySummary(att);

    const mapPins = [
      ...st.gpsLogs.filter(g => g.salespersonId === spId && g.date === today).slice(0, 6).map(g => ({ lat: g.lat, lng: g.lng, label: g.label || 'GPS Check', color: '#16a34a' })),
      ...todayVisits.filter(v => v.latitude && v.longitude).map(v => ({ lat: v.latitude, lng: v.longitude, label: v.companyName, color: '#2563eb' }))
    ];

    const hour = Number(D.nowTimeHm().slice(0, 2));
    const greeting = hour < 12 ? 'Good morning' : (hour < 17 ? 'Good afternoon' : 'Good evening');
    const gpsSummaryText = status.code === 'leave'
      ? 'Tracking paused (On Leave)'
      : (!att ? 'Starts automatically on Start Work' : (att.endTime ? 'Stopped (Work Completed)' : (LAST_GPS_STATE.note || (att.lastLocationLabel || 'GPS active'))));

    // Dynamic Primary Action Buttons (Section 1 & 4 — only show relevant actions!)
    function primaryButtonsHtml(largeMobile) {
      const sz = largeMobile ? 'btn-lg' : '';
      if (status.code === 'leave') {
        return `<span class="badge badge-amber">Approved Leave Today · Tracking Off</span>`;
      }
      if (!att) {
        return `<button type="button" class="btn-green btn-lg" onclick="IKAN_CORE.startWork()">Start Work</button>`;
      }
      if (att.endTime) {
        return `<span class="badge badge-slate">Work Completed (${att.startTime} – ${att.endTime})</span>`;
      }
      if (activeMtg) {
        return `<button type="button" class="btn-green btn-lg" onclick="IKAN_CORE.finishMeeting()">Finish &amp; Submit Meeting</button>`;
      }
      if (openBreak) {
        return `<button type="button" class="btn-green btn-lg" onclick="IKAN_CORE.toggleBreak()">End Break (${openBreak.start})</button>`;
      }
      return `
        <button type="button" class="btn-primary ${sz}" style="border-color:rgba(255,255,255,0.28)" onclick="IKAN_CORE.openStartMeetingModal()">Start Meeting</button>
        <button type="button" class="topbar-btn" onclick="IKAN_CORE.toggleBreak()">Start Break</button>
        <button type="button" class="btn-red ${sz}" onclick="IKAN_CORE.endWork()">End Work</button>
      `;
    }

    return `
      <!-- Mobile Dynamic Control Card -->
      <div class="mobile-quick-card">
        <div class="mobile-quick-head between">
          <div>
            <strong>IKAN</strong>
            <div style="font-size:12px;color:#b8cfe5">${D.esc(spName.toUpperCase())} · Sales</div>
          </div>
          <span class="badge ${status.badge}">${D.esc(status.label)}</span>
        </div>
        <div class="mobile-quick-body">
          <div class="between">
            <div>
              <small>Working Timer</small>
              <div style="font-size:26px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--navy-900)">${att ? fmtElapsedLive(att.startTime, att.endTime) : '00:00:00'}</div>
            </div>
            <div style="text-align:right">
              <small>Check-in</small>
              <div style="font-weight:700">${att ? att.startTime : '—'}</div>
            </div>
          </div>
          ${activeMtg ? `<div style="background:var(--blue-100);color:#1d5d96;padding:8px 12px;border-radius:8px;font-size:13px;font-weight:600">In Meeting: ${D.esc(activeMtg.customerName || 'Customer')} · ${fmtMeetingElapsed(activeMtg.startedAtMs)}</div>` : ''}
          ${primaryButtonsHtml(true)}
        </div>
      </div>

      <!-- Desktop Dynamic Hero Control (Only shows active relevant actions) -->
      <div class="card card-dark between mb-16 hide-mobile">
        <div class="row">
          ${avatarHtml(spId, 'avatar-lg')}
          <div>
            <div class="row" style="gap:8px">
              <h2 style="font-size:21px">${greeting}, ${D.esc(spName)}</h2>
              <span class="badge ${status.badge}"><span class="dot ${status.dot}"></span>${D.esc(status.label)}</span>
            </div>
            <small>
              ${activeMtg
                ? `In Meeting with <strong>${D.esc(activeMtg.customerName || 'Customer')}</strong> · Elapsed: <strong id="live-meeting-timer" style="font-variant-numeric:tabular-nums">${fmtMeetingElapsed(activeMtg.startedAtMs)}</strong>`
                : `GPS: ${D.esc(gpsSummaryText)}${st.lastSyncAt ? ' · Last sync ' + D.esc(st.lastSyncAt) : ''}`}
            </small>
          </div>
        </div>
        <div class="row">${primaryButtonsHtml(false)}</div>
      </div>

      <!-- Pending Meeting Reports Banner (if any unfinished draft exists) -->
      ${pendingReps.length ? `
        <div class="card mb-16" style="border-left:4px solid var(--amber-700);background:#fffbeb">
          <div class="between">
            <div>
              <strong>${pendingReps.length} Pending Meeting Report(s)</strong>
              <div class="muted">Finished meeting waiting for details &amp; submission: ${D.esc(pendingReps.map(r => r.companyName || 'Unnamed customer').join(', '))}</div>
            </div>
            <button type="button" class="btn-primary btn-sm" onclick="IKAN_CORE.resumePendingReport('${D.esc(pendingReps[0].id)}')">Complete &amp; Submit →</button>
          </div>
        </div>
      ` : ''}

      <!-- Essential Daily KPI Cards (Section 4) -->
      <div class="grid-6 mb-16">
        <div class="kpi-card">
          <span class="kpi-label">Work Timer</span>
          <span class="kpi-val" id="live-work-timer" style="font-size:21px;font-variant-numeric:tabular-nums">${att ? fmtElapsedLive(att.startTime, att.endTime) : '00:00:00'}</span>
          <span class="kpi-sub">${att && att.endTime ? 'Completed' : (att ? 'Running live' : 'Not started')}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Check-In</span>
          <span class="kpi-val" style="font-size:22px">${att ? att.startTime : '—'}</span>
          <span class="kpi-sub">${att ? (att.lateMinutes > 0 ? `<span style="color:var(--red-600);font-weight:700">${att.lateMinutes}m late</span>` : 'On time') : 'Shift 07:00'}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Today’s Meetings</span>
          <span class="kpi-val" style="font-size:22px">${String(todayVisits.length).padStart(2, '0')}</span>
          <span class="kpi-sub">Submitted today</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Pending Reports</span>
          <span class="kpi-val" style="font-size:22px;color:${pendingReps.length ? 'var(--amber-700)' : 'inherit'}">${String(pendingReps.length).padStart(2, '0')}</span>
          <span class="kpi-sub">${pendingReps.length ? 'Drafts saved' : 'All caught up'}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Pending Tasks</span>
          <span class="kpi-val" style="font-size:22px">${String(openTasks.length).padStart(2, '0')}</span>
          <span class="kpi-sub">${openTasks.filter(t => t.dueDate && t.dueDate < today).length} overdue</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Leave Balance</span>
          <span class="kpi-val" style="font-size:22px">${leaveSum.available}d</span>
          <span class="kpi-sub">${leaveSum.hrConfirmed ? 'HR verified' : 'Pending HR'}</span>
        </div>
      </div>

      <!-- Daily Activity Summary (shown clearly when shift ended or on duty) + Live Map -->
      <div class="grid-asymmetric">
        <div class="card">
          <div class="between mb-12">
            <div>
              <h2>Live location</h2>
              <small>${D.esc(gpsSummaryText)}</small>
            </div>
            <button type="button" class="btn-sm" onclick="IKAN_APP.nav('location')">Activity timeline →</button>
          </div>
          ${renderGeoMap(mapPins, { height: 245 })}
        </div>

        <div class="card stack" style="align-content:start">
          <div class="between">
            <h2>Today’s summary</h2>
            <span class="badge badge-blue">${D.fmtDate(today)}</span>
          </div>
          <div class="grid-2" style="gap:10px">
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Office</span><strong>${D.fmtDuration(summary.office)}</strong></div>
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Meetings</span><strong>${D.fmtDuration(summary.meeting)}</strong></div>
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Travel</span><strong>${D.fmtDuration(summary.travel)}${summary.travelKm > 0 ? ` · ${summary.travelKm} km` : ''}</strong></div>
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Break (Incl.)</span><strong>${D.fmtDuration(summary.breakMins)}</strong></div>
          </div>
          <div style="border-top:1px solid var(--border);padding-top:10px" class="stack">
            ${todayVisits.length
              ? todayVisits.slice(0, 4).map((v, i) => `
                <div class="between" style="font-size:13px">
                  <strong>Meeting ${String(todayVisits.length - i).padStart(2, '0')}</strong>
                  <span>${D.esc(v.companyName)}</span>
                </div>
              `).join('')
              : `<small class="muted">No meetings submitted yet today. Use <strong>Start Meeting</strong> above when arriving at a customer.</small>`}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 01 · DAILY WORK ATTENDANCE (Page 6)
  // =========================================================
  function computeAttendanceDurations(att) {
    return D.computeWorkdaySummary(att);
  }

  function renderAttendance(ctx) {
    const st = D.getState();
    const isStaff = ctx.user.role === 'salesperson';
    const targetIds = isStaff ? [ctx.user.id] : (ctx.selectedPerson ? [ctx.selectedPerson] : D.SALES_TEAM.map(s => s.id));
    const focusId = isStaff ? ctx.user.id : (ctx.selectedPerson || D.SALES_TEAM[0].id);
    const att = D.getTodayAttendance(focusId);
    const dur = computeAttendanceDurations(att);
    const openBreak = att && (att.breaks || []).find(b => !b.end);
    const today = D.todayIso();

    return `
      <div class="grid-asymmetric mb-16">
        <div class="card">
          <div class="between mb-12">
            <div>
              <h2>Daily Work Control</h2>
              <small>${D.fmtDateFull(today)} · ${D.esc((D.SALES_TEAM.find(s => s.id === focusId) || {}).name || '')}</small>
            </div>
            <span class="badge ${att && !att.endTime ? 'badge-green' : 'badge-slate'}">${att ? (att.endTime ? 'Shift ended' : 'On duty') : 'Off duty'}</span>
          </div>

          <div class="grid-3 mb-16">
            <div class="kpi-card" style="padding:12px">
              <span class="kpi-label">Attendance date</span>
              <strong>${D.fmtDate(today)}</strong>
            </div>
            <div class="kpi-card" style="padding:12px">
              <span class="kpi-label">Current status</span>
              <strong>${D.esc(D.getEmployeeStatus(focusId).label)}</strong>
            </div>
            <div class="kpi-card" style="padding:12px">
              <span class="kpi-label">Tracking status</span>
              <strong>${att && !att.endTime ? (att.lastGpsOk ? 'GPS Active' : 'GPS standby / manual') : 'Inactive'}</strong>
            </div>
            <div class="kpi-card" style="padding:12px">
              <span class="kpi-label">Check-in</span>
              <strong>${att ? att.startTime : 'Not yet'}</strong>
            </div>
            <div class="kpi-card" style="padding:12px">
              <span class="kpi-label">Work location</span>
              <strong>${att ? D.esc(att.workLocation || 'Office & field') : '—'}</strong>
            </div>
            <div class="kpi-card" style="padding:12px">
              <span class="kpi-label">Check-out</span>
              <strong>${att && att.endTime ? att.endTime : 'Not yet'}</strong>
            </div>
          </div>

          <div class="grid-3 mb-12">
            <div class="kpi-card" style="padding:12px">
              <span class="kpi-label">Office hours</span>
              <span class="kpi-val" style="font-size:22px">${D.fmtDuration(dur.office)}</span>
            </div>
            <div class="kpi-card" style="padding:12px">
              <span class="kpi-label">Outside elapsed</span>
              <span class="kpi-val" style="font-size:22px">${D.fmtDuration(dur.outside)}</span>
            </div>
            <div class="kpi-card" style="padding:12px">
              <span class="kpi-label">Net work (lunch incl.)</span>
              <span class="kpi-val" style="font-size:22px;color:var(--green-700)">${D.fmtDuration(dur.net)}</span>
            </div>
          </div>

          <div style="background:var(--green-100);color:var(--green-700);padding:10px 14px;border-radius:9px;font-size:13px;font-weight:600">
            ${isStaff ? 'Use Start Work / End Work on Overview — hours, GPS geofence & late minutes calculate automatically here.' : 'Time, GPS geofence status, and late calculations update automatically when work is started or ended.'}
          </div>
        </div>

        <div class="stack">
          <div class="card">
            <h2 class="mb-12">Rules &amp; IKAN Working Policy</h2>
            <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px;font-size:13.5px;color:#2c445c">
              <li><strong>Shift:</strong> Monday to Friday, <strong>07:00 – 16:30</strong> (9h 30m). Saturday &amp; Sunday off.</li>
              <li><strong>Flexible lunch:</strong> Included in working hours (no lunch time deduction).</li>
              <li><strong>15-minute morning grace:</strong> Check-in through <strong>07:15</strong> has 0 deduction. From <strong>07:16</strong> onwards, full minutes late from 07:00 are recorded &amp; deducted.</li>
              <li><strong>Office exits/returns:</strong> Do not close the workday; GPS tracks transitions automatically when active.</li>
              <li><strong>GPS transparency:</strong> If GPS is disabled or stale, the system shows a tracking gap and never invents a location.</li>
            </ul>
          </div>

          <div class="card">
            <h3 class="mb-12">15-Minute Late Rule Checker</h3>
            <p class="muted mb-12">Test any morning arrival time (example: 07:15 = 0 min, 07:20 = 20 min late):</p>
            <div class="row">
              <input id="late-check-input" type="time" value="07:20" aria-label="Arrival time" oninput="IKAN_CORE.updateLatePreview(this.value)">
              <strong id="late-check-result" style="color:var(--red-600)">20 minutes late (20 min deducted)</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="between mb-12">
          <h2>Team Attendance Log</h2>
          <small>Showing active records (${st.attendance.filter(a => targetIds.includes(a.salespersonId)).length} recorded shifts)</small>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Salesperson</th><th>Start</th><th>End</th><th>Late (min)</th><th>Location</th><th>Net Work</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${(() => {
                const rows = st.attendance.filter(a => targetIds.includes(a.salespersonId)).sort((a, b) => b.date.localeCompare(a.date));
                if (!rows.length) {
                  return targetIds.map(id => {
                    const sp = D.SALES_TEAM.find(s => s.id === id);
                    const stObj = D.getEmployeeStatus(id);
                    return `<tr><td>${D.fmtDate(today)}</td><td><strong>${D.esc(sp.name)}</strong></td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td><span class="badge ${stObj.badge}">${D.esc(stObj.label)}</span></td></tr>`;
                  }).join('');
                }
                return rows.map(a => {
                  const sp = D.SALES_TEAM.find(s => s.id === a.salespersonId);
                  const d = computeAttendanceDurations(a);
                  return `
                    <tr>
                      <td>${D.fmtDate(a.date)}</td>
                      <td><strong>${D.esc(sp ? sp.name : a.salespersonId)}</strong></td>
                      <td>${D.esc(a.startTime || '—')}</td>
                      <td>${D.esc(a.endTime || '—')}</td>
                      <td>${a.lateMinutes > 0 ? `<span class="badge badge-red">${a.lateMinutes} min</span>` : `<span class="badge badge-green">0</span>`}</td>
                      <td>${D.esc(a.workLocation || '—')}</td>
                      <td>${D.fmtDuration(d.net)}</td>
                      <td>${a.endTime ? '<span class="badge badge-slate">Completed</span>' : '<span class="badge badge-green">On Duty</span>'}${a.correctionReason ? ' <span class="badge badge-amber">Adjusted</span>' : ''}</td>
                    </tr>
                  `;
                }).join('');
              })()}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 02 · LIVE GPS & MOVEMENT TRACKING (Page 7)
  // =========================================================
  function renderLiveLocation(ctx) {
    const st = D.getState();
    const isStaff = ctx.user.role === 'salesperson';
    const targetIds = isStaff ? [ctx.user.id] : (ctx.selectedPerson ? [ctx.selectedPerson] : D.SALES_TEAM.map(s => s.id));
    const logs = st.gpsLogs.filter(g => targetIds.includes(g.salespersonId)).slice(0, 20);
    const visitPins = st.visits
      .filter(v => targetIds.includes(v.salespersonId) && v.latitude && v.longitude)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10)
      .map(v => ({ lat: v.latitude, lng: v.longitude, label: `${v.salespersonName}: ${v.companyName}`, color: '#2563eb' }));

    const allPins = [
      ...logs.slice(0, 5).map(g => ({ lat: g.lat, lng: g.lng, label: g.label || 'GPS Pin', color: g.insideOffice ? '#16a34a' : '#ca1933' })),
      ...visitPins
    ];

    const today = D.todayIso();
    const focusId = isStaff ? ctx.user.id : (ctx.selectedPerson || D.SALES_TEAM[0].id);
    const att = D.getTodayAttendance(focusId);
    const events = (att && att.events && att.events.length) ? att.events : [];

    return `
      <div class="grid-asymmetric mb-16">
        <div class="card">
          <div class="between mb-12">
            <div>
              <h2>Office Geofence &amp; Automatic Live GPS</h2>
              <small>IKAN Office (${st.settings.officeLat}, ${st.settings.officeLng}) · Radius ${st.settings.geofenceRadiusM}m</small>
            </div>
            ${isStaff ? (att && !att.endTime
              ? `<span class="badge ${LAST_GPS_STATE.status === 'active' ? 'badge-green' : 'badge-amber'}">${LAST_GPS_STATE.status === 'active' ? 'AUTO GPS ACTIVE' : 'GPS WAITING'}</span>`
              : `<span class="badge badge-slate">Auto-starts on Start Work</span>`) : ''}
          </div>
          ${isStaff && LAST_GPS_STATE.note ? `<div class="mb-12" style="font-size:12.5px;padding:8px 12px;border-radius:8px;background:${LAST_GPS_STATE.status === 'denied' ? 'var(--danger-100)' : 'var(--blue-100)'};color:${LAST_GPS_STATE.status === 'denied' ? 'var(--danger-700)' : '#1d5d96'}"><strong>GPS Status:</strong> ${D.esc(LAST_GPS_STATE.note)}</div>` : ''}
          ${renderGeoMap(allPins, { height: 320 })}
          <div class="row mt-12">
            <span class="badge badge-green">AUTOMATIC GEOFENCE</span>
            <small>Crossing the ${st.settings.geofenceRadiusM}m boundary logs office entry/exit. Background locked-screen GPS requires a native mobile app with location permission.</small>
          </div>
        </div>

        <div class="card">
          <div class="between mb-12">
            <h2>Activity History (${D.fmtDate(today)})</h2>
            <span class="badge badge-slate">${D.esc((D.SALES_TEAM.find(s => s.id === focusId) || {}).name || '')}</span>
          </div>
          ${events.length ? `
            <div class="timeline">
              ${events.map(ev => `
                <div class="timeline-row">
                  <span class="timeline-time">${D.esc(ev.time)}</span>
                  <span class="dot ${ev.mode === 'AUTO' ? 'dot-green' : 'dot-blue'}"></span>
                  <div>
                    <strong>${D.esc(ev.label)}</strong>
                    ${ev.lat && ev.lng ? `<div><small><a target="_blank" rel="noreferrer" href="https://www.google.com/maps?q=${ev.lat},${ev.lng}">${ev.lat}, ${ev.lng} ↗</a></small></div>` : ''}
                  </div>
                  <span class="badge ${ev.mode === 'AUTO' ? 'badge-green' : 'badge-blue'}">${D.esc(ev.mode)}</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <div style="padding:20px;background:#f8fafc;border:1px dashed var(--border);border-radius:10px;text-align:center">
              <p class="muted">No live movement events recorded yet today. Tracking starts automatically when you press Start Work on Overview.</p>
            </div>
          `}
        </div>
      </div>

      <div class="card">
        <h2 class="mb-12">Recorded GPS Checkpoints</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Date &amp; Time</th><th>Salesperson</th><th>Event</th><th>Geofence</th><th>Distance from Office</th><th>Map</th></tr></thead>
            <tbody>
              ${logs.length ? logs.map(g => {
                const sp = D.SALES_TEAM.find(s => s.id === g.salespersonId);
                return `
                  <tr>
                    <td>${D.fmtDate(g.date)} ${D.esc(g.time)}</td>
                    <td><strong>${D.esc(sp ? sp.name : g.salespersonId)}</strong></td>
                    <td>${D.esc(g.label)}</td>
                    <td>${g.insideOffice ? '<span class="badge badge-green">Inside Office</span>' : '<span class="badge badge-blue">Field / Outside</span>'}</td>
                    <td>${g.distanceM != null ? (g.distanceM >= 1000 ? (g.distanceM / 1000).toFixed(2) + ' km' : g.distanceM + ' m') : '—'}</td>
                    <td><a target="_blank" rel="noreferrer" href="https://www.google.com/maps?q=${g.lat},${g.lng}">Open Map ↗</a></td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="6" class="muted">No live GPS checkpoints captured yet. Existing 162 geolocated customer visits are plotted on the map above.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 03 · DAILY SALES MEETING FORM (Page 8 — Multiple Meetings + Smart Autofill)
  // =========================================================
  let MEETING_DRAFTS = [];
  let ACTIVE_DRAFT_IDX = 0;

  function ensureDrafts(salespersonId) {
    if (!MEETING_DRAFTS.length) {
      MEETING_DRAFTS = [createBlankDraft(salespersonId)];
      ACTIVE_DRAFT_IDX = 0;
    }
  }

  function createBlankDraft(salespersonId) {
    return {
      draftId: D.uid('drf'),
      salespersonId,
      date: D.todayIso(),
      companyName: '',
      companyType: '',
      otherCompanyType: '',
      personName: '',
      designation: '',
      countryCode: '+971',
      contactNumber: '',
      emailId: '',
      meetingType: 'New Lead',
      description: '',
      remarks: '',
      startTime: '',
      endTime: '',
      latitude: '',
      longitude: ''
    };
  }

  function renderDailyMeeting(ctx) {
    const st = D.getState();
    const spId = ctx.user.id;
    ensureDrafts(spId);
    const d = MEETING_DRAFTS[ACTIVE_DRAFT_IDX] || MEETING_DRAFTS[0];
    const today = D.todayIso();
    const submittedToday = st.visits.filter(v => v.salespersonId === spId && v.date === today).length;
    const meetingNum = submittedToday + ACTIVE_DRAFT_IDX + 1;

    // Customer database from all 175+ historical visits for smart autofill
    const companyNames = [...new Set(st.visits.map(v => v.companyName).filter(Boolean))].sort();

    return `
      <div class="grid-asymmetric">
        <form class="card" id="daily-meeting-form" onsubmit="IKAN_CORE.submitCurrentMeeting(event)">
          <div class="between mb-16">
            <div>
              <h2>${D.esc(ctx.user.name.toUpperCase())} | Meeting ${String(meetingNum).padStart(2, '0')}</h2>
              <small>Smart customer autofill enabled from ${st.visits.length} verified records</small>
            </div>
            <div class="row">
              <span class="badge badge-blue">MANUAL ENTRY</span>
              ${!d.startTime
                ? `<button type="button" class="btn-sm btn-green" onclick="IKAN_CORE.markMeetingTime('start')">Start Meeting Timer</button>`
                : (!d.endTime
                  ? `<button type="button" class="btn-sm btn-red" onclick="IKAN_CORE.markMeetingTime('end')">End Meeting (${d.startTime})</button>`
                  : `<span class="badge badge-green">${d.startTime} – ${d.endTime}</span>`)}
            </div>
          </div>

          <div class="grid-form">
            <div class="field">
              <label>Date *</label>
              <input type="date" name="date" required value="${D.esc(d.date)}" oninput="IKAN_CORE.syncDraftField('date', this.value)">
            </div>
            <div class="field">
              <label>Company Name *</label>
              <input type="text" name="companyName" list="ikan-company-list" required placeholder="Type company (auto-fills)..." value="${D.esc(d.companyName)}" onchange="IKAN_CORE.autofillCustomer(this.value)" oninput="IKAN_CORE.syncDraftField('companyName', this.value)">
              <datalist id="ikan-company-list">
                ${companyNames.map(c => `<option value="${D.esc(c)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="field">
              <label>Company Type *</label>
              <select name="companyType" required onchange="IKAN_CORE.syncDraftField('companyType', this.value)">
                <option value="">Select type</option>
                ${D.COMPANY_TYPES.map(t => `<option ${d.companyType === t ? 'selected' : ''}>${D.esc(t)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Other Company Type</label>
              <input type="text" name="otherCompanyType" placeholder="If applicable" value="${D.esc(d.otherCompanyType)}" oninput="IKAN_CORE.syncDraftField('otherCompanyType', this.value)">
            </div>

            <div class="field">
              <label>Person Name *</label>
              <input type="text" name="personName" required placeholder="Contact person" value="${D.esc(d.personName)}" oninput="IKAN_CORE.syncDraftField('personName', this.value)">
            </div>
            <div class="field">
              <label>Designation</label>
              <input type="text" name="designation" placeholder="Designation" value="${D.esc(d.designation)}" oninput="IKAN_CORE.syncDraftField('designation', this.value)">
            </div>
            <div class="field">
              <label>Country Code</label>
              <input type="text" name="countryCode" value="${D.esc(d.countryCode || '+971')}" oninput="IKAN_CORE.syncDraftField('countryCode', this.value)">
            </div>
            <div class="field">
              <label>Contact Number</label>
              <input type="tel" name="contactNumber" placeholder="Phone number" value="${D.esc(d.contactNumber)}" oninput="IKAN_CORE.syncDraftField('contactNumber', this.value)">
            </div>

            <div class="field span-2">
              <label>Email ID</label>
              <input type="email" name="emailId" placeholder="name@company.com" value="${D.esc(d.emailId)}" oninput="IKAN_CORE.syncDraftField('emailId', this.value)">
            </div>
            <div class="field span-2">
              <label>Meeting Type *</label>
              <select name="meetingType" required onchange="IKAN_CORE.syncDraftField('meetingType', this.value)">
                ${D.MEETING_TYPES.map(t => `<option ${d.meetingType === t ? 'selected' : ''}>${D.esc(t)}</option>`).join('')}
              </select>
            </div>

            <div class="field span-4">
              <label>Description / Details *</label>
              <textarea name="description" required placeholder="Provide meeting discussion details..." oninput="IKAN_CORE.syncDraftField('description', this.value)">${D.esc(d.description)}</textarea>
            </div>
            <div class="field span-4">
              <label>Remarks</label>
              <textarea name="remarks" placeholder="Additional remarks or follow-up information" style="min-height:64px" oninput="IKAN_CORE.syncDraftField('remarks', this.value)">${D.esc(d.remarks)}</textarea>
            </div>
          </div>

          <div class="between mb-16" style="background:var(--blue-100);color:#1d5d96;padding:10px 14px;border-radius:9px;font-size:13px;font-weight:600">
            <span>
              ${d.latitude && d.longitude
                ? `GPS ready: ${d.latitude}, ${d.longitude}`
                : 'GPS coordinates & timestamps are attached automatically on submit'}
            </span>
            <span class="badge badge-green">AUTOMATIC</span>
          </div>

          <div class="row">
            <button type="button" class="btn-sm" onclick="IKAN_CORE.saveDraftToPending()">Save as Draft</button>
            <button type="submit" class="btn-green btn-lg" style="flex:1">Submit Meeting Report</button>
          </div>
        </form>

        <!-- Right Panel: Pending Drafts + Today's Submitted Meetings -->
        <div class="card stack" style="align-content:start">
          ${(() => {
            const pends = (st.pendingReports || []).filter(r => r.salespersonId === spId);
            if (!pends.length) return '';
            return `
              <div>
                <div class="between mb-12"><h3>Pending Drafts</h3><span class="badge badge-amber">${pends.length}</span></div>
                <div class="stack" style="gap:8px;margin-bottom:14px">
                  ${pends.map(r => `
                    <div class="draft-card active" onclick="IKAN_CORE.resumePendingReport('${D.esc(r.id)}')">
                      <div class="between"><strong>${D.esc(r.companyName || 'Unfinished Meeting')}</strong><span class="badge badge-amber">Draft</span></div>
                      <small>${r.startTime ? `${r.startTime} – ${r.endTime || ''}` : D.fmtDate(r.date)}${r.durationMins ? ` · ${r.durationMins} min` : ''}</small>
                    </div>
                  `).join('')}
                </div>
              </div>
            `;
          })()}
          <div class="between">
            <div>
              <h2>Today’s submitted meetings</h2>
              <small>After submitting, the form clears for your next visit</small>
            </div>
            <span class="badge badge-blue">${submittedToday}</span>
          </div>
          ${(() => {
            const todays = st.visits.filter(v => v.salespersonId === spId && v.date === today);
            if (!todays.length) return `<p class="muted" style="padding:16px 0">No meetings submitted yet today. Fill out Meeting 01 on the left and click <strong>Submit Meeting Report</strong>.</p>`;
            return `<div class="stack" style="gap:8px">${todays.map((v, idx) => `
              <div class="draft-card" onclick="IKAN_MGMT.viewVisitDetail('${D.esc(v.recordId)}')">
                <div class="between">
                  <strong>MEETING ${String(todays.length - idx).padStart(2, '0')}</strong>
                  <span class="badge badge-green">Saved</span>
                </div>
                <div style="font-size:13px;font-weight:600;margin-top:3px">${D.esc(v.companyName)}</div>
                <small>${D.esc(v.meetingType)} · ${D.esc(v.personName || '—')}</small>
              </div>
            `).join('')}</div>`;
          })()}
        </div>
      </div>
    `;
  }

  // =========================================================
  // 04 · LEAVE & VACATION (Pages 10–11 — UAE Labour Law, NO medical upload)
  // =========================================================
  function renderLeave(ctx) {
    const st = D.getState();
    const isStaff = ctx.user.role === 'salesperson';
    const canApprove = ctx.user.role === 'admin' || Boolean(ctx.user.canApproveLeave);
    const focusId = isStaff ? ctx.user.id : (ctx.selectedPerson || D.SALES_TEAM[0].id);
    const leaveYear = '2027';
    const sum = D.getLeaveSummary(focusId, leaveYear);
    const focusName = (D.SALES_TEAM.find(s => s.id === focusId) || {}).name || '';

    const visibleReqs = st.leaveRequests
      .filter(r => isStaff ? r.salespersonId === ctx.user.id : (!ctx.selectedPerson || r.salespersonId === ctx.selectedPerson))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    // Upcoming Vacation Planner (Jan 2027 or selected month)
    const plannerMonth = ctx.plannerMonth || '2027-01';
    const [pY, pM] = plannerMonth.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(pY, pM, 0)).getUTCDate();

    return `
      <div class="between mb-12">
        <div class="row">
          <span class="badge ${sum.hrConfirmed ? 'badge-green' : 'badge-amber'}">${sum.hrConfirmed ? 'HR Opening Balances Confirmed' : 'Opening balances pending HR confirmation'}</span>
          <small>UAE Federal Decree-Law 33/2021 · Weekends &amp; public holidays included during vacation · No medical certificate upload in app</small>
        </div>
      </div>

      <!-- 4 Leave Balance Cards (Page 10) -->
      <div class="grid-4 mb-16">
        <div class="kpi-card">
          <span class="kpi-label">Entitlement (${D.esc(focusName)})</span>
          <span class="kpi-val">${sum.entitlement} days</span>
          <span class="kpi-sub">30d annual + ${sum.carryForward}d carry-forward</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Used</span>
          <span class="kpi-val">${sum.annualUsed} days</span>
          <span class="kpi-sub">Completed annual leave</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Reserved</span>
          <span class="kpi-val">${sum.annualReserved} days</span>
          <span class="kpi-sub">Approved future annual leave</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Available</span>
          <span class="kpi-val" style="color:var(--green-700)">${sum.available} days</span>
          <span class="kpi-sub">${sum.entitlement} − ${sum.annualUsed} − ${sum.annualReserved}</span>
        </div>
      </div>

      <div class="grid-asymmetric mb-16">
        ${isStaff ? `
          <form class="card" onsubmit="IKAN_CORE.submitLeave(event)">
            <h2 class="mb-12">Apply for leave / plan vacation</h2>
            <div class="grid-3">
              <div class="field">
                <label>Leave Type *</label>
                <select name="type" required>
                  <option>Annual Leave</option>
                  <option>Sick Leave</option>
                  <option>Emergency Leave</option>
                  <option>Unpaid Leave</option>
                </select>
              </div>
              <div class="field">
                <label>From Date *</label>
                <input type="date" name="startDate" required oninput="IKAN_CORE.updateLeaveDaysPreview(this.form)">
              </div>
              <div class="field">
                <label>To Date *</label>
                <input type="date" name="endDate" required oninput="IKAN_CORE.updateLeaveDaysPreview(this.form)">
              </div>
            </div>
            <div id="leave-days-preview" class="mb-12" style="background:var(--green-100);color:var(--green-700);padding:9px 13px;border-radius:8px;font-size:13px;font-weight:600">
              Select dates to calculate calendar days automatically (includes Saturday, Sunday &amp; public holidays).
            </div>
            <div class="field">
              <label>Reason / Description (mandatory — omit medical diagnoses) *</label>
              <input type="text" name="reason" required placeholder="Family vacation / personal leave reason">
            </div>
            <div class="field">
              <label>Pending work / handover</label>
              <input type="text" name="handover" placeholder="Customer follow-ups and backup salesperson">
            </div>
            <div class="between mt-12">
              <small class="muted">Medical reports, when needed, are submitted privately to HR outside this app.</small>
              <button type="submit" class="btn-primary">Submit Leave Request</button>
            </div>
          </form>
        ` : `
          <div class="card">
            <h2 class="mb-12">Leave Approval Workflow</h2>
            <div class="grid-3">
              <div class="kpi-card" style="padding:12px"><span class="badge badge-blue mb-12">01 · MANUAL</span><strong>Submit request</strong><small>Employee selects type, dates &amp; handover.</small></div>
              <div class="kpi-card" style="padding:12px"><span class="badge badge-green mb-12">02 · AUTO</span><strong>Check entitlement</strong><small>Calculates calendar days &amp; checks overlap.</small></div>
              <div class="kpi-card" style="padding:12px"><span class="badge badge-amber mb-12">03 · MANAGER</span><strong>Review &amp; decide</strong><small>${canApprove ? 'You can approve or reject requests below.' : 'Owner account has view-only access.'}</small></div>
            </div>
          </div>
        `}

        <div class="card stack">
          <h2>Separate leave categories</h2>
          <div class="between" style="padding:7px 0;border-bottom:1px solid #edf2f7">
            <span>Sick leave (UAE: 15 full / 30 half / 45 unpaid)</span>
            <strong>${sum.sickDays} / 90 days</strong>
          </div>
          <div class="between" style="padding:7px 0;border-bottom:1px solid #edf2f7">
            <span>Emergency leave</span>
            <strong>${sum.emergencyDays} days</strong>
          </div>
          <div class="between" style="padding:7px 0;border-bottom:1px solid #edf2f7">
            <span>Unpaid leave</span>
            <strong>${sum.unpaidDays} days</strong>
          </div>
          <div class="between" style="padding:7px 0">
            <span>Pending requests</span>
            <strong>${sum.pendingCount} request(s)</strong>
          </div>
          <div style="background:var(--amber-100);color:var(--amber-700);padding:11px 13px;border-radius:9px;font-size:12.5px">
            <strong>UAE Policy:</strong> Up to 15 unused annual days may carry forward. Approved annual leave reserves balance automatically.
          </div>
        </div>
      </div>

      <!-- Upcoming Vacation Planner Gantt (Page 11) -->
      <div class="card mb-16">
        <div class="between mb-12">
          <div>
            <h2>Upcoming vacation planner</h2>
            <small>Visual team leave schedule (${D.MONTHS[pM - 1]} ${pY})</small>
          </div>
          <input type="month" value="${plannerMonth}" aria-label="Planner month" onchange="IKAN_APP.setPlannerMonth(this.value)">
        </div>
        <div class="gantt-grid">
          ${D.SALES_TEAM.map(sp => {
            const mStart = `${plannerMonth}-01`;
            const mEnd = `${plannerMonth}-${String(daysInMonth).padStart(2, '0')}`;
            const bars = st.leaveRequests.filter(r =>
              r.salespersonId === sp.id &&
              r.status !== 'Rejected' &&
              r.startDate <= mEnd && r.endDate >= mStart
            );
            return `
              <div class="gantt-row">
                <strong>${D.esc(sp.name.toUpperCase())}</strong>
                <div class="gantt-track">
                  ${bars.length ? bars.map(b => {
                    const sDay = b.startDate < mStart ? 1 : Number(b.startDate.slice(8, 10));
                    const eDay = b.endDate > mEnd ? daysInMonth : Number(b.endDate.slice(8, 10));
                    const leftPct = ((sDay - 1) / daysInMonth) * 100;
                    const widthPct = Math.max(6, ((eDay - sDay + 1) / daysInMonth) * 100);
                    return `<div class="gantt-bar ${b.status === 'Approved' ? 'approved' : 'pending'}" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%" title="${D.esc(b.type)}: ${b.startDate} to ${b.endDate}">${D.esc(b.status)} (${b.days}d)</div>`;
                  }).join('') : `<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11.5px;color:#8aa0b5">No leave planned</span>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Leave Requests Table -->
      <div class="card">
        <h2 class="mb-12">Leave Requests &amp; History</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Employee</th><th>Type</th><th>Dates</th><th>Days</th><th>Reason &amp; Handover</th><th>Status</th>${canApprove ? '<th>Action</th>' : ''}</tr>
            </thead>
            <tbody>
              ${visibleReqs.length ? visibleReqs.map(r => {
                const sp = D.SALES_TEAM.find(s => s.id === r.salespersonId);
                const statusBadge = r.status === 'Approved' ? 'badge-green' : (r.status === 'Rejected' ? 'badge-red' : 'badge-amber');
                return `
                  <tr>
                    <td><strong>${D.esc(sp ? sp.name : r.salespersonId)}</strong></td>
                    <td>${D.esc(r.type)}</td>
                    <td>${D.fmtDate(r.startDate)} – ${D.fmtDate(r.endDate)}</td>
                    <td><strong>${r.days}</strong></td>
                    <td>${D.esc(r.reason)}${r.handover ? `<br><small>Handover: ${D.esc(r.handover)}</small>` : ''}</td>
                    <td><span class="badge ${statusBadge}">${D.esc(r.status)}</span>${r.decisionRemarks ? `<br><small>${D.esc(r.decisionRemarks)}</small>` : ''}</td>
                    ${canApprove ? `
                      <td>
                        ${r.status === 'Pending'
                          ? `<div class="row" style="gap:6px"><button type="button" class="btn-sm btn-green" onclick="IKAN_CORE.decideLeave('${r.id}','Approved')">Approve</button><button type="button" class="btn-sm btn-red" onclick="IKAN_CORE.decideLeave('${r.id}','Rejected')">Reject</button></div>`
                          : `<small class="muted">Processed</small>`}
                      </td>
                    ` : ''}
                  </tr>
                `;
              }).join('') : `<tr><td colspan="${canApprove ? 7 : 6}" class="muted">No leave requests submitted yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 05 · ATTENDANCE ANALYTICS (Pages 12–13)
  // =========================================================
  function renderAttendanceAnalytics(ctx) {
    const st = D.getState();
    const isStaff = ctx.user.role === 'salesperson';
    const targetIds = isStaff ? [ctx.user.id] : (ctx.selectedPerson ? [ctx.selectedPerson] : D.SALES_TEAM.map(s => s.id));
    const period = ctx.analyticsPeriod || 'Monthly';
    const today = D.todayIso();

    function metricsForWindow(daysBack, scheduledDays) {
      const cutoff = new Date(Date.parse(today + 'T00:00:00Z') - (daysBack - 1) * 86400000).toISOString().slice(0, 10);
      const atts = st.attendance.filter(a => targetIds.includes(a.salespersonId) && a.date >= cutoff && a.date <= today);
      const present = atts.length;
      const leaves = st.leaveRequests.filter(r => targetIds.includes(r.salespersonId) && r.status === 'Approved' && r.endDate >= cutoff && r.startDate <= today);
      const annual = leaves.filter(l => l.type === 'Annual Leave').reduce((s, l) => s + l.days, 0);
      const sick = leaves.filter(l => l.type === 'Sick Leave').reduce((s, l) => s + l.days, 0);
      const other = leaves.filter(l => l.type !== 'Annual Leave' && l.type !== 'Sick Leave').reduce((s, l) => s + l.days, 0);
      const workMins = atts.reduce((s, a) => s + computeAttendanceDurations(a).net, 0);
      const lateCount = atts.filter(a => a.lateMinutes > 0).length;
      const meetings = st.visits.filter(v => targetIds.includes(v.salespersonId) && v.date >= cutoff && v.date <= today).length;
      return { scheduled: scheduledDays * targetIds.length, present, annual, sick, other, absent: 0, workHours: Math.round(workMins / 60), lateCount, meetings };
    }

    const daily = metricsForWindow(1, 1);
    const weekly = metricsForWindow(7, 5);
    const monthly = metricsForWindow(30, 22);
    const yearly = metricsForWindow(365, 260);
    const active = { Daily: daily, Weekly: weekly, Monthly: monthly, Yearly: yearly }[period] || monthly;

    // Daily timeline bar (Page 13)
    const focusId = isStaff ? ctx.user.id : (ctx.selectedPerson || D.SALES_TEAM[0].id);
    const focusAtt = D.getTodayAttendance(focusId);
    const focusDur = computeAttendanceDurations(focusAtt);
    const focusName = (D.SALES_TEAM.find(s => s.id === focusId) || {}).name || '';

    return `
      <div class="between mb-16">
        <div class="seg-tabs">
          ${['Daily', 'Weekly', 'Monthly', 'Yearly'].map(p => `<button type="button" class="${period === p ? 'active' : ''}" onclick="IKAN_APP.setAnalyticsPeriod('${p}')">${p}</button>`).join('')}
        </div>
        <small>Working days exclude Saturday &amp; Sunday · Approved leave tracked separately from unexplained absence</small>
      </div>

      <div class="grid-6 mb-16">
        <div class="kpi-card"><span class="kpi-label">Working days</span><span class="kpi-val">${active.scheduled}</span></div>
        <div class="kpi-card"><span class="kpi-label">Present</span><span class="kpi-val">${active.present}</span></div>
        <div class="kpi-card"><span class="kpi-label">Annual leave</span><span class="kpi-val">${active.annual}</span></div>
        <div class="kpi-card"><span class="kpi-label">Sick leave</span><span class="kpi-val">${active.sick}</span></div>
        <div class="kpi-card"><span class="kpi-label">Late arrivals</span><span class="kpi-val">${active.lateCount}</span></div>
        <div class="kpi-card"><span class="kpi-label">Work hours</span><span class="kpi-val">${active.workHours}h</span></div>
      </div>

      <!-- Period Comparison Table (Page 12) -->
      <div class="card mb-16">
        <h2 class="mb-12">Period comparison</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Metric</th><th>Daily</th><th>Weekly</th><th>Monthly</th><th>Yearly</th></tr></thead>
            <tbody>
              <tr><td>Scheduled working days</td><td>${daily.scheduled}</td><td>${weekly.scheduled}</td><td>${monthly.scheduled}</td><td>${yearly.scheduled}</td></tr>
              <tr><td>Present days</td><td>${daily.present}</td><td>${weekly.present}</td><td>${monthly.present}</td><td>${yearly.present}</td></tr>
              <tr><td>Annual leave (days)</td><td>${daily.annual}</td><td>${weekly.annual}</td><td>${monthly.annual}</td><td>${yearly.annual}</td></tr>
              <tr><td>Sick leave (days)</td><td>${daily.sick}</td><td>${weekly.sick}</td><td>${monthly.sick}</td><td>${yearly.sick}</td></tr>
              <tr><td>Other approved leave</td><td>${daily.other}</td><td>${weekly.other}</td><td>${monthly.other}</td><td>${yearly.other}</td></tr>
              <tr><td>Late arrivals (&gt; 07:15)</td><td>${daily.lateCount}</td><td>${weekly.lateCount}</td><td>${monthly.lateCount}</td><td>${yearly.lateCount}</td></tr>
              <tr><td><strong>Customer meetings</strong></td><td><strong>${daily.meetings}</strong></td><td><strong>${weekly.meetings}</strong></td><td><strong>${monthly.meetings}</strong></td><td><strong>${yearly.meetings}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- How working hours are calculated — Visual Daily Timeline (Page 13) -->
      <div class="card">
        <div class="between">
          <div>
            <h2>Daily timeline | ${D.esc(focusName.toUpperCase())}</h2>
            <small>Shift 07:00 – 16:30 · Intervals recorded without double counting · Flexible lunch included in net working time</small>
          </div>
          <span class="badge badge-blue">${focusAtt ? 'Live Today' : 'Policy Breakdown'}</span>
        </div>
        <div class="between mt-12"><small><strong>07:00</strong></small><small><strong>16:30</strong></small></div>
        <div class="workday-bar" role="img" aria-label="Daily timeline breakdown">
          <div class="seg seg-office" style="flex:3.2">Office</div>
          <div class="seg seg-travel" style="flex:0.8">Travel</div>
          <div class="seg seg-meeting" style="flex:1.2">Meetings</div>
          <div class="seg seg-break" style="flex:0.8">Break (Incl.)</div>
          <div class="seg seg-office" style="flex:3.5">Office</div>
        </div>
        <div class="row mb-16">
          <span class="row" style="gap:5px"><span class="dot" style="background:var(--navy-800)"></span><small>Office</small></span>
          <span class="row" style="gap:5px"><span class="dot" style="background:#2563eb"></span><small>Travel</small></span>
          <span class="row" style="gap:5px"><span class="dot" style="background:var(--green-600)"></span><small>Meeting</small></span>
          <span class="row" style="gap:5px"><span class="dot" style="background:#94a3b8"></span><small>Flexible Lunch Break</small></span>
        </div>
        <div class="grid-4">
          <div class="kpi-card" style="padding:12px"><span class="kpi-label">Elapsed time</span><span class="kpi-val" style="font-size:22px">${D.fmtDuration(focusDur.elapsed)}</span><span class="kpi-sub">Check-in to check-out</span></div>
          <div class="kpi-card" style="padding:12px"><span class="kpi-label">Office time</span><span class="kpi-val" style="font-size:22px">${D.fmtDuration(focusDur.office)}</span><span class="kpi-sub">Inside office boundary</span></div>
          <div class="kpi-card" style="padding:12px"><span class="kpi-label">Outside time</span><span class="kpi-val" style="font-size:22px">${D.fmtDuration(focusDur.outside)}</span><span class="kpi-sub">Travel &amp; customer visits</span></div>
          <div class="kpi-card" style="padding:12px"><span class="kpi-label">Net working time</span><span class="kpi-val" style="font-size:22px;color:var(--green-700)">${D.fmtDuration(focusDur.net)}</span><span class="kpi-sub">Lunch included · Late deducted if &gt; 07:15</span></div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // CORE ACTIONS (Attendance, Hardened Automatic GPS Watch, 4-Step Meeting Flow, Leave)
  // =========================================================
  let GPS_WATCH_ID = null;
  let LAST_GPS_LOG_AT = 0;
  let LAST_GPS_STATE = { status: 'idle', note: '' }; // 'idle' | 'active' | 'denied' | 'unavailable'
  let GEOFENCE_CANDIDATE = { inside: null, count: 0 }; // Debounce 2 consecutive fixes to stop GPS bounce

  function stopAutoGpsWatch() {
    if (GPS_WATCH_ID != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(GPS_WATCH_ID);
      GPS_WATCH_ID = null;
    }
    GEOFENCE_CANDIDATE = { inside: null, count: 0 };
    LAST_GPS_STATE = { status: 'idle', note: 'Stopped (off duty)' };
  }

  function handleAutoGpsPoint(coords, forceLog) {
    const user = global.IKAN_APP && global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') { stopAutoGpsWatch(); return; }
    const st = D.getState();
    const today = D.todayIso();
    // Never track on approved leave or after End Work
    const onLeave = st.leaveRequests.some(r => r.salespersonId === user.id && r.status === 'Approved' && r.startDate <= today && r.endDate >= today);
    const att = D.getTodayAttendance(user.id);
    if (onLeave || !att || att.endTime) { stopAutoGpsWatch(); return; }

    // Accuracy validation (ignore noisy fixes > 150m accuracy unless initial fix)
    const acc = Number(coords.accuracy || 0);
    if (!forceLog && acc > 150) return;

    const lat = Number(coords.latitude).toFixed(6);
    const lng = Number(coords.longitude).toFixed(6);
    const radius = Number(st.settings.geofenceRadiusM || 100);
    const dist = D.distanceMetres(Number(lat), Number(lng), Number(st.settings.officeLat), Number(st.settings.officeLng));
    // Hysteresis buffer (+25m when exiting) to prevent duplicate office entry/exit events
    const prevInside = att.insideOffice;
    const inside = prevInside === true ? dist <= (radius + 25) : dist <= radius;
    const nowMs = Date.now();

    // Travel distance accumulation (only when outside office and moved > 25m with good accuracy)
    if (!inside && att.lastLat && att.lastLng && acc <= 80) {
      const stepM = D.distanceMetres(Number(att.lastLat), Number(att.lastLng), Number(lat), Number(lng));
      if (stepM >= 25 && stepM < 15000) {
        att.travelDistanceM = (att.travelDistanceM || 0) + stepM;
      }
    }

    const locText = inside ? `Inside IKAN Office (${dist}m)` : `Field (${dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + 'm'} from office)`;
    LAST_GPS_STATE = { status: 'active', note: locText + (acc ? ` · ±${Math.round(acc)}m` : '') };
    att.lastGpsOk = true;
    att.lastLat = lat;
    att.lastLng = lng;
    att.lastLocationLabel = locText;
    att.lastGpsAt = D.nowTimeHm() + ' UAE';

    // Debounced geofence transition (requires 2 consecutive readings to prevent false flips)
    if (prevInside !== undefined && prevInside !== inside) {
      if (GEOFENCE_CANDIDATE.inside === inside) GEOFENCE_CANDIDATE.count++;
      else GEOFENCE_CANDIDATE = { inside, count: 1 };

      if (GEOFENCE_CANDIDATE.count >= 2) {
        att.insideOffice = inside;
        GEOFENCE_CANDIDATE = { inside: null, count: 0 };
        const t = D.nowTimeHm();
        if (!inside) {
          att.workLocation = 'Field';
          att.lastDepartureAt = t;
          att.events.push({ time: t, label: 'Office departure (Auto)', mode: 'AUTO', lat, lng, status: 'Field Work' });
          st.gpsLogs.unshift({ id: D.uid('gps'), salespersonId: user.id, date: today, time: t, lat, lng, accuracyM: Math.round(acc), insideOffice: false, distanceM: dist, label: 'Office departure' });
        } else {
          const outDur = att.lastDepartureAt ? D.minsBetween(att.lastDepartureAt, t) : 0;
          att.workLocation = 'In office';
          att.events.push({ time: t, label: 'Returned to office (Auto)', mode: 'AUTO', lat, lng, durationMins: outDur, status: 'In Office' });
          st.gpsLogs.unshift({ id: D.uid('gps'), salespersonId: user.id, date: today, time: t, lat, lng, accuracyM: Math.round(acc), insideOffice: true, distanceM: dist, label: 'Returned to office' });
        }
        LAST_GPS_LOG_AT = nowMs;
        D.saveState();
        if (global.IKAN_APP && global.IKAN_APP.render) global.IKAN_APP.render();
        return;
      }
    } else {
      att.insideOffice = inside;
      GEOFENCE_CANDIDATE = { inside: null, count: 0 };
    }

    // Battery-efficient checkpoint every 90 seconds or on initial check-in
    if (forceLog || nowMs - LAST_GPS_LOG_AT >= 90000) {
      const t = D.nowTimeHm();
      att.workLocation = inside ? (att.workLocation === 'Field' ? 'Office & field' : 'In office') : 'Field';
      if (!forceLog && !inside && !(st.activeMeetings && st.activeMeetings[user.id])) {
        att.outsideMinutes = (att.outsideMinutes || 0) + 1.5;
        att.travelMinutes = (att.travelMinutes || 0) + 1.5;
      }
      if (forceLog) {
        att.events.push({ time: t, label: inside ? 'In office (Geofence verified)' : `Field start (${dist}m from office)`, mode: 'AUTO', lat, lng, status: inside ? 'In Office' : 'Field Work' });
      }
      st.gpsLogs.unshift({
        id: D.uid('gps'), salespersonId: user.id, date: today, time: t,
        lat, lng, accuracyM: Math.round(acc), insideOffice: inside, distanceM: dist,
        label: forceLog ? 'Work started GPS' : (inside ? 'In office (auto)' : 'Field route (auto)')
      });
      if (st.gpsLogs.length > 300) st.gpsLogs.length = 300;
      LAST_GPS_LOG_AT = nowMs;
      D.saveState();
      if (global.IKAN_APP && global.IKAN_APP.render) global.IKAN_APP.render();
    }
  }

  function startAutoGpsWatch() {
    if (!navigator.geolocation) {
      LAST_GPS_STATE = { status: 'unavailable', note: 'Device GPS unavailable' };
      return;
    }
    if (GPS_WATCH_ID != null) return;
    let firstFix = true;
    LAST_GPS_STATE = { status: 'active', note: 'Connecting to GPS...' };
    GPS_WATCH_ID = navigator.geolocation.watchPosition(
      pos => {
        const isFirst = firstFix;
        firstFix = false;
        handleAutoGpsPoint(pos.coords, isFirst);
      },
      err => {
        LAST_GPS_STATE = {
          status: err && err.code === 1 ? 'denied' : 'unavailable',
          note: err && err.code === 1
            ? 'Browser location permission blocked — click the lock icon in the address bar and set Location to Allow'
            : 'GPS signal unavailable — tracking gap recorded honestly'
        };
        if (global.IKAN_APP && global.IKAN_APP.render) global.IKAN_APP.render();
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 15000 }
    );
  }

  function ensureAutoGpsIfOnDuty() {
    const user = global.IKAN_APP && global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') { stopAutoGpsWatch(); return; }
    const att = D.getTodayAttendance(user.id);
    if (att && !att.endTime) startAutoGpsWatch();
    else stopAutoGpsWatch();
  }

  function tryGeolocate(callback) {
    if (!navigator.geolocation) {
      callback(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => callback({ lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) }),
      () => callback(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  }

  function startWork() {
    const user = global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') return;
    const st = D.getState();
    const today = D.todayIso();
    if (D.getTodayAttendance(user.id)) return toast('Shift already started today.');
    const time = D.nowTimeHm();
    const lateMins = D.calcLateMinutes(time, st.settings);
    const rec = {
      id: D.uid('att'),
      salespersonId: user.id,
      date: today,
      startTime: time,
      endTime: '',
      lateMinutes: lateMins,
      workLocation: 'In office',
      breaks: [],
      events: [{ time, label: 'Start Work' + (lateMins > 0 ? ` (${lateMins} min late)` : ' (On time)'), mode: 'MANUAL' }],
      outsideMinutes: 0,
      lastGpsOk: false
    };
    st.attendance.unshift(rec);
    D.saveState(`${user.name} started work at ${time}`, user.name);
    toast(lateMins > 0 ? `Work started at ${time} (${lateMins} min late) · Auto GPS enabled` : `Work started at ${time} — On time · Auto GPS enabled`);
    startAutoGpsWatch();
    global.IKAN_APP.render();
  }

  function endWork() {
    const user = global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') return;
    const att = D.getTodayAttendance(user.id);
    if (!att || att.endTime) return;
    const time = D.nowTimeHm();
    (att.breaks || []).forEach(b => { if (!b.end) b.end = time; });
    att.endTime = time;
    att.events.push({ time, label: 'End Work · Automatic GPS tracking stopped', mode: 'MANUAL' });
    stopAutoGpsWatch();
    D.saveState(`${user.name} ended work at ${time}`, user.name);
    toast(`Work ended at ${time}. Automatic GPS stopped.`);
    global.IKAN_APP.render();
  }

  function toggleBreak() {
    const user = global.IKAN_APP.getUser();
    const att = user && D.getTodayAttendance(user.id);
    if (!att || att.endTime) return;
    const time = D.nowTimeHm();
    const open = (att.breaks || []).find(b => !b.end);
    if (open) {
      open.end = time;
      att.events.push({ time, label: 'End flexible lunch break', mode: 'MANUAL' });
      toast('Break ended at ' + time);
    } else {
      att.breaks.push({ start: time, end: '' });
      att.events.push({ time, label: 'Start flexible lunch break', mode: 'MANUAL' });
      toast('Break started at ' + time + ' (lunch included in shift)');
    }
    D.saveState();
    global.IKAN_APP.render();
  }

  function logManualLocation(loc) {
    const user = global.IKAN_APP.getUser();
    const att = user && D.getTodayAttendance(user.id);
    if (!att) return;
    att.workLocation = loc;
    if (loc === 'Field') att.outsideMinutes = (att.outsideMinutes || 0) + 30;
    att.events.push({ time: D.nowTimeHm(), label: loc === 'Field' ? 'Office exit / Field visit' : 'Returned to IKAN Office', mode: 'AUTO' });
    D.saveState();
    toast('Location updated: ' + loc);
    global.IKAN_APP.render();
  }

  function captureLiveGps() {
    const user = global.IKAN_APP.getUser();
    if (!user) return;
    const st = D.getState();
    toast('Requesting GPS location...');
    tryGeolocate(coords => {
      if (!coords) {
        toast('GPS unavailable or permission denied — tracking gap preserved (no location invented).', true);
        return;
      }
      const dist = D.distanceMetres(Number(coords.lat), Number(coords.lng), st.settings.officeLat, st.settings.officeLng);
      const inside = dist <= Number(st.settings.geofenceRadiusM || 100);
      const time = D.nowTimeHm();
      st.gpsLogs.unshift({
        id: D.uid('gps'), salespersonId: user.id, date: D.todayIso(), time,
        lat: coords.lat, lng: coords.lng, insideOffice: inside, distanceM: dist,
        label: inside ? 'Office geofence verified' : 'Field location checkpoint'
      });
      const att = D.getTodayAttendance(user.id);
      if (att) {
        att.lastGpsOk = true;
        att.workLocation = inside ? 'In office' : 'Field';
        att.events.push({ time, label: inside ? 'Office geofence verified' : 'Field GPS checkpoint', mode: 'AUTO', lat: coords.lat, lng: coords.lng });
      }
      D.saveState(`${user.name} captured GPS (${coords.lat}, ${coords.lng})`, user.name);
      toast(inside ? `Inside IKAN Office geofence (${dist}m)` : `Field GPS logged (${dist}m from office)`);
      global.IKAN_APP.render();
    });
  }

  function updateLatePreview(val) {
    const el = document.getElementById('late-check-result');
    if (!el) return;
    const mins = D.calcLateMinutes(val, D.getState().settings);
    el.style.color = mins > 0 ? 'var(--red-600)' : 'var(--green-700)';
    el.textContent = mins > 0 ? `${mins} minutes late (${mins} min deducted)` : 'On time (0 min deduction)';
  }

  // Meeting Form Actions
  function syncDraftField(key, val) {
    if (MEETING_DRAFTS[ACTIVE_DRAFT_IDX]) MEETING_DRAFTS[ACTIVE_DRAFT_IDX][key] = val;
  }

  function autofillCustomer(companyName) {
    const d = MEETING_DRAFTS[ACTIVE_DRAFT_IDX];
    if (!d) return;
    d.companyName = companyName;
    const match = D.getState().visits
      .filter(v => v.companyName && v.companyName.toLowerCase() === String(companyName || '').trim().toLowerCase())
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (match) {
      d.companyType = match.companyType || d.companyType;
      d.personName = match.personName || d.personName;
      d.designation = match.designation || d.designation;
      d.contactNumber = match.contactNumber || d.contactNumber;
      d.emailId = match.emailId || d.emailId;
      toast(`Autofilled contact details for ${match.companyName}`);
      global.IKAN_APP.render();
    }
  }

  function markMeetingTime(which) {
    const d = MEETING_DRAFTS[ACTIVE_DRAFT_IDX];
    if (!d) return;
    const t = D.nowTimeHm();
    if (which === 'start') {
      d.startTime = t;
      toast('Meeting timer started at ' + t);
    } else {
      d.endTime = t;
      toast('Meeting ended at ' + t);
    }
    global.IKAN_APP.render();
  }

  function captureMeetingGps() {
    const d = MEETING_DRAFTS[ACTIVE_DRAFT_IDX];
    if (!d) return;
    tryGeolocate(coords => {
      if (!coords) return toast('GPS unavailable on this device/browser.', true);
      d.latitude = coords.lat;
      d.longitude = coords.lng;
      toast(`GPS attached (${coords.lat}, ${coords.lng})`);
      global.IKAN_APP.render();
    });
  }

  function addAnotherMeeting() {
    const user = global.IKAN_APP.getUser();
    MEETING_DRAFTS.push(createBlankDraft(user.id));
    ACTIVE_DRAFT_IDX = MEETING_DRAFTS.length - 1;
    global.IKAN_APP.render();
  }

  function selectDraft(idx) {
    ACTIVE_DRAFT_IDX = idx;
    global.IKAN_APP.render();
  }

  function removeDraft(idx) {
    if (MEETING_DRAFTS.length <= 1) return;
    MEETING_DRAFTS.splice(idx, 1);
    ACTIVE_DRAFT_IDX = Math.max(0, Math.min(ACTIVE_DRAFT_IDX, MEETING_DRAFTS.length - 1));
    global.IKAN_APP.render();
  }

  // Step 3 & 4 — Start Meeting -> In Meeting -> Finish & Submit Meeting (with Draft Persistence)
  function openStartMeetingModal() {
    const st = D.getState();
    const companyNames = [...new Set(st.visits.map(v => v.companyName).filter(Boolean))].sort();
    openModal('Start Customer Meeting', `
      <form onsubmit="IKAN_CORE.confirmStartMeeting(event)" class="stack">
        <p class="muted">Select an existing customer or enter a new customer name. Start time &amp; GPS are captured automatically.</p>
        <div class="field">
          <label>Customer / Company Name *</label>
          <input type="text" name="customerName" list="start-mtg-companies" required placeholder="Type existing or new customer name..." autofocus>
          <datalist id="start-mtg-companies">${companyNames.map(c => `<option value="${D.esc(c)}"></option>`).join('')}</datalist>
        </div>
        <div class="row" style="justify-content:flex-end">
          <button type="button" onclick="document.getElementById('ikan-modal').close()">Cancel</button>
          <button type="submit" class="btn-green">Start Meeting Now</button>
        </div>
      </form>
    `);
  }

  function confirmStartMeeting(e) {
    e.preventDefault();
    const user = global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') return;
    const customerName = String(new FormData(e.target).get('customerName') || '').trim();
    if (!customerName) return;
    document.getElementById('ikan-modal').close();

    const st = D.getState();
    const att = D.getTodayAttendance(user.id);
    const t = D.nowTimeHm();
    const mtg = {
      id: D.uid('mtg'),
      startedAtMs: Date.now(),
      startTime: t,
      customerName,
      lat: (att && att.lastLat) || '',
      lng: (att && att.lastLng) || ''
    };
    st.activeMeetings[user.id] = mtg;
    if (att) {
      att.events.push({ time: t, label: `Customer meeting started (${customerName})`, mode: 'MANUAL', lat: mtg.lat, lng: mtg.lng, status: 'In Meeting' });
    }
    D.saveState(`${user.name} started meeting with ${customerName}`, user.name);
    toast(`Meeting started with ${customerName} (${t})`);
    global.IKAN_APP.render();

    // Capture fresh GPS silently if not yet set
    tryGeolocate(coords => {
      if (!coords || !st.activeMeetings[user.id]) return;
      st.activeMeetings[user.id].lat = coords.lat;
      st.activeMeetings[user.id].lng = coords.lng;
      D.saveState();
    });
  }

  function finishMeeting() {
    const user = global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') return;
    const st = D.getState();
    const activeMtg = st.activeMeetings && st.activeMeetings[user.id];
    if (!activeMtg) return;

    const endT = D.nowTimeHm();
    const durMins = Math.max(1, Math.round((Date.now() - (activeMtg.startedAtMs || Date.now())) / 60000));
    delete st.activeMeetings[user.id];

    const att = D.getTodayAttendance(user.id);
    if (att) {
      att.meetingMinutes = (att.meetingMinutes || 0) + durMins;
      att.outsideMinutes = (att.outsideMinutes || 0) + durMins;
      att.events.push({ time: endT, label: `Customer meeting completed (${activeMtg.customerName})`, mode: 'MANUAL', durationMins: durMins, lat: activeMtg.lat, lng: activeMtg.lng, status: 'Field Work' });
    }

    // Create persisted Pending Report draft pre-filled with customer & timing
    const histMatch = st.visits
      .filter(v => v.companyName && v.companyName.toLowerCase() === activeMtg.customerName.toLowerCase())
      .sort((a, b) => b.date.localeCompare(a.date))[0];

    const pending = {
      id: D.uid('pend'),
      salespersonId: user.id,
      date: D.todayIso(),
      companyName: activeMtg.customerName,
      companyType: (histMatch && histMatch.companyType) || '',
      otherCompanyType: '',
      personName: (histMatch && histMatch.personName) || '',
      designation: (histMatch && histMatch.designation) || '',
      countryCode: '+971',
      contactNumber: (histMatch && histMatch.contactNumber) || '',
      emailId: (histMatch && histMatch.emailId) || '',
      meetingType: 'Follow-up Required',
      description: '',
      remarks: '',
      startTime: activeMtg.startTime,
      endTime: endT,
      durationMins: durMins,
      latitude: activeMtg.lat || (att && att.lastLat) || '',
      longitude: activeMtg.lng || (att && att.lastLng) || '',
      createdAt: new Date().toISOString()
    };
    st.pendingReports.unshift(pending);
    MEETING_DRAFTS = [{ ...pending, draftId: pending.id, pendingId: pending.id }];
    ACTIVE_DRAFT_IDX = 0;

    D.saveState(`${user.name} finished meeting with ${activeMtg.customerName} (${durMins} min)`, user.name);
    toast(`Meeting completed (${durMins} min) — complete & submit report.`);
    global.IKAN_APP.nav('meeting');
  }

  function resumePendingReport(pendingId) {
    const st = D.getState();
    const rec = (st.pendingReports || []).find(r => r.id === pendingId);
    if (!rec) return;
    MEETING_DRAFTS = [{ ...rec, draftId: rec.id, pendingId: rec.id }];
    ACTIVE_DRAFT_IDX = 0;
    global.IKAN_APP.nav('meeting');
  }

  function saveDraftToPending() {
    const user = global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') return;
    const d = MEETING_DRAFTS[ACTIVE_DRAFT_IDX];
    if (!d) return;
    const st = D.getState();
    const existingIdx = (st.pendingReports || []).findIndex(r => r.id === d.pendingId);
    const rec = { ...d, id: d.pendingId || D.uid('pend'), salespersonId: user.id, createdAt: new Date().toISOString() };
    d.pendingId = rec.id;
    if (existingIdx >= 0) st.pendingReports[existingIdx] = rec;
    else st.pendingReports.unshift(rec);
    D.saveState(`${user.name} saved meeting draft`, user.name);
    toast('Saved to Pending Reports — you can finish and submit anytime.');
    global.IKAN_APP.render();
  }

  function saveDraftAsVisit(d, user) {
    const st = D.getState();
    const att = D.getTodayAttendance(user.id);
    const lat = d.latitude || (att && att.lastLat) || '';
    const lng = d.longitude || (att && att.lastLng) || '';
    const visit = {
      recordId: D.uid('visit'),
      id: st.visits.length,
      salespersonId: user.id,
      salespersonName: user.name,
      date: d.date || D.todayIso(),
      companyName: d.companyName.trim(),
      companyType: d.companyType === 'Other' && d.otherCompanyType ? d.otherCompanyType.trim() : d.companyType,
      otherCompanyType: d.otherCompanyType || '',
      personName: d.personName.trim(),
      designation: d.designation.trim(),
      countryCode: d.countryCode || '+971',
      contactNumber: d.contactNumber.trim(),
      emailId: d.emailId.trim(),
      meetingType: d.meetingType || 'Other',
      description: d.description.trim(),
      remarks: d.remarks.trim(),
      latitude: lat,
      longitude: lng,
      googleMapsLink: lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : '',
      startTime: d.startTime || '',
      endTime: d.endTime || D.nowTimeHm(),
      timestamp: new Date().toISOString()
    };
    st.visits.unshift(visit);
    if (att) {
      att.events.push({ time: D.nowTimeHm(), label: `Submitted meeting: ${visit.companyName}`, mode: 'MANUAL', lat: visit.latitude, lng: visit.longitude });
    }
    return visit;
  }

  function isDuplicateVisit(d, user) {
    const dt = d.date || D.todayIso();
    const comp = (d.companyName || '').trim().toLowerCase();
    const desc = (d.description || '').trim().toLowerCase();
    return D.getState().visits.some(v =>
      v.salespersonId === user.id &&
      v.date === dt &&
      (v.companyName || '').trim().toLowerCase() === comp &&
      (v.description || '').trim().toLowerCase() === desc
    );
  }

  function submitCurrentMeeting(e) {
    e.preventDefault();
    const user = global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') return;
    const d = MEETING_DRAFTS[ACTIVE_DRAFT_IDX];
    if (!d.companyName || !d.personName || !d.description) return toast('Please fill required meeting fields.', true);
    if (isDuplicateVisit(d, user)) return toast('This exact meeting report was already submitted today (duplicate prevented).', true);
    const saved = saveDraftAsVisit(d, user);
    // Remove matching Pending Report draft once submitted
    if (d.pendingId) {
      const pList = D.getState().pendingReports || [];
      const pIdx = pList.findIndex(r => r.id === d.pendingId);
      if (pIdx >= 0) pList.splice(pIdx, 1);
    }
    MEETING_DRAFTS.splice(ACTIVE_DRAFT_IDX, 1);
    if (!MEETING_DRAFTS.length) MEETING_DRAFTS = [createBlankDraft(user.id)];
    ACTIVE_DRAFT_IDX = 0;
    D.addNotification('management', '', `${user.name} submitted a visit report for ${saved.companyName}`);
    D.saveState(`${user.name} submitted meeting report (${saved.companyName})`, user.name);
    toast(`Meeting report for ${saved.companyName} saved!`);
    global.IKAN_APP.setYear(saved.date.slice(0, 4));
    global.IKAN_APP.nav('reports');
  }

  function submitAllDrafts() {
    const user = global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') return;
    const valid = MEETING_DRAFTS.filter(d => d.companyName && d.personName && d.description);
    if (!valid.length) return toast('Complete at least one meeting draft before submitting.', true);
    valid.forEach(d => saveDraftAsVisit(d, user));
    MEETING_DRAFTS = [createBlankDraft(user.id)];
    ACTIVE_DRAFT_IDX = 0;
    D.saveState(`${user.name} submitted ${valid.length} meeting reports`, user.name);
    toast(`${valid.length} meeting report(s) submitted successfully!`);
    global.IKAN_APP.nav('reports');
  }

  // Leave Actions
  function updateLeaveDaysPreview(form) {
    const el = document.getElementById('leave-days-preview');
    if (!el) return;
    const s = form.elements.startDate.value;
    const e = form.elements.endDate.value;
    if (!s || !e) return;
    const days = D.calendarDays(s, e);
    if (days <= 0) {
      el.style.background = 'var(--danger-100)';
      el.style.color = 'var(--danger-700)';
      el.textContent = 'To Date must be on or after From Date.';
      return;
    }
    el.style.background = 'var(--green-100)';
    el.style.color = 'var(--green-700)';
    el.textContent = `Automatically calculated duration: ${days} calendar day(s) (includes weekends & public holidays).`;
  }

  function submitLeave(e) {
    e.preventDefault();
    const user = global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') return;
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const days = D.calendarDays(fd.startDate, fd.endDate);
    if (days <= 0) return toast('End date must be on or after start date.', true);

    const st = D.getState();
    const overlap = st.leaveRequests.find(r =>
      r.salespersonId === user.id && r.status !== 'Rejected' &&
      r.startDate <= fd.endDate && r.endDate >= fd.startDate
    );
    if (overlap) return toast('These dates overlap an existing leave request.', true);

    st.leaveRequests.unshift({
      id: D.uid('lv'),
      salespersonId: user.id,
      type: fd.type,
      startDate: fd.startDate,
      endDate: fd.endDate,
      days,
      reason: fd.reason.trim(),
      handover: (fd.handover || '').trim(),
      status: 'Pending',
      decidedByName: '',
      decisionRemarks: '',
      createdAt: new Date().toISOString()
    });
    D.addNotification('management', '', `${user.name} requested ${days}d ${fd.type} (${D.fmtDate(fd.startDate)} – ${D.fmtDate(fd.endDate)})`);
    D.saveState(`${user.name} submitted ${fd.type} request (${days} days)`, user.name);
    toast('Leave request submitted for approval.');
    global.IKAN_APP.render();
  }

  function decideLeave(leaveId, decision) {
    const user = global.IKAN_APP.getUser();
    const canApprove = user && (user.role === 'admin' || user.canApproveLeave);
    if (!canApprove) return toast('You do not have permission to approve or reject leave.', true);
    const req = D.getState().leaveRequests.find(r => r.id === leaveId);
    if (!req) return;
    req.status = decision;
    // Privacy rule: Never reveal Admin identity in user-facing records
    req.decidedByName = user.role === 'admin' ? 'Management' : user.name;
    req.decisionRemarks = `${decision} on ${D.fmtDate(D.todayIso())}`;
    D.addNotification('salesperson', req.salespersonId, `Your ${req.type} (${D.fmtDate(req.startDate)} – ${D.fmtDate(req.endDate)}) was ${decision}.`);
    D.saveState(`Leave request ${req.id} marked ${decision}`, user.role === 'admin' ? 'admin' : user.name);
    toast(`Leave request ${decision.toLowerCase()}.`);
    global.IKAN_APP.render();
  }

  global.IKAN_CORE = {
    toast,
    openModal,
    avatarHtml,
    logoHtml,
    renderGeoMap,
    renderLogin,
    renderSalesOverview,
    renderAttendance,
    renderLiveLocation,
    renderDailyMeeting,
    renderLeave,
    renderAttendanceAnalytics,
    computeAttendanceDurations,
    startWork,
    endWork,
    openStartMeetingModal,
    confirmStartMeeting,
    finishMeeting,
    resumePendingReport,
    saveDraftToPending,
    getLiveGpsState: () => LAST_GPS_STATE,
    ensureAutoGpsIfOnDuty,
    stopAutoGpsWatch,
    toggleBreak,
    logManualLocation,
    captureLiveGps,
    updateLatePreview,
    syncDraftField,
    autofillCustomer,
    markMeetingTime,
    captureMeetingGps,
    addAnotherMeeting,
    selectDraft,
    removeDraft,
    submitCurrentMeeting,
    submitAllDrafts,
    updateLeaveDaysPreview,
    submitLeave,
    decideLeave
  };
})(window);
