'use client';
import { usePathname } from 'next/navigation';

export default function ShowroomSideWallFrame({ children }) {
  const pathname = usePathname();

  if (pathname?.startsWith('/admin')) {
    return <div className="flex-1">{children}</div>;
  }

  return (
    <div className="relative flex-1 flex flex-col bg-[#FFFFFF] overflow-x-clip">
      {/* === ARSITEKTUR RUANG VITRIN DISPLAY 3D MENERUS (ATAS HINGGA PENUTUP BAWAH) === */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      >
        {/* 1. Dasar Cahaya Putih Terang Vitrin */}
        <div className="absolute inset-0 bg-[#FFFFFF]" />

        {/* 2. Shading Plester Abu-Abu Lembut Zona Atas (Area Rak Gantung Pakaian) */}
        <div
          className="absolute inset-x-[10%] top-16 h-[78svh] min-h-[520px] max-h-[760px]"
          style={{
            background:
              'radial-gradient(ellipse 68% 64% at 50% 48%, rgba(176, 173, 166, 0.72) 0%, rgba(198, 195, 189, 0.45) 54%, rgba(255, 255, 255, 0) 88%)',
          }}
        />

        {/* 3. Shading Plester Abu-Abu Lembut Lanjutan Zona Bawah (Selaras dengan Pencahayaan Atas) */}
        <div
          className="absolute inset-x-[9%] top-[82svh] bottom-24"
          style={{
            background:
              'radial-gradient(ellipse 74% 72% at 50% 48%, rgba(176, 173, 166, 0.62) 0%, rgba(198, 195, 189, 0.38) 56%, rgba(255, 255, 255, 0) 90%)',
          }}
        />

        {/* 4. PLAFON ATAS & 4 CERUK SKYLIGHT (TERKUNCI DI PUNCAK RUANGAN) */}
        <svg
          viewBox="0 0 1440 62"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-0 w-full h-12 sm:h-14 block z-20"
        >
          <defs>
            <linearGradient id="vitrineCeilingFrame" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#D8D5CE" />
              <stop offset="100%" stopColor="#F7F6F3" />
            </linearGradient>
            <linearGradient id="vitrineCofferWell" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#94918A" />
              <stop offset="55%" stopColor="#B9B6AF" />
              <stop offset="100%" stopColor="#EAE8E3" />
            </linearGradient>
          </defs>

          <polygon points="0,0 1440,0 1332,62 108,62" fill="url(#vitrineCeilingFrame)" />
          {/* Bay 1 */}
          <polygon points="22,0 350,0 406,55 116,55" fill="url(#vitrineCofferWell)" />
          <polygon points="22,0 350,0 344,10 34,10" fill="#827F78" opacity="0.45" />
          {/* Bay 2 */}
          <polygon points="370,0 710,0 712,55 422,55" fill="url(#vitrineCofferWell)" />
          <polygon points="370,0 710,0 708,10 378,10" fill="#827F78" opacity="0.45" />
          {/* Bay 3 */}
          <polygon points="730,0 1070,0 1018,55 728,55" fill="url(#vitrineCofferWell)" />
          <polygon points="730,0 1070,0 1062,10 732,10" fill="#827F78" opacity="0.45" />
          {/* Bay 4 */}
          <polygon points="1090,0 1418,0 1324,55 1034,55" fill="url(#vitrineCofferWell)" />
          <polygon points="1090,0 1418,0 1406,10 1096,10" fill="#827F78" opacity="0.45" />

          {/* Garis Sudut Diagonal Atas & Lis Putih Plafon */}
          <line x1="0" y1="0" x2="108" y2="62" stroke="#A6A39C" strokeWidth="1.4" />
          <line x1="1440" y1="0" x2="1332" y2="62" stroke="#A6A39C" strokeWidth="1.4" />
          <line x1="108" y1="62" x2="1332" y2="62" stroke="#FFFFFF" strokeWidth="3" />
        </svg>

        {/* 5. DINDING SAMPING KIRI & KANAN MENERUS DARI ATAS KE PODIUM BAWAH (7.5% PRESISI) */}
        <div className="absolute inset-x-0 top-12 sm:top-14 bottom-20 sm:bottom-24 z-10">
          {/* Dinding Kiri */}
          <div
            className="absolute inset-y-0 left-0 w-[7.5%]"
            style={{
              background:
                'linear-gradient(90deg, #B8B5AE 0%, #CECBC4 55%, #E7E5E0 88%, #F6F5F2 100%)',
            }}
          />
          {/* Lipatan Vertikal Kiri + Pendar Cahaya LED Putih */}
          <div
            className="absolute inset-y-0 left-[7.5%] w-[1.5px]"
            style={{
              background: 'rgba(185, 182, 175, 0.65)',
              boxShadow: '4px 0 18px 4px rgba(255, 255, 255, 0.98)',
            }}
          />

          {/* Dinding Kanan */}
          <div
            className="absolute inset-y-0 right-0 w-[7.5%]"
            style={{
              background:
                'linear-gradient(270deg, #B8B5AE 0%, #CECBC4 55%, #E7E5E0 88%, #F6F5F2 100%)',
            }}
          />
          {/* Lipatan Vertikal Kanan + Pendar Cahaya LED Putih */}
          <div
            className="absolute inset-y-0 right-[7.5%] w-[1.5px]"
            style={{
              background: 'rgba(185, 182, 175, 0.65)',
              boxShadow: '-4px 0 18px 4px rgba(255, 255, 255, 0.98)',
            }}
          />
        </div>

        {/* 6. LANTAI PODIUM & SHADOW PENUTUP VITRIN DI BAGIAN PALING BAWAH HALAMAN */}
        <div className="absolute inset-x-0 bottom-0 h-20 sm:h-24 z-20">
          {/* Bayangan Ambient Lembut Dinding Bertemu Lantai Podium */}
          <div
            className="absolute inset-x-[7.5%] -top-14 h-14"
            style={{
              background:
                'linear-gradient(0deg, rgba(168, 165, 158, 0.28) 0%, rgba(255, 255, 255, 0.85) 45%, rgba(255, 255, 255, 0) 100%)',
            }}
          />

          <svg
            viewBox="0 0 1440 90"
            preserveAspectRatio="none"
            className="w-full h-full block"
          >
            <defs>
              <linearGradient id="vitrineFloorTop" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#F5F4F0" />
                <stop offset="48%" stopColor="#E8E6E0" />
                <stop offset="100%" stopColor="#D4D1CA" />
              </linearGradient>
              <linearGradient id="vitrineFloorFront" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#C8C5BE" />
                <stop offset="60%" stopColor="#AEABA4" />
                <stop offset="100%" stopColor="#928F88" />
              </linearGradient>
            </defs>

            {/* Sudut Bawah Dinding Kiri & Kanan yang Bertemu Podium */}
            <polygon points="0,0 108,0 0,90" fill="#BEBBB4" />
            <polygon points="1440,0 1332,0 1440,90" fill="#BEBBB4" />

            {/* Permukaan Atas Lantai Podium Perspektif */}
            <polygon
              points="108,0 1332,0 1396,54 44,54"
              fill="url(#vitrineFloorTop)"
            />

            {/* Bibir Depan & Shadow Penutup Paling Bawah */}
            <polygon
              points="44,54 1396,54 1440,90 0,90"
              fill="url(#vitrineFloorFront)"
            />

            {/* Garis Sudut Perspektif 45° Kiri & Kanan Bawah */}
            <line x1="0" y1="90" x2="108" y2="0" stroke="#9E9B94" strokeWidth="1.5" />
            <line x1="1440" y1="90" x2="1332" y2="0" stroke="#9E9B94" strokeWidth="1.5" />

            {/* Garis Nat Ubin Podium */}
            <line x1="353" y1="0" x2="314" y2="54" stroke="#C9C6BF" strokeWidth="1.2" />
            <line x1="598" y1="0" x2="585" y2="54" stroke="#C9C6BF" strokeWidth="1.2" />
            <line x1="842" y1="0" x2="855" y2="54" stroke="#C9C6BF" strokeWidth="1.2" />
            <line x1="1087" y1="0" x2="1126" y2="54" stroke="#C9C6BF" strokeWidth="1.2" />

            {/* Highlight Bibir Podium & Bayangan Penutup Bawah */}
            <line x1="108" y1="0" x2="1332" y2="0" stroke="#FFFFFF" strokeWidth="2.5" />
            <line x1="44" y1="54" x2="1396" y2="54" stroke="#FFFFFF" strokeWidth="2" />
            <line x1="0" y1="89" x2="1440" y2="89" stroke="#7A7770" strokeWidth="2" opacity="0.6" />
          </svg>
        </div>

        {/* 7. Tekstur Plester Mikro Semen Halus di Seluruh Ruangan */}
        <svg className="absolute inset-0 w-full h-full opacity-[0.14] mix-blend-multiply z-10">
          <filter id="plaster-grain-global">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#plaster-grain-global)" />
        </svg>
      </div>

      {/* === KONTEN HALAMAN === */}
      <div className="relative z-10 flex-1 flex flex-col">{children}</div>
    </div>
  );
}