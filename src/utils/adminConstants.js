export const CLOTHING_CATEGORIES = [
  'Kaos',
  'Kemeja',
  'Jaket',
  'Hoodie',
  'Sweater',
  'Celana',
  'Outerwear',
  'Dress & Rok',
  'Aksesoris',
  'Apparel',
  'Koleksi',
];

export const SHOWCASE_TAGS = [
  { value: '', label: 'Standar (Normal)' },
  { value: 'Terpopuler', label: 'Terpopuler' },
  { value: 'Termurah', label: 'Termurah' },
  { value: 'Terlaris', label: 'Terlaris' },
  { value: 'Trending', label: 'Trending' },
  { value: 'Termahal', label: 'Termahal' },
];

export const PRESET_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'All Size'];

export const PRESET_COLORS = [
  { name: 'Hitam', hex: '#171717' },
  { name: 'Putih', hex: '#FFFFFF' },
  { name: 'Merah', hex: '#DC2626' },
  { name: 'Biru Navy', hex: '#1E3A8A' },
  { name: 'Biru Slate', hex: '#4A6B82' },
  { name: 'Abu-Abu', hex: '#9CA3AF' },
  { name: 'Hijau', hex: '#15803D' },
  { name: 'Kuning', hex: '#EAB308' },
];

export const DEFAULT_PLINTH_CONFIG = {
  scale: 1,
  x: 0,
  y: 0,
  slot: null,
};

export const isPlinthDisplayTarget = (zone, baseCategory) => {
  if (zone === 'plinth') return true;
  if (zone === 'rack') return false;
  const cat = String(baseCategory || '').toLowerCase();
  return cat.includes('aksesoris') || cat.includes('koleksi');
};

export const parseCategoryAndTag = (rawCategory = '') => {
  const parts = String(rawCategory)
    .split('•')
    .map((s) => s.trim())
    .filter(Boolean);

  const rawBase = parts[0] || 'Kaos';
  const matchedBase =
    CLOTHING_CATEGORIES.find((c) => c.toLowerCase() === rawBase.toLowerCase()) || rawBase;

  const rawTag = parts[1] || '';
  const matchedTag =
    SHOWCASE_TAGS.find((t) => t.value.toLowerCase() === rawTag.toLowerCase())?.value || rawTag;

  return { base: matchedBase, tag: matchedTag };
};

export const formatCategoryWithTag = (base, tag) => {
  const cleanBase = (base || 'Kaos').trim();
  const cleanTag = (tag || '').trim();
  return cleanTag ? `${cleanBase} • ${cleanTag}` : cleanBase;
};

export const computeSyncedTotalStock = (sizes = [], colors = [], fallbackStock = '0') => {
  const validSizes = Array.isArray(sizes) ? sizes : [];
  const validColors = Array.isArray(colors) ? colors : [];
  const sizeSum = validSizes.reduce((sum, item) => sum + Number(item.stock || 0), 0);
  const colorSum = validColors.reduce((sum, item) => sum + Number(item.stock || 0), 0);

  if (validSizes.length > 0 && validColors.length > 0) {
    return String(Math.max(sizeSum, colorSum));
  }
  if (validSizes.length > 0) {
    return String(sizeSum);
  }
  if (validColors.length > 0) {
    return String(colorSum);
  }
  return fallbackStock;
};

export const SAMPLE_15_PRODUCTS = [
  { name: 'Kaos Oversize Iron Man Mark LXXXV', description: 'Kaos katun combed 24s sablon plastisol HD edisi Armor Iron Man.', category: 'Kaos • Terpopuler', price: 185000, stock: 20, image_url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Hoodie Captain America Shield Edition', description: 'Hoodie fleece tebal warna navy dengan bordir perisai Captain America.', category: 'Hoodie • Terpopuler', price: 340000, stock: 15, image_url: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Action Figure Spider-Man Miles Morales', description: 'Figure artikulasi penuh skala 1:12 lengkap dengan aksesori jaring.', category: 'Koleksi', price: 450000, stock: 10, image_url: 'https://images.unsplash.com/photo-1635805737707-575885ab0820?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Topi Snapback Marvel Studios Logo', description: 'Topi kanvas premium dengan bordir timbul 3D logo Marvel.', category: 'Aksesoris • Termurah', price: 125000, stock: 30, image_url: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Tumbler Vacuum Stark Industries', description: 'Botol minum stainless steel 500ml tahan panas dan dingin 12 jam.', category: 'Aksesoris', price: 150000, stock: 25, image_url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Tas Ransel Laptop Avengers Tactical', description: 'Tas punggung anti air kompartemen laptop 15.6 inci dan port USB.', category: 'Aksesoris', price: 320000, stock: 14, image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Jam Tangan Chronograph Black Panther', description: 'Jam tangan analog strap stainless hitam matte tahan air 5 ATM.', category: 'Aksesoris', price: 490000, stock: 9, image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Headphone Wireless Stark Audio Pro', description: 'Headphone Bluetooth noise cancelling dengan bass mendalam.', category: 'Koleksi', price: 620000, stock: 12, image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Keyboard Mekanikal RGB Arc Reactor', description: 'Keyboard mekanikal 75% dengan pencahayaan biru khas Arc Reactor.', category: 'Koleksi', price: 550000, stock: 8, image_url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Kacamata EDITH Tony Stark Polarized', description: 'Kacamata bingkai metal ringan dengan lensa biru anti-UV400.', category: 'Aksesoris', price: 195000, stock: 22, image_url: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Gantungan Kunci Mjolnir Thor Metal', description: 'Gantungan kunci logam padat detail ukiran palu Thor.', category: 'Aksesoris • Termurah', price: 65000, stock: 40, image_url: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Mug Keramik Groot Guardians', description: 'Cangkir keramik kapasitas 350ml aman untuk microwave.', category: 'Koleksi • Termurah', price: 95000, stock: 28, image_url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Mouse Wireless Gaming Symbiote', description: 'Mouse ergonomis sensor optik presisi tinggi hingga 3200 DPI.', category: 'Koleksi', price: 175000, stock: 19, image_url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Jaket Bomber SHIELD Agent', description: 'Jaket bomber bahan parasut premium dengan emblem bordir SHIELD.', category: 'Jaket • Terpopuler', price: 375000, stock: 11, image_url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { name: 'Poster Kanvas Avengers Endgame 40x60', description: 'Cetak kanvas resolusi tinggi lengkap dengan bingkai kayu minimalis.', category: 'Koleksi', price: 140000, stock: 17, image_url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=600', video_url: 'https://www.w3schools.com/html/mov_bbb.mp4' },
];