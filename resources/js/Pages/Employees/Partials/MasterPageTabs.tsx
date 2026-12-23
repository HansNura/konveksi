import PageTabs from '@/Components/ui/PageTabs';

export type MasterPageTab =
    | 'divisions'
    | 'job-roles'
    | 'work-schedules'
    | 'work-calendars';

export default function MasterPageTabs({ active }: { active: MasterPageTab }) {
    return (
        <div className="mb-5">
            <PageTabs
                ariaLabel="Master kepegawaian"
                tabs={[
                    {
                        label: 'Divisi',
                        href: route('employees.master.divisions'),
                        active: active === 'divisions',
                    },
                    {
                        label: 'Jabatan',
                        href: route('employees.master.job-roles'),
                        active: active === 'job-roles',
                    },
                    {
                        label: 'Jadwal Kerja',
                        href: route('employees.master.work-schedules'),
                        active: active === 'work-schedules',
                    },
                    {
                        label: 'Kalender Libur',
                        href: route('employees.master.work-calendars'),
                        active: active === 'work-calendars',
                    },
                ]}
            />
        </div>
    );
}
