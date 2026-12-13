import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  ChevronDown,
  Check,
  X,
  Plus,
  Layers,
  CreditCard,
  Globe,
  ShieldCheck,
  Briefcase,
  Sparkles,
  CheckCheck,
} from 'lucide-react';

// ==================== TYPES ====================
export interface SmartSelectOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  meta?: string;
  icon?: React.ReactNode;
}

interface SmartSelectProps {
  label: string;
  placeholder?: string;
  options: SmartSelectOption[];
  value: string | string[];
  onChange: (next: any) => void;
  multiple?: boolean;
  creatable?: boolean;
  helperText?: string;
}

// ==================== SAMPLE DATASETS (VERTIX ECOSYSTEM) ====================
const ACCOUNT_OPTIONS: SmartSelectOption[] = [
  {
    value: 'usd-main',
    label: 'USD Treasury Wallet',
    description: 'Rekening utama operasional global',
    group: 'Multi-Currency Wallets',
    meta: '$22,678.00',
    icon: <Globe className="w-3.5 h-3.5" />,
  },
  {
    value: 'eur-eu',
    label: 'EUR Eurozone Account',
    description: 'Pembayaran vendor & klien Eropa',
    group: 'Multi-Currency Wallets',
    meta: '€18,345.00',
    icon: <Layers className="w-3.5 h-3.5" />,
  },
  {
    value: 'idr-local',
    label: 'IDR Corporate Giro',
    description: 'Payroll & pajak domestik Indonesia',
    group: 'Bank Lokal',
    meta: 'Rp 345,0 Jt',
    icon: <CreditCard className="w-3.5 h-3.5" />,
  },
  {
    value: 'sgd-asia',
    label: 'SGD APAC Reserve',
    description: 'Dana cadangan ekspansi Asia Tenggara',
    group: 'Multi-Currency Wallets',
    meta: 'S$12,450.00',
    icon: <ShieldCheck className="w-3.5 h-3.5" />,
  },
  {
    value: 'corporate-card',
    label: 'Vertix Virtual Platinum Card',
    description: 'Langganan SaaS & cloud infrastructure',
    group: 'Kartu Korporat',
    meta: 'Limit $10k',
    icon: <Briefcase className="w-3.5 h-3.5" />,
  },
];

const DIVISION_TAG_OPTIONS: SmartSelectOption[] = [
  { value: 'eng', label: 'Product Engineering', group: 'Teknologi', meta: '24 anggota' },
  { value: 'design', label: 'Design & Creative', group: 'Teknologi', meta: '8 anggota' },
  { value: 'finance', label: 'Finance & Tax', group: 'Operasional', meta: '6 anggota' },
  { value: 'ops', label: 'Logistics & Operations', group: 'Operasional', meta: '15 anggota' },
  { value: 'growth', label: 'Growth & Marketing', group: 'Bisnis', meta: '11 anggota' },
  { value: 'cs', label: 'Customer Success', group: 'Bisnis', meta: '9 anggota' },
];

const SIMPLE_CITY_OPTIONS: SmartSelectOption[] = [
  { value: 'jkt', label: 'Jakarta Selatan' },
  { value: 'bdg', label: 'Bandung' },
  { value: 'sby', label: 'Surabaya' },
  { value: 'ygk', label: 'Yogyakarta' },
  { value: 'smg', label: 'Semarang' },
  { value: 'dps', label: 'Denpasar' },
  { value: 'mdn', label: 'Medan' },
  { value: 'mks', label: 'Makassar' },
];

// ==================== HELPER: HIGHLIGHT MATCHED TEXT ====================
function HighlightMatch({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));

  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark
            key={idx}
            className="bg-orange-100 text-[#F15A29] font-bold rounded-xs px-0.5"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

