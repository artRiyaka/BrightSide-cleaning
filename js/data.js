const PRICING = {
  baseRate: 89,
  roomRates: {
    bedroom: 25,
    bathroom: 30,
    livingRoom: 20,
    kitchen: 35,
    diningRoom: 15,
    office: 15,
    hallway: 10,
  },
  cleaningTypes: {
    standard: { label: 'Standard Clean', multiplier: 1.0, description: 'Regular upkeep — dusting, vacuuming, mopping, and surface wipe-down.' },
    deep: { label: 'Deep Clean', multiplier: 1.6, description: 'Thorough top-to-bottom clean including baseboards, fixtures, and hard-to-reach areas.' },
    move: { label: 'Move-In / Move-Out', multiplier: 2.0, description: 'Empty-home deep clean for moving day — cabinets, closets, and all surfaces.' },
  },
  homeConditions: {
    good: { label: 'Well Maintained', multiplier: 1.0, description: 'Regularly cleaned, minimal buildup.' },
    average: { label: 'Average', multiplier: 1.2, description: 'Some dust and grime, typical wear.' },
    heavy: { label: 'Needs Extra Attention', multiplier: 1.5, description: 'Significant buildup or hasn\'t been cleaned in a while.' },
  },
  addOns: {
    fridge: { label: 'Inside Fridge', price: 35 },
    oven: { label: 'Inside Oven', price: 40 },
    windows: { label: 'Interior Windows', price: 45 },
    laundry: { label: 'Laundry (1 load)', price: 25 },
    cabinets: { label: 'Inside Cabinets', price: 50 },
    blinds: { label: 'Blinds & Shutters', price: 35 },
    patio: { label: 'Patio / Balcony', price: 30 },
  },
  frequencyDiscounts: {
    once: { label: 'One-Time', discount: 0 },
    weekly: { label: 'Weekly', discount: 0.15 },
    biweekly: { label: 'Bi-Weekly', discount: 0.10 },
    monthly: { label: 'Monthly', discount: 0.05 },
  },
};

const TIME_SLOTS = [
  { id: 'morning', label: '8:00 AM – 12:00 PM', start: 8 },
  { id: 'afternoon', label: '12:00 PM – 4:00 PM', start: 12 },
  { id: 'evening', label: '4:00 PM – 7:00 PM', start: 16 },
];

const ROOM_OPTIONS = [
  { id: 'bedroom', label: 'Bedrooms', icon: '🛏️', min: 0, max: 8, default: 2 },
  { id: 'bathroom', label: 'Bathrooms', icon: '🚿', min: 0, max: 6, default: 1 },
  { id: 'livingRoom', label: 'Living Rooms', icon: '🛋️', min: 0, max: 3, default: 1 },
  { id: 'kitchen', label: 'Kitchens', icon: '🍳', min: 0, max: 2, default: 1 },
  { id: 'diningRoom', label: 'Dining Rooms', icon: '🍽️', min: 0, max: 2, default: 0 },
  { id: 'office', label: 'Home Offices', icon: '💼', min: 0, max: 3, default: 0 },
  { id: 'hallway', label: 'Hallways', icon: '🚪', min: 0, max: 5, default: 1 },
];

const DemoDB = {
  _key: 'brightside_bookings',

  getAll() {
    try {
      return JSON.parse(localStorage.getItem(this._key) || '[]');
    } catch {
      return [];
    }
  },

  save(booking) {
    const bookings = this.getAll();
    const entry = {
      id: 'BS-' + Date.now().toString(36).toUpperCase(),
      createdAt: new Date().toISOString(),
      status: 'confirmed',
      ...booking,
    };
    bookings.unshift(entry);
    localStorage.setItem(this._key, JSON.stringify(bookings));
    return entry;
  },

  getById(id) {
    return this.getAll().find(b => b.id === id);
  },
};

function calculateEstimate(formData) {
  const { rooms, cleaningType, homeCondition, addOns, frequency } = formData;

  let roomTotal = 0;
  for (const [room, count] of Object.entries(rooms)) {
    if (count > 0 && PRICING.roomRates[room]) {
      roomTotal += PRICING.roomRates[room] * count;
    }
  }

  const typeMultiplier = PRICING.cleaningTypes[cleaningType]?.multiplier || 1;
  const conditionMultiplier = PRICING.homeConditions[homeCondition]?.multiplier || 1;

  let addOnTotal = 0;
  for (const addon of addOns) {
    if (PRICING.addOns[addon]) {
      addOnTotal += PRICING.addOns[addon].price;
    }
  }

  const subtotal = (PRICING.baseRate + roomTotal) * typeMultiplier * conditionMultiplier + addOnTotal;
  const discount = PRICING.frequencyDiscounts[frequency]?.discount || 0;
  const total = Math.round(subtotal * (1 - discount));

  const estimatedHours = Math.max(2, Math.round(
    (2 + Object.values(rooms).reduce((a, b) => a + b, 0) * 0.5) * typeMultiplier * conditionMultiplier
  ));

  return {
    baseRate: PRICING.baseRate,
    roomTotal,
    typeMultiplier,
    conditionMultiplier,
    addOnTotal,
    subtotal: Math.round(subtotal),
    discount,
    discountAmount: Math.round(subtotal * discount),
    total,
    estimatedHours,
    frequency: PRICING.frequencyDiscounts[frequency]?.label || 'One-Time',
  };
}

function getAvailableDates(daysAhead = 14) {
  const dates = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 1; i <= daysAhead; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    if (d.getDay() !== 0) {
      dates.push({
        value: d.toISOString().split('T')[0],
        label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        dayOfWeek: d.getDay(),
      });
    }
  }
  return dates;
}
