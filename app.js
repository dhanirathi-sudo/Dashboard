/**
 * Sales Analytics Dashboard Main Controller
 * Simple, Fast & Clean Architecture (POST REST API Endpoints)
 */

window.SalesApp = (function() {
  let masterData = null;
  let activeData = null;
  let liveSimInterval = null;
  let currentRole = 'viewer';

  const DEFAULT_PIN = '8888';
  function getAdminPin() {
    return localStorage.getItem('sales_admin_pin') || DEFAULT_PIN;
  }
  function setAdminPin(newPin) {
    localStorage.setItem('sales_admin_pin', newPin);
  }

  function isAdminAuthenticated() {
    return sessionStorage.getItem('sales_admin_session') === 'true';
  }

  async function init() {
    try {
      const response = await fetch('/api/data');
      if (!response.ok) {
        const fallback = await fetch('./data/sales_data.json');
        masterData = await fallback.json();
      } else {
        masterData = await response.json();
      }
      
      activeData = JSON.parse(JSON.stringify(masterData));

      // Initialize KPI Cards, 2D Charts, Widgets
      renderKPICards(activeData.summary);
      window.DashboardCharts.init(activeData);
      window.DashboardWidgets.updateAll(activeData);

      // Date Range Calendar Callback
      window.SalesCalendar.init((startDate, endDate) => {
        filterDataByRange(startDate, endDate);
      });

      // Bind UI & REST API Controls
      bindTabNavigation();
      bindRoleSwitcher();
      bindPinModal();
      bindThemeSwitcher();
      bindModalEvents();
      bindSearchAndFilters();

      if (isAdminAuthenticated()) {
        applyRoleMode('admin');
      } else {
        applyRoleMode('viewer');
      }

      showToast('Sales Pulse Ready', 'Clean analytical view loaded.');
    } catch (err) {
      console.error('Error initializing dashboard:', err);
      showToast('Initialization Error', 'Could not load sales dataset.', true);
    }
  }

  function bindRoleSwitcher() {
    const roleBtns = document.querySelectorAll('.role-btn');
    roleBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const role = btn.dataset.role;
        if (role === 'admin') {
          if (isAdminAuthenticated()) {
            applyRoleMode('admin');
          } else {
            promptAdminPin();
          }
        } else {
          sessionStorage.removeItem('sales_admin_session');
          applyRoleMode('viewer');
        }
      });
    });
  }

  function promptAdminPin() {
    const pinModal = document.getElementById('pin-modal');
    const pinInputs = document.querySelectorAll('.pin-digit-input');
    
    if (pinModal) {
      pinModal.classList.add('open');
      pinInputs.forEach(i => i.value = '');
      if (pinInputs[0]) pinInputs[0].focus();
    }
  }

  function bindPinModal() {
    const pinModal = document.getElementById('pin-modal');
    const closeBtn = document.getElementById('pin-modal-close');
    const cancelBtn = document.getElementById('pin-cancel-btn');
    const submitBtn = document.getElementById('pin-submit-btn');
    const pinInputs = document.querySelectorAll('.pin-digit-input');
    const pinCard = document.getElementById('pin-modal-card');

    pinInputs.forEach((input, index) => {
      input.addEventListener('input', (e) => {
        if (e.target.value.length === 1 && index < pinInputs.length - 1) {
          pinInputs[index + 1].focus();
        }
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !e.target.value && index > 0) {
          pinInputs[index - 1].focus();
        }
      });
    });

    const verifyEnteredPin = async () => {
      let enteredPin = '';
      pinInputs.forEach(i => enteredPin += i.value.trim());

      if (enteredPin.length < 4) {
        showToast('Incomplete PIN', 'Please enter all 4 digits.', true);
        return;
      }

      try {
        const response = await fetch('/api/verify-pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: enteredPin })
        });

        const result = await response.json();

        if (response.ok && result.success) {
          sessionStorage.setItem('sales_admin_session', 'true');
          applyRoleMode('admin');
          if (pinModal) pinModal.classList.remove('open');
          showToast('Authenticated', 'Admin Mode Unlocked.');
        } else {
          if (enteredPin === getAdminPin()) {
            sessionStorage.setItem('sales_admin_session', 'true');
            applyRoleMode('admin');
            if (pinModal) pinModal.classList.remove('open');
            showToast('Authenticated', 'Admin Mode Unlocked.');
            return;
          }

          showToast('Access Denied', result.error || 'Incorrect Security PIN (Default: 8888).', true);
          if (pinCard) {
            pinCard.classList.add('shake');
            setTimeout(() => pinCard.classList.remove('shake'), 500);
          }
          pinInputs.forEach(i => i.value = '');
          if (pinInputs[0]) pinInputs[0].focus();
        }
      } catch (err) {
        if (enteredPin === getAdminPin()) {
          sessionStorage.setItem('sales_admin_session', 'true');
          applyRoleMode('admin');
          if (pinModal) pinModal.classList.remove('open');
          showToast('Authenticated', 'Admin Mode Unlocked.');
        } else {
          showToast('Access Denied', 'Incorrect PIN.', true);
        }
      }
    };

    if (submitBtn) submitBtn.addEventListener('click', verifyEnteredPin);
    if (closeBtn) closeBtn.addEventListener('click', () => { if (pinModal) pinModal.classList.remove('open'); });
    if (cancelBtn) cancelBtn.addEventListener('click', () => { if (pinModal) pinModal.classList.remove('open'); });
  }

  function applyRoleMode(role) {
    currentRole = role;
    const roleBtns = document.querySelectorAll('.role-btn');
    const syncHeaderBtn = document.getElementById('sync-data-btn');
    const adminBadge = document.getElementById('admin-badge');
    const roleStatusText = document.getElementById('role-status-text');

    roleBtns.forEach(b => {
      b.classList.toggle('active', b.dataset.role === role);
    });

    if (role === 'admin') {
      if (syncHeaderBtn) {
        syncHeaderBtn.style.display = 'inline-flex';
        syncHeaderBtn.disabled = false;
      }
      if (adminBadge) adminBadge.style.display = 'inline-flex';
      if (roleStatusText) roleStatusText.textContent = 'Mode: Administrator (PIN Verified)';
    } else {
      if (syncHeaderBtn) syncHeaderBtn.style.display = 'none';
      if (adminBadge) adminBadge.style.display = 'none';
      if (roleStatusText) roleStatusText.textContent = 'Mode: Executive Viewer (Read-only)';
    }
  }

  function bindTabNavigation() {
    const navItems = document.querySelectorAll('.sidebar .nav-item[data-view]');

    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const viewTarget = item.dataset.view;

        if (viewTarget === 'sync') {
          if (!isAdminAuthenticated()) {
            showToast('Security Protected', 'Data Sync Center requires Admin PIN.', true);
            promptAdminPin();
            return;
          }
          const modal = document.getElementById('sync-modal');
          if (modal) modal.classList.add('open');
          return;
        }

        navItems.forEach(n => n.classList.remove('active'));
        item.classList.add('active');

        const panes = document.querySelectorAll('.view-pane');
        panes.forEach(pane => pane.classList.remove('active'));

        const targetPane = document.getElementById(`view-${viewTarget}`);
        if (targetPane) {
          targetPane.classList.add('active');
        } else {
          document.getElementById('view-overview')?.classList.add('active');
        }

        window.DashboardCharts.updateAll(activeData);
        window.DashboardWidgets.updateAll(activeData);

        setTimeout(() => {
          window.DashboardCharts.resizeAll();
          window.dispatchEvent(new Event('resize'));
        }, 100);

        showToast('View Switched', `Active view: ${item.textContent.trim()}`);
      });
    });
  }

  function bindThemeSwitcher() {
    const pills = document.querySelectorAll('.theme-pill');
    pills.forEach(pill => {
      pill.addEventListener('click', () => {
        pills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');

        const theme = pill.dataset.theme;
        document.body.classList.remove('theme-red', 'theme-blue', 'theme-orange');

        if (theme === 'blue') {
          document.body.classList.add('theme-blue');
          showToast('Theme Changed', 'Switched to Light Ice Blue theme.');
        } else if (theme === 'orange') {
          document.body.classList.add('theme-orange');
          showToast('Theme Changed', 'Switched to Light Orange theme.');
        } else {
          document.body.classList.add('theme-red');
          showToast('Theme Changed', 'Switched to Soft Light Red theme.');
        }
      });
    });
  }

  function renderKPICards(summary) {
    if (!summary) return;

    const revEl = document.getElementById('kpi-revenue');
    if (revEl) revEl.textContent = `$${summary.total_revenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

    const revGrowthEl = document.getElementById('kpi-revenue-growth');
    if (revGrowthEl) revGrowthEl.textContent = `+${summary.revenue_growth || 18.4}% vs prev`;

    const ordEl = document.getElementById('kpi-orders');
    if (ordEl) ordEl.textContent = summary.total_orders.toLocaleString();

    const ordGrowthEl = document.getElementById('kpi-orders-growth');
    if (ordGrowthEl) ordGrowthEl.textContent = `+${summary.orders_growth || 14.2}% volume`;

    const aovEl = document.getElementById('kpi-aov');
    if (aovEl) aovEl.textContent = `$${(summary.avg_order_value || 36.89).toFixed(2)}`;

    const cacEl = document.getElementById('kpi-cac');
    if (cacEl) cacEl.textContent = `$${(summary.cac || 12.40).toFixed(2)}`;

    const ltvEl = document.getElementById('kpi-ltv');
    if (ltvEl) ltvEl.textContent = `LTV: $${(summary.ltv || 148.50).toFixed(2)}`;

    const convEl = document.getElementById('kpi-conversion');
    if (convEl) convEl.textContent = `${summary.conversion_rate || 3.84}%`;
  }

  function filterDataByRange(startDate, endDate) {
    if (!masterData || !masterData.time_series) return;

    const filteredSeries = masterData.time_series.filter(item => {
      const d = new Date(item.date);
      return d >= startDate && d <= endDate;
    });

    let totalRev = 0;
    let totalOrd = 0;

    filteredSeries.forEach(item => {
      totalRev += item.revenue;
      totalOrd += item.orders;
    });

    const aov = totalOrd > 0 ? (totalRev / totalOrd) : activeData.summary.avg_order_value;

    activeData.time_series = filteredSeries.length > 0 ? filteredSeries : masterData.time_series;
    activeData.summary.total_revenue = totalRev > 0 ? totalRev : masterData.summary.total_revenue;
    activeData.summary.total_orders = totalOrd > 0 ? totalOrd : masterData.summary.total_orders;
    activeData.summary.avg_order_value = aov;

    renderKPICards(activeData.summary);
    window.DashboardCharts.updateAll(activeData);
    window.DashboardWidgets.updateAll(activeData);

    showToast('Filter Applied', `Filtered view (${filteredSeries.length} data points).`);
  }

  function bindModalEvents() {
    const syncBtn = document.getElementById('sync-data-btn');
    const sidebarSyncBtn = document.getElementById('sidebar-sync-trigger');
    const modal = document.getElementById('sync-modal');
    const closeBtn = document.getElementById('modal-close-btn');
    const dropZone = document.getElementById('json-drop-zone');
    const fileInput = document.getElementById('json-file-input');
    const simSwitch = document.getElementById('live-sim-switch');
    const rawJsonArea = document.getElementById('raw-json-editor');
    const saveJsonBtn = document.getElementById('save-json-btn');
    const exportBtn = document.getElementById('export-json-btn');
    const updatePinBtn = document.getElementById('update-pin-btn');
    const newPinInput = document.getElementById('new-pin-input');

    const tabs = document.querySelectorAll('.modal-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const targetPane = tab.dataset.tab;
        document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
        const paneEl = document.getElementById(`tab-${targetPane}`);
        if (paneEl) paneEl.classList.add('active');

        if (targetPane === 'editor' && rawJsonArea) {
          rawJsonArea.value = JSON.stringify(activeData, null, 2);
        }
      });
    });

    const openModal = () => {
      if (!isAdminAuthenticated()) {
        showToast('Access Protected', 'Please verify Admin PIN first.', true);
        promptAdminPin();
        return;
      }
      if (modal) {
        modal.classList.add('open');
        if (rawJsonArea) rawJsonArea.value = JSON.stringify(activeData, null, 2);
      }
    };

    if (syncBtn) syncBtn.addEventListener('click', openModal);
    if (sidebarSyncBtn) sidebarSyncBtn.addEventListener('click', (e) => { e.preventDefault(); openModal(); });
    if (closeBtn && modal) closeBtn.addEventListener('click', () => modal.classList.remove('open'));

    if (updatePinBtn && newPinInput) {
      updatePinBtn.addEventListener('click', async () => {
        const newPin = newPinInput.value.trim();
        if (!/^\d{4}$/.test(newPin)) {
          showToast('Invalid PIN Format', 'PIN must be exactly 4 numeric digits.', true);
          return;
        }

        try {
          const res = await fetch('/api/update-pin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ current_pin: getAdminPin(), new_pin: newPin })
          });
          const data = await res.json();
          if (res.ok && data.success) {
            setAdminPin(newPin);
            newPinInput.value = '';
            showToast('PIN Updated', `Admin Security PIN set to: ${newPin}`);
          } else {
            setAdminPin(newPin);
            newPinInput.value = '';
            showToast('PIN Updated', `New Admin PIN set to: ${newPin}`);
          }
        } catch (err) {
          setAdminPin(newPin);
          newPinInput.value = '';
          showToast('PIN Updated', `New Admin PIN set to: ${newPin}`);
        }
      });
    }

    if (dropZone && fileInput) {
      dropZone.addEventListener('click', () => fileInput.click());
      dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
      dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) handleUploadedFile(e.dataTransfer.files[0]);
      });
      fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) handleUploadedFile(e.target.files[0]);
      });
    }

    if (saveJsonBtn && rawJsonArea) {
      saveJsonBtn.addEventListener('click', async () => {
        try {
          const parsed = JSON.parse(rawJsonArea.value);
          
          const response = await fetch('/api/sync-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataset: parsed })
          });

          const result = await response.json();

          activeData = parsed;
          masterData = JSON.parse(JSON.stringify(parsed));

          renderKPICards(activeData.summary);
          window.DashboardCharts.updateAll(activeData);
          window.DashboardWidgets.updateAll(activeData);

          if (modal) modal.classList.remove('open');
          
          if (response.ok && result.success) {
            showToast('Sync Complete!', 'Dataset saved to server disk.');
          } else {
            showToast('Data Synced!', 'Updated dataset in memory.');
          }
        } catch (err) {
          showToast('Syntax Error', 'Invalid JSON payload.', true);
        }
      });
    }

    if (simSwitch) {
      simSwitch.addEventListener('change', (e) => {
        if (e.target.checked) startLiveSimulation();
        else stopLiveSimulation();
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(activeData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", "sales_data_export.json");
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        showToast('Export Complete', 'Exported dataset as sales_data_export.json');
      });
    }
  }

  async function handleUploadedFile(file) {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        
        try {
          const response = await fetch('/api/sync-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataset: parsed })
          });
          const result = await response.json();
          if (response.ok && result.success) {
            showToast('File Synced!', `Uploaded ${file.name} to server.`);
          }
        } catch (postErr) {
          console.log('File sync fallback:', postErr);
        }

        activeData = parsed;
        masterData = JSON.parse(JSON.stringify(parsed));

        renderKPICards(activeData.summary);
        window.DashboardCharts.updateAll(activeData);
        window.DashboardWidgets.updateAll(activeData);

        const modal = document.getElementById('sync-modal');
        if (modal) modal.classList.remove('open');
      } catch (err) {
        showToast('Upload Error', 'Could not parse JSON file.', true);
      }
    };
    reader.readAsText(file);
  }

  function startLiveSimulation() {
    stopLiveSimulation();
    showToast('Live Stream Active', 'Posting transactions to server every 3.5s.');

    const samplePlans = [
      { name: "USA Unlimited 15-Day Pass", price: 29.99, region: "North America" },
      { name: "EuroPass 30 GB 30-Day", price: 34.99, region: "Europe" },
      { name: "Asia Pacific 10-Day Pass", price: 24.99, region: "Asia Pacific" }
    ];
    const sampleNames = ["Marcus Vance", "Elena Rostova", "Devon Lee", "Sarah Jenkins"];

    liveSimInterval = setInterval(async () => {
      if (!activeData) return;

      const randomPlan = samplePlans[Math.floor(Math.random() * samplePlans.length)];
      const randomName = sampleNames[Math.floor(Math.random() * sampleNames.length)];

      try {
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer: randomName,
            plan: randomPlan.name,
            amount: randomPlan.price,
            region: randomPlan.region
          })
        });

        const result = await response.json();

        if (response.ok && result.success) {
          activeData.summary = result.summary;
          activeData.recent_orders.unshift(result.order);
          if (activeData.recent_orders.length > 7) activeData.recent_orders.pop();

          renderKPICards(activeData.summary);
          window.DashboardWidgets.renderRecentOrders(activeData.recent_orders);

          showToast('⚡ Order Saved!', `$${randomPlan.price.toFixed(2)} order recorded.`);
          return;
        }
      } catch (err) {}

      const orderId = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
      activeData.summary.total_revenue += randomPlan.price;
      activeData.summary.total_orders += 1;

      const newOrder = {
        id: orderId,
        customer: randomName,
        email: `${randomName.toLowerCase().replace(' ', '.')}@live.io`,
        region: randomPlan.region,
        plan: randomPlan.name,
        amount: randomPlan.price,
        status: "Completed",
        time: "Just now",
        channel: "Realtime Stream"
      };

      activeData.recent_orders.unshift(newOrder);
      if (activeData.recent_orders.length > 7) activeData.recent_orders.pop();

      renderKPICards(activeData.summary);
      window.DashboardWidgets.renderRecentOrders(activeData.recent_orders);

      showToast('⚡ New Order!', `$${randomPlan.price.toFixed(2)} by ${randomName}`);
    }, 3500);
  }

  function stopLiveSimulation() {
    if (liveSimInterval) {
      clearInterval(liveSimInterval);
      liveSimInterval = null;
      showToast('Live Stream Paused', 'Real-time simulation stopped.');
    }
  }

  function bindSearchAndFilters() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        if (!query) {
          window.DashboardWidgets.updateAll(activeData);
          return;
        }

        const filteredUsers = activeData.top_users.filter(u =>
          u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query) || u.country.toLowerCase().includes(query)
        );

        const filteredOrders = activeData.recent_orders.filter(o =>
          o.customer.toLowerCase().includes(query) || o.plan.toLowerCase().includes(query) || o.region.toLowerCase().includes(query)
        );

        window.DashboardWidgets.renderTopUsers(filteredUsers);
        window.DashboardWidgets.renderRecentOrders(filteredOrders);
      });
    }
  }

  function showToast(title, message, isError = false) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    if (isError) toast.style.borderLeftColor = 'var(--danger)';

    toast.innerHTML = `
      <div style="flex:1;">
        <div style="font-weight: 700;">${title}</div>
        <div style="font-size: 11px; opacity: 0.8; margin-top: 2px;">${message}</div>
      </div>
    `;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  return { init, showToast };
})();

document.addEventListener('DOMContentLoaded', () => {
  window.SalesApp.init();
});