// ==================== REUSABLE SMART SELECT COMPONENT ====================
function SmartSelect({
  label,
  placeholder = 'Ketik atau pilih...',
  options,
  value,
  onChange,
  multiple = false,
  creatable = false,
  helperText,
}: SmartSelectProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [query, setQuery] = useState<string>('');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [extraOptions, setExtraOptions] = useState<SmartSelectOption[]>([]);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const combinedOptions = useMemo(
    () => [...options, ...extraOptions],
    [options, extraOptions]
  );

  // Penyaringan real-time berdasarkan label, deskripsi, atau grup
  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return combinedOptions;
    return combinedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q)) ||
        (opt.group && opt.group.toLowerCase().includes(q))
    );
  }, [combinedOptions, query]);

  // Kelompokkan hasil filter berdasarkan `group` (jika ada opsi yang memakai `group`)
  const hasAnyGroup = useMemo(
    () => filteredOptions.some((opt) => Boolean(opt.group)),
    [filteredOptions]
  );

  const groupedSections = useMemo(() => {
    if (!hasAnyGroup) {
      return [
        [
          '',
          filteredOptions.map((opt, idx) => ({ option: opt, flatIndex: idx })),
        ] as [string, Array<{ option: SmartSelectOption; flatIndex: number }>],
      ];
    }
    const map = new Map<string, Array<{ option: SmartSelectOption; flatIndex: number }>>();
    filteredOptions.forEach((opt, idx) => {
      const groupName = opt.group || 'Lainnya';
      const current = map.get(groupName) || [];
      current.push({ option: opt, flatIndex: idx });
      map.set(groupName, current);
    });
    return Array.from(map.entries());
  }, [filteredOptions, hasAnyGroup]);

  // Tutup saat klik di luar komponen
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Auto-scroll item aktif saat navigasi keyboard
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector(
      `[data-opt-idx="${activeIndex}"]`
    ) as HTMLElement | null;
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isOpen]);

  const checkSelected = (optVal: string): boolean => {
    if (multiple && Array.isArray(value)) return value.includes(optVal);
    return value === optVal;
  };

  const handleToggleOption = (opt: SmartSelectOption) => {
    if (multiple && Array.isArray(value)) {
      const exists = value.includes(opt.value);
      const next = exists ? value.filter((v) => v !== opt.value) : [...value, opt.value];
      onChange(next);
      setQuery('');
      inputRef.current?.focus();
    } else {
      onChange(opt.value);
      setQuery('');
      setIsOpen(false);
    }
  };

  const handleCreateOption = () => {
    const clean = query.trim();
    if (!clean) return;
    const alreadyExists = combinedOptions.some(
      (o) => o.label.toLowerCase() === clean.toLowerCase()
    );
    if (alreadyExists) return;

    const created: SmartSelectOption = {
      value: `custom-${clean.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      label: clean,
      group: 'Ditambahkan Manual',
      meta: 'Baru',
    };
    setExtraOptions((prev) => [...prev, created]);
    handleToggleOption(created);
  };

  const handleSelectAllFiltered = () => {
    if (!multiple || !Array.isArray(value)) return;
    const filteredValues = filteredOptions.map((o) => o.value);
    const allChosen = filteredValues.every((v) => value.includes(v));
    if (allChosen) {
      onChange(value.filter((v) => !filteredValues.includes(v)));
    } else {
      const merged = Array.from(new Set([...value, ...filteredValues]));
      onChange(merged);
    }
    inputRef.current?.focus();
  };

  // Navigasi Keyboard Lengkap (ArrowUp, ArrowDown, Enter, Backspace, Escape)
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex(0);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredOptions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        setActiveIndex(
          (prev) => (prev - 1 + filteredOptions.length) % filteredOptions.length
        );
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[activeIndex]) {
        handleToggleOption(filteredOptions[activeIndex]);
      } else if (creatable && query.trim()) {
        handleCreateOption();
      }
    } else if (e.key === 'Backspace' && query === '' && multiple && Array.isArray(value)) {
      if (value.length > 0) {
        onChange(value.slice(0, -1));
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setQuery('');
      inputRef.current?.blur();
    }
  };

  const selectedSingle = !multiple
    ? combinedOptions.find((o) => o.value === value)
    : undefined;

  const selectedList =
    multiple && Array.isArray(value)
      ? combinedOptions.filter((o) => value.includes(o.value))
      : [];

  const canCreateNew =
    creatable &&
    query.trim().length > 0 &&
    !combinedOptions.some((o) => o.label.toLowerCase() === query.trim().toLowerCase());

  return (
    <div ref={rootRef} className="relative w-full">
      {/* Label Bar */}
      <div className="flex items-center justify-between mb-1.5 px-1">
        <label className="text-xs font-semibold text-gray-700">{label}</label>
        {multiple && selectedList.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] font-medium text-gray-400 hover:text-[#F15A29] transition-colors cursor-pointer"
          >
            Reset ({selectedList.length})
          </button>
        )}
      </div>

      {/* ==================== INLINE TYPE-TO-SEARCH TRIGGER BOX ==================== */}
      <div
        onClick={() => {
          setIsOpen(true);
          inputRef.current?.focus();
        }}
        className={`w-full min-h-[46px] px-3.5 py-2 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-2 cursor-text ${
          isOpen
            ? 'bg-white border-[#18181B] ring-4 ring-[#18181B]/5'
            : 'bg-[#F9FAFB] hover:bg-white border-gray-200/80 hover:border-gray-300'
        }`}
      >
        <div className="flex-1 min-w-0 flex items-center flex-wrap gap-1.5">
          {/* Ikon Search / Ikon Opsi Terpilih (Hanya tampil jika opsi memang memiliki ikon) */}
          {!multiple && selectedSingle?.icon && !isOpen ? (
            <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#FF784E] to-[#F15A29] text-white flex items-center justify-center shrink-0">
              {selectedSingle.icon}
            </span>
          ) : (
            <Search
              className={`w-4 h-4 shrink-0 transition-colors ${
                isOpen ? 'text-[#F15A29]' : 'text-gray-400'
              }`}
            />
          )}

          {/* Chips untuk Multi-Select */}
          {multiple &&
            selectedList.map((chip) => (
              <span
                key={chip.value}
                className="inline-flex items-center gap-1 bg-[#18181B] text-white text-[11px] font-semibold pl-2.5 pr-1 py-0.5 rounded-full"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleOption(chip);
                  }}
                  className="w-4 h-4 rounded-full hover:bg-[#F15A29] flex items-center justify-center transition-colors cursor-pointer"
                  aria-label={`Hapus ${chip.label}`}
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            ))}

          {/* Input Langsung di Dalam Field */}
          <div className="relative flex-1 min-w-[110px] flex items-center">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => {
                setIsOpen(true);
                setActiveIndex(0);
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={
                !multiple && selectedSingle
                  ? ''
                  : multiple && selectedList.length > 0
                  ? 'Tambah...'
                  : placeholder
              }
              className="w-full bg-transparent text-xs sm:text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none"
            />

            {/* Overlay Nilai Single Select saat input kosong */}
            {!multiple && selectedSingle && query === '' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-between pr-1">
                <span
                  className={`text-xs sm:text-sm font-bold truncate ${
                    isOpen ? 'text-gray-400' : 'text-gray-900'
                  }`}
                >
                  {selectedSingle.label}
                </span>
                {selectedSingle.meta && !isOpen && (
                  <span className="hidden sm:inline-block text-[11px] font-semibold text-gray-500 bg-white border border-gray-200/70 px-2 py-0.5 rounded-full tabular-nums ml-2 shrink-0">
                    {selectedSingle.meta}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {(query || (!multiple && selectedSingle)) && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (query) {
                  setQuery('');
                  inputRef.current?.focus();
                } else {
                  onChange('');
                }
              }}
              className="w-6 h-6 rounded-full hover:bg-gray-200/70 text-gray-400 hover:text-gray-700 flex items-center justify-center transition-colors cursor-pointer"
              title="Bersihkan"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen((prev) => !prev);
            }}
            className="w-6 h-6 rounded-full text-gray-400 hover:text-gray-700 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Toggle opsi"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180 text-[#F15A29]' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {helperText && !isOpen && (
        <p className="text-[11px] text-gray-400 mt-1.5 px-1">{helperText}</p>
      )}

      {/* ==================== DROPDOWN PANEL ==================== */}
      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 z-40 bg-white rounded-[24px] shadow-[0_24px_48px_-12px_rgba(24,24,27,0.16),0_0_0_1px_rgba(24,24,27,0.05)] border border-gray-200/70 overflow-hidden">
          {/* Toolbar Ringkas di Atas List (Hanya muncul saat multi-select atau pencarian aktif) */}
          {(multiple || query.trim() !== '') && (
            <div className="px-3.5 py-2 bg-[#F9FAFB] border-b border-gray-100 flex items-center justify-between text-[11px]">
              <span className="text-gray-400 font-medium">
                {filteredOptions.length} hasil ditemukan
              </span>
              {multiple && filteredOptions.length > 0 && (
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="inline-flex items-center gap-1 font-semibold text-[#F15A29] hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>
                    {filteredOptions.every((o) => checkSelected(o.value))
                      ? 'Batal Pilih Semua'
                      : 'Pilih Semua'}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Scrollable Grouped List */}
          <div ref={listRef} className="max-h-64 overflow-y-auto p-1.5 space-y-2">
            {filteredOptions.length > 0 ? (
              groupedSections.map(([groupTitle, entries]) => (
                <div key={groupTitle || 'flat-list'} className="space-y-0.5">
                  {groupTitle && (
                    <div className="px-2.5 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      {groupTitle}
                    </div>
                  )}
                  {entries.map(({ option, flatIndex }) => {
                    const selected = checkSelected(option.value);
                    const highlighted = flatIndex === activeIndex;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        data-opt-idx={flatIndex}
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => handleToggleOption(option)}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-orange-50/70'
                            : highlighted
                            ? 'bg-[#F4F5F7]'
                            : 'hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {option.icon && (
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                selected
                                  ? 'bg-gradient-to-br from-[#FF784E] to-[#F15A29] text-white'
                                  : 'bg-[#F4F5F7] text-gray-600'
                              }`}
                            >
                              {option.icon}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p
                              className={`text-xs font-bold truncate ${
                                selected ? 'text-[#F15A29]' : 'text-gray-900'
                              }`}
                            >
                              <HighlightMatch text={option.label} query={query} />
                            </p>
                            {option.description && (
                              <p className="text-[11px] text-gray-400 truncate mt-0.5">
                                <HighlightMatch text={option.description} query={query} />
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {option.meta && (
                            <span className="text-[11px] font-semibold text-gray-500 bg-white border border-gray-200/70 px-2 py-0.5 rounded-full tabular-nums">
                              {option.meta}
                            </span>
                          )}
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                              selected
                                ? 'bg-[#18181B] text-white'
                                : 'border border-gray-200 bg-white text-transparent'
                            }`}
                          >
                            <Check className="w-3 h-3 text-[#FF784E]" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))
            ) : (
              !canCreateNew && (
                <div className="py-8 px-4 text-center">
                  <p className="text-xs font-bold text-gray-800">
                    Tidak ada hasil untuk "{query}"
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Periksa ejaan atau gunakan kata kunci lain
                  </p>
                </div>
              )
            )}

            {/* Quick Create Option (Saat creatable aktif & teks belum ada) */}
            {canCreateNew && (
              <button
                type="button"
                onClick={handleCreateOption}
                className="w-full text-left px-3 py-2.5 rounded-xl bg-[#F9FAFB] hover:bg-orange-50/70 border border-dashed border-gray-200 hover:border-[#F15A29] flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs font-bold text-gray-900">
                  <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#FF784E] to-[#F15A29] text-white flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                  <span>Tambah "{query.trim()}"</span>
                </span>
                <span className="text-[10px] font-semibold text-[#F15A29] bg-orange-50 px-2 py-0.5 rounded-full">
                  Enter ↵
                </span>
              </button>
            )}
          </div>

          {/* Minimalist Keyboard Hint Footer */}
          <div className="px-3.5 py-2 bg-[#F9FAFB] border-t border-gray-100 flex items-center justify-between text-[10px] text-gray-400">
            <span className="hidden sm:inline">
              Gunakan <strong className="text-gray-600">↑↓</strong> navigasi •{' '}
              <strong className="text-gray-600">Enter</strong> pilih •{' '}
              <strong className="text-gray-600">Esc</strong> tutup
            </span>
            <span className="sm:hidden">Ketuk untuk memilih</span>
            <span className="font-semibold text-gray-500">Smart Select</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== DEMO SHOWCASE ====================
export default function App() {
  const [selectedCity, setSelectedCity] = useState<string>('jkt');
  const [selectedAccount, setSelectedAccount] = useState<string>('usd-main');
  const [selectedDivisions, setSelectedDivisions] = useState<string[]>(['eng', 'design']);

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#18181B] font-sans antialiased flex items-center justify-center p-4 sm:p-6 selection:bg-orange-500 selection:text-white">
      <div className="w-full max-w-[480px] bg-white rounded-[28px] sm:rounded-[32px] p-5 sm:p-7 shadow-[0_24px_48px_-12px_rgba(24,24,27,0.10),0_0_0_1px_rgba(24,24,27,0.04)] border border-gray-200/70 space-y-6">
        {/* Header */}
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F15A29] bg-orange-50 px-2.5 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" />
            Inline ComboBox UI
          </span>
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight mt-2">
            Vertix Smart Select Search
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Ketik langsung di dalam field tanpa perlu mencari kotak input terpisah.
          </p>
        </div>

        {/* 1. Pure Select & Search (Hanya teks pilihan & pencarian, tanpa ikon/kategori) */}
        <SmartSelect
          label="Kota Operasional (Simple Select Search)"
          placeholder="Ketik nama kota..."
          options={SIMPLE_CITY_OPTIONS}
          value={selectedCity}
          onChange={setSelectedCity}
          helperText="Varian murni: hanya daftar teks pilihan dan pencarian."
        />

        {/* 2. Single Select dengan Grouping, Metadata & Highlight */}
        <SmartSelect
          label="Rekening & Wallet Sumber"
          placeholder="Ketik nama wallet atau mata uang..."
          options={ACCOUNT_OPTIONS}
          value={selectedAccount}
          onChange={setSelectedAccount}
          helperText="Klik field lalu langsung ketik untuk menyaring rekening."
        />

        {/* 3. Multi-Select Chips + Select All + Quick Create */}
        <SmartSelect
          label="Divisi Penerima Akses"
          placeholder="Cari atau tambah divisi baru..."
          options={DIVISION_TAG_OPTIONS}
          value={selectedDivisions}
          onChange={setSelectedDivisions}
          multiple
          creatable
          helperText="Tekan Backspace untuk menghapus tag terakhir, atau Enter untuk menambah."
        />

        {/* Ringkasan Output */}
        <div className="bg-[#F9FAFB] rounded-2xl p-3.5 border border-gray-100 flex items-center justify-between text-xs">
          <span className="text-gray-400 font-medium">Terpilih:</span>
          <span className="font-bold text-gray-900 truncate ml-2">
            {SIMPLE_CITY_OPTIONS.find((c) => c.value === selectedCity)?.label || '-'} •{' '}
            {ACCOUNT_OPTIONS.find((a) => a.value === selectedAccount)?.label || '-'} •{' '}
            {selectedDivisions.length} Divisi
          </span>
        </div>
      </div>
    </div>
  );
}
