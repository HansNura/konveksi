import React, { useState, useRef, useEffect } from 'react';
import {
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
  Copy,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Smartphone,
  Building2,
  Plane,
  Server,
  ShieldAlert,
  X,
  Calendar,
  CreditCard,
  User,
  Mail,
  FileText,
  ArrowUpRight,
  Check,
} from 'lucide-react';

// ==================== TYPES ====================
type TxStatus = 'Completed' | 'Pending' | 'Failed';

interface TimelineItem {
  title: string;
  time: string;
  done: boolean;
}

interface ActivityRow {
  id: string;
  orderId: string;
  title: string;
  category: string;
  amount: string;
  subtotal: string;
  tax: string;
  status: TxStatus;
  date: string;
  paymentMethod: string;
  referenceNo: string;
  customerName: string;
  customerEmail: string;
  company: string;
  notes: string;
  timeline: TimelineItem[];
  icon: React.ReactNode;
  iconBg: string;
}

// ==================== SAMPLE DATA (VERTIX) ====================
const INITIAL_ACTIVITIES: ActivityRow[] = [
  {
    id: 'row-1',
    orderId: 'INV_000076',
    title: 'Mobile App Purchase',
    category: 'Software & License',
    amount: '$25,500.00',
    subtotal: '$22,972.97',
    tax: '$2,527.03',
    status: 'Completed',
    date: '17 Des 2026, 15:45',
    paymentMethod: 'USD Treasury Wallet',
    referenceNo: 'VTX-99482011',
    customerName: 'Andi Pratama',
    customerEmail: 'andi.pratama@nusantaradigital.id',
    company: 'PT Nusantara Digital Kreatif',
    notes: 'Lisensi tahunan enterprise untuk 150 pengguna aktif beserta dukungan teknis prioritas.',
    timeline: [
      { title: 'Invoice diterbitkan', time: '17 Des 2026, 14:10', done: true },
      { title: 'Pembayaran diterima', time: '17 Des 2026, 15:42', done: true },
      { title: 'Lisensi diaktifkan otomatis', time: '17 Des 2026, 15:45', done: true },
    ],
    icon: <Smartphone className="w-4 h-4" />,
    iconBg: 'bg-blue-50 text-blue-600',
  },
  {
    id: 'row-2',
    orderId: 'INV_000075',
    title: 'Hotel Booking',
    category: 'Business Travel',
    amount: '$32,750.00',
    subtotal: '$29,504.50',
    tax: '$3,245.50',
    status: 'Pending',
    date: '15 Des 2026, 11:30',
    paymentMethod: 'Corporate Platinum Card',
    referenceNo: 'VTX-99481904',
    customerName: 'Siti Rahmawati',
    customerEmail: 'finance@sinarabadilogistik.co.id',
    company: 'CV Sinar Abadi Logistik',
    notes: 'Akomodasi rapat tahunan tim manajemen di Jakarta Pusat (12 kamar, 3 malam).',
    timeline: [
      { title: 'Permintaan booking dibuat', time: '15 Des 2026, 11:30', done: true },
      { title: 'Menunggu verifikasi keuangan', time: 'Sedang diproses', done: false },
      { title: 'Voucher hotel diterbitkan', time: '-', done: false },
    ],
    icon: <Building2 className="w-4 h-4" />,
    iconBg: 'bg-purple-50 text-purple-600',
  },
  {
    id: 'row-3',
    orderId: 'INV_000074',
    title: 'Flight Ticket Booking',
    category: 'Business Travel',
    amount: '$40,200.00',
    subtotal: '$36,216.22',
    tax: '$3,983.78',
    status: 'Completed',
    date: '14 Des 2026, 12:00',
    paymentMethod: 'EUR Eurozone Account',
    referenceNo: 'VTX-99481755',
    customerName: 'Clara Wijaya',
    customerEmail: 'clara.w@globalfintech.asia',
    company: 'PT Global FinTech Asia',
    notes: 'Tiket penerbangan pulang-pergi tim ekspansi ke Singapura & Tokyo.',
    timeline: [
      { title: 'Reservasi maskapai dikonfirmasi', time: '14 Des 2026, 10:15', done: true },
      { title: 'Pembayaran berhasil', time: '14 Des 2026, 11:55', done: true },
      { title: 'E-ticket dikirim ke email', time: '14 Des 2026, 12:00', done: true },
    ],
    icon: <Plane className="w-4 h-4" />,
    iconBg: 'bg-orange-50 text-[#F15A29]',
  },
  {
    id: 'row-4',
    orderId: 'INV_000073',
    title: 'Cloud Infrastructure',
    category: 'Server & Hosting',
    amount: '$12,400.00',
    subtotal: '$11,171.17',
    tax: '$1,228.83',
    status: 'Failed',
    date: '12 Des 2026, 09:15',
    paymentMethod: 'IDR Corporate Giro',
    referenceNo: 'VTX-99481290',
    customerName: 'Dimas Nugroho',
    customerEmail: 'dimas@ruangcipta.design',
    company: 'Studio Ruang Cipta',
    notes: 'Pembayaran gagal karena batas limit harian kartu virtual terlampaui.',
    timeline: [
      { title: 'Tagihan bulanan dibuat', time: '12 Des 2026, 09:00', done: true },
      { title: 'Otorisasi pembayaran ditolak', time: '12 Des 2026, 09:15', done: false },
    ],
    icon: <Server className="w-4 h-4" />,
    iconBg: 'bg-red-50 text-red-500',
  },
];

