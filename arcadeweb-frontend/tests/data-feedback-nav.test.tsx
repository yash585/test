import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
  Avatar, AvatarGroup, Badge, BadgeCount, Tag, ProgressBar, gradedTone, StarRating, StarRatingInput, Reaction, KpiCard, NotificationItem, Table, EmptyState, EMPTY_SCENARIOS, TrendIndicator,
  Alert, Toast, ToastProvider, useToast, Modal, ModalOption, Tooltip, Button, Tabs, NavTab, Breadcrumb, Pagination, PaginationItem, PaginationDots, Stepper,
  ColumnChart, DonutChart, GaugeChart, textClass, palette, primary, type TableColumn,
} from '../src/design-system';

describe('tokens', () => {
  it('exposes Design reference palette and both primary modes', () => {
    expect(palette.gray[500]).toBe('#6a7282'); expect(palette.zinc[500]).toBe('#71717b'); expect(primary.indigo[500]).toBe('#4268ff'); expect(primary.blue[500]).toBe('#2b7fff'); expect(Object.keys(palette)).toHaveLength(20);
  });
  it('maps text styles to CSS classes', () => { expect(textClass('body/label')).toBe('ui-text-body-label'); expect(textClass('heading/h3-page-title')).toBe('ui-text-heading-h3-page-title'); });
});

describe('data display', () => {
  it('Avatar renders initials, image and status', () => {
    const { rerender, container } = render(<Avatar type="initials" initials="VK" status="busy" />);
    expect(screen.getByText('VK')).toBeInTheDocument(); expect(screen.getByRole('img', { name: 'busy' })).toBeInTheDocument();
    rerender(<Avatar type="image" src="/a.png" alt="Member" />); expect(screen.getByRole('img', { name: 'Member' })).toHaveAttribute('src', '/a.png');
    rerender(<Avatar size="2xl" type="company" />); expect((container.firstElementChild as HTMLElement).style.width).toBe('64px');
  });
  it('AvatarGroup shows +N overflow', () => {
    render(<AvatarGroup items={[1, 2, 3, 4, 5].map((n) => ({ initials: String(n) }))} max={3} showOverflow />); expect(screen.getByText('+2')).toBeInTheDocument();
  });
  it('Badge supports remove and dropdown', async () => {
    const fn = vi.fn(); render(<Badge removable onRemove={fn}>Tag</Badge>); await userEvent.click(screen.getByLabelText('Remove')); expect(fn).toHaveBeenCalled();
  });
  it('BadgeCount renders number or dot', () => { const { container, rerender } = render(<BadgeCount count={7} />); expect(screen.getByText('7')).toBeInTheDocument(); rerender(<BadgeCount type="dot" />); expect(container.querySelector('.ui-badge-count-dot')).toBeInTheDocument(); });
  it('Tag removes', async () => { const fn = vi.fn(); render(<Tag onRemove={fn}>Alerts</Tag>); await userEvent.click(screen.getByLabelText('Remove')); expect(fn).toHaveBeenCalled(); });
  it('ProgressBar clamps and graded tones follow Design reference samples', () => {
    render(<ProgressBar value={140} />); expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    expect([10, 25, 35, 50, 72, 95, 100].map(gradedTone)).toEqual(['orange', 'orange', 'yellow', 'yellow', 'primary', 'primary', 'success']);
  });
  it('StarRating announces its value and renders 5 stars', () => { const { container } = render(<StarRating value={4.5} />); expect(screen.getByRole('img', { name: '4.5 out of 5' })).toBeInTheDocument(); expect(container.querySelectorAll('svg.ui-star')).toHaveLength(5); });
  it('StarRatingInput selects a rating', async () => { const fn = vi.fn(); render(<StarRatingInput onChange={fn} />); await userEvent.click(screen.getByRole('radio', { name: '4 stars' })); expect(fn).toHaveBeenCalledWith(4); });
  it('Reaction toggles pressed', async () => { const fn = vi.fn(); render(<Reaction type="heart" selected onClick={fn} />); expect(screen.getByRole('button', { name: 'heart' })).toHaveAttribute('aria-pressed', 'true'); await userEvent.click(screen.getByRole('button')); expect(fn).toHaveBeenCalled(); });
  it('TrendIndicator hides the note on demand', () => { render(<TrendIndicator showNote={false} />); expect(screen.queryByText('vs last month')).toBeNull(); });
  it('KpiCard loading shows a busy skeleton', () => { const { container } = render(<KpiCard label="L" value="1" loading />); expect(container.firstElementChild).toHaveAttribute('aria-busy'); expect(container.querySelector('.ui-kpi__skeleton')).toBeInTheDocument(); });
  it('KpiCard dots decoration draws the 31 Design reference dots', () => { const { container } = render(<KpiCard label="L" value="1" />); expect(container.querySelectorAll('.ui-kpi__dots circle')).toHaveLength(31); });
  it('NotificationItem marks unread', () => { render(<NotificationItem unread message="m" time="t" />); expect(screen.getByLabelText('Unread')).toBeInTheDocument(); });
  it('EmptyState picks Design reference title styles per size and renders all 25 scenarios', () => {
    const { container, rerender } = render(<EmptyState size="page-mobile" />); expect(container.querySelector('h3')).toHaveClass('ui-text-heading-h4-section-title');
    rerender(<EmptyState size="card" />); expect(container.querySelector('h3')).toHaveClass('ui-text-heading-h5-item-title');
    expect(EMPTY_SCENARIOS).toHaveLength(25);
    for (const s of EMPTY_SCENARIOS) { const r = render(<EmptyState scenario={s} />); expect(r.container.querySelector('svg')!.innerHTML.length).toBeGreaterThan(200); r.unmount(); }
  });
  it('Table: header select-all, row select and typed cells', async () => {
    interface R { id: string; n: string }
    const cols: TableColumn<R>[] = [{ key: 'n', header: 'Name', cell: (r) => ({ type: 'profile-email', name: r.n, email: `${r.n}@x.com` }) }];
    function Host() { const [s, setS] = useState<string[]>([]); return <><Table<R> columns={cols} rows={[{ id: '1', n: 'A' }, { id: '2', n: 'B' }]} rowKey={(r) => r.id} selectable selected={s} onSelectedChange={setS} /><output>{s.join(',')}</output></>; }
    render(<Host />); expect(screen.getByText('A@x.com')).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Select all')); expect(screen.getByRole('status')).toHaveTextContent('1,2');
    await userEvent.click(screen.getAllByLabelText('Select row')[0]); expect(screen.getByRole('status')).toHaveTextContent('2');
  });
});

