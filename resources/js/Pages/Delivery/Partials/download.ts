function extractFileName(
    header: string | null | undefined,
    fallback: string,
): string {
    if (!header) return fallback;

    const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1].replace(/["']/g, ''));
        } catch {
            return utf8Match[1].replace(/["']/g, '');
        }
    }

    const plainMatch = header.match(/filename="?([^";]+)"?/i);

    return plainMatch?.[1]?.trim() || fallback;
}

export async function downloadDeliveryPdf(
    url: string,
    deliveryNumber: string,
): Promise<string> {
    const response = await fetch(url, {
        credentials: 'same-origin',
        headers: { Accept: 'application/pdf' },
    });

    if (!response.ok) {
        if (response.status === 403) {
            throw new Error(
                'Tautan PDF sudah kedaluwarsa. Muat ulang halaman lalu coba lagi.',
            );
        }
        if (response.status === 404) {
            throw new Error('PDF Surat Jalan tidak ditemukan.');
        }

        throw new Error(`Download gagal (HTTP ${response.status}).`);
    }

    const blob = await response.blob();
    const fallback = `surat-jalan-${deliveryNumber.replace(/[/\\]/g, '-')}.pdf`;
    const fileName = extractFileName(
        response.headers.get('content-disposition'),
        fallback,
    );
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);

    return fileName;
}
