import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
  Button, ToggleButton, Input, Textarea, Checkbox, Radio, Toggle, Select, Dropdown, Slider, NumberStepper, OtpInput, Calendar, TimePicker, Menu, Dropzone, FileItem,
} from '../src/design-system';

describe('Button', () => {
  it('renders a label and fires onClick', async () => {
    const onClick = vi.fn(); render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' })); expect(onClick).toHaveBeenCalledTimes(1);
  });
  it('is inert when disabled or loading, and marks aria-busy', async () => {
    const onClick = vi.fn(); const { rerender } = render(<Button disabled onClick={onClick}>A</Button>);
    await userEvent.click(screen.getByRole('button')); expect(onClick).not.toHaveBeenCalled();
    rerender(<Button loading onClick={onClick}>A</Button>);
    expect(screen.getByRole('button')).toBeDisabled(); expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true'); expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });
  it('applies variant/size classes and icon-only layout', () => {
    render(<Button variant="destructive" size="lg" icon="plus" aria-label="Add" />);
    const b = screen.getByRole('button', { name: 'Add' });
    expect(b).toHaveClass('ui-btn--destructive', 'ui-btn--lg', 'ui-btn--icon-only');
  });
  it('defaults the icon to leading with a label and respects trailing', () => {
    const order = (c: HTMLElement) => [...c.querySelector('button')!.children].filter((e) => !e.classList.contains('ui-btn__glow')).map((e) => e.tagName.toLowerCase());
    const { container, rerender } = render(<Button icon="plus">Go</Button>);
    expect(order(container)).toEqual(['svg', 'span']);
    rerender(<Button icon="plus" iconPosition="trailing">Go</Button>);
    expect(order(container)).toEqual(['span', 'svg']);
  });
  it('submits forms only when htmlType="submit"', async () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    render(<form onSubmit={onSubmit}><Button>No</Button></form>);
    await userEvent.click(screen.getByText('No')); expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('ToggleButton', () => {
  it('exposes aria-pressed and reports the next state', async () => {
    const fn = vi.fn(); render(<ToggleButton selected={false} onSelectedChange={fn}>PDF</ToggleButton>);
    const b = screen.getByRole('button', { name: 'PDF' }); expect(b).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(b); expect(fn).toHaveBeenCalledWith(true);
  });
});

describe('Input / Textarea', () => {
  it('associates label and hint, and flags errors', () => {
    render(<Input label="Email" hint="We never share it" status="error" />);
    const el = screen.getByLabelText('Email'); expect(el).toHaveAttribute('aria-invalid', 'true');
    expect(el.getAttribute('aria-describedby')).toBeTruthy(); expect(screen.getByText('We never share it')).toHaveClass('is-error');
  });
  it('shows (optional) / * markers', () => {
    const { rerender } = render(<Input label="A" optional />); expect(screen.getByText('(optional)')).toBeInTheDocument();
    rerender(<Input label="A" required />); expect(screen.getByText('*')).toBeInTheDocument(); expect(screen.queryByText('(optional)')).toBeNull();
  });
  it('disables the control and the label colour state', () => {
    render(<Input label="A" disabled />); expect(screen.getByLabelText('A')).toBeDisabled(); expect(screen.getByText('A')).toHaveClass('is-disabled');
  });
  it('renders leading/trailing slots', () => {
    render(<Input label="U" leadingText="https://" trailingText="USD" />); expect(screen.getByText('https://')).toBeInTheDocument(); expect(screen.getByText('USD')).toBeInTheDocument();
  });
  it('Textarea counts words against the limit', async () => {
    render(<Textarea label="Bio" maxWords={50} />);
    await userEvent.type(screen.getByLabelText('Bio'), 'one two three'); expect(screen.getByText('3 / 50 words')).toBeInTheDocument();
  });
});

describe('Selection controls', () => {
  it('Checkbox toggles and supports indeterminate', async () => {
    const { rerender } = render(<Checkbox label="Agree" />); const c = screen.getByLabelText('Agree') as HTMLInputElement;
    await userEvent.click(c); expect(c.checked).toBe(true);
    rerender(<Checkbox label="Agree" indeterminate />); expect((screen.getByLabelText('Agree') as HTMLInputElement).indeterminate).toBe(true);
  });
  it('Radio is exclusive within a group', async () => {
    render(<><Radio name="g" label="A" /><Radio name="g" label="B" /></>);
    await userEvent.click(screen.getByLabelText('A')); await userEvent.click(screen.getByLabelText('B'));
    expect((screen.getByLabelText('A') as HTMLInputElement).checked).toBe(false); expect((screen.getByLabelText('B') as HTMLInputElement).checked).toBe(true);
  });
  it('Toggle is a switch and flips', async () => {
    render(<Toggle label="Alerts" />); const t = screen.getByRole('switch', { name: 'Alerts' }) as HTMLInputElement;
    await userEvent.click(t); expect(t.checked).toBe(true);
  });
  it('disabled controls cannot be changed', async () => {
    render(<Checkbox label="X" disabled />); await userEvent.click(screen.getByLabelText('X')); expect((screen.getByLabelText('X') as HTMLInputElement).checked).toBe(false);
  });
});

const OPTS = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma' }];

describe('Select', () => {
  it('opens, picks a single value and closes', async () => {
    const onChange = vi.fn(); render(<Select label="Pick" options={OPTS} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Pick' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Beta' }));
    expect(onChange).toHaveBeenCalledWith('b');
    await waitFor(() => expect(screen.queryByRole('menuitem')).toBeNull()); // popover plays its exit before unmounting
    expect(screen.getByText('Beta')).toBeInTheDocument();
  });
  it('multi adds removable tags', async () => {
    render(<Select type="multi" label="Pick" options={OPTS} />);
    await userEvent.click(screen.getByRole('button', { name: 'Pick' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Alpha' }));
    expect(screen.getAllByText('Alpha').length).toBeGreaterThan(0);
    await userEvent.click(screen.getAllByRole('button', { name: 'Remove' })[0]);
  });
  it('search filters and shows the empty state', async () => {
    render(<Select type="search" label="Find" options={OPTS} emptyTitle="Nothing" />);
    const box = screen.getByRole('combobox'); await userEvent.click(box); await userEvent.type(box, 'ga');
    expect(await screen.findByRole('menuitem', { name: 'Gamma' })).toBeInTheDocument(); expect(screen.queryByRole('menuitem', { name: 'Alpha' })).toBeNull();
    await userEvent.type(box, 'zzz'); expect(await screen.findByText('Nothing')).toBeInTheDocument();
  });
  it('does not open when disabled', async () => {
    render(<Select label="Pick" options={OPTS} disabled />); await userEvent.click(screen.getByRole('button', { name: 'Pick' })); expect(screen.queryByRole('menuitem')).toBeNull();
  });
});

describe('Dropdown', () => {
  it('shows the count badge only when applied', () => {
    const { rerender } = render(<Dropdown count={2} />); expect(screen.queryByText('2')).toBeNull();
    rerender(<Dropdown applied count={2} />); expect(screen.getByText('2')).toBeInTheDocument();
  });
  it('reflects open state in aria-expanded', () => { render(<Dropdown open />); expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true'); });
});

describe('Slider', () => {
  it('moves with arrow keys, Home and End and snaps to step', () => {
    const fn = vi.fn(); render(<Slider defaultValue={50} step={5} onChange={fn} aria-label="Vol" />);
    const k = screen.getByRole('slider'); fireEvent.keyDown(k, { key: 'ArrowRight' }); expect(fn).toHaveBeenLastCalledWith(55);
    fireEvent.keyDown(k, { key: 'End' }); expect(fn).toHaveBeenLastCalledWith(100); fireEvent.keyDown(k, { key: 'Home' }); expect(fn).toHaveBeenLastCalledWith(0);
  });
  it('range thumbs cannot cross', () => {
    const fn = vi.fn(); render(<Slider type="range" defaultValue={[40, 60]} onChange={fn} aria-label="R" />);
    const [lo] = screen.getAllByRole('slider'); fireEvent.keyDown(lo, { key: 'End' }); expect(fn).toHaveBeenLastCalledWith([60, 60]);
  });
  it('is not draggable when disabled', () => { render(<Slider defaultValue={50} disabled />); expect(screen.getByRole('slider')).toBeDisabled(); });
});

describe('NumberStepper', () => {
  it('respects min and max', async () => {
    render(<NumberStepper label="Guests" min={1} max={2} defaultValue={1} />);
    expect(screen.getByLabelText('Decrease')).toBeDisabled(); await userEvent.click(screen.getByLabelText('Increase'));
    expect(screen.getByText('2')).toBeInTheDocument(); expect(screen.getByLabelText('Increase')).toBeDisabled();
  });
});

describe('OtpInput', () => {
  function Host({ length = 4 }: { length?: 4 | 6 }) { const [v, setV] = useState(''); return <><OtpInput length={length} value={v} onChange={setV} /><output>{v}</output></>; }
  it('types digits, advances focus and ignores letters', async () => {
    render(<Host />); const cells = screen.getAllByLabelText(/Digit/);
    await userEvent.type(cells[0], '4'); expect(cells[1]).toHaveFocus(); await userEvent.type(cells[1], 'x'); expect(screen.getByRole('status')).toHaveTextContent('4');
  });
  it('accepts a pasted code', async () => {
    render(<Host length={6} />); const cells = screen.getAllByLabelText(/Digit/); expect(cells).toHaveLength(6);
    cells[0].focus(); await userEvent.paste('123456'); expect(screen.getByRole('status')).toHaveTextContent('123456');
  });
});

describe('Calendar / TimePicker / Menu', () => {
  it('selects a single date and navigates months', async () => {
    const fn = vi.fn(); render(<Calendar month={new Date(2026, 9, 1)} onChange={fn} />);
    expect(screen.getByText('October 2026')).toBeInTheDocument(); await userEvent.click(screen.getByLabelText('Next month')); expect(screen.getByText('November 2026')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: '15' })[0]); expect((fn.mock.calls[0][0] as Date).getDate()).toBe(15);
  });
  it('range mode orders start/end', async () => {
    const fn = vi.fn(); render(<Calendar mode="range" month={new Date(2026, 9, 1)} onChange={fn} />);
    await userEvent.click(screen.getAllByRole('button', { name: '20' })[0]); await userEvent.click(screen.getAllByRole('button', { name: '10' })[0]);
    const [a, b] = fn.mock.calls.at(-1)![0] as Date[]; expect(a.getDate()).toBe(10); expect(b.getDate()).toBe(20);
  });
  it('Calendar weeks start on Monday', () => { render(<Calendar />); expect(screen.getByText('Mo').nextSibling).toHaveTextContent('Tu'); });
  it('TimePicker applies the chosen 12h time', async () => {
    const fn = vi.fn(); render(<TimePicker onApply={fn} />);
    await userEvent.click(screen.getByRole('button', { name: '03' })); await userEvent.click(screen.getByRole('button', { name: '30' })); await userEvent.click(screen.getByRole('button', { name: 'PM' })); await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(fn).toHaveBeenCalledWith({ hour: 3, minute: 30, period: 'PM' });
  });
  it('TimePicker 24h has no period column', () => { render(<TimePicker format="24h" />); expect(screen.queryByRole('button', { name: 'PM' })).toBeNull(); expect(screen.getByRole('button', { name: '23' })).toBeInTheDocument(); });
  it('Menu radio marks the active item and reports changes', async () => {
    const fn = vi.fn(); render(<Menu type="radio" items={OPTS} value="b" onChange={fn} />);
    expect(screen.getByRole('menuitemradio', { name: 'Beta' })).toHaveAttribute('aria-checked', 'true'); await userEvent.click(screen.getByRole('menuitemradio', { name: 'Gamma' })); expect(fn).toHaveBeenCalledWith('c');
  });
  it('Menu checkbox-search filters by query', async () => {
    render(<Menu type="checkbox-search" items={OPTS} value={[]} />); await userEvent.type(screen.getByPlaceholderText('Search'), 'be');
    expect(screen.getByRole('option', { name: 'Beta' })).toBeInTheDocument(); expect(screen.queryByRole('option', { name: 'Alpha' })).toBeNull();
  });
  it('disabled menu items are not clickable', async () => {
    const fn = vi.fn(); render(<Menu items={[{ value: 'x', label: 'X', disabled: true }]} onChange={fn} />); await userEvent.click(screen.getByRole('menuitem')); expect(fn).not.toHaveBeenCalled();
  });
});

describe('Dropzone / FileItem', () => {
  it('reports selected files', () => {
    const fn = vi.fn(); const { container } = render(<Dropzone onFiles={fn} />);
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' }); fireEvent.change(container.querySelector('input[type=file]')!, { target: { files: [file] } });
    expect(fn).toHaveBeenCalledWith([file]);
  });
  it('accepts dropped files unless disabled', () => {
    const fn = vi.fn(); const { container, rerender } = render(<Dropzone onFiles={fn} />); const file = new File(['x'], 'a.pdf');
    fireEvent.drop(container.firstElementChild!, { dataTransfer: { files: [file] } }); expect(fn).toHaveBeenCalledTimes(1);
    rerender(<Dropzone onFiles={fn} disabled />); fireEvent.drop(container.firstElementChild!, { dataTransfer: { files: [file] } }); expect(fn).toHaveBeenCalledTimes(1);
  });
  it('FileItem offers retry on error and cancel while uploading', async () => {
    const retry = vi.fn(), cancel = vi.fn();
    const { rerender } = render(<FileItem state="error" name="a.pdf" onRetry={retry} />); await userEvent.click(screen.getByLabelText('Retry upload')); expect(retry).toHaveBeenCalled();
    rerender(<FileItem state="uploading" name="a.pdf" progress={40} onRemove={cancel} />); await userEvent.click(screen.getByLabelText('Cancel upload')); expect(cancel).toHaveBeenCalled(); expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
  });
});
