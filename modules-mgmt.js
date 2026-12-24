/* IKAN Sales & Employee Management System — Management, Reports, Tasks, Reviews, TV & Hidden Admin (06–11) */
(function (global) {
  'use strict';

  const D = global.IKAN_DATA;
  const C = global.IKAN_CORE;

  // =========================================================
  // 06 · SALES PERFORMANCE — REDESIGNED (Pages 14–15)
  // =========================================================
  function renderSalesPerformance(ctx) {
    const isStaff = ctx.user.role === 'salesperson';
    const spId = isStaff ? ctx.user.id : (ctx.salesPerson || ctx.selectedPerson || D.SALES_TEAM[0].id);
    const sp = D.SALES_TEAM.find(s => s.id === spId) || D.SALES_TEAM[0];
    const yr = ctx.salesYear || '2027';
    const period = ctx.salesPeriod || 'Full year';
    const m = D.getSalesMetrics(sp.id, yr, period);

    const maxVal = Math.max(1, ...m.rows.map(r => Math.max(r.target || 0, r.actual || 0)));

    return `
      <div class="card mb-16">
        <div class="between mb-16">
          <div>
            <h2>Sales Performance | ${D.esc(sp.name.toUpperCase())}</h2>
            <small>Monthly, quarterly &amp; full-year AED tracking · Missing months remain “Not entered”, never zero</small>
          </div>
          <span class="badge badge-blue">NO INVOICE OR PAYMENT DETAILS</span>
        </div>

        <div class="grid-3 mb-16">
          <div class="field" style="margin:0">
            <label>Salesperson</label>
            ${isStaff
              ? `<input type="text" value="${D.esc(sp.name)}" disabled>`
              : `<select onchange="IKAN_APP.setSalesFilter('salesPerson', this.value)">${D.SALES_TEAM.map(s => `<option value="${s.id}" ${s.id === sp.id ? 'selected' : ''}>${D.esc(s.name)}</option>`).join('')}</select>`}
          </div>
          <div class="field" style="margin:0">
            <label>Year</label>
            <select onchange="IKAN_APP.setSalesFilter('salesYear', this.value)">
              ${['2027', '2026'].map(y => `<option value="${y}" ${yr === y ? 'selected' : ''}>${y}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="margin:0">
            <label>Sales Period</label>
            <select onchange="IKAN_APP.setSalesFilter('salesPeriod', this.value)">
              ${['Full year', 'Q1', 'Q2', 'Q3', 'Q4'].map(p => `<option value="${p}" ${period === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- 4 AED KPI Cards (Page 14) -->
        <div class="grid-4 mb-16">
          <div class="kpi-card">
            <span class="kpi-label">Sales Target</span>
            <span class="kpi-val" style="font-size:21px">${D.fmtAed(m.totalTarget)}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Actual Sales</span>
            <span class="kpi-val" style="font-size:21px">${D.fmtAed(m.totalActual)}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Remaining Target</span>
            <span class="kpi-val" style="font-size:21px">${D.fmtAed(m.remaining)}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Achievement</span>
            <span class="kpi-val" style="font-size:24px;color:${m.achievement !== null && m.achievement >= 100 ? 'var(--green-700)' : 'var(--navy-900)'}">
              ${m.achievement !== null ? m.achievement.toFixed(2) + '%' : 'Not entered'}
            </span>
          </div>
        </div>

        <!-- Grouped Monthly Sales vs Target Bar Chart (Page 14) -->
        <div class="between mb-12">
          <h3>Monthly sales vs. target (AED)</h3>
          <div class="row" style="gap:14px">
            <span class="row" style="gap:5px"><span class="dot" style="background:#c7d9ec"></span><small>Monthly target</small></span>
            <span class="row" style="gap:5px"><span class="dot" style="background:var(--navy-800)"></span><small>Actual sales</small></span>
          </div>
        </div>
        <div class="bar-chart">
          ${m.rows.map(r => {
            const tH = r.target ? Math.max(6, Math.round((r.target / maxVal) * 140)) : 0;
            const aH = r.actual ? Math.max(6, Math.round((r.actual / maxVal) * 140)) : 0;
            return `
              <div class="bar-col">
                <div class="bar-pair">
                  ${r.target !== null ? `<div class="bar-stick target" style="height:${tH}px" title="Target: ${D.fmtAed(r.target)}"></div>` : ''}
                  ${r.actual !== null
                    ? `<div class="bar-stick actual" style="height:${aH}px" title="Actual: ${D.fmtAed(r.actual)}"></div>`
                    : `<span class="bar-ne">N/E</span>`}
                </div>
                <span class="bar-lbl">${r.month}</span>
              </div>
            `;
          }).join('')}
        </div>
        <small class="muted mt-12" style="display:block">${m.recordedMonths} recorded month(s) in ${yr} · Fresh 2027 sales figures start from zero/not entered until entered in backend settings.</small>
      </div>

      <!-- Monthly Breakdown Table + Calculation Logic (Page 15) -->
      <div class="grid-asymmetric">
        <div class="card">
          <h2 class="mb-12">${D.esc(sp.name.toUpperCase())} | Monthly sales breakdown (${yr})</h2>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Month</th><th>Target (AED)</th><th>Sales (AED)</th><th>Achievement</th></tr></thead>
              <tbody>
                ${m.rows.map(r => `
                  <tr>
                    <td><strong>${r.month}</strong></td>
                    <td>${D.fmtNum(r.target)}</td>
                    <td>${D.fmtNum(r.actual)}</td>
                    <td>${r.achievement !== null ? `<span class="badge ${r.achievement >= 100 ? 'badge-green' : 'badge-blue'}">${r.achievement.toFixed(2)}%</span>` : '—'}</td>
                  </tr>
                `).join('')}
                <tr style="background:#f4f8fc;font-weight:700">
                  <td>${D.esc(period)} Total</td>
                  <td>${D.fmtNum(m.totalTarget)}</td>
                  <td>${D.fmtNum(m.totalActual)}</td>
                  <td>${m.achievement !== null ? m.achievement.toFixed(2) + '%' : '—'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card stack" style="align-content:start">
          <h2>Calculation logic</h2>
          <div><small>Monthly target</small><div><strong>Quarterly target / 3</strong></div></div>
          <div><small>Actual sales</small><div><strong>Sum of recorded monthly sales</strong></div></div>
          <div><small>Remaining target</small><div><strong>Target − actual sales</strong></div></div>
          <div><small>Achievement</small><div><strong>Actual sales / target × 100</strong></div></div>
          <div style="border-top:1px solid var(--border);padding-top:12px">
            <h3 class="mb-12">Data integrity rules</h3>
            <p class="muted">Missing months remain <strong>Not entered</strong> (never treated as zero). Visit counts never represent financial amounts. No invoices, purchase orders, or payment details are stored here.</p>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 07 · VISIT SUBMISSION REPORTS (Page 9)
  // =========================================================
  function getFilteredVisits(ctx) {
    const st = D.getState();
    const isStaff = ctx.user.role === 'salesperson';
    const f = ctx.visitFilter || {};
    let list = st.visits.filter(v => {
      if (isStaff && v.salespersonId !== ctx.user.id) return false;
      if (!isStaff && f.salesperson && v.salespersonId !== f.salesperson) return false;
      if (ctx.year && ctx.year !== 'All years' && !(v.date || '').startsWith(ctx.year)) return false;
      if (f.from && v.date < f.from) return false;
      if (f.to && v.date > f.to) return false;
      if (f.companyType && v.companyType !== f.companyType) return false;
      if (f.meetingType && v.meetingType !== f.meetingType) return false;
      if (f.q) {
        const hay = [v.companyName, v.companyType, v.personName, v.designation, v.meetingType, v.description, v.remarks, v.salespersonName].join(' ').toLowerCase();
        if (!hay.includes(f.q.toLowerCase())) return false;
      }
      return true;
    });
    list.sort((a, b) => {
      const cmp = (b.date || '').localeCompare(a.date || '') || String(b.timestamp || '').localeCompare(String(a.timestamp || ''));
      return f.sort === 'oldest' ? -cmp : cmp;
    });
    return list;
  }

  function renderVisitReports(ctx) {
    const isStaff = ctx.user.role === 'salesperson';
    const f = ctx.visitFilter || {};
    const list = getFilteredVisits(ctx);
    const allInScope = D.getState().visits.filter(v => !isStaff || v.salespersonId === ctx.user.id);
    const uniqueCompanies = new Set(list.map(v => (v.companyName || '').trim().toLowerCase()).filter(Boolean)).size;
    const uniquePeople = new Set(list.map(v => v.salespersonId)).size;
    const companyTypes = [...new Set(allInScope.map(v => v.companyType).filter(Boolean))].sort();
    const meetingTypes = [...new Set(allInScope.map(v => v.meetingType).filter(Boolean))].sort();

    return `
      <div class="grid-3 mb-16">
        <div class="kpi-card"><span class="kpi-label">Total Visits</span><span class="kpi-val">${list.length}</span><span class="kpi-sub">Filter: ${D.esc(ctx.year)}</span></div>
        <div class="kpi-card"><span class="kpi-label">Companies Visited</span><span class="kpi-val">${uniqueCompanies}</span><span class="kpi-sub">Unique customer accounts</span></div>
        <div class="kpi-card"><span class="kpi-label">${isStaff ? 'Follow-up Required' : 'Active Salespersons'}</span><span class="kpi-val">${isStaff ? list.filter(v => v.meetingType === 'Follow-up Required').length : uniquePeople}</span><span class="kpi-sub">${isStaff ? 'Open follow-up meetings' : 'Adil · Ajay · Jenny (Essam archived)'}</span></div>
      </div>

      <div class="card mb-16 no-print">
        <div class="field">
          <label>Search reports</label>
          <input id="visit-search-input" type="text" placeholder="Search company, contact, designation, description or remarks..." value="${D.esc(f.q || '')}" oninput="IKAN_MGMT.setVisitSearch(this.value)">
        </div>
        <div class="grid-6">
          ${!isStaff ? `
            <div class="field" style="margin:0">
              <label>Salesperson</label>
              <select onchange="IKAN_MGMT.setVisitFilter('salesperson', this.value)">
                <option value="">All salespersons</option>
                ${D.SALES_TEAM.map(s => `<option value="${s.id}" ${f.salesperson === s.id ? 'selected' : ''}>${D.esc(s.name)}</option>`).join('')}
              </select>
            </div>
          ` : ''}
          <div class="field" style="margin:0">
            <label>Year</label>
            <select aria-label="Report Year" onchange="IKAN_APP.setYear(this.value)">
              ${['2026', '2027', 'All years'].map(y => `<option value="${y}" ${ctx.year === y ? 'selected' : ''}>${y}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="margin:0">
            <label>From Date</label>
            <input type="date" value="${D.esc(f.from || '')}" onchange="IKAN_MGMT.setVisitFilter('from', this.value)">
          </div>
          <div class="field" style="margin:0">
            <label>To Date</label>
            <input type="date" value="${D.esc(f.to || '')}" onchange="IKAN_MGMT.setVisitFilter('to', this.value)">
          </div>
          <div class="field" style="margin:0">
            <label>Company Type</label>
            <select onchange="IKAN_MGMT.setVisitFilter('companyType', this.value)">
              <option value="">All company types</option>
              ${companyTypes.map(t => `<option ${f.companyType === t ? 'selected' : ''}>${D.esc(t)}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="margin:0">
            <label>Meeting Type</label>
            <select onchange="IKAN_MGMT.setVisitFilter('meetingType', this.value)">
              <option value="">All meeting types</option>
              ${meetingTypes.map(t => `<option ${f.meetingType === t ? 'selected' : ''}>${D.esc(t)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="between mt-12">
          <div class="row">
            <small>Showing <strong>${list.length}</strong> report(s)</small>
            <select aria-label="Sort order" style="padding:5px 10px;font-size:12.5px" onchange="IKAN_MGMT.setVisitFilter('sort', this.value)">
              <option value="newest" ${f.sort !== 'oldest' ? 'selected' : ''}>Newest first</option>
              <option value="oldest" ${f.sort === 'oldest' ? 'selected' : ''}>Oldest first</option>
            </select>
            <button type="button" class="btn-sm btn-ghost" onclick="IKAN_MGMT.resetVisitFilters()">Reset filters</button>
          </div>
          <div class="row">
            <button type="button" class="btn-sm btn-primary" onclick="IKAN_MGMT.exportVisitsExcel()">Export Excel (.xls)</button>
            <button type="button" class="btn-sm" onclick="IKAN_MGMT.exportVisitsCsv()">Export CSV</button>
            <button type="button" class="btn-sm" onclick="window.print()">Print / PDF</button>
          </div>
        </div>
      </div>

      <div class="card" id="visit-results-card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Salesperson</th><th>Company Name</th><th>Company Type</th><th>Meeting Type</th><th class="no-print">Action</th></tr>
            </thead>
            <tbody id="visit-results-tbody">
              ${renderVisitRows(list)}
            </tbody>
          </table>
        </div>
        <small class="muted mt-12" style="display:block">View opens the complete meeting form, contact information, description, remarks, and GPS Google Maps location. No invoice, PO, or payment details.</small>
      </div>
    `;
  }

  function renderVisitRows(list) {
    return list.length ? list.map(v => `
      <tr>
        <td style="white-space:nowrap">${D.fmtDate(v.date)}</td>
        <td><strong>${D.esc(v.salespersonName.toUpperCase())}</strong></td>
        <td>${D.esc(v.companyName)}</td>
        <td>${D.esc(v.companyType || '—')}</td>
        <td><span class="badge ${v.meetingType === 'Follow-up Required' ? 'badge-amber' : (v.meetingType === 'Order Received' ? 'badge-green' : 'badge-blue')}">${D.esc(v.meetingType)}</span></td>
        <td class="no-print"><button type="button" class="btn-sm" onclick="IKAN_MGMT.viewVisitDetail('${D.esc(v.recordId)}')">View</button></td>
      </tr>
    `).join('') : `<tr><td colspan="6" class="muted">No visit records match the selected filters.</td></tr>`;
  }

  function viewVisitDetail(recordId) {
    const v = D.getState().visits.find(x => x.recordId === recordId);
    if (!v) return;
    const rows = [
      ['Visit Date', D.fmtDate(v.date)],
      ['Salesperson', v.salespersonName],
      ['Company Name', v.companyName],
      ['Company Type', v.companyType || '—'],
      ['Contact Person', v.personName || '—'],
      ['Designation', v.designation || '—'],
      ['Phone', v.contactNumber ? `${v.countryCode || ''} ${v.contactNumber}`.trim() : '—'],
      ['Email ID', v.emailId || '—'],
      ['Meeting Type', v.meetingType || '—'],
      ['Meeting Time', v.startTime || v.endTime ? `${v.startTime || '—'} – ${v.endTime || '—'}` : '—'],
      ['GPS Coordinates', v.latitude && v.longitude ? `${v.latitude}, ${v.longitude}` : 'Not recorded'],
      ['Record ID', v.recordId]
    ];
    C.openModal(`Visit Report · ${v.companyName}`, `
      <dl class="detail-grid">
        ${rows.map(([k, val]) => `<div class="detail-item"><dt>${D.esc(k)}</dt><dd>${D.esc(val)}</dd></div>`).join('')}
      </dl>
      <div class="mt-16">
        <dt style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Description / Details</dt>
        <p style="margin-top:4px;white-space:pre-wrap;background:#f8fafc;padding:11px;border-radius:8px;border:1px solid var(--border)">${D.esc(v.description || '—')}</p>
      </div>
      <div class="mt-12">
        <dt style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Remarks</dt>
        <p style="margin-top:4px;white-space:pre-wrap;background:#f8fafc;padding:11px;border-radius:8px;border:1px solid var(--border)">${D.esc(v.remarks || '—')}</p>
      </div>
      ${v.googleMapsLink ? `<div class="mt-16"><a class="btn-primary btn-sm" style="display:inline-flex;padding:8px 14px;border-radius:8px;color:#fff;text-decoration:none" target="_blank" rel="noreferrer" href="${D.esc(v.googleMapsLink)}">Open Visit Location in Google Maps ↗</a></div>` : ''}
    `);
  }

  // =========================================================
  // 08 · MULTIPLE TASK MANAGEMENT (Page 18 Kanban Board)
  // =========================================================
  function renderTasks(ctx) {
    const st = D.getState();
    const isStaff = ctx.user.role === 'salesperson';
    const canAssign = ctx.user.role === 'admin' || Boolean(ctx.user.canAssignTasks);
    const canCreate = isStaff || canAssign;
    const today = D.todayIso();

    const list = st.tasks.filter(t => isStaff ? t.salespersonId === ctx.user.id : (!ctx.selectedPerson || t.salespersonId === ctx.selectedPerson));
    const cols = [
      { key: 'Pending', label: 'Pending', color: 'var(--amber-700)' },
      { key: 'In Progress', label: 'In Progress', color: 'var(--blue-500)' },
      { key: 'Completed', label: 'Completed', color: 'var(--green-700)' }
    ];

    return `
      ${canCreate ? `
        <form class="card mb-16" onsubmit="IKAN_MGMT.createTask(event)">
          <div class="between mb-12">
            <h2>${canAssign ? 'Assign New Task' : 'Add Personal Follow-up Task'}</h2>
            <small>Pending tasks carry forward automatically across days &amp; years</small>
          </div>
          <div class="grid-4">
            ${!isStaff ? `
              <div class="field" style="margin:0">
                <label>Assign To *</label>
                <select name="salespersonId" required>
                  ${D.SALES_TEAM.map(s => `<option value="${s.id}">${D.esc(s.name)}</option>`).join('')}
                </select>
              </div>
            ` : ''}
            <div class="field ${isStaff ? 'span-2' : ''}" style="margin:0">
              <label>Task Title *</label>
              <input type="text" name="title" required placeholder="e.g. Customer follow-up / Prepare submittal">
            </div>
            <div class="field" style="margin:0">
              <label>Due Date *</label>
              <input type="date" name="dueDate" required value="${today}">
            </div>
            <div class="field" style="margin:0">
              <label>Priority</label>
              <select name="priority"><option>Normal</option><option>High</option><option>Low</option></select>
            </div>
          </div>
          <div class="row mt-12">
            <input type="text" name="description" style="flex:1" placeholder="Optional task instructions or notes...">
            <button type="submit" class="btn-primary">Save Task</button>
          </div>
        </form>
      ` : ''}

      <!-- 3-Column Kanban Board (Page 18) -->
      <div class="kanban">
        ${cols.map(col => {
          const items = list.filter(t => t.status === col.key);
          return `
            <div class="kanban-col">
              <div class="kanban-head" style="color:${col.color}">
                <span>${col.label}</span>
                <span class="badge badge-slate">${items.length}</span>
              </div>
              ${items.length ? items.map(t => {
                const sp = D.SALES_TEAM.find(s => s.id === t.salespersonId);
                const overdue = t.status !== 'Completed' && t.dueDate && t.dueDate < today;
                const canUpdate = (isStaff && t.salespersonId === ctx.user.id) || ctx.user.role === 'admin';
                return `
                  <div class="kanban-card">
                    <div class="between mb-12" style="margin-bottom:6px">
                      <strong>${D.esc(t.title)}</strong>
                      <span class="badge ${t.priority === 'High' ? 'badge-red' : (t.priority === 'Low' ? 'badge-slate' : 'badge-blue')}">${D.esc(t.priority)}</span>
                    </div>
                    ${t.description ? `<p class="muted" style="margin-bottom:8px">${D.esc(t.description)}</p>` : ''}
                    <div class="between" style="font-size:12px">
                      <span class="muted">Assigned: <strong>${D.esc(sp ? sp.name : t.salespersonId)}</strong></span>
                      <span class="${overdue ? 'badge badge-red' : 'muted'}">${overdue ? 'Overdue · ' : ''}${D.fmtDate(t.dueDate)}</span>
                    </div>
                    ${t.source ? `<div class="mt-12" style="margin-top:6px"><span class="badge badge-slate">${D.esc(t.source)}</span></div>` : ''}
                    ${canUpdate && t.status !== 'Completed' ? `
                      <div class="row mt-12" style="margin-top:10px">
                        ${t.status === 'Pending' ? `<button type="button" class="btn-sm btn-primary" onclick="IKAN_MGMT.advanceTask('${t.id}','In Progress')">Start</button>` : ''}
                        <button type="button" class="btn-sm btn-green" onclick="IKAN_MGMT.advanceTask('${t.id}','Completed')">Mark Completed</button>
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('') : `<p class="muted" style="text-align:center;padding:24px 8px">No ${col.label.toLowerCase()} tasks.</p>`}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // =========================================================
  // 09 · SALES MEETING REVIEW (Page 18 — Auto-converts actions into Tasks)
  // =========================================================
  function renderMeetingReviews(ctx) {
    const st = D.getState();
    const isStaff = ctx.user.role === 'salesperson';
    const canConduct = ctx.user.role === 'admin' || Boolean(ctx.user.canConductReviews);
    const today = D.todayIso();

    const list = st.reviews.filter(r => !isStaff || (r.attendees || []).includes(ctx.user.id));

    return `
      ${canConduct ? `
        <form class="card mb-16 no-print" onsubmit="IKAN_MGMT.createReview(event)">
          <div class="between mb-12">
            <div>
              <h2>Conduct Sales Meeting Review</h2>
              <small>Action points automatically create tracked tasks in Task Management (Module 08)</small>
            </div>
            <span class="badge badge-blue">MANAGER / REVIEW</span>
          </div>

          <div class="grid-3 mb-12">
            <div class="field" style="margin:0">
              <label>Meeting Date *</label>
              <input type="date" name="date" required value="${today}">
            </div>
            <div class="field" style="margin:0">
              <label>Review Scope</label>
              <input type="text" name="scope" value="Attendance, sales, visits, leave" required>
            </div>
            <div class="field" style="margin:0">
              <label>Next Meeting Date</label>
              <input type="date" name="nextMeetingDate">
            </div>
          </div>

          <div class="field">
            <label>Attendees *</label>
            <div class="row">
              ${D.SALES_TEAM.map(s => `
                <label class="row" style="gap:6px;background:#f4f8fc;padding:6px 12px;border-radius:8px;border:1px solid var(--border);cursor:pointer">
                  <input type="checkbox" name="attendees" value="${s.id}" checked style="width:auto"> ${D.esc(s.name)}
                </label>
              `).join('')}
            </div>
          </div>

          <div class="field">
            <label>Meeting Notes — Discussion &amp; Decisions *</label>
            <textarea name="notes" required placeholder="Summary of team visit performance, follow-ups, targets, and key decisions..."></textarea>
          </div>

          <div style="background:#f6f9fc;border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:14px">
            <strong style="display:block;margin-bottom:8px">Action Item → Auto-Sync to Tasks (optional)</strong>
            <div class="grid-4">
              <div class="field" style="margin:0">
                <label>Assignee</label>
                <select name="actionAssignee">${D.SALES_TEAM.map(s => `<option value="${s.id}">${D.esc(s.name)}</option>`).join('')}</select>
              </div>
              <div class="field span-2" style="margin:0">
                <label>Action Point</label>
                <input type="text" name="actionTitle" placeholder="e.g. Follow up top 5 quotations by Friday">
              </div>
              <div class="field" style="margin:0">
                <label>Due Date</label>
                <input type="date" name="actionDue" value="${today}">
              </div>
            </div>
          </div>

          <button type="submit" class="btn-primary">Save Meeting Review</button>
        </form>
      ` : ''}

      <div class="stack">
        <div class="between">
          <h2>Recorded Sales Meeting Reviews (${list.length})</h2>
          <button type="button" class="btn-sm no-print" onclick="window.print()">Print / Save PDF</button>
        </div>
        ${list.length ? list.map(r => {
          const attNames = (r.attendees || []).map(id => (D.SALES_TEAM.find(s => s.id === id) || {}).name || id).join(', ');
          return `
            <div class="card">
              <div class="between mb-12">
                <div>
                  <h3>Sales Review · ${D.fmtDate(r.date)}</h3>
                  <small>Attendees: <strong>${D.esc(attNames)}</strong> · Scope: ${D.esc(r.scope)}</small>
                </div>
                ${r.nextMeetingDate ? `<span class="badge badge-blue">Next: ${D.fmtDate(r.nextMeetingDate)}</span>` : ''}
              </div>
              <p style="white-space:pre-wrap;margin-bottom:12px">${D.esc(r.notes)}</p>
              ${(r.actionItems || []).length ? `
                <div style="background:#f8fbfe;border:1px solid var(--border);border-radius:9px;padding:10px 12px">
                  <strong style="font-size:12.5px;display:block;margin-bottom:6px">Synced Action Items</strong>
                  ${r.actionItems.map(ai => {
                    const sp = D.SALES_TEAM.find(s => s.id === ai.salespersonId);
                    const linked = st.tasks.find(t => t.id === ai.taskId);
                    return `<div class="between" style="padding:4px 0"><span><strong>${D.esc(sp ? sp.name : ai.salespersonId)}:</strong> ${D.esc(ai.title)}</span><span class="badge ${linked && linked.status === 'Completed' ? 'badge-green' : 'badge-amber'}">${linked ? linked.status : 'Pending'} · Due ${D.fmtDate(ai.dueDate)}</span></div>`;
                  }).join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('') : `<div class="card"><p class="muted">No sales meeting reviews recorded yet.</p></div>`}
      </div>
    `;
  }

  // =========================================================
  // 10 · MAIN MANAGEMENT DASHBOARD (Section 5 — Complete Real-Time Visibility)
  // =========================================================
  function renderManagementOverview(ctx) {
    const st = D.getState();
    const today = D.todayIso();
    const yearVisits = st.visits.filter(v => ctx.year === 'All years' || (v.date || '').startsWith(ctx.year));
    const todayVisits = st.visits.filter(v => v.date === today);
    const statuses = D.SALES_TEAM.map(s => ({ ...s, status: D.getEmployeeStatus(s.id), att: D.getTodayAttendance(s.id) }));

    const onDutyCount = statuses.filter(s => ['office', 'field', 'meeting', 'break', 'gps_unavailable'].includes(s.status.code)).length;
    const inOfficeCount = statuses.filter(s => s.status.code === 'office').length;
    const inFieldCount = statuses.filter(s => s.status.code === 'field').length;
    const inMeetingCount = statuses.filter(s => s.status.code === 'meeting').length;
    const onBreakCount = statuses.filter(s => s.status.code === 'break').length;
    const onLeaveCount = statuses.filter(s => s.status.code === 'leave').length;
    const offlineCount = statuses.filter(s => ['not_started', 'offline', 'done'].includes(s.status.code)).length;
    const pendingReportsCount = (st.pendingReports || []).length;
    const pendingTasksCount = st.tasks.filter(t => t.status !== 'Completed').length;

    const mapPins = [
      ...st.gpsLogs.slice(0, 8).map(g => {
        const sp = D.SALES_TEAM.find(s => s.id === g.salespersonId);
        return { lat: g.lat, lng: g.lng, label: `${sp ? sp.name : ''}: ${g.label}`, color: g.insideOffice ? '#16a34a' : '#ca1933' };
      }),
      ...yearVisits.filter(v => v.latitude && v.longitude).slice(0, 8).map(v => ({ lat: v.latitude, lng: v.longitude, label: `${v.salespersonName}: ${v.companyName}`, color: '#2563eb' }))
    ];

    // Monthly visits chart
    const months = [...new Set(yearVisits.map(v => (v.date || '').slice(0, 7)).filter(Boolean))].sort().slice(-6);
    const mCounts = months.map(m => yearVisits.filter(v => (v.date || '').startsWith(m)).length);
    const maxM = Math.max(1, ...mCounts);

    // Top meeting types
    const typeCounts = [...new Set(yearVisits.map(v => v.meetingType).filter(Boolean))]
      .map(t => [t, yearVisits.filter(v => v.meetingType === t).length])
      .sort((a, b) => b[1] - a[1]).slice(0, 5);

    return `
      <!-- Complete Real-Time Status Breakdown Strip (Section 5) -->
      <div class="grid-6 mb-12">
        <div class="kpi-card"><span class="kpi-label">Total Team</span><span class="kpi-val">${String(D.SALES_TEAM.length).padStart(2, '0')}</span><span class="kpi-sub">Adil · Ajay · Jenny</span></div>
        <div class="kpi-card"><span class="kpi-label">On Duty</span><span class="kpi-val" style="color:var(--green-700)">${String(onDutyCount).padStart(2, '0')}</span><span class="kpi-sub">Office: ${inOfficeCount} · Field: ${inFieldCount}</span></div>
        <div class="kpi-card"><span class="kpi-label">In Meeting</span><span class="kpi-val" style="color:var(--blue-500)">${String(inMeetingCount).padStart(2, '0')}</span><span class="kpi-sub">Break: ${onBreakCount} · Leave: ${onLeaveCount}</span></div>
        <div class="kpi-card"><span class="kpi-label">Offline / Idle</span><span class="kpi-val">${String(offlineCount).padStart(2, '0')}</span><span class="kpi-sub">${st.lastSyncAt ? 'Sync ' + D.esc(st.lastSyncAt) : 'Live status'}</span></div>
        <div class="kpi-card"><span class="kpi-label">Today’s Visits</span><span class="kpi-val">${String(todayVisits.length).padStart(2, '0')}</span><span class="kpi-sub">${yearVisits.length} total (${D.esc(ctx.year)})</span></div>
        <div class="kpi-card"><span class="kpi-label">Pending Work</span><span class="kpi-val" style="color:${pendingReportsCount + pendingTasksCount > 0 ? 'var(--amber-700)' : 'inherit'}">${String(pendingReportsCount + pendingTasksCount).padStart(2, '0')}</span><span class="kpi-sub">${pendingReportsCount} drafts · ${pendingTasksCount} tasks</span></div>
      </div>

      <!-- Clickable Employee Cards (click to open Unified Activity Timeline & Profile) -->
      <div class="grid-3 mb-16">
        ${statuses.map(s => {
          const vCount = yearVisits.filter(v => v.salespersonId === s.id).length;
          const pct = Math.round((vCount / Math.max(1, yearVisits.length)) * 100);
          return `
            <button type="button" class="emp-card" onclick="IKAN_APP.openEmployeeProfile('${s.id}')">
              <div class="between mb-12">
                <div class="row">
                  ${C.avatarHtml(s.id)}
                  <div>
                    <h3 style="font-size:16px">${D.esc(s.name.toUpperCase())}</h3>
                    <small>${D.esc(s.status.label)}${s.status.detail ? ' · ' + D.esc(s.status.detail) : ''}</small>
                  </div>
                </div>
                <span class="dot ${s.status.dot}"></span>
              </div>
              <div class="between" style="font-size:12.5px;margin-bottom:6px">
                <strong>${vCount} visits (${D.esc(ctx.year)})</strong>
                <span style="color:var(--blue-500);font-weight:600">Activity timeline →</span>
              </div>
              <div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Live Work Location Map + Sales & Leave Overview (Page 16) -->
      <div class="grid-asymmetric mb-16">
        <div class="card">
          <div class="between mb-12">
            <div>
              <h2>Live work location</h2>
              <small>IKAN Office boundary &amp; recent geolocated visits</small>
            </div>
            <button type="button" class="btn-sm" onclick="IKAN_APP.nav('location')">Full map →</button>
          </div>
          ${C.renderGeoMap(mapPins, { height: 265 })}
        </div>

        <div class="card">
          <h2 class="mb-12">Sales &amp; leave overview</h2>
          <div class="table-wrap">
            <table style="min-width:0">
              <thead><tr><th>Employee</th><th>2027 Achievement</th><th>Visits</th><th>Today</th></tr></thead>
              <tbody>
                ${statuses.map(s => {
                  const sm = D.getSalesMetrics(s.id, '2027', 'Full year');
                  const vCount = yearVisits.filter(v => v.salespersonId === s.id).length;
                  return `
                    <tr style="cursor:pointer" onclick="IKAN_APP.openEmployeeProfile('${s.id}')">
                      <td><strong>${D.esc(s.name.toUpperCase())}</strong></td>
                      <td>${sm.achievement !== null ? `<span class="badge badge-green">${sm.achievement.toFixed(1)}%</span>` : '<span class="muted">Not entered</span>'}</td>
                      <td><strong>${vCount}</strong></td>
                      <td><span class="badge ${s.status.badge}">${D.esc(s.status.label)}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
          <small class="muted mt-12" style="display:block">Click any employee row or card above to open their complete individual profile.</small>
        </div>
      </div>

      <!-- Visits by Month & Top Meeting Types -->
      <div class="grid-asymmetric">
        <div class="card">
          <div class="between mb-12">
            <h2>Visits by month (${D.esc(ctx.year)})</h2>
            <small>Latest six recorded months</small>
          </div>
          ${months.length ? `
            <div class="bar-chart" style="height:180px">
              ${months.map((mo, i) => {
                const h = Math.max(8, Math.round((mCounts[i] / maxM) * 120));
                const lbl = D.MONTHS[Number(mo.slice(5, 7)) - 1] + ' ' + mo.slice(2, 4);
                return `
                  <div class="bar-col">
                    <span class="bar-val">${mCounts[i]}</span>
                    <div class="bar-stick single ${i === months.length - 1 ? 'highlight' : ''}" style="height:${h}px"></div>
                    <span class="bar-lbl">${lbl}</span>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<p class="muted" style="padding:28px 0;text-align:center">No visits recorded for ${D.esc(ctx.year)} yet.</p>`}
        </div>

        <div class="card stack" style="gap:10px">
          <h2>Top meeting types</h2>
          ${typeCounts.length ? typeCounts.map(([t, cnt]) => `
            <div>
              <div class="between" style="font-size:13px;margin-bottom:4px"><span>${D.esc(t)}</span><strong>${cnt}</strong></div>
              <div class="progress"><div class="progress-fill" style="width:${Math.round((cnt / Math.max(1, yearVisits.length)) * 100)}%"></div></div>
            </div>
          `).join('') : `<p class="muted">No meeting types recorded for this year.</p>`}
        </div>
      </div>
    `;
  }

  // =========================================================
  // EMPLOYEE PROFILES + UNIFIED ACTIVITY TIMELINE (Section 6)
  // =========================================================
  function renderEmployeeProfiles(ctx) {
    const st = D.getState();
    const spId = ctx.selectedPerson || D.SALES_TEAM[0].id;
    const sp = D.SALES_TEAM.find(s => s.id === spId) || D.SALES_TEAM[0];
    const status = D.getEmployeeStatus(sp.id);
    const visitsAll = st.visits.filter(v => v.salespersonId === sp.id);
    const visitsYr = visitsAll.filter(v => ctx.year === 'All years' || (v.date || '').startsWith(ctx.year));
    const leaveSum = D.getLeaveSummary(sp.id, '2027');
    const salesM = D.getSalesMetrics(sp.id, '2027', 'Full year');
    const tasks = st.tasks.filter(t => t.salespersonId === sp.id);
    const timelineDate = ctx.timelineDate || D.todayIso();
    const attForDate = st.attendance.find(a => a.salespersonId === sp.id && a.date === timelineDate);
    const daySum = D.computeWorkdaySummary(attForDate);
    const events = (attForDate && attForDate.events) ? attForDate.events : [];

    return `
      <div class="row mb-16">
        ${D.SALES_TEAM.map(s => `
          <button type="button" class="${s.id === sp.id ? 'btn-primary' : ''}" onclick="IKAN_APP.openEmployeeProfile('${s.id}')">
            ${C.avatarHtml(s.id, 'avatar-sm')} ${D.esc(s.name)}
          </button>
        `).join('')}
      </div>

      <div class="card card-dark between mb-16">
        <div class="row">
          ${C.avatarHtml(sp.id, 'avatar-lg')}
          <div>
            <h2>${D.esc(sp.name)} · Sales Department</h2>
            <small>${D.esc(sp.email)} · Joined ${D.fmtDate(sp.joiningDate)}${attForDate && attForDate.lastLocationLabel ? ' · Last known: ' + D.esc(attForDate.lastLocationLabel) : ''}</small>
          </div>
        </div>
        <span class="badge ${status.badge}">${D.esc(status.label)}</span>
      </div>

      <div class="grid-4 mb-16">
        <div class="kpi-card"><span class="kpi-label">Visits (${D.esc(ctx.year)})</span><span class="kpi-val">${visitsYr.length}</span><span class="kpi-sub">${visitsAll.length} total all years</span></div>
        <div class="kpi-card"><span class="kpi-label">Leave Available</span><span class="kpi-val">${leaveSum.available}d</span><span class="kpi-sub">of ${leaveSum.entitlement}d entitlement</span></div>
        <div class="kpi-card"><span class="kpi-label">Open Tasks</span><span class="kpi-val">${tasks.filter(t => t.status !== 'Completed').length}</span><span class="kpi-sub">${tasks.filter(t => t.status === 'Completed').length} completed</span></div>
        <div class="kpi-card"><span class="kpi-label">2027 Achievement</span><span class="kpi-val" style="font-size:22px">${salesM.achievement !== null ? salesM.achievement.toFixed(1) + '%' : 'N/E'}</span><span class="kpi-sub">${D.fmtAed(salesM.totalActual)}</span></div>
      </div>

      <!-- Unified Individual Employee Activity Timeline (Section 6) -->
      <div class="card mb-16">
        <div class="between mb-12">
          <div>
            <h2>Unified Activity Timeline · ${D.esc(sp.name)}</h2>
            <small>Automatically generated from attendance, GPS geofence, meetings &amp; breaks (zero double-counting)</small>
          </div>
          <input type="date" aria-label="Timeline date" value="${D.esc(timelineDate)}" onchange="IKAN_APP.setSalesFilter('timelineDate', this.value)">
        </div>
        ${attForDate ? `
          <div class="grid-6 mb-16">
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Total Work</span><strong>${D.fmtDuration(daySum.net)}</strong></div>
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Office</span><strong>${D.fmtDuration(daySum.office)}</strong></div>
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Meetings</span><strong>${D.fmtDuration(daySum.meeting)}</strong></div>
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Travel</span><strong>${D.fmtDuration(daySum.travel)}</strong></div>
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Break (Incl.)</span><strong>${D.fmtDuration(daySum.breakMins)}</strong></div>
            <div class="kpi-card" style="padding:10px"><span class="kpi-label">Est. Distance</span><strong>${daySum.travelKm} km</strong></div>
          </div>
          <div class="timeline">
            ${events.map(ev => `
              <div class="timeline-row">
                <span class="timeline-time">${D.esc(ev.time)}</span>
                <span class="dot ${ev.mode === 'AUTO' ? 'dot-green' : 'dot-blue'}"></span>
                <div>
                  <strong>${D.esc(ev.label)}</strong>${ev.durationMins ? ` <span class="badge badge-slate">${ev.durationMins} min</span>` : ''}
                  ${ev.lat && ev.lng ? `<div><small><a target="_blank" rel="noreferrer" href="https://www.google.com/maps?q=${ev.lat},${ev.lng}">${ev.lat}, ${ev.lng} ↗</a></small></div>` : ''}
                </div>
                <span class="badge ${ev.mode === 'AUTO' ? 'badge-green' : 'badge-blue'}">${D.esc(ev.status || ev.mode)}</span>
              </div>
            `).join('')}
          </div>
        ` : `<p class="muted" style="padding:12px 0">No recorded shift timeline for ${D.fmtDate(timelineDate)}. Select any recorded shift date above to inspect full activity history.</p>`}
      </div>

      <div class="card">
        <div class="between mb-12">
          <h2>Recent Visits by ${D.esc(sp.name)}</h2>
          <button type="button" class="btn-sm btn-primary" onclick="IKAN_MGMT.setVisitFilter('salesperson','${sp.id}');IKAN_APP.nav('reports')">View all ${visitsYr.length} reports →</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Company</th><th>Type</th><th>Meeting Type</th><th>Action</th></tr></thead>
            <tbody>
              ${visitsYr.slice(0, 8).map(v => `
                <tr>
                  <td>${D.fmtDate(v.date)}</td>
                  <td><strong>${D.esc(v.companyName)}</strong></td>
                  <td>${D.esc(v.companyType || '—')}</td>
                  <td><span class="badge badge-blue">${D.esc(v.meetingType)}</span></td>
                  <td><button type="button" class="btn-sm" onclick="IKAN_MGMT.viewVisitDetail('${D.esc(v.recordId)}')">View</button></td>
                </tr>
              `).join('') || `<tr><td colspan="5" class="muted">No visits in ${D.esc(ctx.year)}.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 11 · FULL-SCREEN 16:9 ANIMATED TV DISPLAY (Page 17 — 7 Rotating Privacy-Safe Screens)
  // =========================================================
  let TV_SLIDE = 0;
  let TV_PAUSED = false;
  let TV_TIMER = null;

  function stopTvTimer() {
    if (TV_TIMER) { clearInterval(TV_TIMER); TV_TIMER = null; }
  }

  function renderTvScreen(ctx) {
    const st = D.getState();
    const today = D.todayIso();
    const statuses = D.SALES_TEAM.map(s => ({ ...s, status: D.getEmployeeStatus(s.id) }));
    const onDuty = statuses.filter(s => ['office', 'field', 'meeting', 'break', 'gps_unavailable'].includes(s.status.code)).length;
    const onLeave = statuses.filter(s => s.status.code === 'leave').length;
    const inOffice = statuses.filter(s => s.status.code === 'office').length;
    const inField = statuses.filter(s => ['field', 'meeting'].includes(s.status.code)).length;
    const todayVisits = st.visits.filter(v => v.date === today);
    const yearVisits = st.visits.filter(v => ctx.year === 'All years' || (v.date || '').startsWith(ctx.year));
    const latestVisits = [...st.visits].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5);
    const annualToday = st.leaveRequests.filter(r => r.status === 'Approved' && r.type === 'Annual Leave' && r.startDate <= today && r.endDate >= today).length;
    const sickToday = st.leaveRequests.filter(r => r.status === 'Approved' && r.type === 'Sick Leave' && r.startDate <= today && r.endDate >= today).length;
    const upcomingVac = st.leaveRequests.filter(r => r.status === 'Approved' && r.startDate > today).length;
    const mapPins = st.visits.filter(v => v.latitude && v.longitude).slice(0, 8).map(v => ({ lat: v.latitude, lng: v.longitude, label: `${v.salespersonName} · Field`, color: '#60a5fa' }));

    const slides = [
      // Slide 0: Exact Page 17 Management Live Overview
      {
        title: 'MANAGEMENT LIVE OVERVIEW',
        body: `
          <div class="grid-6 mb-16">
            <div class="tv-card"><small>TEAM</small><div class="tv-kpi">${String(D.SALES_TEAM.length).padStart(2, '0')}</div></div>
            <div class="tv-card"><small>ON DUTY</small><div class="tv-kpi" style="color:#4ade80">${String(onDuty).padStart(2, '0')}</div></div>
            <div class="tv-card"><small>ON LEAVE</small><div class="tv-kpi" style="color:#fbbf24">${String(onLeave).padStart(2, '0')}</div></div>
            <div class="tv-card"><small>TODAY VISITS</small><div class="tv-kpi">${String(todayVisits.length).padStart(2, '0')}</div></div>
            <div class="tv-card"><small>OFFICE</small><div class="tv-kpi">${String(inOffice).padStart(2, '0')}</div></div>
            <div class="tv-card"><small>FIELD</small><div class="tv-kpi">${String(inField).padStart(2, '0')}</div></div>
          </div>
          <div class="grid-3 mb-16">
            ${statuses.map(s => {
              const sm = D.getSalesMetrics(s.id, '2027', 'Full year');
              const pct = sm.achievement !== null ? Math.min(100, sm.achievement) : 0;
              return `
                <div class="tv-card">
                  <div class="between mb-12">
                    <div class="row">${C.avatarHtml(s.id)}<div><h3>${D.esc(s.name.toUpperCase())}</h3><small>${D.esc(s.status.label)}</small></div></div>
                    <div style="text-align:right"><strong style="font-size:24px">${sm.achievement !== null ? sm.achievement.toFixed(1) + '%' : '—'}</strong><div><small>Annual achievement</small></div></div>
                  </div>
                  <div class="progress" style="background:rgba(255,255,255,0.12)"><div class="progress-fill" style="width:${pct}%"></div></div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="grid-3">
            <div class="tv-card">
              <h3 class="mb-12">Live location | work status only</h3>
              ${C.renderGeoMap(mapPins, { dark: true, height: 195 })}
            </div>
            <div class="tv-card">
              <h3 class="mb-12">Latest visits (privacy filtered)</h3>
              <div class="stack" style="gap:9px">
                ${latestVisits.map(v => `<div class="between" style="font-size:13.5px"><strong>${D.esc(v.salespersonName.toUpperCase())}</strong><span>${D.esc(v.meetingType)}</span><small>${D.fmtDate(v.date)}</small></div>`).join('')}
              </div>
            </div>
            <div class="tv-card">
              <h3 class="mb-12">Leave and vacation</h3>
              <div class="stack" style="gap:14px;font-size:15px">
                <div class="between"><span>Annual leave today</span><strong>${String(annualToday).padStart(2, '0')}</strong></div>
                <div class="between"><span>Sick leave today</span><strong>${String(sickToday).padStart(2, '0')}</strong></div>
                <div class="between"><span>Upcoming vacations</span><strong>${String(upcomingVac).padStart(2, '0')}</strong></div>
              </div>
            </div>
          </div>
        `
      },
      // Slide 1: Customer Visits Comparison
      {
        title: `CUSTOMER VISITS SUMMARY (${ctx.year.toUpperCase()})`,
        body: `
          <div class="grid-3">
            ${D.SALES_TEAM.map(s => {
              const cnt = yearVisits.filter(v => v.salespersonId === s.id).length;
              const fu = yearVisits.filter(v => v.salespersonId === s.id && v.meetingType === 'Follow-up Required').length;
              return `<div class="tv-card" style="text-align:center;padding:34px 20px">${C.avatarHtml(s.id, 'avatar-lg')}<h2 style="margin:12px 0 6px">${D.esc(s.name.toUpperCase())}</h2><div class="tv-kpi">${cnt}</div><small>Recorded visits · ${fu} follow-ups</small></div>`;
            }).join('')}
          </div>
        `
      },
      // Slide 2: Live Work Map Full Focus
      {
        title: 'LIVE TEAM LOCATION & GEOFENCE',
        body: `<div class="tv-card">${C.renderGeoMap(mapPins, { dark: true, height: 420 })}</div>`
      },
      // Slide 3: Sales Performance Progress
      {
        title: '2027 SALES ACHIEVEMENT (AED %)',
        body: `
          <div class="grid-3">
            ${D.SALES_TEAM.map(s => {
              const sm = D.getSalesMetrics(s.id, '2027', 'Full year');
              return `<div class="tv-card" style="padding:28px"><div class="row mb-16">${C.avatarHtml(s.id, 'avatar-lg')}<h2>${D.esc(s.name.toUpperCase())}</h2></div><div class="tv-kpi">${sm.achievement !== null ? sm.achievement.toFixed(1) + '%' : 'Pending'}</div><small style="display:block;margin:8px 0 14px">Target: ${D.fmtAed(sm.totalTarget)} · Actual: ${D.fmtAed(sm.totalActual)}</small><div class="progress" style="background:rgba(255,255,255,0.12);height:12px"><div class="progress-fill green" style="width:${Math.min(100, sm.achievement || 0)}%"></div></div></div>`;
            }).join('')}
          </div>
        `
      },
      // Slide 4: Attendance & Punctuality
      {
        title: 'ATTENDANCE & SHIFT STATUS TODAY',
        body: `
          <div class="grid-3">
            ${statuses.map(s => {
              const att = D.getTodayAttendance(s.id);
              return `<div class="tv-card" style="padding:28px"><div class="row mb-12">${C.avatarHtml(s.id, 'avatar-lg')}<div><h2>${D.esc(s.name.toUpperCase())}</h2><span class="badge ${s.status.badge}">${D.esc(s.status.label)}</span></div></div><div class="between mt-16"><small>Check-in</small><strong>${att ? att.startTime : '—'}</strong></div><div class="between mt-12"><small>Late minutes</small><strong>${att ? att.lateMinutes + ' min' : '—'}</strong></div></div>`;
            }).join('')}
          </div>
        `
      },
      // Slide 5: Open Tasks Board
      {
        title: 'TEAM TASK PROGRESS',
        body: `
          <div class="grid-3">
            ${D.SALES_TEAM.map(s => {
              const tks = st.tasks.filter(t => t.salespersonId === s.id);
              const open = tks.filter(t => t.status !== 'Completed').length;
              const done = tks.filter(t => t.status === 'Completed').length;
              return `<div class="tv-card" style="padding:28px;text-align:center">${C.avatarHtml(s.id, 'avatar-lg')}<h2 style="margin:12px 0">${D.esc(s.name.toUpperCase())}</h2><div class="tv-kpi">${open}</div><small>Open tasks · ${done} completed</small></div>`;
            }).join('')}
          </div>
        `
      },
      // Slide 6: Leave & Vacation Availability
      {
        title: 'TEAM AVAILABILITY & UPCOMING VACATIONS',
        body: `
          <div class="grid-3">
            ${D.SALES_TEAM.map(s => {
              const ls = D.getLeaveSummary(s.id, '2027');
              return `<div class="tv-card" style="padding:28px"><div class="row mb-12">${C.avatarHtml(s.id, 'avatar-lg')}<h2>${D.esc(s.name.toUpperCase())}</h2></div><div class="tv-kpi">${ls.available}d</div><small>Available annual leave · ${ls.annualReserved}d reserved</small></div>`;
            }).join('')}
          </div>
        `
      }
    ];

    const cur = slides[TV_SLIDE % slides.length];
    const rotSec = Number(st.settings.tvRotationSeconds || 15);

    return `
      <section class="tv-screen">
        <div class="between">
          <div class="row" style="gap:14px">
            <div class="logo-box">${C.logoHtml(24)}</div>
            <div>
              <strong style="letter-spacing:1px;font-size:15px">${cur.title}</strong>
              <div><small>${D.fmtDateFull(today).toUpperCase()}</small></div>
            </div>
          </div>
          <div class="row">
            <button type="button" class="topbar-btn" onclick="IKAN_MGMT.toggleTvPause()">${TV_PAUSED ? 'Resume Rotation' : 'Pause'}</button>
            <button type="button" class="topbar-btn" onclick="document.documentElement.requestFullscreen && document.documentElement.requestFullscreen()">Full Screen (F11)</button>
            <button type="button" class="btn-red btn-sm" onclick="IKAN_MGMT.exitTv()">Exit TV</button>
          </div>
        </div>

        <div style="flex:1;display:flex;flex-direction:column;justify-content:center">${cur.body}</div>

        <div class="between">
          <small>Full HD / 4K Office Display · ${TV_PAUSED ? 'Paused' : `Auto-rotating every ${rotSec}s`} · No contact data, medical details, or leave reasons displayed</small>
          <div class="tv-dots">
            ${slides.map((_, i) => `<button type="button" aria-label="Slide ${i + 1}" class="tv-dot ${i === (TV_SLIDE % slides.length) ? 'active' : ''}" onclick="IKAN_MGMT.jumpTv(${i})"></button>`).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function startTvTimer() {
    stopTvTimer();
    const rotMs = Math.max(5, Number(D.getState().settings.tvRotationSeconds || 15)) * 1000;
    TV_TIMER = setInterval(() => {
      if (!TV_PAUSED && global.IKAN_APP.getPage() === 'tv') {
        TV_SLIDE = (TV_SLIDE + 1) % 7;
        global.IKAN_APP.render();
      }
    }, rotMs);
  }

  // =========================================================
  // PRIVATE HIDDEN ADMIN CONTROL PANEL (Strictly role === 'admin')
  // =========================================================
  let ADMIN_TAB = 'sales';

  function renderAdminConsole(ctx) {
    if (ctx.user.role !== 'admin') return '<div class="card"><p class="muted">Unauthorized.</p></div>';
    const st = D.getState();
    const spId = ctx.adminSp || D.SALES_TEAM[0].id;
    const yr = ctx.adminYear || '2027';
    if (!st.salesData[yr]) st.salesData[yr] = D.createEmptySalesYear();
    const sRec = st.salesData[yr][spId];
    const lBal = st.leaveBalances[spId];

    let tabHtml = '';
    if (ADMIN_TAB === 'sales') {
      tabHtml = `
        <form class="card" onsubmit="IKAN_MGMT.adminSaveSales(event)">
          <div class="between mb-16">
            <div><h2>Manage Sales Targets &amp; Monthly Actuals (AED)</h2><small>Leave any month blank to display “Not entered”</small></div>
            <div class="row">
              <select name="spId" onchange="IKAN_APP.setAdminFilter('adminSp', this.value)">${D.SALES_TEAM.map(s => `<option value="${s.id}" ${s.id === spId ? 'selected' : ''}>${D.esc(s.name)}</option>`).join('')}</select>
              <select name="year" onchange="IKAN_APP.setAdminFilter('adminYear', this.value)">${['2027', '2026'].map(y => `<option value="${y}" ${yr === y ? 'selected' : ''}>${y}</option>`).join('')}</select>
            </div>
          </div>
          <div class="field" style="max-width:300px">
            <label>Annual Target Override (AED — optional)</label>
            <input type="number" step="0.01" name="annualTarget" value="${sRec.annualTarget != null ? sRec.annualTarget : ''}" placeholder="Auto-summed from months if blank">
          </div>
          <div class="table-wrap mb-16">
            <table>
              <thead><tr><th>Month</th><th>Monthly Target (AED)</th><th>Actual Sales (AED)</th></tr></thead>
              <tbody>
                ${D.MONTHS.map((mo, i) => `
                  <tr>
                    <td><strong>${mo} ${yr}</strong></td>
                    <td><input type="number" step="0.01" name="t_${i}" value="${sRec.monthlyTargets[i] != null ? sRec.monthlyTargets[i] : ''}" placeholder="Not entered"></td>
                    <td><input type="number" step="0.01" name="a_${i}" value="${sRec.monthlyActuals[i] != null ? sRec.monthlyActuals[i] : ''}" placeholder="Not entered"></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <button type="submit" class="btn-primary">Save Sales Figures</button>
        </form>
      `;
    } else if (ADMIN_TAB === 'leave') {
      tabHtml = `
        <form class="card" onsubmit="IKAN_MGMT.adminSaveLeaveBalance(event)">
          <div class="between mb-16">
            <h2>HR Opening Leave Balances</h2>
            <select name="spId" onchange="IKAN_APP.setAdminFilter('adminSp', this.value)">${D.SALES_TEAM.map(s => `<option value="${s.id}" ${s.id === spId ? 'selected' : ''}>${D.esc(s.name)}</option>`).join('')}</select>
          </div>
          <div class="grid-4 mb-16">
            <div class="field"><label>Annual Entitlement (days)</label><input type="number" name="entitlement" value="${lBal.entitlement}" required></div>
            <div class="field"><label>Carry-Forward (max 15)</label><input type="number" max="15" min="0" name="carryForward" value="${lBal.carryForward}" required></div>
            <div class="field"><label>Opening Used Days</label><input type="number" min="0" name="usedOpening" value="${lBal.usedOpening}" required></div>
            <div class="field"><label>HR Confirmed?</label><select name="hrConfirmed"><option value="false" ${!lBal.hrConfirmed ? 'selected' : ''}>Pending HR</option><option value="true" ${lBal.hrConfirmed ? 'selected' : ''}>Confirmed</option></select></div>
          </div>
          <button type="submit" class="btn-primary">Update Leave Balance</button>
        </form>
      `;
    } else if (ADMIN_TAB === 'records') {
      tabHtml = `
        <div class="card mb-16">
          <h2 class="mb-12">Manual Attendance Correction</h2>
          <form class="grid-4" onsubmit="IKAN_MGMT.adminCorrectAttendance(event)">
            <div class="field"><label>Salesperson</label><select name="salespersonId">${D.SALES_TEAM.map(s => `<option value="${s.id}">${D.esc(s.name)}</option>`).join('')}</select></div>
            <div class="field"><label>Date</label><input type="date" name="date" required value="${D.todayIso()}"></div>
            <div class="field"><label>Start Time</label><input type="time" name="startTime" required value="07:00"></div>
            <div class="field"><label>End Time</label><input type="time" name="endTime" value="16:30"></div>
            <div class="field span-4"><label>Correction Reason *</label><input type="text" name="reason" required placeholder="Verified manual attendance adjustment"></div>
            <div><button type="submit" class="btn-primary">Save Attendance Correction</button></div>
          </form>
        </div>
        <div class="card">
          <h2 class="mb-12">Visit Records Full Control (Latest 25)</h2>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Salesperson</th><th>Company</th><th>Meeting Type</th><th>Action</th></tr></thead>
              <tbody>
                ${st.visits.slice(0, 25).map(v => `
                  <tr>
                    <td>${D.fmtDate(v.date)}</td>
                    <td>${D.esc(v.salespersonName)}</td>
                    <td>${D.esc(v.companyName)}</td>
                    <td>${D.esc(v.meetingType)}</td>
                    <td><button type="button" class="btn-sm btn-red" onclick="IKAN_MGMT.adminDeleteVisit('${D.esc(v.recordId)}')">Delete</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (ADMIN_TAB === 'settings') {
      tabHtml = `
        <div class="grid-2">
          <form class="card" onsubmit="IKAN_MGMT.adminSavePolicy(event)">
            <h2 class="mb-12">Office, Geofence &amp; Policy Settings</h2>
            <div class="grid-2">
              <div class="field"><label>Office Latitude</label><input type="text" name="officeLat" value="${st.settings.officeLat}" required></div>
              <div class="field"><label>Office Longitude</label><input type="text" name="officeLng" value="${st.settings.officeLng}" required></div>
              <div class="field"><label>Geofence Radius (metres)</label><input type="number" name="geofenceRadiusM" value="${st.settings.geofenceRadiusM}" required></div>
              <div class="field"><label>Morning Grace (minutes)</label><input type="number" name="graceMinutes" value="${st.settings.graceMinutes}" required></div>
              <div class="field"><label>Shift Start</label><input type="time" name="shiftStart" value="${st.settings.shiftStart}" required></div>
              <div class="field"><label>Shift End</label><input type="time" name="shiftEnd" value="${st.settings.shiftEnd}" required></div>
              <div class="field"><label>TV Rotation (seconds)</label><input type="number" min="5" name="tvRotationSeconds" value="${st.settings.tvRotationSeconds}" required></div>
              <div class="field"><label>GPS Log Retention (days)</label><input type="number" min="7" max="365" name="gpsRetentionDays" value="${st.settings.gpsRetentionDays || 90}" required></div>
            </div>
            <div style="border-top:1px solid var(--border);margin-top:12px;padding-top:12px">
              <strong style="display:block;margin-bottom:8px;font-size:13px">Smart Notifications</strong>
              <div class="grid-2" style="gap:6px;font-size:12.5px">
                ${[['forgottenCheckIn', 'Forgotten check-in'], ['forgottenCheckOut', 'Forgotten checkout'], ['gpsDisabled', 'GPS disabled alert'], ['pendingReports', 'Pending drafts'], ['tasks', 'Task reminders'], ['leave', 'Leave updates'], ['syncFailure', 'Sync failure']].map(([k, lbl]) => `
                  <label class="row" style="gap:6px;cursor:pointer"><input type="checkbox" name="ntf_${k}" ${(st.settings.notificationsConfig || {})[k] !== false ? 'checked' : ''} style="width:auto"> ${lbl}</label>
                `).join('')}
              </div>
            </div>
            <button type="submit" class="btn-primary mt-12">Save Policy Settings</button>
          </form>

          <form class="card" onsubmit="IKAN_MGMT.adminSavePasswords(event)">
            <h2 class="mb-12">Account Passwords</h2>
            <small class="muted mb-12" style="display:block">Leave blank to keep existing password.</small>
            ${[...D.SALES_TEAM.map(s => [s.id, s.name]), ['shylesh', 'Shylesh (Manager)'], ['binoy', 'Binoy (Owner)'], ['ikan_sysadmin', 'Private System Account']].map(([id, lbl]) => `
              <div class="field"><label>${D.esc(lbl)}</label><input type="password" name="pw_${id}" placeholder="New password"></div>
            `).join('')}
            <button type="submit" class="btn-primary">Update Passwords</button>
          </form>
        </div>
      `;
    } else if (ADMIN_TAB === 'cloud') {
      tabHtml = `
        <div class="card mb-16">
          <h2 class="mb-12">Google Sheets &amp; Google Apps Script Cloud Sync</h2>
          <p class="muted mb-12">Paste your deployed Google Apps Script Web App URL (from <code>backend/Code.gs</code>) to sync all data live with your Google Sheet in <strong>IKAN Sales &amp; Employee Management</strong>.</p>
          <form onsubmit="IKAN_MGMT.adminSaveCloudUrl(event)">
            <div class="field">
              <label>Google Apps Script Web App URL</label>
              <input type="url" name="appsScriptUrl" value="${D.esc(st.settings.appsScriptUrl || '')}" placeholder="https://script.google.com/macros/s/.../exec">
            </div>
            <label class="row mb-16" style="gap:8px;cursor:pointer">
              <input type="checkbox" name="autoSyncEnabled" ${st.settings.autoSyncEnabled ? 'checked' : ''} style="width:auto"> Enable automatic background sync on changes
            </label>
            <div class="row">
              <button type="submit" class="btn-primary">Save Cloud Settings</button>
              <button type="button" class="btn-green" onclick="IKAN_MGMT.adminPushCloud()">Push to Google Sheets Now</button>
              <button type="button" onclick="IKAN_MGMT.adminPullCloud()">Pull from Google Sheets</button>
            </div>
          </form>
        </div>
        <div class="card">
          <h2 class="mb-12">Local Backups &amp; Recovery</h2>
          <div class="row">
            <button type="button" class="btn-primary" onclick="IKAN_MGMT.adminDownloadBackup()">Download Full JSON Backup</button>
            <button type="button" class="btn-red" onclick="IKAN_MGMT.adminResetState()">Reset Local Preview Data</button>
          </div>
        </div>
      `;
    } else if (ADMIN_TAB === 'audit') {
      tabHtml = `
        <div class="card">
          <h2 class="mb-12">Restricted Audit Log (${st.auditLog.length})</h2>
          <small class="muted mb-12" style="display:block">Never visible to salespeople, management, or TV displays.</small>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th></tr></thead>
              <tbody>
                ${st.auditLog.slice(0, 60).map(a => `<tr><td>${D.esc(a.at)}</td><td><strong>${D.esc(a.actor)}</strong></td><td>${D.esc(a.action)}</td></tr>`).join('') || `<tr><td colspan="3" class="muted">No audit entries yet.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    return `
      <div class="card card-dark between mb-16">
        <div>
          <h2>Private Backend Control</h2>
          <small>Hidden control mode · Your identity and role are never displayed in any user-facing view, export, or TV screen</small>
        </div>
        <span class="badge badge-red">RESTRICTED</span>
      </div>
      <div class="seg-tabs mb-16">
        ${[['sales', 'Sales Targets & Actuals'], ['leave', 'Leave Balances'], ['records', 'Records Editor'], ['settings', 'Policy & Passwords'], ['cloud', 'Google Sheets Sync'], ['audit', 'Audit Log']].map(([k, lbl]) => `
          <button type="button" class="${ADMIN_TAB === k ? 'active' : ''}" onclick="IKAN_MGMT.setAdminTab('${k}')">${lbl}</button>
        `).join('')}
      </div>
      ${tabHtml}
    `;
  }

  // =========================================================
  // ACTIONS & EXPORTS
  // =========================================================
  function setVisitFilter(k, v) {
    global.IKAN_APP.updateVisitFilter(k, v);
  }
  function setVisitSearch(val) {
    const ctx = global.IKAN_APP.getCtx();
    ctx.visitFilter.q = val;
    const tbody = document.getElementById('visit-results-tbody');
    if (tbody) {
      tbody.innerHTML = renderVisitRows(getFilteredVisits(ctx));
    } else {
      global.IKAN_APP.render();
    }
  }
  function resetVisitFilters() {
    global.IKAN_APP.resetVisitFilters();
  }

  function exportVisitsCsv() {
    const list = getFilteredVisits(global.IKAN_APP.getCtx());
    const headers = ['Date', 'Salesperson', 'Company Name', 'Company Type', 'Contact Person', 'Designation', 'Phone', 'Email', 'Meeting Type', 'Description', 'Remarks', 'Google Maps Link'];
    const rows = [headers, ...list.map(v => [v.date, v.salespersonName, v.companyName, v.companyType, v.personName, v.designation, v.contactNumber, v.emailId, v.meetingType, v.description, v.remarks, v.googleMapsLink])];
    const csv = rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/^([\s]*[=+@-])/, "'$1").replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `IKAN-Visit-Reports-${D.todayIso()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    C.toast('CSV report exported.');
  }

  function exportVisitsExcel() {
    const list = getFilteredVisits(global.IKAN_APP.getCtx());
    const headers = ['Date', 'Salesperson', 'Company Name', 'Company Type', 'Contact Person', 'Designation', 'Phone', 'Email', 'Meeting Type', 'Description', 'Remarks', 'Google Maps Link'];
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><thead><tr>${headers.map(h => `<th style="background:#102f4c;color:#fff">${D.esc(h)}</th>`).join('')}</tr></thead><tbody>${list.map(v => `<tr>${[v.date, v.salespersonName, v.companyName, v.companyType, v.personName, v.designation, v.contactNumber, v.emailId, v.meetingType, v.description, v.remarks, v.googleMapsLink].map(c => `<td>${D.esc(c || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel' }));
    a.download = `IKAN-Visit-Reports-${D.todayIso()}.xls`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    C.toast('Excel report exported.');
  }

  function createTask(e) {
    e.preventDefault();
    const user = global.IKAN_APP.getUser();
    const isStaff = user.role === 'salesperson';
    const canAssign = user.role === 'admin' || user.canAssignTasks;
    if (!isStaff && !canAssign) return C.toast('Not permitted.', true);
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const targetId = isStaff ? user.id : fd.salespersonId;
    D.getState().tasks.unshift({
      id: D.uid('tsk'),
      salespersonId: targetId,
      title: fd.title.trim(),
      description: (fd.description || '').trim(),
      priority: fd.priority || 'Normal',
      dueDate: fd.dueDate || D.todayIso(),
      status: 'Pending',
      source: isStaff ? 'Self-added' : 'Assigned',
      createdAt: new Date().toISOString()
    });
    D.saveState(`Task created for ${targetId}: ${fd.title}`, user.role === 'admin' ? 'admin' : user.name);
    C.toast('Task saved.');
    global.IKAN_APP.render();
  }

  function advanceTask(taskId, newStatus) {
    const user = global.IKAN_APP.getUser();
    const t = D.getState().tasks.find(x => x.id === taskId);
    if (!t) return;
    if (user.role !== 'admin' && user.id !== t.salespersonId) return C.toast('Not permitted.', true);
    t.status = newStatus;
    D.saveState(`Task "${t.title}" moved to ${newStatus}`, user.role === 'admin' ? 'admin' : user.name);
    C.toast(`Task marked ${newStatus}.`);
    global.IKAN_APP.render();
  }

  function createReview(e) {
    e.preventDefault();
    const user = global.IKAN_APP.getUser();
    if (user.role !== 'admin' && !user.canConductReviews) return C.toast('Not permitted.', true);
    const fd = new FormData(e.target);
    const attendees = fd.getAll('attendees');
    if (!attendees.length) return C.toast('Select at least one attendee.', true);
    const actionItems = [];
    const actionTitle = (fd.get('actionTitle') || '').trim();
    if (actionTitle) {
      const spId = fd.get('actionAssignee') || attendees[0];
      const dueDate = fd.get('actionDue') || D.todayIso();
      const taskId = D.uid('tsk');
      D.getState().tasks.unshift({
        id: taskId,
        salespersonId: spId,
        title: actionTitle,
        description: `From Sales Review (${D.fmtDate(fd.get('date'))})`,
        priority: 'High',
        dueDate,
        status: 'Pending',
        source: 'Sales Review',
        createdAt: new Date().toISOString()
      });
      actionItems.push({ salespersonId: spId, title: actionTitle, dueDate, priority: 'High', taskId });
    }
    D.getState().reviews.unshift({
      id: D.uid('rev'),
      date: fd.get('date') || D.todayIso(),
      attendees,
      scope: fd.get('scope') || 'General review',
      notes: (fd.get('notes') || '').trim(),
      actionItems,
      nextMeetingDate: fd.get('nextMeetingDate') || '',
      createdByName: user.role === 'admin' ? 'Management' : user.name,
      createdAt: new Date().toISOString()
    });
    D.saveState('Recorded sales meeting review', user.role === 'admin' ? 'admin' : user.name);
    C.toast(actionItems.length ? 'Sales review saved & action item added to Tasks!' : 'Sales review saved.');
    global.IKAN_APP.render();
  }

  function toggleTvPause() { TV_PAUSED = !TV_PAUSED; global.IKAN_APP.render(); }
  function jumpTv(idx) { TV_SLIDE = idx; global.IKAN_APP.render(); }
  function exitTv() {
    stopTvTimer();
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    global.IKAN_APP.nav('overview');
  }

  // Admin Actions
  function setAdminTab(t) { ADMIN_TAB = t; global.IKAN_APP.render(); }
  function adminSaveSales(e) {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const st = D.getState();
    if (!st.salesData[fd.year]) st.salesData[fd.year] = D.createEmptySalesYear();
    const rec = st.salesData[fd.year][fd.spId];
    rec.annualTarget = fd.annualTarget !== '' ? Number(fd.annualTarget) : null;
    for (let i = 0; i < 12; i++) {
      rec.monthlyTargets[i] = fd['t_' + i] !== '' ? Number(fd['t_' + i]) : null;
      rec.monthlyActuals[i] = fd['a_' + i] !== '' ? Number(fd['a_' + i]) : null;
    }
    D.saveState(`Updated ${fd.year} sales figures for ${fd.spId}`, 'admin');
    C.toast('Sales targets & actuals saved.');
    global.IKAN_APP.render();
  }
  function adminSaveLeaveBalance(e) {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const bal = D.getState().leaveBalances[fd.spId];
    bal.entitlement = Number(fd.entitlement);
    bal.carryForward = Math.min(15, Math.max(0, Number(fd.carryForward)));
    bal.usedOpening = Math.max(0, Number(fd.usedOpening));
    bal.hrConfirmed = fd.hrConfirmed === 'true';
    D.saveState(`Updated leave balance for ${fd.spId}`, 'admin');
    C.toast('Leave balance updated.');
    global.IKAN_APP.render();
  }
  function adminCorrectAttendance(e) {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const st = D.getState();
    const lateMins = D.calcLateMinutes(fd.startTime, st.settings);
    let rec = st.attendance.find(a => a.salespersonId === fd.salespersonId && a.date === fd.date);
    if (!rec) {
      rec = { id: D.uid('att'), salespersonId: fd.salespersonId, date: fd.date, breaks: [], events: [], outsideMinutes: 0 };
      st.attendance.unshift(rec);
    }
    rec.startTime = fd.startTime;
    rec.endTime = fd.endTime || '';
    rec.lateMinutes = lateMins;
    rec.workLocation = 'In office';
    rec.correctionReason = fd.reason.trim();
    D.saveState(`Manual attendance correction for ${fd.salespersonId} on ${fd.date}`, 'admin');
    C.toast('Attendance record updated.');
    global.IKAN_APP.render();
  }
  function adminDeleteVisit(recordId) {
    const st = D.getState();
    const idx = st.visits.findIndex(v => v.recordId === recordId);
    if (idx >= 0) {
      const removed = st.visits.splice(idx, 1)[0];
      D.saveState(`Deleted visit record ${removed.recordId} (${removed.companyName})`, 'admin');
      C.toast('Visit record deleted.');
      global.IKAN_APP.render();
    }
  }
  function adminSavePolicy(e) {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const s = D.getState().settings;
    s.officeLat = Number(fd.officeLat);
    s.officeLng = Number(fd.officeLng);
    s.geofenceRadiusM = Number(fd.geofenceRadiusM);
    s.graceMinutes = Number(fd.graceMinutes);
    s.shiftStart = fd.shiftStart;
    s.shiftEnd = fd.shiftEnd;
    s.tvRotationSeconds = Number(fd.tvRotationSeconds);
    s.gpsRetentionDays = Number(fd.gpsRetentionDays || 90);
    s.notificationsConfig = {
      forgottenCheckIn: fd.ntf_forgottenCheckIn === 'on',
      forgottenCheckOut: fd.ntf_forgottenCheckOut === 'on',
      gpsDisabled: fd.ntf_gpsDisabled === 'on',
      pendingReports: fd.ntf_pendingReports === 'on',
      tasks: fd.ntf_tasks === 'on',
      leave: fd.ntf_leave === 'on',
      syncFailure: fd.ntf_syncFailure === 'on'
    };
    D.saveState('Updated office, GPS retention & notification settings', 'admin');
    C.toast('Policy settings saved.');
    global.IKAN_APP.render();
  }
  function adminSavePasswords(e) {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const pws = D.getState().passwords;
    let changed = 0;
    Object.keys(fd).forEach(k => {
      if (k.startsWith('pw_') && fd[k]) {
        pws[k.slice(3)] = fd[k];
        changed++;
      }
    });
    if (!changed) return C.toast('No password fields were filled.');
    D.saveState(`Updated ${changed} account password(s)`, 'admin');
    C.toast(`Updated ${changed} password(s).`);
    e.target.reset();
  }
  function adminSaveCloudUrl(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const s = D.getState().settings;
    s.appsScriptUrl = (fd.get('appsScriptUrl') || '').trim();
    s.autoSyncEnabled = fd.get('autoSyncEnabled') === 'on';
    D.saveState('Updated Google Sheets Apps Script URL', 'admin');
    C.toast('Cloud sync settings saved.');
    global.IKAN_APP.render();
  }
  async function adminPushCloud() {
    const r = await D.pushSyncPayload();
    C.toast(r.message, !r.ok);
  }
  async function adminPullCloud() {
    const r = await D.pullSyncPayload();
    C.toast(r.message, !r.ok);
    if (r.ok) global.IKAN_APP.render();
  }
  function adminDownloadBackup() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(D.getState(), null, 2)], { type: 'application/json' }));
    a.download = `IKAN-Full-Backup-${D.todayIso()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    C.toast('Full JSON backup downloaded.');
  }
  function adminResetState() {
    D.resetDemoState();
    C.toast('Local preview data reset to verified baseline.');
    global.IKAN_APP.render();
  }

  global.IKAN_MGMT = {
    renderSalesPerformance,
    renderVisitReports,
    viewVisitDetail,
    renderTasks,
    renderMeetingReviews,
    renderManagementOverview,
    renderEmployeeProfiles,
    renderTvScreen,
    startTvTimer,
    stopTvTimer,
    renderAdminConsole,
    setVisitFilter,
    setVisitSearch,
    resetVisitFilters,
    exportVisitsCsv,
    exportVisitsExcel,
    createTask,
    advanceTask,
    createReview,
    toggleTvPause,
    jumpTv,
    exitTv,
    setAdminTab,
    adminSaveSales,
    adminSaveLeaveBalance,
    adminCorrectAttendance,
    adminDeleteVisit,
    adminSavePolicy,
    adminSavePasswords,
    adminSaveCloudUrl,
    adminPushCloud,
    adminPullCloud,
    adminDownloadBackup,
    adminResetState
  };
})(window);
