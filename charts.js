/**
 * Analytical 2D Graphs Module using Chart.js
 * Multi-Tab Instance Support & High-DPI Crisp Typography
 */

window.DashboardCharts = (function() {
  const chartInstances = {};

  const COLORS = {
    redPrimary: '#F43F5E',
    redLight: '#FB7185',
    redSoftBg: 'rgba(244, 63, 94, 0.15)',
    greenSuccess: '#10B981',
    blueInfo: '#0284C7',
    textMain: '#334155',
    textMuted: '#64748B',
    gridLine: 'rgba(226, 232, 240, 0.6)'
  };

  function init(dataset) {
    if (typeof Chart === 'undefined') return;

    Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = COLORS.textMuted;
    Chart.defaults.plugins.tooltip.padding = 12;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
    Chart.defaults.plugins.tooltip.backgroundColor = '#0F172A';

    updateAll(dataset);
  }

  function renderRevenueTrendChart(id, dataset) {
    const ctx = document.getElementById(id)?.getContext('2d');
    if (!ctx) return;

    if (chartInstances[id]) chartInstances[id].destroy();

    const timeSeries = dataset.time_series || [];
    const labels = timeSeries.map(d => formatDateLabel(d.date));
    const revenues = timeSeries.map(d => d.revenue);
    const profits = timeSeries.map(d => d.profit);

    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(244, 63, 94, 0.35)');
    gradient.addColorStop(1, 'rgba(244, 63, 94, 0.0)');

    chartInstances[id] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Gross Revenue ($)',
            data: revenues,
            borderColor: COLORS.redPrimary,
            borderWidth: 3,
            backgroundColor: gradient,
            fill: true,
            tension: 0.38,
            pointBackgroundColor: COLORS.redPrimary,
            pointBorderColor: '#FFFFFF',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 7
          },
          {
            label: 'Net Profit ($)',
            data: profits,
            borderColor: COLORS.greenSuccess,
            borderWidth: 2,
            borderDash: [5, 5],
            backgroundColor: 'transparent',
            tension: 0.38,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: true, position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8 } },
          tooltip: {
            callbacks: { label: (ctx) => `${ctx.dataset.label}: $${ctx.raw.toLocaleString()}` }
          }
        },
        scales: {
          x: { grid: { color: COLORS.gridLine } },
          y: {
            grid: { color: COLORS.gridLine },
            ticks: { callback: (val) => '$' + (val >= 1000 ? (val / 1000) + 'k' : val) }
          }
        }
      }
    });
  }

  function renderAcquisitionChart(id, dataset) {
    const ctx = document.getElementById(id)?.getContext('2d');
    if (!ctx) return;

    if (chartInstances[id]) chartInstances[id].destroy();

    const timeSeries = dataset.time_series || [];
    const labels = timeSeries.map(d => formatDateLabel(d.date));
    const newCust = timeSeries.map(d => d.new_customers);
    const retCust = timeSeries.map(d => d.returning_customers);

    chartInstances[id] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          { label: 'New Customers', data: newCust, backgroundColor: COLORS.redPrimary, borderRadius: 6 },
          { label: 'Returning Customers', data: retCust, backgroundColor: COLORS.redSoftBg, borderColor: COLORS.redLight, borderWidth: 1, borderRadius: 6 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'top', align: 'end', labels: { boxWidth: 10 } }
        },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: { stacked: true, grid: { color: COLORS.gridLine } }
        }
      }
    });
  }

  function renderRegionBreakdownChart(id, dataset) {
    const ctx = document.getElementById(id)?.getContext('2d');
    if (!ctx) return;

    if (chartInstances[id]) chartInstances[id].destroy();

    const regions = dataset.regions || [];
    const labels = regions.map(r => `${r.flag} ${r.name}`);
    const shares = regions.map(r => r.share_pct);

    chartInstances[id] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [
          {
            data: shares,
            backgroundColor: ['#F43F5E', '#FB7185', '#FDA4AF', '#334155', '#CBD5E1'],
            borderWidth: 3,
            borderColor: '#FFFFFF',
            hoverOffset: 8
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: { position: 'right', labels: { padding: 14, boxWidth: 12 } },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.raw}% Share` } }
        }
      }
    });
  }

  function renderChannelChart(id, dataset) {
    const ctx = document.getElementById(id)?.getContext('2d');
    if (!ctx) return;

    if (chartInstances[id]) chartInstances[id].destroy();

    const channels = dataset.acquisition_channels || [];
    const labels = channels.map(c => c.channel);
    const revenues = channels.map(c => c.revenue);

    chartInstances[id] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Revenue Generated ($)',
            data: revenues,
            backgroundColor: COLORS.redLight,
            hoverBackgroundColor: COLORS.redPrimary,
            borderRadius: 8
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => ` Revenue: $${ctx.raw.toLocaleString()}` } }
        },
        scales: {
          x: {
            grid: { color: COLORS.gridLine },
            ticks: { callback: (val) => '$' + (val >= 1000 ? (val / 1000) + 'k' : val) }
          },
          y: { grid: { display: false } }
        }
      }
    });
  }

  function formatDateLabel(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const m = parseInt(parts[1], 10) - 1;
      return `${monthNames[m]} ${parseInt(parts[2], 10)}`;
    }
    return dateStr;
  }

  function updateAll(dataset) {
    if (!dataset) return;
    renderRevenueTrendChart('revenueTrendChart', dataset);
    renderRevenueTrendChart('revenueTrendChartSecondary', dataset);
    renderAcquisitionChart('acquisitionChart', dataset);
    renderAcquisitionChart('acquisitionChartTab', dataset);
    renderRegionBreakdownChart('regionBreakdownChart', dataset);
    renderRegionBreakdownChart('regionBreakdownChartTab', dataset);
    renderChannelChart('channelChart', dataset);
    renderChannelChart('channelChartTab', dataset);
  }

  function resizeAll() {
    Object.values(chartInstances).forEach(chart => {
      if (chart) chart.resize();
    });
  }

  return {
    init,
    updateAll,
    resizeAll
  };
})();