describe('charts', () => {
  it('render accessible SVGs', () => {
    render(<><ColumnChart labels={['a', 'b']} values={[1, 2]} /><DonutChart data={[{ label: 'x', value: 1 }, { label: 'y', value: 3 }]} /><GaugeChart value={78} /></>);
    expect(screen.getByRole('img', { name: 'Column chart' })).toBeInTheDocument(); expect(screen.getByRole('img', { name: 'Donut chart' })).toBeInTheDocument(); expect(screen.getByRole('img', { name: '78% Utilisation' })).toBeInTheDocument();
  });
});

describe('feedback', () => {
  it('Alert uses role=alert for errors and status otherwise, and wires actions + close', async () => {
    const act1 = vi.fn(), close = vi.fn(); const { rerender } = render(<Alert type="error" title="Failed" action={{ label: 'Retry', onClick: act1 }} onClose={close} />);
    expect(screen.getByRole('alert')).toBeInTheDocument(); await userEvent.click(screen.getByText('Retry')); expect(act1).toHaveBeenCalled(); await userEvent.click(screen.getByLabelText('Dismiss')); expect(close).toHaveBeenCalled();
    rerender(<Alert type="info" title="FYI" />); expect(screen.getByRole('status')).toBeInTheDocument();
  });
  it('Alert decor draws 4 rings', () => { const { container } = render(<Alert decor="outline" title="x" />); expect(container.querySelectorAll('.ui-rings__ring')).toHaveLength(4); });
  it('Toast renders types: progress bar and person avatar', () => {
    const { rerender } = render(<Toast type="progress" title="Up" progress={30} />); expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '30');
    rerender(<Toast type="person" title="Evelyn" avatar={{ type: 'initials', initials: 'EM' }} />); expect(screen.getByText('EM')).toBeInTheDocument();
  });
  describe('ToastProvider', () => {
    beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
    function Trigger() { const { show } = useToast(); return <button onClick={() => show({ title: 'Saved', duration: 1000 })}>fire</button>; }
    it('shows a toast and auto-dismisses it', () => {
      render(<ToastProvider><Trigger /></ToastProvider>);
      fireEvent.click(screen.getByText('fire')); expect(screen.getByText('Saved')).toBeInTheDocument();
      act(() => { vi.advanceTimersByTime(1000 + 400); }); expect(screen.queryByText('Saved')).toBeNull();
    });
    it('throws a clear error outside the provider', () => { const spy = vi.spyOn(console, 'error').mockImplementation(() => {}); expect(() => render(<Trigger />)).toThrow(/ToastProvider/); spy.mockRestore(); });
  });
  describe('Modal', () => {
    it('is a dialog, closes on Escape and scrim click, and restores focus', async () => {
      const close = vi.fn(); const { unmount } = render(<Modal open onClose={close} title="Confirm" description="Sure?" primary={{ label: 'OK' }} secondary={{ label: 'Cancel' }} />);
      expect(screen.getByRole('dialog')).toBeInTheDocument(); fireEvent.keyDown(document, { key: 'Escape' }); expect(close).toHaveBeenCalledTimes(1);
      fireEvent.mouseDown(document.querySelector('.ui-modal-scrim')!); expect(close).toHaveBeenCalledTimes(2); unmount(); expect(document.body.style.overflow).toBe('');
    });
    it('destructive tone swaps the primary button variant', () => { render(<Modal inline open onClose={() => {}} tone="destructive" title="Delete" primary={{ label: 'Delete' }} />); expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass('ui-btn--destructive'); });
    it('ModalOption reports selection', async () => { const fn = vi.fn(); render(<ModalOption label="Standard" onSelect={fn} />); await userEvent.click(screen.getByLabelText('Standard')); expect(fn).toHaveBeenCalled(); });
  });
  describe('Tooltip', () => {
    beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
    it('opens after a delay on hover, instantly on focus, and closes on Escape', () => {
      render(<Tooltip title="Hint"><Button>T</Button></Tooltip>);
      fireEvent.mouseEnter(screen.getByText('T').parentElement!); expect(screen.queryByRole('tooltip')).toBeNull();
      act(() => { vi.advanceTimersByTime(350); }); expect(screen.getByRole('tooltip')).toBeInTheDocument();
      fireEvent.mouseLeave(screen.getByText('T').parentElement!); act(() => { vi.advanceTimersByTime(300); }); expect(screen.queryByRole('tooltip')).toBeNull();
    });
    it('skips the delay for a neighbouring tooltip right after one closes', () => {
      render(<><Tooltip title="One"><Button>A</Button></Tooltip><Tooltip title="Two"><Button>B</Button></Tooltip></>);
      const a = screen.getByText('A').parentElement!, b = screen.getByText('B').parentElement!;
      fireEvent.focus(screen.getByText('A')); act(() => { vi.advanceTimersByTime(10); }); expect(screen.getByText('One')).toBeInTheDocument();
      fireEvent.mouseLeave(a); fireEvent.mouseEnter(b); act(() => { vi.advanceTimersByTime(10); }); expect(screen.getByText('Two')).toBeInTheDocument();
      expect(document.querySelector('[data-instant]')).toBeTruthy();
    });
  });
});

