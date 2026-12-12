export const payrollStatus: Record<
    string,
    { label: string; className: string }
> = {
    DRAFT: { label: 'Draf', className: 'chip chip-neutral' },
    SUBMITTED_FOR_APPROVAL: { label: 'Menunggu', className: 'chip chip-warn' },
    APPROVED: { label: 'Disetujui', className: 'chip chip-ok' },
    REJECTED: { label: 'Ditolak', className: 'chip chip-bad' },
    PAID: { label: 'Dibayar', className: 'chip chip-info' },
};
