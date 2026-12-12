export type ToastKind = 'info' | 'ok' | 'warn' | 'bad';

export type ToastPayload = {
    message: string;
    kind?: ToastKind;
};

export const TOAST_EVENT = 'konveksi:toast';

export function toast(message: string, kind: ToastKind = 'info'): void {
    window.dispatchEvent(
        new CustomEvent<ToastPayload>(TOAST_EVENT, {
            detail: { message, kind },
        }),
    );
}
