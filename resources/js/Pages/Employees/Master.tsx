import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, router, useForm } from '@inertiajs/react';
import { Briefcase, Building2, CalendarOff, Clock, Plus } from 'lucide-react';
import { FormEvent, useState } from 'react';

type Division = { id: number; code: string; name: string; is_active: boolean };
type JobRole = {
    id: number;
    name: string;
    position_level: string;
    division?: { name: string };
    is_active: boolean;
};
type Schedule = {
    id: number;
    name: string;
    standard_in_time: string;
    standard_out_time: string;
    grace_period_minutes: number;
    late_tier1_minutes: number;
    active_days: number[];
    is_active: boolean;
};
type Calendar = {
    id: number;
    calendar_date: string;
    name: string;
    day_type: string;
};

const dayLabels: Record<number, string> = {
    1: 'Sen',
    2: 'Sel',
    3: 'Rab',
    4: 'Kam',
    5: 'Jum',
    6: 'Sab',
    7: 'Min',
};

const dayTypeChip = (dayType: string) => {
    if (dayType === 'CUTI') return 'chip chip-info';
    if (dayType === 'MINGGU_LEMBUR') return 'chip chip-warn';

    return 'chip chip-neutral';
};

const dayTypeLabel = (dayType: string) => {
    if (dayType === 'CUTI') return 'Cuti';
    if (dayType === 'MINGGU_LEMBUR') return 'Minggu Lembur';
    if (dayType === 'LIBUR') return 'Libur';

    return dayType;
};

