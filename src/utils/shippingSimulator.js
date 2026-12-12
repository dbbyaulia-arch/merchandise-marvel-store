export function generateTrackingNumber(courier = 'JNE Reguler') {
  const c = String(courier || '').toLowerCase();
  let prefix = 'JNE';
  if (c.includes('j&t') || c.includes('jnt')) prefix = 'JT';
  else if (c.includes('sicepat')) prefix = 'SC';

  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(now.getDate()).padStart(2, '0')}`;
  const randomPart = Math.floor(1000 + Math.random() * 9000);

  return `${prefix}-${datePart}-${randomPart}`;
}

export function getCourierCheckpoints(courier = 'JNE Reguler', shippingAddress = '') {
  const shortDestination =
    String(shippingAddress || '')
      .split(',')
      .slice(-2)
      .join(',')
      .trim() || 'Alamat Tujuan';

  return [
    {
      step: 1,
      status: 'Diproses',
      description: `Manifested — Paket telah diterima dan dipindai di gerai ${courier}`,
      location: 'Gudang Pusat Surabaya',
      minElapsedMinutes: 0,
    },
    {
      step: 2,
      status: 'Dikirim',
      description: `In Transit — Paket berangkat dari pusat sortir menuju kota tujuan`,
      location: 'Hub Sortir Utama',
      minElapsedMinutes: 15,
    },
    {
      step: 3,
      status: 'Dikirim',
      description: `With Delivery Courier — Kurir ${courier} sedang mengantar paket ke alamat penerima`,
      location: shortDestination,
      minElapsedMinutes: 45,
    },
    {
      step: 4,
      status: 'Terkirim',
      description: `Delivered — Paket telah tiba dan diterima oleh penerima`,
      location: shortDestination,
      minElapsedMinutes: 120,
    },
  ];
}

const PAUSED_STATUSES = [
  'Dibatalkan',
  'Retur Disetujui',
  'Terkirim',
  'Kendala Pengiriman',
];

export function computeNextAutoCheckpoint(order, forceAdvanceStep = true) {
  if (!order) return null;
  if (order.approval_status === 'pending_approval' || order.approval_status === 'rejected') {
    return null;
  }
  if (PAUSED_STATUSES.includes(order.order_status)) {
    return null;
  }

  const existingHistory = Array.isArray(order.tracking_history)
    ? order.tracking_history
    : [];

  const checkpoints = getCourierCheckpoints(
    order.shipping_courier,
    order.shipping_address
  );

  // Hitung jumlah tahap otomatis yang sudah tercatat
  const completedAutoSteps = existingHistory.filter(
    (item) => item.source === 'system_auto' && typeof item.step === 'number'
  ).length;

  if (completedAutoSteps >= checkpoints.length) {
    return null;
  }

  const nextCheckpoint = checkpoints[completedAutoSteps];
  const baseTime = new Date(order.shipped_at || order.created_at || Date.now()).getTime();
  const elapsedMinutes = (Date.now() - baseTime) / (1000 * 60);

  if (!forceAdvanceStep && elapsedMinutes < nextCheckpoint.minElapsedMinutes) {
    return null;
  }

  const newEntry = {
    step: nextCheckpoint.step,
    status: nextCheckpoint.status,
    description: nextCheckpoint.description,
    location: nextCheckpoint.location,
    timestamp: new Date().toISOString(),
    source: 'system_auto',
  };

  return {
    nextOrderStatus: nextCheckpoint.status,
    newEntry,
    updatedHistory: [...existingHistory, newEntry],
  };
}