/**
 * Interactive Date Range Calendar Module
 * Handles Date presets, month rendering, range selection, and callback dispatch.
 */

window.SalesCalendar = (function() {
  let currentDate = new Date(2026, 7, 8); // Aug 2026 based on mock dataset
  let selectedPreset = 'last30';
  let startDate = new Date(2026, 6, 9); // 30 days prior
  let endDate = new Date(2026, 7, 8);
  let isSelectingStart = true;
  let onRangeSelectCallback = null;

  function init(callback) {
    onRangeSelectCallback = callback;
    bindEvents();
    renderCalendar();
    updateTriggerText();
  }

  function bindEvents() {
    const trigger = document.getElementById('date-picker-trigger');
    const popover = document.getElementById('calendar-popover');
    const applyBtn = document.getElementById('calendar-apply-btn');
    const cancelBtn = document.getElementById('calendar-cancel-btn');
    const prevMonthBtn = document.getElementById('calendar-prev-month');
    const nextMonthBtn = document.getElementById('calendar-next-month');

    if (trigger && popover) {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        popover.classList.toggle('open');
        trigger.classList.toggle('active');
      });

      document.addEventListener('click', (e) => {
        if (!popover.contains(e.target) && !trigger.contains(e.target)) {
          popover.classList.remove('open');
          trigger.classList.remove('active');
        }
      });
    }

    if (prevMonthBtn) {
      prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
      });
    }

    if (nextMonthBtn) {
      nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
      });
    }

    // Preset buttons
    const presetBtns = document.querySelectorAll('.calendar-preset-btn');
    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        presetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const preset = btn.dataset.preset;
        applyPreset(preset);
      });
    });

    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        if (popover) popover.classList.remove('open');
        if (trigger) trigger.classList.remove('active');
        updateTriggerText();
        if (typeof onRangeSelectCallback === 'function') {
          onRangeSelectCallback(startDate, endDate, selectedPreset);
        }
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        if (popover) popover.classList.remove('open');
        if (trigger) trigger.classList.remove('active');
      });
    }
  }

  function applyPreset(preset) {
    selectedPreset = preset;
    const today = new Date(2026, 7, 8);
    
    if (preset === 'today') {
      startDate = new Date(today);
      endDate = new Date(today);
    } else if (preset === 'last7') {
      startDate = new Date(today);
      startDate.setDate(today.getDate() - 7);
      endDate = new Date(today);
    } else if (preset === 'last30') {
      startDate = new Date(today);
      startDate.setDate(today.getDate() - 30);
      endDate = new Date(today);
    } else if (preset === 'last90') {
      startDate = new Date(today);
      startDate.setDate(today.getDate() - 90);
      endDate = new Date(today);
    } else if (preset === 'ytd') {
      startDate = new Date(2026, 0, 1);
      endDate = new Date(today);
    }
    
    renderCalendar();
  }

  function renderCalendar() {
    const monthTitle = document.getElementById('calendar-month-title');
    const grid = document.getElementById('calendar-grid');
    if (!monthTitle || !grid) return;

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    monthTitle.textContent = `${monthNames[month]} ${year}`;

    // Clear grid except day headers
    const dayHeads = grid.querySelectorAll('.calendar-day-head');
    grid.innerHTML = '';
    dayHeads.forEach(h => grid.appendChild(h));

    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Blank cells before month start
    for (let i = 0; i < firstDayIndex; i++) {
      const blank = document.createElement('div');
      blank.className = 'calendar-day disabled';
      grid.appendChild(blank);
    }

    // Days of month
    for (let day = 1; day <= totalDays; day++) {
      const dayEl = document.createElement('div');
      dayEl.className = 'calendar-day';
      dayEl.textContent = day;
      
      const thisDate = new Date(year, month, day);

      // Check selection state
      if (isSameDay(thisDate, startDate) || isSameDay(thisDate, endDate)) {
        dayEl.classList.add('selected');
      } else if (startDate && endDate && thisDate > startDate && thisDate < endDate) {
        dayEl.classList.add('in-range');
      }

      dayEl.addEventListener('click', () => {
        handleDayClick(thisDate);
      });

      grid.appendChild(dayEl);
    }
  }

  function handleDayClick(date) {
    selectedPreset = 'custom';
    document.querySelectorAll('.calendar-preset-btn').forEach(b => b.classList.remove('active'));

    if (isSelectingStart || date < startDate) {
      startDate = date;
      endDate = date;
      isSelectingStart = false;
    } else {
      endDate = date;
      isSelectingStart = true;
    }
    renderCalendar();
  }

  function isSameDay(d1, d2) {
    if (!d1 || !d2) return false;
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  }

  function formatDate(d) {
    if (!d) return '';
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }

  function updateTriggerText() {
    const triggerText = document.getElementById('date-range-text');
    if (triggerText) {
      if (isSameDay(startDate, endDate)) {
        triggerText.textContent = formatDate(startDate);
      } else {
        triggerText.textContent = `${formatDate(startDate)} - ${formatDate(endDate)}`;
      }
    }
  }

  return {
    init,
    getRange: () => ({ startDate, endDate, preset: selectedPreset })
  };
})();
