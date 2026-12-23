@php
    $companyName = \App\Models\AppSetting::current()->company_name ?? 'Perusahaan';
    $statusLabel = match ($advance->status) {
        'ACTIVE' => 'BELUM LUNAS',
        'PAID' => 'LUNAS',
        'CANCELLED' => 'DIBATALKAN',
        default => strtoupper((string) $advance->status),
    };
    $statusClass = match ($advance->status) {
        'ACTIVE' => 'badge-active',
        'PAID' => 'badge-paid',
        'CANCELLED' => 'badge-cancelled',
        default => 'badge-active',
    };
    $methodLabel = match ($advance->payment_method) {
        'CICIL' => 'Cicil · Payroll',
        'LUNAS' => 'Lunas · Payroll',
        'MANUAL' => 'Manual · Luar payroll',
        default => (string) $advance->payment_method,
    };
    $typeLabels = [
        'INITIAL' => 'Kasbon dibuat',
        'PRINCIPAL_ADD' => 'Koreksi tambah pokok',
        'PRINCIPAL_SUB' => 'Koreksi kurang pokok',
        'PAYMENT' => 'Pembayaran manual',
        'PAYROLL_DEDUCTION' => 'Potongan payroll',
        'INSTALLMENT_CHANGE' => 'Ubah cicilan',
        'CANCEL' => 'Dibatalkan',
        'BACKFILL' => 'Saldo awal migrasi',
    ];
    $channelLabel = fn ($channel) => $channel === 'CASH' ? 'Tunai' : ($channel === 'TRANSFER' ? 'Transfer' : '-');
    $rupiah = fn ($value) => 'Rp '.number_format((float) $value, 0, ',', '.');
    $payments = $advance->mutations
        ->filter(fn ($mutation) => in_array($mutation->type, ['PAYMENT', 'PAYROLL_DEDUCTION'])
            || ($mutation->type === 'BACKFILL' && (float) $mutation->amount < 0))
        ->sum(fn ($mutation) => abs((float) $mutation->amount));
    $principalPercent = $policy['max_principal_percent'] ?? 100;
    $installmentPercent = $policy['max_installment_percent'] ?? 25;
    $principalLimitLabel = $principalPercent == 100 ? '1x gaji pokok' : $principalPercent.'% gaji pokok';
    $mutations = $advance->mutations->sortBy([['occurred_at', 'asc'], ['id', 'asc']]);
@endphp

<div class="top-accent"></div>

<table class="header">
    <tr>
        <td>
            <div class="eyebrow">Riwayat Kasbon Pegawai</div>
            <div class="company-name">{{ $companyName }}</div>
            <div class="company-sub">Dokumen riwayat pinjaman dan pelunasan pegawai</div>
        </td>
        <td class="right">
            <div class="title">RIWAYAT KASBON</div>
            <div class="meta">
                No. Kasbon #{{ $advance->id }}<br>
                Dibuat {{ now()->format('d/m/Y H:i') }}
            </div>
            <div style="margin-top: 4px;">
                <span class="badge {{ $statusClass }}">{{ $statusLabel }}</span>
            </div>
        </td>
    </tr>
</table>

<table class="info">
    <tr>
        <td style="width: 30%;">
            <div class="label">Nama Pegawai</div>
            <div class="value">{{ $employee?->full_name ?? '-' }}</div>
            <div class="sub-value">NIP {{ $employee?->nip ?? '-' }}</div>
        </td>
        <td style="width: 22%;">
            <div class="label">Gaji Pokok</div>
            <div class="value">{{ $rupiah($baseSalary) }}</div>
            <div class="sub-value">Dasar plafon &amp; cicilan</div>
        </td>
        <td style="width: 26%;">
            <div class="label">Metode Pelunasan</div>
            <div class="value">{{ $methodLabel }}</div>
            <div class="sub-value">Mulai {{ \Illuminate\Support\Carbon::parse($advance->started_at)->format('d/m/Y') }}</div>
        </td>
        <td style="width: 22%;">
            <div class="label">Batas</div>
            <div class="value">Plafon {{ $principalLimitLabel }}</div>
            <div class="sub-value">Cicilan maks {{ $installmentPercent }}% gaji pokok</div>
        </td>
    </tr>
</table>