export default function EmployeeMaster({
    divisions,
    jobRoles,
    workSchedules,
    workCalendars,
}: {
    divisions: Division[];
    jobRoles: JobRole[];
    workSchedules: Schedule[];
    workCalendars: Calendar[];
}) {
    const [editingDivision, setEditingDivision] = useState<Division | null>(
        null,
    );
    const [editingRole, setEditingRole] = useState<JobRole | null>(null);
    const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(
        null,
    );
    const [calendarToDelete, setCalendarToDelete] = useState<Calendar | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);
    const [divisionOpen, setDivisionOpen] = useState(false);
    const [roleOpen, setRoleOpen] = useState(false);
    const [scheduleOpen, setScheduleOpen] = useState(false);
    const [calendarOpen, setCalendarOpen] = useState(false);
    const divisionForm = useForm({ code: '', name: '', is_active: true });
    const roleForm = useForm({
        name: '',
        division_id: String(divisions[0]?.id ?? ''),
        position_level: 'STAFF',
        description: '',
        is_active: true,
    });
    const scheduleForm = useForm({
        name: '',
        standard_in_time: '08:00',
        standard_out_time: '17:00',
        grace_period_minutes: '10',
        late_tier1_minutes: '30',
        active_days: '1,2,3,4,5,6',
        is_active: true,
    });
    const calendarForm = useForm({
        calendar_date: today(),
        name: '',
        day_type: 'LIBUR',
        note: '',
    });

    const closeDivisionForm = () => {
        setDivisionOpen(false);
        setEditingDivision(null);
        divisionForm.reset();
    };
    const closeRoleForm = () => {
        setRoleOpen(false);
        setEditingRole(null);
        roleForm.reset();
    };
    const closeScheduleForm = () => {
        setScheduleOpen(false);
        setEditingSchedule(null);
        scheduleForm.reset();
    };
    const closeCalendarForm = () => {
        setCalendarOpen(false);
        calendarForm.reset();
    };

    const openCreateDivision = () => {
        setEditingDivision(null);
        divisionForm.reset();
        setDivisionOpen(true);
    };
    const startEditDivision = (division: Division) => {
        setEditingDivision(division);
        divisionForm.setData({
            code: division.code,
            name: division.name,
            is_active: division.is_active,
        });
        setDivisionOpen(true);
    };
    const openCreateRole = () => {
        setEditingRole(null);
        roleForm.reset();
        setRoleOpen(true);
    };
    const startEditRole = (role: JobRole) => {
        setEditingRole(role);
        roleForm.setData({
            name: role.name,
            division_id: String(
                role.division?.name
                    ? (divisions.find(
                          (division) => division.name === role.division?.name,
                      )?.id ?? '')
                    : '',
            ),
            position_level: role.position_level,
            description: '',
            is_active: role.is_active,
        });
        setRoleOpen(true);
    };
    const openCreateSchedule = () => {
        setEditingSchedule(null);
        scheduleForm.reset();
        setScheduleOpen(true);
    };
    const startEditSchedule = (schedule: Schedule) => {
        setEditingSchedule(schedule);
        scheduleForm.setData({
            name: schedule.name,
            standard_in_time: schedule.standard_in_time,
            standard_out_time: schedule.standard_out_time,
            grace_period_minutes: String(schedule.grace_period_minutes),
            late_tier1_minutes: String(schedule.late_tier1_minutes),
            active_days: (schedule.active_days ?? []).join(','),
            is_active: schedule.is_active,
        });
        setScheduleOpen(true);
    };
    const openCreateCalendar = () => {
        calendarForm.reset();
        setCalendarOpen(true);
    };

    const submitDivision = (event: FormEvent) => {
        event.preventDefault();
        if (editingDivision) {
            divisionForm.put(
                route('employees.master.divisions.update', editingDivision.id),
                {
                    onSuccess: () => {
                        setEditingDivision(null);
                        setDivisionOpen(false);
                        divisionForm.reset();
                    },
                },
            );

            return;
        }
        divisionForm.post(route('employees.master.divisions.store'), {
            onSuccess: () => {
                setDivisionOpen(false);
                divisionForm.reset();
            },
        });
    };
    const submitRole = (event: FormEvent) => {
        event.preventDefault();
        if (editingRole) {
            roleForm.put(
                route('employees.master.job-roles.update', editingRole.id),
                {
                    onSuccess: () => {
                        setEditingRole(null);
                        setRoleOpen(false);
                        roleForm.reset();
                    },
                },
            );

            return;
        }
        roleForm.post(route('employees.master.job-roles.store'), {
            onSuccess: () => {
                setRoleOpen(false);
                roleForm.reset();
            },
        });
    };
    const submitSchedule = (event: FormEvent) => {
        event.preventDefault();
        scheduleForm.transform((data) => ({
            ...data,
            active_days: data.active_days
                .split(',')
                .map((day) => Number(day.trim()))
                .filter(Boolean),
        }));
        if (editingSchedule) {
            scheduleForm.put(
                route(
                    'employees.master.work-schedules.update',
                    editingSchedule.id,
                ),
                {
                    onSuccess: () => {
                        setEditingSchedule(null);
                        setScheduleOpen(false);
                        scheduleForm.reset();
                    },
                },
            );

            return;
        }
        scheduleForm.post(route('employees.master.work-schedules.store'), {
            onSuccess: () => {
                setScheduleOpen(false);
                scheduleForm.reset();
            },
        });
    };
    const submitCalendar = (event: FormEvent) => {
        event.preventDefault();
        calendarForm.post(route('employees.master.work-calendars.store'), {
            onSuccess: () => {
                setCalendarOpen(false);
                calendarForm.reset();
            },
        });
    };

    const confirmDeleteCalendar = () => {
        if (!calendarToDelete) return;
        router.delete(
            route(
                'employees.master.work-calendars.destroy',
                calendarToDelete.id,
            ),
            {
                onStart: () => setDeleting(true),
                onFinish: () => {
                    setDeleting(false);
                    setCalendarToDelete(null);
                },
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Master Kepegawaian" />

            <PageHeader
                title="Master Kepegawaian"
                subtitle="Divisi, jabatan, jadwal kerja, dan kalender libur dalam satu tempat."
                breadcrumb={[{ label: 'SDM' }, { label: 'Master HR' }]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {divisions.length} divisi
                        </span>
                        <span className="chip chip-neutral">
                            {jobRoles.length} jabatan
                        </span>
                    </>
                }
            />

            <div className="grid items-start gap-5 xl:grid-cols-2">
                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Divisi"
                        description="Kode singkat dan nama unit kerja."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {divisions.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openCreateDivision}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Divisi
                                </button>
                            </>
                        }
                    />

                    {divisions.length === 0 ? (
                        <EmptyState
                            icon={Building2}
                            title="Belum ada divisi"
                            description="Tambahkan divisi pertama lewat tombol Tambah Divisi."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Kode</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {divisions.map((division) => (
                                        <tr key={division.id}>
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {division.code}
                                            </td>
                                            <td>{division.name}</td>
                                            <td>
                                                <span
                                                    className={
                                                        division.is_active
                                                            ? 'status status-ok'
                                                            : 'status status-muted'
                                                    }
                                                >
                                                    <span className="dot" />
                                                    {division.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs"
                                                    onClick={() =>
                                                        startEditDivision(
                                                            division,
                                                        )
                                                    }
                                                >
                                                    Ubah
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Jabatan"
                        description="Posisi beserta divisi dan tingkatnya."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {jobRoles.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openCreateRole}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Jabatan
                                </button>
                            </>
                        }
                    />

                    {jobRoles.length === 0 ? (
                        <EmptyState
                            icon={Briefcase}
                            title="Belum ada jabatan"
                            description="Tambahkan jabatan agar pegawai bisa ditempatkan."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Jabatan</th>
                                        <th scope="col">Divisi</th>
                                        <th scope="col">Tingkat</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {jobRoles.map((role) => (
                                        <tr key={role.id}>
                                            <td className="t-strong font-semibold">
                                                {role.name}
                                            </td>
                                            <td>{role.division?.name}</td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {role.position_level ===
                                                    'PJ_SPV'
                                                        ? 'PJ/SPV'
                                                        : 'Staf'}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        role.is_active
                                                            ? 'status status-ok'
                                                            : 'status status-muted'
                                                    }
                                                >
                                                    <span className="dot" />
                                                    {role.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs"
                                                    onClick={() =>
                                                        startEditRole(role)
                                                    }
                                                >
                                                    Ubah
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Jadwal Kerja"
                        description="Jam standar, toleransi, dan hari aktif."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {workSchedules.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openCreateSchedule}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Jadwal
                                </button>
                            </>
                        }
                    />

                    {workSchedules.length === 0 ? (
                        <EmptyState
                            icon={Clock}
                            title="Belum ada jadwal kerja"
                            description="Buat jadwal agar presensi punya acuan jam."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Jadwal</th>
                                        <th scope="col">Jam</th>
                                        <th scope="col">Hari aktif</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {workSchedules.map((schedule) => (
                                        <tr key={schedule.id}>
                                            <td className="t-strong font-semibold">
                                                {schedule.name}
                                            </td>
                                            <td className="num whitespace-nowrap">
                                                {schedule.standard_in_time}–
                                                {schedule.standard_out_time}
                                            </td>
                                            <td>
                                                <span className="flex flex-wrap gap-1">
                                                    {(
                                                        schedule.active_days ??
                                                        []
                                                    ).map((day) => (
                                                        <span
                                                            key={`${schedule.id}-${day}`}
                                                            className="chip chip-neutral"
                                                        >
                                                            {dayLabels[day] ??
                                                                day}
                                                        </span>
                                                    ))}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        schedule.is_active
                                                            ? 'status status-ok'
                                                            : 'status status-muted'
                                                    }
                                                >
                                                    <span className="dot" />
                                                    {schedule.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs"
                                                    onClick={() =>
                                                        startEditSchedule(
                                                            schedule,
                                                        )
                                                    }
                                                >
                                                    Ubah
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Kalender Libur"
                        description="Hari libur, cuti bersama, dan minggu lembur."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {workCalendars.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openCreateCalendar}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Kalender
                                </button>
                            </>
                        }
                    />

                    {workCalendars.length === 0 ? (
                        <EmptyState
                            icon={CalendarOff}
                            title="Belum ada kalender libur"
                            description="Tambahkan hari libur agar presensi dan payroll akurat."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Tanggal</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col">Jenis</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {workCalendars.map((calendar) => (
                                        <tr key={calendar.id}>
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {calendar.calendar_date}
                                            </td>
                                            <td>{calendar.name}</td>
                                            <td>
                                                <span
                                                    className={dayTypeChip(
                                                        calendar.day_type,
                                                    )}
                                                >
                                                    {dayTypeLabel(
                                                        calendar.day_type,
                                                    )}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                <button
                                                    type="button"
                                                    className="btn btn-danger btn-xs"
                                                    onClick={() =>
                                                        setCalendarToDelete(
                                                            calendar,
                                                        )
                                                    }
                                                >
                                                    Hapus
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>

            <FormDialog
                open={divisionOpen}
                title={
                    editingDivision
                        ? `Ubah Divisi ${editingDivision.code}`
                        : 'Tambah Divisi'
                }
                description="Kode singkat dan nama unit kerja."
                submitLabel={
                    editingDivision ? 'Simpan Divisi' : 'Tambah Divisi'
                }
                processing={divisionForm.processing}
                onClose={closeDivisionForm}
                onSubmit={submitDivision}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Kode divisi"
                        htmlFor="division-code"
                        error={divisionForm.errors.code}
                    >
                        <input
                            id="division-code"
                            className="input"
                            placeholder="cth. PRD"
                            value={divisionForm.data.code}
                            onChange={(e) =>
                                divisionForm.setData('code', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Nama divisi"
                        htmlFor="division-name"
                        error={divisionForm.errors.name}
                    >
                        <input
                            id="division-name"
                            className="input"
                            placeholder="cth. Produksi"
                            value={divisionForm.data.name}
                            onChange={(e) =>
                                divisionForm.setData('name', e.target.value)
                            }
                        />
                    </Field>
                </div>
            </FormDialog>

            <FormDialog
                open={roleOpen}
                title={editingRole ? 'Ubah Jabatan' : 'Tambah Jabatan'}
                description="Posisi beserta divisi dan tingkatnya."
                submitLabel={editingRole ? 'Simpan Jabatan' : 'Tambah Jabatan'}
                processing={roleForm.processing}
                onClose={closeRoleForm}
                onSubmit={submitRole}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Nama jabatan"
                        htmlFor="role-name"
                        error={roleForm.errors.name}
                    >
                        <input
                            id="role-name"
                            className="input"
                            placeholder="cth. Operator Jahit"
                            value={roleForm.data.name}
                            onChange={(e) =>
                                roleForm.setData('name', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Divisi"
                        htmlFor="role-division"
                        error={roleForm.errors.division_id}
                    >
                        <select
                            id="role-division"
                            className="select"
                            value={roleForm.data.division_id}
                            onChange={(e) =>
                                roleForm.setData('division_id', e.target.value)
                            }
                        >
                            {divisions.map((division) => (
                                <option key={division.id} value={division.id}>
                                    {division.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field
                        label="Tingkat jabatan"
                        htmlFor="role-level"
                        error={roleForm.errors.position_level}
                    >
                        <select
                            id="role-level"
                            className="select"
                            value={roleForm.data.position_level}
                            onChange={(e) =>
                                roleForm.setData(
                                    'position_level',
                                    e.target.value,
                                )
                            }
                        >
                            <option value="PJ_SPV">PJ/SPV</option>
                            <option value="STAFF">Staf</option>
                        </select>
                    </Field>
                </div>
            </FormDialog>

            <FormDialog
                open={scheduleOpen}
                title={
                    editingSchedule
                        ? `Ubah Jadwal ${editingSchedule.name}`
                        : 'Tambah Jadwal Kerja'
                }
                description="Jam standar, toleransi, dan hari aktif."
                submitLabel={
                    editingSchedule ? 'Simpan Jadwal' : 'Tambah Jadwal'
                }
                processing={scheduleForm.processing}
                size="lg"
                onClose={closeScheduleForm}
                onSubmit={submitSchedule}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Nama jadwal"
                        htmlFor="schedule-name"
                        error={scheduleForm.errors.name}
                    >
                        <input
                            id="schedule-name"
                            className="input"
                            placeholder="cth. Shift Pagi"
                            value={scheduleForm.data.name}
                            onChange={(e) =>
                                scheduleForm.setData('name', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Hari aktif"
                        htmlFor="schedule-days"
                        hint="Angka hari dipisah koma, mis. 1,2,3,4,5 (1 = Senin)."
                        error={scheduleForm.errors.active_days}
                    >
                        <input
                            id="schedule-days"
                            className="input"
                            placeholder="1,2,3,4,5"
                            value={scheduleForm.data.active_days}
                            onChange={(e) =>
                                scheduleForm.setData(
                                    'active_days',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Jam masuk"
                        htmlFor="schedule-in"
                        error={scheduleForm.errors.standard_in_time}
                    >
                        <input
                            id="schedule-in"
                            className="input"
                            type="time"
                            value={scheduleForm.data.standard_in_time}
                            onChange={(e) =>
                                scheduleForm.setData(
                                    'standard_in_time',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Jam pulang"
                        htmlFor="schedule-out"
                        error={scheduleForm.errors.standard_out_time}
                    >
                        <input
                            id="schedule-out"
                            className="input"
                            type="time"
                            value={scheduleForm.data.standard_out_time}
                            onChange={(e) =>
                                scheduleForm.setData(
                                    'standard_out_time',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                </div>
            </FormDialog>

            <FormDialog
                open={calendarOpen}
                title="Tambah Kalender Libur"
                description="Hari libur, cuti bersama, atau minggu lembur."
                submitLabel="Tambah Kalender"
                processing={calendarForm.processing}
                onClose={closeCalendarForm}
                onSubmit={submitCalendar}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Tanggal"
                        htmlFor="calendar-date"
                        error={calendarForm.errors.calendar_date}
                    >
                        <input
                            id="calendar-date"
                            className="input"
                            type="date"
                            value={calendarForm.data.calendar_date}
                            onChange={(e) =>
                                calendarForm.setData(
                                    'calendar_date',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Nama hari"
                        htmlFor="calendar-name"
                        error={calendarForm.errors.name}
                    >
                        <input
                            id="calendar-name"
                            className="input"
                            placeholder="cth. Idul Fitri"
                            value={calendarForm.data.name}
                            onChange={(e) =>
                                calendarForm.setData('name', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Jenis hari"
                        htmlFor="calendar-type"
                        error={calendarForm.errors.day_type}
                    >
                        <select
                            id="calendar-type"
                            className="select"
                            value={calendarForm.data.day_type}
                            onChange={(e) =>
                                calendarForm.setData('day_type', e.target.value)
                            }
                        >
                            <option value="LIBUR">Libur</option>
                            <option value="CUTI">Cuti</option>
                            <option value="MINGGU_LEMBUR">Minggu Lembur</option>
                        </select>
                    </Field>
                </div>
            </FormDialog>

            <ConfirmDialog
                open={calendarToDelete !== null}
                title="Hapus kalender ini?"
                description={
                    calendarToDelete
                        ? `${calendarToDelete.calendar_date} · ${calendarToDelete.name}`
                        : undefined
                }
                confirmLabel="Hapus Kalender"
                tone="danger"
                processing={deleting}
                onConfirm={confirmDeleteCalendar}
                onClose={() => setCalendarToDelete(null)}
            />
        </AuthenticatedLayout>
    );
}
