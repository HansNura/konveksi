export function localDate(date = new Date()): string {
    const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return shifted.toISOString().slice(0, 10);
}

export function today(): string {
    return localDate();
}

export function firstOfMonth(): string {
    const date = new Date();
    date.setDate(1);
    return localDate(date);
}
