import { Pagination } from '@ds/index';

/** Page-level footer for list pages: result count on the left, pagination on the right (only when there is more than one page). Sits at the bottom of the page, outside the table. */
export function ListFooter({ from, to, total, page, pageCount, onPage, noun }: { from: number; to: number; total: number; page: number; pageCount: number; onPage: (page: number) => void; noun: string }) {
  return <footer className="list-footer">
    <span className="page-footnote">{total ? `Showing ${from}–${to} of ${total} ${noun}` : `No ${noun}`}</span>
    {pageCount > 1 && <Pagination type="numbers" goTo={false} page={page} pageCount={pageCount} onChange={onPage} />}
  </footer>;
}
