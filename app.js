/* IKAN Sales & Employee Management System — Main Application Router & Shell */
(function (global) {
  'use strict';

  const D = global.IKAN_DATA;
  const C = global.IKAN_CORE;
  const M = global.IKAN_MGMT;

  const ctx = {
    user: D.loadSession(),
    page: 'overview',
    subTab: { meetings: 'meeting', attendance: 'attendance', tasks: 'tasks' },
    year: '2026',
    selectedPerson: '',
    salesPerson: 'adil',
    salesYear: '2027',
    salesPeriod: 'Full year',
    analyticsPeriod: 'Monthly',
    plannerMonth: '2027-01',
    visitFilter: {},
    adminSp: 'adil',
    adminYear: '2027',
    loginError: '',
    sidebarOpen: false
  };

  function getMenu(user) {
    if (!user) return [];
    if (user.role === 'salesperson') {
      return [
        { id: 'overview', label: 'Overview' },
        { id: 'meetings', label: 'Meetings & Visits' },
        { id: 'attendance', label: 'Attendance & GPS' },
        { id: 'leave', label: 'Leave & Vacation' },
        { id: 'sales', label: 'Sales Performance' },
        { id: 'tasks', label: 'Tasks & Reviews' }
      ];
    }
    const mgmt = [
      { id: 'overview', label: 'Overview' },
      { id: 'profiles', label: 'Employee Profiles' },
      { id: 'attendance', label: 'Attendance' },
      { id: 'location', label: 'Live Location' },
      { id: 'sales', label: 'Sales Performance' },
      { id: 'reports', label: 'Visit Reports' },
      { id: 'leave', label: 'Leave Approvals' },
      { id: 'analytics', label: 'Attendance Analytics' },
      { id: 'tasks', label: 'Task Management' },
      { id: 'reviews', label: 'Sales Review' },
      { id: 'tv', label: 'TV Display' }
    ];
    if (user.role === 'admin') {
      mgmt.push({ id: 'admin', label: 'Backend Control' });
    }
    return mgmt;
  }

  function render() {
    const root = document.getElementById('app');
    if (!root) return;

    if (!ctx.user) {
      M.stopTvTimer();
      C.stopAutoGpsWatch();
      root.innerHTML = C.renderLogin(ctx);
      return;
    }
    C.ensureAutoGpsIfOnDuty();

    if (ctx.page === 'tv' && ctx.user.role !== 'salesperson') {
      root.innerHTML = M.renderTvScreen(ctx);
      M.startTvTimer();
      return;
    }
    M.stopTvTimer();

    const st = D.getState();
    const isStaff = ctx.user.role === 'salesperson';
    const isAdmin = ctx.user.role === 'admin';
    const menu = getMenu(ctx.user);
    const pendingLeaves = st.leaveRequests.filter(r => r.status === 'Pending').length;
    const openTasks = st.tasks.filter(t => isStaff ? (t.salespersonId === ctx.user.id && t.status !== 'Completed') : t.status !== 'Completed').length;
    const smartAlerts = D.getSmartAlerts(ctx.user, C.getLiveGpsState ? C.getLiveGpsState() : null);

    const titles = {
      overview: isStaff ? `Good day, ${ctx.user.name}` : 'Main Management Dashboard',
      profiles: 'Employee Profiles',
      meetings: 'Meetings & Visit Reports',
      attendance: isStaff ? 'Attendance, GPS & Analytics' : '01 | Daily Work Attendance',
      location: '02 | Automatic GPS & Movement Tracking',
      meeting: '03 | Daily Sales Meeting Form',
      leave: isStaff ? 'Leave & Vacation' : '04 | Leave Approvals & Vacation Planner',
      analytics: '05 | Attendance Analytics',
      sales: 'Sales Performance',
      reports: '07 | Visit Submission Reports',
      tasks: isStaff ? 'Tasks & Meeting Reviews' : '08 | Multiple Task Management',
      reviews: '09 | Sales Meeting Review',
      admin: 'Private Backend Control'
    };

    function subTabsBar(group, items) {
      const activeSub = ctx.subTab[group] || items[0][0];
      return `<div class="seg-tabs mb-16 no-print">${items.map(([k, lbl]) => `<button type="button" class="${activeSub === k ? 'active' : ''}" onclick="IKAN_APP.setSubTab('${group}','${k}')">${D.esc(lbl)}</button>`).join('')}</div>`;
    }

    let bodyHtml = '';
    if (isStaff && ctx.page === 'meetings') {
      const sub = ctx.subTab.meetings || 'meeting';
      const myVisitsCnt = st.visits.filter(v => v.salespersonId === ctx.user.id).length;
      bodyHtml = subTabsBar('meetings', [['meeting', 'New Meeting Form'], ['reports', `My Visit Reports (${myVisitsCnt})`]]) +
        (sub === 'reports' ? M.renderVisitReports(ctx) : C.renderDailyMeeting(ctx));
    } else if (isStaff && ctx.page === 'attendance') {
      const sub = ctx.subTab.attendance || 'attendance';
      bodyHtml = subTabsBar('attendance', [['attendance', 'Daily Control'], ['location', 'Live GPS Map'], ['analytics', 'Analytics']]) +
        (sub === 'location' ? C.renderLiveLocation(ctx) : (sub === 'analytics' ? C.renderAttendanceAnalytics(ctx) : C.renderAttendance(ctx)));
    } else if (isStaff && ctx.page === 'tasks') {
      const sub = ctx.subTab.tasks || 'tasks';
      bodyHtml = subTabsBar('tasks', [['tasks', 'My Tasks Board'], ['reviews', 'Meeting Reviews']]) +
        (sub === 'reviews' ? M.renderMeetingReviews(ctx) : M.renderTasks(ctx));
    } else {
      bodyHtml = ({
        overview: () => isStaff ? C.renderSalesOverview(ctx) : M.renderManagementOverview(ctx),
        profiles: () => M.renderEmployeeProfiles(ctx),
        attendance: () => C.renderAttendance(ctx),
        location: () => C.renderLiveLocation(ctx),
        meeting: () => C.renderDailyMeeting(ctx),
        leave: () => C.renderLeave(ctx),
        analytics: () => C.renderAttendanceAnalytics(ctx),
        sales: () => M.renderSalesPerformance(ctx),
        reports: () => M.renderVisitReports(ctx),
        tasks: () => M.renderTasks(ctx),
        reviews: () => M.renderMeetingReviews(ctx),
        admin: () => M.renderAdminConsole(ctx)
      }[ctx.page] || (() => isStaff ? C.renderSalesOverview(ctx) : M.renderManagementOverview(ctx)))();
    }

    const showGlobalYear = ['overview', 'profiles'].includes(ctx.page);
    const cloudConnected = Boolean(st.settings.appsScriptUrl);

    root.innerHTML = `
      <div class="app-shell">
        <header class="topbar">
          <div class="topbar-brand">
            <button type="button" class="topbar-btn mobile-menu-btn" aria-label="Menu" onclick="IKAN_APP.toggleSidebar()">☰</button>
            <div class="logo-box" style="padding:4px 9px">${C.logoHtml(22)}</div>
            <span class="topbar-title">Sales &amp; Employee Management</span>
          </div>
          <div class="topbar-meta">
            <span class="topbar-pill hide-mobile">${st.lastSyncError ? 'Offline / Retry Pending' : (cloudConnected ? 'Cloud Sync Connected' : 'Local Workspace')}</span>
            <button type="button" class="topbar-btn" onclick="IKAN_APP.openNotifications()">Alerts${smartAlerts.length ? ` (${smartAlerts.length})` : ''}</button>
            ${!isStaff ? `<button type="button" class="topbar-btn hide-mobile" onclick="IKAN_APP.nav('tv')">TV Mode</button>` : ''}
            <button type="button" class="topbar-btn" onclick="IKAN_APP.logout()">Sign Out</button>
          </div>
        </header>

        <aside class="sidebar ${ctx.sidebarOpen ? 'open' : ''}">
          <div class="sidebar-profile">
            ${isStaff ? C.avatarHtml(ctx.user.id) : `<span class="avatar-initials">${isAdmin ? 'BK' : D.esc(ctx.user.name.slice(0, 2).toUpperCase())}</span>`}
            <div style="min-width:0">
              <strong style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${isAdmin ? 'Private Backend' : D.esc(ctx.user.name)}</strong>
              <small>${isStaff ? 'Sales Department' : (isAdmin ? 'Full Control' : D.esc(ctx.user.title || 'Management'))}</small>
            </div>
          </div>

          <nav class="sidebar-nav" aria-label="Main navigation">
            ${menu.map(item => {
              let badge = '';
              if (item.id === 'leave' && !isStaff && pendingLeaves > 0) badge = `<span class="nav-badge">${pendingLeaves}</span>`;
              if (item.id === 'tasks' && openTasks > 0) badge = `<span class="nav-badge">${openTasks}</span>`;
              return `<button type="button" class="nav-item ${ctx.page === item.id ? 'active' : ''}" onclick="IKAN_APP.nav('${item.id}')">${D.esc(item.label)}${badge}</button>`;
            }).join('')}
          </nav>

          <div style="margin-top:auto;padding:10px;border-top:1px solid var(--border);font-size:11.5px;color:var(--muted)">
            <div><strong>IKAN</strong> · UAE Time</div>
            <div>${D.fmtDate(D.todayIso())} · Cutover 1 Jan 2027</div>
          </div>
        </aside>

        <main class="main-area" onclick="IKAN_APP.closeSidebarIfOpen()">
          <div class="page-header between">
            <div>
              <div class="page-crumb">${isStaff ? 'EMPLOYEE WORKSPACE' : (isAdmin ? 'BACKEND CONTROL' : 'MANAGEMENT PORTAL')} / ${D.fmtDate(D.todayIso())}</div>
              <h1>${D.esc(titles[ctx.page] || 'IKAN')}</h1>
            </div>
            ${showGlobalYear ? `
              <div class="row no-print">
                <select aria-label="Filter year" onchange="IKAN_APP.setYear(this.value)">
                  ${['2026', '2027', 'All years'].map(y => `<option value="${y}" ${ctx.year === y ? 'selected' : ''}>${y}</option>`).join('')}
                </select>
              </div>
            ` : ''}
          </div>
          ${bodyHtml}
        </main>
      </div>
    `;
  }

  function handleLogin(e) {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const result = D.authenticate(fd.identifier, fd.password);
    if (!result || !result.user) {
      ctx.loginError = (result && result.error) || 'Invalid username/email or password. Please try again.';
      render();
      return;
    }
    ctx.loginError = '';
    ctx.user = result.user;
    ctx.page = result.user.role === 'admin' ? 'admin' : 'overview';
    ctx.selectedPerson = '';
    ctx.visitFilter = {};
    D.saveSession(result.user);
    render();
  }

  function quickSwitch(userId) {
    const user = D.quickLoginUser(userId);
    if (!user) return;
    ctx.loginError = '';
    ctx.user = user;
    ctx.page = 'overview';
    ctx.selectedPerson = '';
    ctx.visitFilter = {};
    D.saveSession(user);
    render();
  }

  function logout() {
    M.stopTvTimer();
    ctx.user = null;
    ctx.page = 'overview';
    ctx.sidebarOpen = false;
    D.saveSession(null);
    render();
  }

  function nav(pageId) {
    if (ctx.user && ctx.user.role === 'salesperson') {
      if (pageId === 'meeting') { ctx.page = 'meetings'; ctx.subTab.meetings = 'meeting'; }
      else if (pageId === 'reports') { ctx.page = 'meetings'; ctx.subTab.meetings = 'reports'; }
      else if (pageId === 'location') { ctx.page = 'attendance'; ctx.subTab.attendance = 'location'; }
      else if (pageId === 'analytics') { ctx.page = 'attendance'; ctx.subTab.attendance = 'analytics'; }
      else if (pageId === 'reviews') { ctx.page = 'tasks'; ctx.subTab.tasks = 'reviews'; }
      else { ctx.page = pageId; }
    } else {
      ctx.page = pageId;
    }
    ctx.sidebarOpen = false;
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function setSubTab(group, sub) {
    ctx.subTab[group] = sub;
    render();
  }

  function openEmployeeProfile(spId) {
    ctx.selectedPerson = spId;
    ctx.page = 'profiles';
    ctx.sidebarOpen = false;
    render();
  }

  function toggleSidebar() { ctx.sidebarOpen = !ctx.sidebarOpen; render(); }
  function closeSidebarIfOpen() { if (ctx.sidebarOpen) { ctx.sidebarOpen = false; render(); } }
  function setYear(y) { ctx.year = y; render(); }
  function setSalesFilter(k, v) { ctx[k] = v; render(); }
  function setAnalyticsPeriod(p) { ctx.analyticsPeriod = p; render(); }
  function setPlannerMonth(m) { ctx.plannerMonth = m; render(); }
  function setAdminFilter(k, v) { ctx[k] = v; render(); }
  function updateVisitFilter(k, v) { ctx.visitFilter[k] = v; render(); }
  function resetVisitFilters() { ctx.visitFilter = {}; ctx.year = 'All years'; render(); }

  function openNotifications() {
    const alerts = D.getSmartAlerts(ctx.user, C.getLiveGpsState ? C.getLiveGpsState() : null);
    C.openModal('Smart Notifications & Alerts', alerts.length
      ? `<div class="stack">${alerts.map(a => `
          <div class="card" style="padding:12px 14px;border-left:4px solid ${a.level === 'red' ? 'var(--red-600)' : (a.level === 'amber' ? 'var(--amber-700)' : (a.level === 'green' ? 'var(--green-600)' : 'var(--blue-500)'))}">
            <strong>${D.esc(a.title)}</strong>
            <div class="muted" style="margin-top:2px">${D.esc(a.text)}</div>
          </div>
        `).join('')}</div>`
      : `<p class="muted">No active alerts right now. All attendance, GPS, reports, and tasks are up to date.</p>`);
  }

  global.IKAN_APP = {
    render,
    handleLogin,
    quickSwitch,
    logout,
    nav,
    setSubTab,
    openEmployeeProfile,
    openNotifications,
    toggleSidebar,
    closeSidebarIfOpen,
    setYear,
    setSalesFilter,
    setAnalyticsPeriod,
    setPlannerMonth,
    setAdminFilter,
    updateVisitFilter,
    resetVisitFilters,
    getUser: () => ctx.user,
    getPage: () => ctx.page,
    getCtx: () => ctx
  };

  render();
})(window);