<table class="summary">
    <tr>
        <td style="width: 24%;">
            <div class="mini-label">Total Dibayar</div>
            <div class="big">{{ $rupiah($payments) }}</div>
        </td>
        <td style="width: 24%;">
            <div class="mini-label">Pokok Pinjaman</div>
            <div class="big">{{ $rupiah($advance->principal_amount) }}</div>
        </td>
        <td class="summary-highlight" style="width: 32%;">
            <div class="mini-label">Sisa Kasbon</div>
            <div class="thp-value">{{ $rupiah($advance->outstanding_balance) }}</div>
        </td>
        <td style="width: 20%;">
            <div class="mini-label">Status</div>
            <div class="big">{{ $statusLabel }}</div>
            @if ($advance->settled_at)
                <div class="meta">Lunas {{ \Illuminate\Support\Carbon::parse($advance->settled_at)->format('d/m/Y') }}</div>
            @endif
        </td>
    </tr>
</table>

<div class="timeline-panel">
    <div class="timeline-head">Riwayat Mutasi ({{ $mutations->count() }})</div>
    <table class="timeline">
        <thead>
            <tr>
                <th style="width: 12%;">Tanggal</th>
                <th style="width: 18%;">Mutasi</th>
                <th style="width: 28%;">Keterangan</th>
                <th style="width: 14%;" class="right">Nominal</th>
                <th style="width: 14%;" class="right">Pokok</th>
                <th style="width: 14%;" class="right">Sisa</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($mutations as $mutation)
                <tr>
                    <td>{{ \Illuminate\Support\Carbon::parse($mutation->occurred_at)->format('d/m/Y') }}</td>
                    <td>{{ $typeLabels[$mutation->type] ?? $mutation->type }}</td>
                    <td>
                        @if ($mutation->type === 'INSTALLMENT_CHANGE')
                            <div>Cicilan {{ $rupiah($mutation->installment_before ?? 0) }} &rarr; {{ $rupiah($mutation->installment_after ?? 0) }}</div>
                        @endif
                        @if ($mutation->payment_channel)
                            <div>Channel: {{ $channelLabel($mutation->payment_channel) }}</div>
                        @endif
                        @if ($mutation->created_by)
                            <div class="muted">Oleh {{ $mutation->createdBy?->name ?? '-' }}</div>
                        @endif
                        @if ($mutation->note)
                            <div>{{ $mutation->note }}</div>
                        @endif
                    </td>
                    <td class="right">
                        @if ((float) $mutation->amount > 0)
                            <span class="plus">+ {{ $rupiah($mutation->amount) }}</span>
                        @elseif ((float) $mutation->amount < 0)
                            <span class="minus">&minus; {{ $rupiah(abs((float) $mutation->amount)) }}</span>
                        @else
                            <span class="zero">&mdash;</span>
                        @endif
                    </td>
                    <td class="right">{{ $rupiah($mutation->principal_after) }}</td>
                    <td class="right">{{ $rupiah($mutation->outstanding_after) }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="6" class="muted" style="text-align: center; padding: 12px;">Belum ada mutasi tercatat.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
</div>

<div class="note">
    @if ($advance->status === 'ACTIVE')
        Kasbon <strong>belum lunas</strong>. Sisa kewajiban saat ini <strong>{{ $rupiah($advance->outstanding_balance) }}</strong>.
    @elseif ($advance->status === 'PAID')
        Kasbon sudah <strong>lunas</strong>@if ($advance->settled_at) pada {{ \Illuminate\Support\Carbon::parse($advance->settled_at)->format('d/m/Y') }}@endif. Sisa kewajiban Rp 0.
    @elseif ($advance->status === 'CANCELLED')
        Kasbon <strong>dibatalkan</strong>. Sisa kasbon dihapus dan tercatat sebagai mutasi pembatalan.
    @endif
    @if ($advance->note)
        <div style="margin-top: 4px;"><span class="muted">Catatan kasbon:</span> {{ $advance->note }}</div>
    @endif
</div>

<table class="signatures">
    <tr>
        <td>
            <div class="signature-box"></div>
            <div class="signature-line">{{ $employee?->full_name ?? 'Pegawai' }}</div>
            <div class="signature-role">Pegawai / Peminjam</div>
        </td>
        <td>
            <div class="signature-box"></div>
            <div class="signature-line">Admin Keuangan</div>
            <div class="signature-role">{{ $companyName }}</div>
        </td>
    </tr>
</table>

<div class="footer">
    Dokumen riwayat kasbon dibuat otomatis oleh sistem pada {{ now()->format('d/m/Y H:i') }}. Dokumen ini sah sebagai catatan pinjaman dan pelunasan pegawai.
</div>