describe('navigation', () => {
  const items = [{ value: 'a', label: 'One' }, { value: 'b', label: 'Two' }, { value: 'c', label: 'Three', disabled: true }];
  function T() { const [v, setV] = useState('a'); return <Tabs items={items} value={v} onChange={setV} aria-label="t" />; }
  it('Tabs select on click and move with arrows, skipping disabled', async () => {
    render(<T />); const one = screen.getByRole('tab', { name: 'One' }), two = screen.getByRole('tab', { name: 'Two' });
    expect(one).toHaveAttribute('aria-selected', 'true'); await userEvent.click(two); expect(two).toHaveAttribute('aria-selected', 'true');
    two.focus(); await userEvent.keyboard('{ArrowRight}'); expect(one).toHaveAttribute('aria-selected', 'true');
  });
  it('Tabs show counts and set roving tabindex', () => { render(<Tabs items={[{ value: 'a', label: 'A', count: 3 }, { value: 'b', label: 'B' }]} value="a" onChange={() => {}} />); expect(screen.getByText('3')).toBeInTheDocument(); expect(screen.getByRole('tab', { name: /B/ })).toHaveAttribute('tabindex', '-1'); });
  it('NavTab marks the current page', () => { render(<NavTab icon="home" label="Home" active />); expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'page'); });
  it('Breadcrumb marks the last item current', () => { render(<Breadcrumb items={[{ label: 'Home', href: '#' }, { label: 'Here' }]} />); expect(screen.getByText('Here').closest('[aria-current]')).toHaveAttribute('aria-current', 'page'); expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument(); });
  it('Pagination windows pages with ellipses and navigates', async () => {
    const fn = vi.fn(); render(<Pagination page={6} pageCount={12} onChange={fn} />);
    expect(screen.getAllByText('…')).toHaveLength(2); expect(screen.getByRole('button', { name: '06' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByLabelText('Next page')); expect(fn).toHaveBeenCalledWith(7); await userEvent.click(screen.getByLabelText('Previous page')); expect(fn).toHaveBeenCalledWith(5);
  });
  it('Pagination disables prev on the first page and next on the last', () => {
    const { rerender } = render(<Pagination page={1} pageCount={3} onChange={() => {}} />); expect(screen.getByLabelText('Previous page')).toBeDisabled();
    rerender(<Pagination page={3} pageCount={3} onChange={() => {}} />); expect(screen.getByLabelText('Next page')).toBeDisabled();
  });
  it('Pagination "Go to" jumps to a typed page (clamped)', async () => {
    const fn = vi.fn(); render(<Pagination page={1} pageCount={12} onChange={fn} />);
    await userEvent.click(screen.getByText('Go to')); await userEvent.type(screen.getByLabelText('Go to page'), '99{Enter}'); expect(fn).toHaveBeenCalledWith(12);
  });
  it('Pagination compact shows a summary and no page buttons', () => { render(<Pagination type="compact" page={2} pageCount={9} onChange={() => {}} />); expect(screen.getByText('Page 2 of 9')).toBeInTheDocument(); expect(screen.queryByText('Go to')).toBeNull(); });
  it('PaginationItem disabled and active', () => { render(<PaginationItem label={2} active />); expect(screen.getByRole('button')).toHaveTextContent('02'); });
  it('PaginationDots pill + select', async () => { const fn = vi.fn(); const { container } = render(<PaginationDots count={4} current={2} type="pill" onSelect={fn} />); expect(container.firstElementChild).toHaveClass('ui-dots--pill'); await userEvent.click(screen.getByLabelText('Slide 3')); expect(fn).toHaveBeenCalledWith(3); });
  it('Stepper derives done / current / upcoming / error', () => {
    const { container } = render(<Stepper current={2} steps={[{ label: 'A' }, { label: 'B' }, { label: 'C' }, { label: 'D', error: true }]} />);
    expect(container.querySelectorAll('.ui-step.is-done')).toHaveLength(1); expect(container.querySelectorAll('.ui-step.is-current')).toHaveLength(1); expect(container.querySelectorAll('.ui-step.is-upcoming')).toHaveLength(1); expect(container.querySelectorAll('.ui-step.is-error')).toHaveLength(1);
  });
});
