@include('pdf.partials.payslip-styles')
<style>
    .statement-page { page-break-after: always; }
    .statement-page:last-child { page-break-after: auto; }
    .info .sub-value { font-size: 7.5px; color: #6b7280; margin-top: 1px; }
    .badge-active { background: #ffedd5; color: #9a3412; }
    .badge-paid { background: #d1fae5; color: #065f46; }
    .badge-cancelled { background: #fee2e2; color: #991b1b; }
    .summary .summary-highlight { background: #fff7ed; }
    .summary .summary-highlight .mini-label { color: #9a3412; }
    .timeline-panel { border: 1px solid #e5e7eb; border-radius: 7px; overflow: hidden; margin-bottom: 12px; }
    .timeline-head { padding: 6px 9px; font-size: 8px; font-weight: bold; letter-spacing: .6px; text-transform: uppercase; background: #fff7ed; color: #9a3412; }
    .timeline { width: 100%; border-collapse: collapse; }
    .timeline th { padding: 5px 6px; border-bottom: 1px solid #e5e7eb; background: #f9fafb; font-size: 7px; font-weight: bold; letter-spacing: .4px; text-transform: uppercase; color: #6b7280; text-align: left; }
    .timeline td { padding: 5px 6px; border-bottom: 1px solid #f1f5f9; font-size: 8px; vertical-align: top; color: #1f2937; }
    .timeline tr:last-child td { border-bottom: 0; }
    .timeline .right { text-align: right; }
    .timeline .plus { color: #c2410c; font-weight: bold; }
    .timeline .minus { color: #b91c1c; font-weight: bold; }
    .timeline .zero { color: #6b7280; }
    .timeline .muted { color: #6b7280; }
</style>
