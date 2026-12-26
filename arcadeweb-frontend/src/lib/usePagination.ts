import { useState } from 'react';

export const PAGE_SIZE = 10;

/** Client-side paging of an already filtered list. The page clamps if filtering leaves fewer pages. */
export function usePagination<T>(rows: T[], pageSize = PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * pageSize;
  return { page: current, setPage, pageCount, pageRows: rows.slice(start, start + pageSize), from: rows.length ? start + 1 : 0, to: Math.min(start + pageSize, rows.length) };
}
