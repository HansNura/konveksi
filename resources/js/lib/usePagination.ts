import { useEffect, useMemo, useState } from 'react';

export function usePagination<T>(rows: T[], initialPerPage = 25) {
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(initialPerPage);
    const pageCount = Math.max(1, Math.ceil(rows.length / perPage));

    useEffect(() => {
        setPage(1);
    }, [rows.length, perPage]);

    useEffect(() => {
        if (page > pageCount) setPage(pageCount);
    }, [page, pageCount]);

    const start = (page - 1) * perPage;
    const paged = useMemo(
        () => rows.slice(start, start + perPage),
        [rows, start, perPage],
    );

    return {
        page,
        setPage,
        pageCount,
        total: rows.length,
        perPage,
        setPerPage,
        paged,
        start,
    };
}
