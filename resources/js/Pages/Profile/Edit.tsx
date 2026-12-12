import PageHeader from '@/Components/ui/PageHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageProps } from '@/types';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({
    mustVerifyEmail,
    status,
}: PageProps<{ mustVerifyEmail: boolean; status?: string }>) {
    return (
        <AuthenticatedLayout>
            <Head title="Profil & Pengaturan" />

            <PageHeader
                breadcrumb={[{ label: 'Sistem' }, { label: 'Profil' }]}
                title="Profil & pengaturan"
                subtitle="Kelola informasi akun, kata sandi, dan keamanan."
            />

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                <section className="card p-5 sm:p-6">
                    <UpdateProfileInformationForm
                        mustVerifyEmail={mustVerifyEmail}
                        status={status}
                    />
                </section>

                <div className="space-y-5">
                    <section className="card p-5 sm:p-6">
                        <UpdatePasswordForm />
                    </section>

                    <section className="card p-5 sm:p-6">
                        <DeleteUserForm />
                    </section>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
