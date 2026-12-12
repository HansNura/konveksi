export default function TablePagination({
    page,
    pageCount,
    total,
    perPage,
    start,
    onPageChange,
    onPerPageChange,
    label = 'baris',
}: {
    page: number;
    pageCount: number;
    total: number;
    perPage: number;
    start: number;
    onPageChange: (page: number) => void;
    onPerPageChange?: (perPage: number) => void;
    label?: string;
}) {
    const from = total === 0 ? 0 : start + 1;
    const to = Math.min(start + perPage, total);

    return (
        <div className="table-pager">
            <div className="flex flex-wrap items-center gap-2">
                <span className="table-pager-info">
                    Menampilkan {from}–{to} dari {total.toLocaleString('id-ID')}{' '}
                    {label}
                </span>
                {onPerPageChange && (
                    <label className="t-muted flex items-center gap-1.5 text-[11px]">
                        Baris
                        <select
                            className="select !h-8 !min-h-0 w-auto !py-0 text-[11px]"
                            value={perPage}
                            onChange={(event) =>
                                onPerPageChange(Number(event.target.value))
                            }
                        >
                            {[25, 50, 100].map((option) => (
                                <option key={option} value={option}>
                                    {option}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
            </div>
            {total > perPage && (
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        className="btn btn-soft btn-xs"
                        disabled={page <= 1}
                        onClick={() => onPageChange(page - 1)}
                    >
                        Sebelumnya
                    </button>
                    <span className="num t-body px-2 text-[11px] font-semibold">
                        {page} / {pageCount}
                    </span>
                    <button
                        type="button"
                        className="btn btn-soft btn-xs"
                        disabled={page >= pageCount}
                        onClick={() => onPageChange(page + 1)}
                    >
                        Berikutnya
                    </button>
                </div>
            )}
        </div>
    );
}
