import React, { useState, useMemo } from 'react';
import {
  Search,
  SlidersHorizontal,
  Calendar,
  X,
  RotateCcw,
  Clock,
  CheckCircle2,
  Building2,
  UserCheck,
  ChevronDown,
  Filter,
} from 'lucide-react';

// ==================== TYPES ====================
type KehadiranFilter = 'all' | 'Hadir' | 'Sakit' | 'Izin' | 'Cuti' | 'Alpa';
type KetepatanFilter = 'all' | 'Tepat waktu' | 'Terlambat' | 'Pulang Awal';
type DivisiFilter =
  | 'all'
  | 'Product Engineering'
  | 'Design & Creative'
  | 'Operations'
  | 'Finance & Tax'
  | 'Customer Success';

const TOTAL_ROWS = 925;

// ==================== MAIN COMPONENT ====================
export default function App() {
  // State Filter Utama (Selalu Terlihat)
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyLate, setOnlyLate] = useState<boolean>(false);

  // State Panel Filter Lanjutan (Tersembunyi secara default agar rapi)
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  // State Filter Lanjutan
  const [tanggal, setTanggal] = useState<string>('');
  const [kehadiran, setKehadiran] = useState<KehadiranFilter>('all');
  const [ketepatan, setKetepatan] = useState<KetepatanFilter>('all');
  const [divisi, setDivisi] = useState<DivisiFilter>('all');

  // Hitung jumlah filter lanjutan yang sedang aktif (untuk badge counter)
  const activeAdvancedCount = useMemo(() => {
    let count = 0;
    if (tanggal !== '') count++;
    if (kehadiran !== 'all') count++;
    if (ketepatan !== 'all') count++;
    if (divisi !== 'all') count++;
    return count;
  }, [tanggal, kehadiran, ketepatan, divisi]);

  const hasAnyFilter =
    searchQuery.trim() !== '' || onlyLate || activeAdvancedCount > 0;

  // Simulasi jumlah baris tersaring agar angka "X dari 925 baris" hidup & realistis
  const filteredCount = useMemo(() => {
    if (!hasAnyFilter) return TOTAL_ROWS;
    let count = TOTAL_ROWS;
    if (searchQuery.trim() !== '') count = Math.max(1, Math.round(count * 0.14));
    if (tanggal !== '') count = Math.max(1, Math.round(count * 0.08));
    if (kehadiran !== 'all') {
      count = Math.max(1, Math.round(count * (kehadiran === 'Hadir' ? 0.86 : 0.06)));
    }
    if (ketepatan !== 'all') {
      count = Math.max(1, Math.round(count * (ketepatan === 'Tepat waktu' ? 0.78 : 0.18)));
    }
    if (divisi !== 'all') count = Math.max(1, Math.round(count * 0.24));
    if (onlyLate) count = Math.max(1, Math.round(count * 0.12));
    return Math.min(count, TOTAL_ROWS);
  }, [hasAnyFilter, searchQuery, tanggal, kehadiran, ketepatan, divisi, onlyLate]);

  // Helper format tanggal YYYY-MM-DD ke DD Des 2026
  const formatTanggalLabel = (iso: string) => {
    if (!iso) return 'Semua tanggal';
    const [y, m, d] = iso.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${d} ${months[Number(m) - 1] || m} ${y}`;
  };

  // Reset seluruh filter
  const handleResetAll = () => {
    setSearchQuery('');
    setTanggal('');
    setKehadiran('all');
    setKetepatan('all');
    setDivisi('all');
    setOnlyLate(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#18181B] font-sans antialiased p-4 sm:p-8 flex items-center justify-center selection:bg-orange-500 selection:text-white">
      <div className="w-full max-w-[960px] bg-white rounded-[28px] sm:rounded-[32px] p-5 sm:p-7 shadow-[0_24px_48px_-12px_rgba(24,24,27,0.08),0_0_0_1px_rgba(24,24,27,0.04)] border border-gray-200/70 space-y-5">
        {/* ==================== 1. HEADER CARD ==================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FF784E] to-[#F15A29] text-white flex items-center justify-center shadow-[0_8px_18px_-4px_rgba(241,90,41,0.35)] shrink-0">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-gray-900 tracking-tight leading-tight">
                Filter Presensi
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                Saring presensi bulan <span className="font-semibold text-gray-600">Desember 2026</span>.
              </p>
            </div>
          </div>

          {/* Counter Baris Pill */}
          <div className="inline-flex items-center gap-2 bg-[#F4F5F7] px-3.5 py-2 rounded-full self-start sm:self-center shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                hasAnyFilter ? 'bg-[#F15A29]' : 'bg-emerald-500'
              }`}
            />
            <span className="text-xs text-gray-500 tabular-nums">
              <strong className="text-gray-900 font-bold">{filteredCount}</strong> dari{' '}
              <strong className="text-gray-700 font-semibold">{TOTAL_ROWS}</strong> baris
            </span>
          </div>
        </div>

        {/* ==================== 2. MAIN SEARCH & QUICK ACTION BAR ==================== */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          {/* Primary Search Input (Nama / NIP / Tanggal) */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pegawai / NIP / tanggal…"
              className="w-full bg-[#F9FAFB] focus:bg-white border border-gray-200/80 focus:border-[#18181B] rounded-full pl-10 pr-9 py-2.5 text-xs sm:text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="w-6 h-6 rounded-full bg-gray-200/70 hover:bg-gray-300/80 text-gray-500 hover:text-gray-900 flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right Controls: Quick Toggle "Hanya yang telat" + Button "Filter Lanjutan" */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Toggle Pill: Hanya yang telat */}
            <button
              type="button"
              onClick={() => setOnlyLate((prev) => !prev)}
              className={`flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                onlyLate
                  ? 'bg-orange-50 text-[#F15A29] border-[#F15A29]/40 shadow-2xs'
                  : 'bg-[#F9FAFB] hover:bg-gray-100 text-gray-600 border-gray-200/80'
              }`}
            >
              <Clock className={`w-3.5 h-3.5 ${onlyLate ? 'text-[#F15A29]' : 'text-gray-400'}`} />
              <span>Hanya yang telat</span>
              <span
                className={`w-2 h-2 rounded-full transition-colors ${
                  onlyLate ? 'bg-[#F15A29]' : 'bg-gray-300'
                }`}
              />
            </button>

            {/* Button Collapsible: Filter Lanjutan */}
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              aria-expanded={showAdvanced}
              className={`flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                showAdvanced || activeAdvancedCount > 0
                  ? 'bg-[#18181B] text-white border-[#18181B]'
                  : 'bg-white hover:bg-[#F9FAFB] text-gray-800 border-gray-200/80'
              }`}
            >
              <SlidersHorizontal
                className={`w-3.5 h-3.5 ${
                  showAdvanced || activeAdvancedCount > 0 ? 'text-[#FF784E]' : 'text-gray-500'
                }`}
              />
              <span>Filter Lanjutan</span>
              {activeAdvancedCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#F15A29] text-white text-[10px] font-bold flex items-center justify-center">
                  {activeAdvancedCount}
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showAdvanced ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* ==================== 3. COLLAPSIBLE ADVANCED FILTER PANEL ==================== */}
        {showAdvanced && (
          <div className="bg-[#F9FAFB] rounded-3xl p-4 sm:p-5 border border-gray-200/70 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Opsi Filter Lanjutan
              </span>
              {activeAdvancedCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setTanggal('');
                    setKehadiran('all');
                    setKetepatan('all');
                    setDivisi('all');
                  }}
                  className="text-[11px] font-semibold text-[#F15A29] hover:underline cursor-pointer"
                >
                  Bersihkan filter lanjutan
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* Tanggal Presensi */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-gray-600 inline-flex items-center gap-1.5 px-1">
                  <Calendar className="w-3.5 h-3.5 text-[#F15A29]" />
                  Tanggal Presensi
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={tanggal}
                    min="2026-12-01"
                    max="2026-12-31"
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full bg-white border border-gray-200/80 focus:border-[#18181B] rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none transition-colors cursor-pointer"
                  />
                  {!tanggal && (
                    <span className="text-[10px] text-gray-400 mt-1 block px-1">
                      Default: Semua tanggal
                    </span>
                  )}
                </div>
              </div>

              {/* Kehadiran */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-gray-600 inline-flex items-center gap-1.5 px-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Kehadiran
                </label>
                <select
                  value={kehadiran}
                  onChange={(e) => setKehadiran(e.target.value as KehadiranFilter)}
                  className="w-full bg-white border border-gray-200/80 focus:border-[#18181B] rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="all">Semua kehadiran</option>
                  <option value="Hadir">Hadir</option>
                  <option value="Sakit">Sakit</option>
                  <option value="Izin">Izin</option>
                  <option value="Cuti">Cuti</option>
                  <option value="Alpa">Alpa</option>
                </select>
              </div>

              {/* Ketepatan */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-gray-600 inline-flex items-center gap-1.5 px-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                  Ketepatan
                </label>
                <select
                  value={ketepatan}
                  onChange={(e) => setKetepatan(e.target.value as KetepatanFilter)}
                  className="w-full bg-white border border-gray-200/80 focus:border-[#18181B] rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="all">Semua ketepatan</option>
                  <option value="Tepat waktu">Tepat waktu</option>
                  <option value="Terlambat">Terlambat</option>
                  <option value="Pulang Awal">Pulang Awal</option>
                </select>
              </div>

              {/* Divisi */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-gray-600 inline-flex items-center gap-1.5 px-1">
                  <Building2 className="w-3.5 h-3.5 text-purple-600" />
                  Divisi
                </label>
                <select
                  value={divisi}
                  onChange={(e) => setDivisi(e.target.value as DivisiFilter)}
                  className="w-full bg-white border border-gray-200/80 focus:border-[#18181B] rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="all">Semua divisi</option>
                  <option value="Product Engineering">Product Engineering</option>
                  <option value="Design & Creative">Design & Creative</option>
                  <option value="Operations">Operations</option>
                  <option value="Finance & Tax">Finance & Tax</option>
                  <option value="Customer Success">Customer Success</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 4. FOOTER STATUS & ACTIVE CHIPS ==================== */}
        <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {!hasAnyFilter ? (
              <p className="text-xs text-gray-400">
                Menampilkan seluruh presensi <strong className="text-gray-600">Desember 2026</strong>.
              </p>
            ) : (
              <>
                <span className="text-[11px] font-medium text-gray-400 mr-1">Filter aktif:</span>
                {searchQuery.trim() && (
                  <span className="inline-flex items-center gap-1 bg-[#F4F5F7] text-gray-800 text-[11px] font-semibold pl-2.5 pr-1.5 py-1 rounded-full">
                    Cari: "{searchQuery.trim()}"
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="w-4 h-4 rounded-full hover:bg-gray-300/80 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
                {tanggal && (
                  <span className="inline-flex items-center gap-1 bg-[#F4F5F7] text-gray-800 text-[11px] font-semibold pl-2.5 pr-1.5 py-1 rounded-full">
                    {formatTanggalLabel(tanggal)}
                    <button
                      type="button"
                      onClick={() => setTanggal('')}
                      className="w-4 h-4 rounded-full hover:bg-gray-300/80 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
                {kehadiran !== 'all' && (
                  <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[11px] font-semibold pl-2.5 pr-1.5 py-1 rounded-full">
                    {kehadiran}
                    <button
                      type="button"
                      onClick={() => setKehadiran('all')}
                      className="w-4 h-4 rounded-full hover:bg-emerald-200/70 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
                {ketepatan !== 'all' && (
                  <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[11px] font-semibold pl-2.5 pr-1.5 py-1 rounded-full">
                    {ketepatan}
                    <button
                      type="button"
                      onClick={() => setKetepatan('all')}
                      className="w-4 h-4 rounded-full hover:bg-blue-200/70 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
                {divisi !== 'all' && (
                  <span className="inline-flex items-center gap-1 bg-purple-50 text-purple-700 text-[11px] font-semibold pl-2.5 pr-1.5 py-1 rounded-full">
                    {divisi}
                    <button
                      type="button"
                      onClick={() => setDivisi('all')}
                      className="w-4 h-4 rounded-full hover:bg-purple-200/70 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
                {onlyLate && (
                  <span className="inline-flex items-center gap-1 bg-orange-50 text-[#F15A29] text-[11px] font-semibold pl-2.5 pr-1.5 py-1 rounded-full">
                    Hanya yang telat
                    <button
                      type="button"
                      onClick={() => setOnlyLate(false)}
                      className="w-4 h-4 rounded-full hover:bg-orange-200/70 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
              </>
            )}
          </div>

          {/* Tombol Reset Filter */}
          <button
            type="button"
            disabled={!hasAnyFilter}
            onClick={handleResetAll}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#F15A29] disabled:opacity-40 disabled:pointer-events-none bg-[#F4F5F7] hover:bg-orange-50 px-4 py-2 rounded-full transition-colors cursor-pointer shrink-0 self-start sm:self-center"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset filter</span>
          </button>
        </div>
      </div>
    </div>
  );
}
