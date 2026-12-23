import PageTabs from '@/Components/ui/PageTabs';

export default function SalaryPageTabs({
    active,
}: {
    active: 'levels' | 'allowances';
}) {
    return (
        <div className="mb-5">
            <PageTabs
                ariaLabel="Tampilan jenjang dan gaji"
                tabs={[
                    {
                        label: 'Jenjang & Grade',
                        href: route('salary-levels.levels'),
                        active: active === 'levels',
                    },
                    {
                        label: 'Tunjangan Divisi',
                        href: route('salary-levels.allowances'),
                        active: active === 'allowances',
                    },
                ]}
            />
        </div>
    );
}
