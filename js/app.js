const App = {
  currentStep: 1,
  totalSteps: 7,
  selectedDate: null,
  selectedTime: null,
  photos: [],

  formData: {
    rooms: {},
    cleaningType: 'standard',
    homeCondition: 'good',
    addOns: [],
    frequency: 'once',
    customer: {},
  },

  init() {
    this.initRooms();
    this.initOptions();
    this.bindEvents();
    this.updateLivePrice();
    this.handleScroll();
  },

  initRooms() {
    const grid = document.getElementById('roomGrid');
    ROOM_OPTIONS.forEach(room => {
      this.formData.rooms[room.id] = room.default;

      const card = document.createElement('div');
      card.className = 'room-card';
      card.innerHTML = `
        <div class="room-info">
          <span class="room-icon">${room.icon}</span>
          <span class="room-label">${room.label}</span>
        </div>
        <div class="room-counter">
          <button class="counter-btn" data-room="${room.id}" data-action="decrease" ${room.default <= room.min ? 'disabled' : ''}>−</button>
          <span class="counter-value" data-room="${room.id}">${room.default}</span>
          <button class="counter-btn" data-room="${room.id}" data-action="increase" ${room.default >= room.max ? 'disabled' : ''}>+</button>
        </div>
      `;
      grid.appendChild(card);
    });
  },

  initOptions() {
    this.renderOptionCards('cleaningTypeOptions', PRICING.cleaningTypes, 'cleaningType', 'standard');
    this.renderOptionCards('conditionOptions', PRICING.homeConditions, 'homeCondition', 'good');
    this.renderFrequencyOptions();
    this.renderAddOns();
    this.renderTimeSlots();
  },

  renderOptionCards(containerId, options, field, selected) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    Object.entries(options).forEach(([key, opt]) => {
      const card = document.createElement('div');
      card.className = `option-card${key === selected ? ' selected' : ''}`;
      card.dataset.value = key;
      card.dataset.field = field;
      card.innerHTML = `
        <div class="option-radio"></div>
        <div class="option-content">
          <h4>${opt.label}</h4>
          <p>${opt.description}</p>
        </div>
      `;
      card.addEventListener('click', () => this.selectOption(field, key, containerId));
      container.appendChild(card);
    });
  },

  renderFrequencyOptions() {
    const container = document.getElementById('frequencyOptions');
    container.innerHTML = '';

    Object.entries(PRICING.frequencyDiscounts).forEach(([key, opt]) => {
      const card = document.createElement('div');
      card.className = `option-card${key === 'once' ? ' selected' : ''}`;
      card.dataset.value = key;
      card.dataset.field = 'frequency';

      const badge = opt.discount > 0
        ? `<span class="option-badge">Save ${Math.round(opt.discount * 100)}%</span>`
        : '';

      card.innerHTML = `
        <div class="option-radio"></div>
        <div class="option-content">
          <h4>${opt.label}</h4>
        </div>
        ${badge}
      `;
      card.addEventListener('click', () => this.selectOption('frequency', key, 'frequencyOptions'));
      container.appendChild(card);
    });
  },

  renderAddOns() {
    const grid = document.getElementById('addonGrid');
    grid.innerHTML = '';

    Object.entries(PRICING.addOns).forEach(([key, addon]) => {
      const card = document.createElement('div');
      card.className = 'addon-card';
      card.dataset.value = key;
      card.innerHTML = `
        <div class="addon-info">
          <h4>${addon.label}</h4>
          <span class="addon-price">+$${addon.price}</span>
        </div>
        <div class="addon-check"></div>
      `;
      card.addEventListener('click', () => this.toggleAddOn(key, card));
      grid.appendChild(card);
    });
  },

  renderTimeSlots() {
    const container = document.getElementById('timeSlots');
    container.innerHTML = '';

    TIME_SLOTS.forEach(slot => {
      const el = document.createElement('div');
      el.className = 'time-slot';
      el.dataset.value = slot.id;
      el.textContent = slot.label;
      el.addEventListener('click', () => this.selectTime(slot.id, el));
      container.appendChild(el);
    });
  },

  renderDateGrid() {
    const grid = document.getElementById('dateGrid');
    grid.innerHTML = '';
    const dates = getAvailableDates();

    dates.forEach(date => {
      const parts = date.label.split(', ');
      const card = document.createElement('div');
      card.className = 'date-card';
      card.dataset.value = date.value;
      card.innerHTML = `
        <div class="day-name">${parts[0]}</div>
        <div class="day-num">${parts.slice(1).join(' ')}</div>
      `;
      card.addEventListener('click', () => this.selectDate(date.value, card));
      grid.appendChild(card);
    });
  },

  selectOption(field, value, containerId) {
    this.formData[field] = value;
    document.querySelectorAll(`#${containerId} .option-card`).forEach(card => {
      card.classList.toggle('selected', card.dataset.value === value);
    });
    this.updateLivePrice();
  },

  toggleAddOn(key, card) {
    const idx = this.formData.addOns.indexOf(key);
    if (idx >= 0) {
      this.formData.addOns.splice(idx, 1);
      card.classList.remove('selected');
    } else {
      this.formData.addOns.push(key);
      card.classList.add('selected');
    }
    this.updateLivePrice();
  },

  selectDate(value, el) {
    this.selectedDate = value;
    document.querySelectorAll('.date-card').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
    this.updateConfirmButton();
  },

  selectTime(value, el) {
    this.selectedTime = value;
    document.querySelectorAll('.time-slot').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
    this.updateConfirmButton();
  },

  updateConfirmButton() {
    document.getElementById('btnConfirm').disabled = !(this.selectedDate && this.selectedTime);
  },

  updateLivePrice() {
    const estimate = calculateEstimate(this.formData);
    document.getElementById('livePrice').textContent = `$${estimate.total}`;
  },

  bindEvents() {
    document.getElementById('roomGrid').addEventListener('click', e => {
      const btn = e.target.closest('.counter-btn');
      if (!btn) return;

      const room = btn.dataset.room;
      const action = btn.dataset.action;
      const roomConfig = ROOM_OPTIONS.find(r => r.id === room);
      let val = this.formData.rooms[room];

      if (action === 'increase' && val < roomConfig.max) val++;
      if (action === 'decrease' && val > roomConfig.min) val--;

      this.formData.rooms[room] = val;
      document.querySelector(`.counter-value[data-room="${room}"]`).textContent = val;

      const decBtn = document.querySelector(`.counter-btn[data-room="${room}"][data-action="decrease"]`);
      const incBtn = document.querySelector(`.counter-btn[data-room="${room}"][data-action="increase"]`);
      decBtn.disabled = val <= roomConfig.min;
      incBtn.disabled = val >= roomConfig.max;

      this.updateLivePrice();
    });

    document.getElementById('btnNext').addEventListener('click', () => this.nextStep());
    document.getElementById('btnBack').addEventListener('click', () => this.prevStep());
    document.getElementById('btnBackSchedule').addEventListener('click', () => this.showView('result'));
    document.getElementById('btnSchedule').addEventListener('click', () => this.goToSchedule());
    document.getElementById('btnConfirm').addEventListener('click', () => this.confirmBooking());

    this.setupPhotoUpload();

    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        const target = el.dataset.nav;
        if (target === 'estimate') {
          this.resetWizard();
          this.showView('estimate');
        } else {
          this.showView(target);
        }
      });
    });

    document.getElementById('navToggle').addEventListener('click', () => {
      document.querySelector('.nav-links').classList.toggle('open');
    });

    window.addEventListener('scroll', () => this.handleScroll());
  },

  setupPhotoUpload() {
    const zone = document.getElementById('uploadZone');
    const input = document.getElementById('photoInput');
    const placeholder = document.getElementById('uploadPlaceholder');

    zone.addEventListener('click', e => {
      if (e.target.closest('.photo-remove')) return;
      input.click();
    });

    placeholder.querySelector('.upload-link').addEventListener('click', e => {
      e.stopPropagation();
      input.click();
    });

    input.addEventListener('change', () => this.handlePhotos(input.files));

    zone.addEventListener('dragover', e => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });

    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));

    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      this.handlePhotos(e.dataTransfer.files);
    });
  },

  handlePhotos(fileList) {
    const preview = document.getElementById('photoPreview');
    const placeholder = document.getElementById('uploadPlaceholder');

    Array.from(fileList).forEach(file => {
      if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) return;
      if (this.photos.length >= 6) return;

      const reader = new FileReader();
      reader.onload = e => {
        const idx = this.photos.length;
        this.photos.push({ name: file.name, data: e.target.result });

        const item = document.createElement('div');
        item.className = 'photo-preview-item';
        item.innerHTML = `
          <img src="${e.target.result}" alt="Upload preview">
          <button class="photo-remove" data-idx="${idx}">&times;</button>
        `;
        preview.appendChild(item);

        placeholder.style.display = this.photos.length > 0 ? 'none' : 'block';
      };
      reader.readAsDataURL(file);
    });

    preview.addEventListener('click', e => {
      const btn = e.target.closest('.photo-remove');
      if (!btn) return;
      const idx = parseInt(btn.dataset.idx);
      this.photos.splice(idx, 1);
      this.refreshPhotoPreview();
    });
  },

  refreshPhotoPreview() {
    const preview = document.getElementById('photoPreview');
    const placeholder = document.getElementById('uploadPlaceholder');
    preview.innerHTML = '';

    this.photos.forEach((photo, idx) => {
      const item = document.createElement('div');
      item.className = 'photo-preview-item';
      item.innerHTML = `
        <img src="${photo.data}" alt="Upload preview">
        <button class="photo-remove" data-idx="${idx}">&times;</button>
      `;
      preview.appendChild(item);
    });

    placeholder.style.display = this.photos.length > 0 ? 'none' : 'block';
  },

  validateStep(step) {
    if (step === 1) {
      const totalRooms = Object.values(this.formData.rooms).reduce((a, b) => a + b, 0);
      if (totalRooms === 0) {
        this.showToast('Please select at least one room.');
        return false;
      }
    }

    if (step === 7) {
      const form = document.getElementById('customerForm');
      if (!form.checkValidity()) {
        form.reportValidity();
        return false;
      }

      this.formData.customer = {
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        address: document.getElementById('address').value.trim(),
        borough: document.getElementById('borough').value,
        zip: document.getElementById('zip').value.trim(),
        notes: document.getElementById('notes').value.trim(),
      };
    }

    return true;
  },

  nextStep() {
    if (!this.validateStep(this.currentStep)) return;

    if (this.currentStep === this.totalSteps) {
      this.showEstimate();
      return;
    }

    this.goToStep(this.currentStep + 1);
  },

  prevStep() {
    if (this.currentStep === 1) {
      this.showView('home');
    } else {
      this.goToStep(this.currentStep - 1);
    }
  },

  goToStep(step) {
    document.querySelector(`.wizard-step[data-step="${this.currentStep}"]`).classList.remove('step-active');
    this.currentStep = step;
    document.querySelector(`.wizard-step[data-step="${step}"]`).classList.add('step-active');

    const pct = (step / this.totalSteps) * 100;
    document.getElementById('progressFill').style.width = `${pct}%`;
    document.getElementById('progressText').textContent = `Step ${step} of ${this.totalSteps}`;

    const btnNext = document.getElementById('btnNext');
    if (step === this.totalSteps) {
      btnNext.innerHTML = `See My Estimate <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`;
    } else {
      btnNext.innerHTML = `Continue <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  showEstimate() {
    const estimate = calculateEstimate(this.formData);
    this.lastEstimate = estimate;

    document.getElementById('resultPrice').textContent = `$${estimate.total}`;
    document.getElementById('resultFrequency').textContent = estimate.frequency;
    document.getElementById('resultHours').textContent = estimate.estimatedHours;

    const details = document.getElementById('resultDetails');
    const typeLabel = PRICING.cleaningTypes[this.formData.cleaningType].label;
    const conditionLabel = PRICING.homeConditions[this.formData.homeCondition].label;

    let roomSummary = ROOM_OPTIONS
      .filter(r => this.formData.rooms[r.id] > 0)
      .map(r => `${this.formData.rooms[r.id]} ${r.label}`)
      .join(', ');

    let html = `
      <div class="detail-row"><span class="detail-label">Service</span><span class="detail-value">${typeLabel}</span></div>
      <div class="detail-row"><span class="detail-label">Rooms</span><span class="detail-value">${roomSummary}</span></div>
      <div class="detail-row"><span class="detail-label">Condition</span><span class="detail-value">${conditionLabel}</span></div>
    `;

    if (this.formData.addOns.length > 0) {
      const addonLabels = this.formData.addOns.map(a => PRICING.addOns[a].label).join(', ');
      html += `<div class="detail-row"><span class="detail-label">Add-ons</span><span class="detail-value">${addonLabels}</span></div>`;
      html += `<div class="detail-row"><span class="detail-label">Add-ons total</span><span class="detail-value">$${estimate.addOnTotal}</span></div>`;
    }

    if (estimate.discount > 0) {
      html += `<div class="detail-row discount"><span class="detail-label">${estimate.frequency} discount</span><span class="detail-value">−$${estimate.discountAmount}</span></div>`;
    }

    html += `<div class="detail-row total"><span class="detail-label">Total</span><span class="detail-value">$${estimate.total}</span></div>`;
    details.innerHTML = html;

    this.showView('result');
  },

  goToSchedule() {
    this.selectedDate = null;
    this.selectedTime = null;
    this.renderDateGrid();
    document.querySelectorAll('.time-slot').forEach(c => c.classList.remove('selected'));
    this.updateConfirmButton();

    const estimate = this.lastEstimate || calculateEstimate(this.formData);
    const typeLabel = PRICING.cleaningTypes[this.formData.cleaningType].label;

    document.getElementById('scheduleSummary').innerHTML = `
      <div>
        <div class="schedule-summary-info">${typeLabel} · ~${estimate.estimatedHours} hrs</div>
        <div class="schedule-summary-info">${this.formData.customer.firstName} ${this.formData.customer.lastName} · ${this.formData.customer.borough}</div>
      </div>
      <div class="schedule-summary-price">$${estimate.total}</div>
    `;

    this.showView('schedule');
  },

  confirmBooking() {
    const estimate = this.lastEstimate || calculateEstimate(this.formData);
    const timeSlot = TIME_SLOTS.find(t => t.id === this.selectedTime);
    const dateObj = new Date(this.selectedDate + 'T12:00:00');

    const booking = {
      estimate,
      formData: { ...this.formData, photos: this.photos.map(p => p.name) },
      schedule: {
        date: this.selectedDate,
        dateLabel: dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
        timeSlot: timeSlot.label,
        timeSlotId: this.selectedTime,
      },
    };

    const saved = DemoDB.save(booking);
    this.showConfirmation(saved);
  },

  showConfirmation(booking) {
    const { estimate, formData, schedule } = booking;
    const typeLabel = PRICING.cleaningTypes[formData.cleaningType].label;

    document.getElementById('confirmationDetails').innerHTML = `
      <div class="confirmation-row"><span class="label">Confirmation #</span><span class="value">${booking.id}</span></div>
      <div class="confirmation-row"><span class="label">Service</span><span class="value">${typeLabel}</span></div>
      <div class="confirmation-row"><span class="label">Date</span><span class="value">${schedule.dateLabel}</span></div>
      <div class="confirmation-row"><span class="label">Time</span><span class="value">${schedule.timeSlot}</span></div>
      <div class="confirmation-row"><span class="label">Address</span><span class="value">${formData.customer.address}, ${formData.customer.borough} ${formData.customer.zip}</span></div>
      <div class="confirmation-row"><span class="label">Total</span><span class="value">$${estimate.total}</span></div>
      <div class="confirmation-row"><span class="label">Email</span><span class="value">${formData.customer.email}</span></div>
    `;

    this.showView('confirmation');
  },

  showView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('view-active'));
    document.getElementById(`view-${viewId}`).classList.add('view-active');
    window.scrollTo({ top: 0, behavior: 'instant' });

    const header = document.getElementById('header');
    header.style.display = viewId === 'home' ? '' : '';
    document.querySelector('.nav-links')?.classList.remove('open');
  },

  resetWizard() {
    this.currentStep = 1;
    this.photos = [];
    this.selectedDate = null;
    this.selectedTime = null;

    this.formData = {
      rooms: {},
      cleaningType: 'standard',
      homeCondition: 'good',
      addOns: [],
      frequency: 'once',
      customer: {},
    };

    document.getElementById('roomGrid').innerHTML = '';
    this.initRooms();
    this.initOptions();
    document.getElementById('photoPreview').innerHTML = '';
    document.getElementById('uploadPlaceholder').style.display = 'block';
    document.getElementById('customerForm').reset();

    document.querySelectorAll('.wizard-step').forEach(s => s.classList.remove('step-active'));
    document.querySelector('.wizard-step[data-step="1"]').classList.add('step-active');
    document.getElementById('progressFill').style.width = '14%';
    document.getElementById('progressText').textContent = 'Step 1 of 7';

    const btnNext = document.getElementById('btnNext');
    btnNext.innerHTML = `Continue <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`;

    this.updateLivePrice();
  },

  handleScroll() {
    const header = document.getElementById('header');
    header.classList.toggle('scrolled', window.scrollY > 20);
  },

  showToast(message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.style.cssText = `
        position: fixed; bottom: 100px; left: 50%; transform: translateX(-50%);
        background: #0f172a; color: white; padding: 12px 24px; border-radius: 9999px;
        font-size: 14px; font-weight: 500; z-index: 200; opacity: 0;
        transition: opacity 0.3s ease; pointer-events: none;
      `;
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.opacity = '1';
    setTimeout(() => { toast.style.opacity = '0'; }, 3000);
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
