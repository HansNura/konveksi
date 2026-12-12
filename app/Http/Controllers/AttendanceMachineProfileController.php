<?php

namespace App\Http\Controllers;

use App\Models\AttendanceMachineProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AttendanceMachineProfileController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);

        AttendanceMachineProfile::create($data);

        return back()->with('success', 'Profil mesin disimpan.');
    }

    public function update(Request $request, AttendanceMachineProfile $profile): RedirectResponse
    {
        $profile->update($this->validated($request, $profile));

        return back()->with('success', 'Profil mesin diperbarui.');
    }

    public function destroy(AttendanceMachineProfile $profile): RedirectResponse
    {
        $profile->delete();

        return back()->with('success', 'Profil mesin dihapus.');
    }

    private function validated(Request $request, ?AttendanceMachineProfile $profile = null): array
    {
        return $request->validate([
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('attendance_machine_profiles', 'name')->ignore($profile?->id),
            ],
            'pin_column' => ['required', 'string', 'max:50'],
            'datetime_column' => ['required', 'string', 'max:50'],
            'status_column' => ['nullable', 'string', 'max:50'],
            'date_format' => ['required', 'in:auto,d/m/Y,m/d/Y'],
        ]);
    }
}