// ==================== REUSABLE DETAIL DRAWER ====================
interface DetailDrawerProps {
  row: ActivityRow | null;
  onClose: () => void;
  onEdit: (row: ActivityRow) => void;
  onDownload: (row: ActivityRow) => void;
  onCopy: (text: string) => void;
}

function ActivityDetailDrawer({ row, onClose, onEdit, onDownload, onCopy }: DetailDrawerProps) {
  useEffect(() => {
    if (!row) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [row, onClose]);

  if (!row) return null;

  const statusBadge =
    row.status === 'Completed' ? (
      <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-1 rounded-full">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Completed
      </span>
    ) : row.status === 'Pending' ? (
      <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-600 text-[11px] font-semibold px-2.5 py-1 rounded-full">
        <Clock className="w-3.5 h-3.5" />
        Pending
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-[11px] font-semibold px-2.5 py-1 rounded-full">
        <XCircle className="w-3.5 h-3.5" />
        Failed
      </span>
    );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#18181B]/30 backdrop-blur-[4px] transition-opacity"
      />

      {/* Drawer Panel */}
      <aside className="relative w-full max-w-[460px] h-full bg-white shadow-[-20px_0_50px_-12px_rgba(24,24,27,0.18)] border-l border-gray-200/70 flex flex-col z-10">
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${row.iconBg}`}
            >
              {row.icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-gray-900 truncate">Detail Transaksi</h2>
                <button
                  type="button"
                  onClick={() => onCopy(row.orderId)}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-gray-500 hover:text-gray-900 bg-[#F4F5F7] px-2 py-0.5 rounded-full cursor-pointer"
                  title="Salin Order ID"
                >
                  {row.orderId}
                  <Copy className="w-2.5 h-2.5" />
                </button>
              </div>
              <p className="text-xs text-gray-400 truncate mt-0.5">{row.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F4F5F7] hover:bg-gray-200/80 text-gray-500 hover:text-gray-900 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Tutup drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F9FAFB]/60">
          {/* Hero Amount Card */}
          <div className="bg-gradient-to-br from-[#FF784E] via-[#F15A29] to-[#D94314] text-white rounded-3xl p-5 shadow-[0_12px_28px_-8px_rgba(241,90,41,0.38)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-white/85">Total Nominal</span>
              <div className="bg-white/95 rounded-full">{statusBadge}</div>
            </div>
            <p className="text-3xl font-bold tracking-tight tabular-nums mt-2">{row.amount}</p>
            <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-[11px] text-white/90">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {row.date}
              </span>
              <span className="font-semibold">{row.category}</span>
            </div>
          </div>

          {/* Informasi Pembayaran & Rincian Biaya */}
          <div className="bg-white rounded-2xl p-4 border border-gray-200/70 space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
              Rincian Pembayaran
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-gray-400 inline-flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5" />
                  Metode
                </span>
                <span className="font-semibold text-gray-900">{row.paymentMethod}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">No. Referensi</span>
                <button
                  type="button"
                  onClick={() => onCopy(row.referenceNo)}
                  className="font-semibold text-gray-800 hover:text-[#F15A29] inline-flex items-center gap-1 tabular-nums cursor-pointer"
                >
                  {row.referenceNo}
                  <Copy className="w-3 h-3" />
                </button>
              </div>
              <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                <span className="text-gray-400">Subtotal</span>
                <span className="font-medium text-gray-700 tabular-nums">{row.subtotal}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Pajak (PPN 11%)</span>
                <span className="font-medium text-gray-700 tabular-nums">{row.tax}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="font-bold text-gray-900">Total Tagihan</span>
                <span className="font-bold text-[#F15A29] tabular-nums">{row.amount}</span>
              </div>
            </div>
          </div>

          {/* Informasi Pelanggan */}
          <div className="bg-white rounded-2xl p-4 border border-gray-200/70 space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
              Informasi Pelanggan
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#F4F5F7] text-gray-600 flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-gray-900 truncate">{row.customerName}</p>
                  <p className="text-[11px] text-gray-400 truncate">{row.company}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-gray-600">
                <span className="w-7 h-7 rounded-full bg-[#F4F5F7] text-gray-500 flex items-center justify-center shrink-0">
                  <Mail className="w-3.5 h-3.5" />
                </span>
                <span className="truncate">{row.customerEmail}</span>
              </div>
            </div>
          </div>

          {/* Catatan Transaksi */}
          <div className="bg-white rounded-2xl p-4 border border-gray-200/70 space-y-2">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#F15A29]" />
              Catatan
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">{row.notes}</p>
          </div>

          {/* Riwayat Status / Timeline */}
          <div className="bg-white rounded-2xl p-4 border border-gray-200/70 space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
              Riwayat Aktivitas
            </h3>
            <div className="space-y-3 relative pl-5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-gray-200">
              {row.timeline.map((step, idx) => (
                <div key={idx} className="relative flex items-start justify-between gap-2 text-xs">
                  <span
                    className={`absolute -left-5 top-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center ring-4 ring-white ${
                      step.done ? 'bg-emerald-500 text-white' : 'bg-gray-200 text-gray-400'
                    }`}
                  >
                    {step.done && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span
                    className={`font-semibold ${step.done ? 'text-gray-900' : 'text-gray-400'}`}
                  >
                    {step.title}
                  </span>
                  <span className="text-[10px] text-gray-400 whitespace-nowrap tabular-nums">
                    {step.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-6 py-4 bg-white border-t border-gray-100 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onDownload(row)}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-[#F4F5F7] hover:bg-gray-200/80 text-gray-800 text-xs font-semibold py-2.5 px-4 rounded-full transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onEdit(row);
              onClose();
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-[#18181B] hover:bg-gray-800 text-white text-xs font-semibold py-2.5 px-4 rounded-full transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-[#FF784E]" />
            <span>Edit Data</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
          </button>
        </div>
      </aside>
    </div>
  );
}

// ==================== REUSABLE ROW ACTION DROPDOWN ====================
interface RowActionMenuProps {
  row: ActivityRow;
  isOpen: boolean;
  openUpward: boolean;
  onToggle: () => void;
  onClose: () => void;
  onViewDetail: (row: ActivityRow) => void;
  onEdit: (row: ActivityRow) => void;
  onDuplicate: (row: ActivityRow) => void;
  onDownload: (row: ActivityRow) => void;
  onDelete: (row: ActivityRow) => void;
}

function RowActionDropdown({
  row,
  isOpen,
  openUpward,
  onToggle,
  onClose,
  onViewDetail,
  onEdit,
  onDuplicate,
  onDownload,
  onDelete,
}: RowActionMenuProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Reset state konfirmasi hapus setiap kali menu ditutup
  useEffect(() => {
    if (!isOpen) setConfirmingDelete(false);
  }, [isOpen]);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  return (
    <div ref={menuRef} className="relative inline-block text-left">
      {/* Trigger Button (Titik Tiga) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-label={`Aksi untuk ${row.orderId}`}
        aria-expanded={isOpen}
        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
          isOpen
            ? 'bg-[#18181B] text-white shadow-xs'
            : 'text-gray-400 hover:text-gray-900 hover:bg-[#F4F5F7]'
        }`}
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          className={`absolute right-0 z-50 w-52 bg-white rounded-2xl border border-gray-200/80 shadow-[0_20px_40px_-10px_rgba(24,24,27,0.16),0_0_0_1px_rgba(24,24,27,0.03)] p-1.5 origin-top-right ${
            openUpward ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          {/* Header Mini di Dalam Menu */}
          <div className="px-2.5 py-1.5 mb-1 border-b border-gray-100 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Aksi
            </span>
            <span className="text-[10px] font-semibold text-gray-500 tabular-nums">
              {row.orderId}
            </span>
          </div>

          {!confirmingDelete ? (
            <>
              {/* Kelompok 1: Aksi Utama */}
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onViewDetail(row);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-gray-700 hover:bg-[#F4F5F7] hover:text-gray-900 transition-colors cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Eye className="w-3.5 h-3.5" />
                  </span>
                  <span>Lihat Detail</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onEdit(row);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-gray-700 hover:bg-[#F4F5F7] hover:text-gray-900 transition-colors cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-lg bg-orange-50 text-[#F15A29] flex items-center justify-center shrink-0">
                    <Pencil className="w-3.5 h-3.5" />
                  </span>
                  <span>Edit Data</span>
                </button>
              </div>

              {/* Divider */}
              <div className="my-1.5 border-t border-gray-100" />

              {/* Kelompok 2: Utilitas Tambahan */}
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onDuplicate(row);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-[#F4F5F7] hover:text-gray-900 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-gray-400 ml-1" />
                  <span>Salin ID Order</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onDownload(row);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-[#F4F5F7] hover:text-gray-900 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-gray-400 ml-1" />
                  <span>Unduh PDF</span>
                </button>
              </div>

              {/* Divider */}
              <div className="my-1.5 border-t border-gray-100" />

              {/* Kelompok 3: Aksi Berbahaya (Hapus) */}
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded-lg bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                  <Trash2 className="w-3.5 h-3.5" />
                </span>
                <span>Hapus</span>
              </button>
            </>
          ) : (
            /* Konfirmasi Hapus Inline (Aman, tanpa alert/confirm bawaan browser) */
            <div className="p-2 space-y-2.5">
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-snug text-gray-600">
                  Yakin ingin menghapus{' '}
                  <strong className="text-gray-900">{row.orderId}</strong>?
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="py-1.5 rounded-xl bg-[#F4F5F7] hover:bg-gray-200 text-gray-700 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(row);
                    onClose();
                  }}
                  className="py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ==================== MAIN TABLE DEMO ====================
export default function App() {
  const [rows, setRows] = useState<ActivityRow[]>(INITIAL_ACTIVITIES);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [detailRow, setDetailRow] = useState<ActivityRow | null>(INITIAL_ACTIVITIES[0]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast(`${text} disalin ke clipboard`);
  };

  const filteredRows = rows.filter(
    (r) =>
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.orderId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderStatusBadge = (status: TxStatus) => {
    if (status === 'Completed') {
      return (
        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-1 rounded-full">
          <CheckCircle2 className="w-3 h-3" />
          Completed
        </span>
      );
    }
    if (status === 'Pending') {
      return (
        <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-600 text-[11px] font-semibold px-2.5 py-1 rounded-full">
          <Clock className="w-3 h-3" />
          Pending
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-[11px] font-semibold px-2.5 py-1 rounded-full">
        <XCircle className="w-3 h-3" />
        Failed
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#18181B] font-sans antialiased p-4 sm:p-8 flex items-center justify-center selection:bg-orange-500 selection:text-white">
      <div className="w-full max-w-[960px] bg-white rounded-[28px] sm:rounded-[32px] p-5 sm:p-7 shadow-[0_24px_48px_-12px_rgba(24,24,27,0.08),0_0_0_1px_rgba(24,24,27,0.04)] border border-gray-200/70">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
              Recent Activities
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Klik baris atau ikon <strong className="text-gray-600">⋯</strong> → <strong className="text-gray-600">Lihat Detail</strong> untuk membuka drawer informasi.
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari order ID atau aktivitas..."
              className="w-full bg-[#F9FAFB] focus:bg-white border border-gray-200/80 focus:border-[#18181B] rounded-full pl-9 pr-4 py-2 text-xs font-medium text-gray-800 placeholder-gray-400 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Table Container */}
        <div className="overflow-x-auto sm:overflow-visible">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] text-gray-400 text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-3 pl-4 pr-3 rounded-l-xl">Order ID</th>
                <th className="py-3 px-3">Aktivitas</th>
                <th className="py-3 px-3">Nominal</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Tanggal</th>
                <th className="py-3 pl-3 pr-4 rounded-r-xl text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-xs">
              {filteredRows.map((row, idx) => {
                const openUpward =
                  filteredRows.length > 2 && idx >= filteredRows.length - 2;

                return (
                  <tr
                    key={row.id}
                    onClick={() => setDetailRow(row)}
                    className={`transition-colors cursor-pointer ${
                      openMenuId === row.id || detailRow?.id === row.id
                        ? 'bg-orange-50/40'
                        : 'hover:bg-gray-50/80'
                    }`}
                  >
                    <td className="py-3.5 pl-4 pr-3 font-semibold text-gray-600 tabular-nums whitespace-nowrap">
                      {row.orderId}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${row.iconBg}`}
                        >
                          {row.icon}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{row.title}</p>
                          <p className="text-[11px] text-gray-400">{row.category}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 font-bold text-gray-900 tabular-nums whitespace-nowrap">
                      {row.amount}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {renderStatusBadge(row.status)}
                    </td>

                    <td className="py-3.5 px-3 text-gray-400 whitespace-nowrap tabular-nums">
                      {row.date}
                    </td>

                    <td
                      className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <RowActionDropdown
                        row={row}
                        isOpen={openMenuId === row.id}
                        openUpward={openUpward}
                        onToggle={() =>
                          setOpenMenuId((prev) => (prev === row.id ? null : row.id))
                        }
                        onClose={() => setOpenMenuId(null)}
                        onViewDetail={(r) => setDetailRow(r)}
                        onEdit={(r) => showToast(`Mode edit untuk ${r.orderId}`)}
                        onDuplicate={(r) => handleCopyText(r.orderId)}
                        onDownload={(r) => showToast(`Mengunduh ${r.orderId}.pdf...`)}
                        onDelete={(r) => {
                          setRows((prev) => prev.filter((item) => item.id !== r.id));
                          if (detailRow?.id === r.id) setDetailRow(null);
                          showToast(`${r.orderId} berhasil dihapus`);
                        }}
                      />
                    </td>
                  </tr>
                );
              })}

              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gray-400 text-xs">
                    Tidak ada data transaksi yang cocok.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Informative Detail Drawer */}
      <ActivityDetailDrawer
        row={detailRow}
        onClose={() => setDetailRow(null)}
        onEdit={(r) => showToast(`Mode edit untuk ${r.orderId}`)}
        onDownload={(r) => showToast(`Mengunduh ${r.orderId}.pdf...`)}
        onCopy={handleCopyText}
      />

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 bg-[#18181B] text-white text-xs font-medium px-4 py-3 rounded-full shadow-lg">
          <span className="w-2 h-2 rounded-full bg-[#F15A29]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
