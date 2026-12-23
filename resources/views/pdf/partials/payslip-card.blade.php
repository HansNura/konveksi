@php
    $company = \App\Models\AppSetting::current();
    $rupiah = fn ($value) => 'Rp '.number_format((float) $value, 0, ',', '.');
    $adjustment = (float) ($item->adjustment_amount ?? 0);
    $earnings = [
        ['Gaji Pokok', (float) $item->base_salary],
        ['Tunjangan Hadir', (float) $item->daily_allowance_amount],
        ['Lembur', (float) $item->overtime_amount],
        ['Tunjangan Jabatan', (float) $item->position_allowance_amount],
        ['Borongan', (float) $item->piece_rate_amount],
    ];
    if ($adjustment > 0) {
        $earnings[] = ['Penyesuaian', $adjustment];
    }
    $deductions = [
        ['Potongan Absen', (float) $item->absence_deduction_amount],
        ['Denda Poin', (float) $item->penalty_deduction_amount],
        ['Kasbon', (float) $item->cash_advance_deduction],
    ];
    if ($adjustment < 0) {
        $deductions[] = ['Penyesuaian', abs($adjustment)];
    }
    $totalEarnings = collect($earnings)->sum(fn ($row) => $row[1]);
    $totalDeductions = collect($deductions)->sum(fn ($row) => $row[1]);
    $statusLabel = match ($payroll->status) {
        'PAID' => 'Dibayar',
        'APPROVED' => 'Disetujui',
        default => strtoupper((string) $payroll->status),
    };
    $periodLabel = \Illuminate\Support\Carbon::parse($payroll->period_start)->format('d/m/Y')
        .' – '.\Illuminate\Support\Carbon::parse($payroll->period_end)->format('d/m/Y');
@endphp

<div class="slip-card">
    <div class="top-accent"></div>

    <table class="header">
        <tr>
            <td>
                <div class="eyebrow">Slip Gaji Pegawai</div>
                <div class="company-name">{{ $company->company_name ?? 'Perusahaan' }}</div>
                <div class="company-sub">Dokumen rincian penghasilan dan potongan pegawai</div>
            </td>
            <td class="right">
                <div class="title">SLIP GAJI</div>
                <div class="meta">
                    No. Payroll {{ $payroll->payroll_number }}<br>
                    Periode {{ $periodLabel }}
                </div>
                <div style="margin-top: 4px;">
                    <span class="badge {{ $payroll->status === 'PAID' ? 'badge-paid' : '' }}">{{ strtoupper($statusLabel) }}</span>
                </div>
            </td>
        </tr>
    </table>

    <table class="info">
        <tr>
            <td style="width: 28%;">
                <div class="label">Nama Pegawai</div>
                <div class="value">{{ $employee?->full_name ?? '-' }}</div>
            </td>
            <td style="width: 15%;">
                <div class="label">NIP</div>
                <div class="value">{{ $employee?->nip ?? '-' }}</div>
            </td>
            <td style="width: 20%;">
                <div class="label">Divisi</div>
                <div class="value">{{ $employee?->jobRole?->division?->name ?? '-' }}</div>
            </td>
            <td style="width: 20%;">
                <div class="label">Jabatan</div>
                <div class="value">{{ $employee?->jobRole?->name ?? '-' }}</div>
            </td>
            <td style="width: 17%;">
                <div class="label">Grade</div>
                <div class="value">{{ $item->salary_level_code_snapshot }}</div>
            </td>
        </tr>
        <tr>
            <td>
                <div class="label">Skema Bayar</div>
                <div class="value">{{ $employee?->pay_scheme ?? '-' }}</div>
            </td>
            <td colspan="2">
                <div class="label">Kehadiran</div>
                <div class="value">{{ $item->attendance_days }} hari</div>
            </td>
            <td colspan="2">
                <div class="label">Tanggal Slip</div>
                <div class="value">{{ now()->format('d/m/Y H:i') }}</div>
            </td>
        </tr>
    </table>

    <table class="columns">
        <tr>
            <td style="width: 49%;">
                <div class="panel">
                    <div class="panel-head panel-head-income">Komponen Penghasilan</div>
                    <table>
                        @foreach ($earnings as [$label, $amount])
                            <tr>
                                <td>{{ $label }}</td>
                                <td class="amount">{{ $rupiah($amount) }}</td>
                            </tr>
                        @endforeach
                        <tr class="total">
                            <td>Total Penghasilan</td>
                            <td class="amount">{{ $rupiah($totalEarnings) }}</td>
                        </tr>
                    </table>
                </div>
            </td>
            <td style="width: 2%;"></td>
            <td style="width: 49%;">
                <div class="panel">
                    <div class="panel-head panel-head-deduction">Potongan</div>
                    <table>
                        @foreach ($deductions as [$label, $amount])
                            <tr>
                                <td>{{ $label }}</td>
                                <td class="amount negative">{{ $rupiah($amount) }}</td>
                            </tr>
                        @endforeach
                        <tr class="total">
                            <td>Total Potongan</td>
                            <td class="amount negative">{{ $rupiah($totalDeductions) }}</td>
                        </tr>
                    </table>
                </div>
            </td>
        </tr>
    </table>

    <table class="summary">
        <tr>
            <td style="width: 32%;">
                <div class="mini-label">Net Gaji</div>
                <div class="big">{{ $rupiah($item->net_salary) }}</div>
            </td>
            <td style="width: 37%; background: #fff7ed;">
                <div class="mini-label thp-label">Take Home Pay</div>
                <div class="thp-value">{{ $rupiah($item->take_home_pay) }}</div>
            </td>
            <td style="width: 31%;">
                <div class="mini-label">Hutang Bawa</div>
                <div class="big">{{ $rupiah($item->carry_forward_debt) }}</div>
            </td>
        </tr>
    </table>

    @if ($item->carry_forward_debt > 0 || ($adjustment != 0 && $item->adjustment_note))
        <div class="note">
            @if ($item->carry_forward_debt > 0)
                <div>Gaji bersih minus. Sisa <strong>{{ $rupiah($item->carry_forward_debt) }}</strong> dibawa sebagai hutang ke periode payroll berikutnya.</div>
            @endif
            @if ($adjustment != 0 && $item->adjustment_note)
                <div><strong>Penyesuaian:</strong> {{ $item->adjustment_note }}</div>
            @endif
        </div>
    @endif

    <table class="signatures">
        <tr>
            <td>
                <div class="signature-box"></div>
                <div class="signature-line">{{ $employee?->full_name ?? 'Pegawai' }}</div>
                <div class="signature-role">Pegawai / Penerima</div>
            </td>
            <td>
                <div class="signature-box"></div>
                <div class="signature-line">Admin Payroll</div>
                <div class="signature-role">{{ $company->company_name ?? 'Perusahaan' }}</div>
            </td>
        </tr>
    </table>

    <div class="footer">
        Slip gaji dibuat otomatis oleh sistem pada {{ now()->format('d/m/Y H:i') }}. Dokumen ini sah sebagai rincian pembayaran gaji periode {{ $periodLabel }}.
    </div>
</div>
