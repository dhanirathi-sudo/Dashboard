/**
 * Floating Overlays & List Components Module
 * Renders Top Regions, Top Users, and Live Order Activity feed across all view panes.
 */

window.DashboardWidgets = (function() {

  function renderTopRegions(regions) {
    const containers = document.querySelectorAll('#top-regions-container, #top-regions-container-tab, .top-regions-target');
    if (!containers.length) return;

    if (!regions || regions.length === 0) {
      containers.forEach(c => c.innerHTML = '<div class="kpi-subtext">No regional data available</div>');
      return;
    }

    const sorted = [...regions].sort((a, b) => b.revenue - a.revenue);
    const html = sorted.map((reg) => `
      <div class="region-item">
        <div class="region-flag">${reg.flag || '🌐'}</div>
        <div class="region-info">
          <div class="region-name-row">
            <span class="region-name">${reg.name}</span>
            <span class="region-value">$${reg.revenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width: ${reg.share_pct}%"></div>
          </div>
          <div style="display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; color: var(--text-light);">
            <span>${reg.orders.toLocaleString()} Orders • ${reg.top_product || ''}</span>
            <span style="color: var(--success); font-weight: 700;">+${reg.growth}%</span>
          </div>
        </div>
      </div>
    `).join('');

    containers.forEach(c => c.innerHTML = html);
  }

  function renderTopUsers(users) {
    const containers = document.querySelectorAll('#top-users-container, .top-users-target');
    if (!containers.length) return;

    if (!users || users.length === 0) {
      containers.forEach(c => c.innerHTML = '<div class="kpi-subtext">No VIP customer records found</div>');
      return;
    }

    const sorted = [...users].sort((a, b) => b.total_spent - a.total_spent);
    const html = sorted.map((usr) => `
      <div class="user-item">
        <img class="user-avatar" src="${usr.avatar}" alt="${usr.name}" onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80'" />
        <div class="user-details">
          <div class="user-name">${usr.flag || ''} ${usr.name}</div>
          <div class="user-email">${usr.email}</div>
        </div>
        <div class="user-metrics">
          <div class="user-spent">$${usr.total_spent.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
          <span class="user-tier-badge">${usr.tier}</span>
        </div>
      </div>
    `).join('');

    containers.forEach(c => c.innerHTML = html);
  }

  function renderRecentOrders(orders) {
    const containers = document.querySelectorAll('#recent-orders-container, .recent-orders-target');
    if (!containers.length) return;

    if (!orders || orders.length === 0) {
      containers.forEach(c => c.innerHTML = '<div class="kpi-subtext">No recent order activity</div>');
      return;
    }

    const html = orders.map((ord) => `
      <div class="activity-item">
        <div class="activity-icon">
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
          </svg>
        </div>
        <div class="activity-text">
          <strong>${ord.customer}</strong> purchased <em>${ord.plan}</em>
          <div style="font-size: 11px; color: var(--primary-accent); font-weight: 700; margin-top: 2px;">
            $${ord.amount.toFixed(2)} • ${ord.region}
          </div>
        </div>
        <div class="activity-time">${ord.time}</div>
      </div>
    `).join('');

    containers.forEach(c => c.innerHTML = html);
  }

  function updateAll(dataset) {
    if (!dataset) return;
    renderTopRegions(dataset.regions);
    renderTopUsers(dataset.top_users);
    renderRecentOrders(dataset.recent_orders);
  }

  return {
    renderTopRegions,
    renderTopUsers,
    renderRecentOrders,
    updateAll
  };
})();
