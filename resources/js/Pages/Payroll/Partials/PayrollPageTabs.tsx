import PageTabs from '@/Components/ui/PageTabs';

export default function PayrollPageTabs({
    active,
    showConfig = true,
}: {
    active: 'index' | 'parameters' | 'penalties';
    showConfig?: boolean;
}) {
    const tabs = [
        {
            label: 'Daftar Payroll',
            shortLabel: 'Daftar',
            href: route('payroll.index'),
            active: active === 'index',
        },
        ...(showConfig
            ? [
                  {
                      label: 'Parameter',
                      href: route('payroll.config'),
                      active: active === 'parameters',
                  },
                  {
                      label: 'Aturan Poin',
                      href: route('payroll.config.penalties'),
                      active: active === 'penalties',
                  },
              ]
            : []),
    ];

    return <PageTabs ariaLabel="Tampilan payroll" tabs={tabs} />;
}
