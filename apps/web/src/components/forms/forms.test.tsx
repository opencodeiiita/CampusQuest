// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { playSfx } from '../../lib/audio';
import { TagSelector, TextArea, TextInput, TimePicker } from './index';

vi.mock('../../lib/audio', () => ({
  playSfx: vi.fn(),
}));

const SAMPLE_TAGS = [
  'Late Night',
  'Budget',
  'Wi-Fi',
  'Food',
  'Study Spot',
  'Outdoor',
] as const;

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe.each([
  { name: 'TextInput', Field: TextInput },
  { name: 'TextArea', Field: TextArea },
])('$name descriptions', ({ Field }) => {
  it('keeps external instructions and helper text when an error clears', () => {
    const field = (error?: string) => (
      <>
        <p id="guide">Public listing</p>
        <Field label="Address" aria-describedby="guide" error={error} helperText="Include gate" />
      </>
    );
    const { rerender } = render(field('Required'));
    const input = screen.getByRole('textbox', {
      name: 'Address',
      description: /Public listing.*Required.*Include gate/,
    });
    rerender(field());
    expect(screen.queryByRole('alert')).toBeNull();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(screen.getByRole('textbox', { description: 'Public listing Include gate' })).toBe(input);
  });
});

describe('TextInput', () => {
  it('renders with label association and accepts controlled updates', async () => {
    const user = userEvent.setup();
    function Wrapper() {
      const [val, setVal] = useState('');
      return (
        <TextInput
          label="Spot Name"
          placeholder="e.g. Jhalwa Chai Corner"
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
      );
    }

    render(<Wrapper />);
    const input = screen.getByLabelText('Spot Name') as HTMLInputElement;
    expect(input.type).toBe('text');

    await user.type(input, 'Maggi Point');
    expect(input.value).toBe('Maggi Point');
  });

  it('supports uncontrolled number input and ref forwarding', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLInputElement>();

    render(<TextInput ref={ref} label="Avg Cost" type="number" defaultValue="40" />);
    const input = screen.getByLabelText('Avg Cost') as HTMLInputElement;

    expect(ref.current).toBe(input);
    expect(input.type).toBe('number');
    expect(input.value).toBe('40');

    await user.clear(input);
    await user.type(input, '120');
    expect(input.value).toBe('120');
  });

  it('connects helperText and error via aria-describedby and sets aria-invalid', () => {
    render(
      <TextInput
        label="Hostel Gate"
        helperText="Nearest landmark on campus"
        error="Location name is required"
      />,
    );

    const input = screen.getByLabelText('Hostel Gate');
    const errorEl = screen.getByRole('alert');
    const helperEl = screen.getByText('Nearest landmark on campus');

    expect(input.getAttribute('aria-invalid')).toBe('true');
    const describedBy = input.getAttribute('aria-describedby') ?? '';
    expect(describedBy).toContain(errorEl.id);
    expect(describedBy).toContain(helperEl.id);
    expect(errorEl.textContent).toContain('Location name is required');
  });

  it('avoids duplicate IDs across multiple instances and supports disabled state', () => {
    render(
      <>
        <TextInput label="First Field" />
        <TextInput label="Second Field" disabled />
      </>,
    );

    const first = screen.getByLabelText('First Field');
    const second = screen.getByLabelText('Second Field') as HTMLInputElement;

    expect(first.id).not.toBe(second.id);
    expect(second.disabled).toBe(true);
  });
});

describe('TextArea', () => {
  it('renders multiline textarea and updates controlled value', async () => {
    const user = userEvent.setup();
    function Wrapper() {
      const [val, setVal] = useState('');
      return (
        <TextArea
          label="Campus Lore"
          rows={5}
          placeholder="Share the story behind this spot..."
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
      );
    }

    render(<Wrapper />);
    const textarea = screen.getByLabelText('Campus Lore') as HTMLTextAreaElement;
    expect(textarea.rows).toBe(5);

    await user.type(textarea, 'Line one{enter}Line two');
    expect(textarea.value).toBe('Line one\nLine two');
  });

  it('connects error, helperText, disabled state, and ref forwarding', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <TextArea
        ref={ref}
        label="Notes"
        helperText="Max 280 characters"
        error="Description is too short"
        disabled
      />,
    );

    const textarea = screen.getByLabelText('Notes') as HTMLTextAreaElement;
    const errorEl = screen.getByRole('alert');
    const helperEl = screen.getByText('Max 280 characters');

    expect(ref.current).toBe(textarea);
    expect(textarea.disabled).toBe(true);
    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    const describedBy = textarea.getAttribute('aria-describedby') ?? '';
    expect(describedBy).toContain(errorEl.id);
    expect(describedBy).toContain(helperEl.id);
  });
});

describe('TagSelector', () => {
  it('wraps past disabled tags and emits values, not labels, on keyboard activation', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <TagSelector
        label="Facilities"
        options={[
          { label: 'Power', value: 'power' },
          { label: 'Internet', value: 'wifi' },
          { label: 'Parking', value: 'parking', disabled: true },
        ]}
        value={['power']}
        onChange={onChange}
      />,
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Power', pressed: true }),
    );
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Internet', pressed: false }),
    );
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(['power', 'wifi']);
  });

  it('supports multi-select toggling and plays click SFX on valid changes', async () => {
    const user = userEvent.setup();
    function Wrapper() {
      const [selected, setSelected] = useState<string[]>(['Budget']);
      return (
        <TagSelector
          label="Spot Tags"
          options={SAMPLE_TAGS}
          value={selected}
          onChange={setSelected}
        />
      );
    }

    render(<Wrapper />);
    const budget = screen.getByRole('button', { name: /Budget/ });
    const wifi = screen.getByRole('button', { name: /Wi-Fi/ });

    expect(budget.getAttribute('aria-pressed')).toBe('true');
    expect(wifi.getAttribute('aria-pressed')).toBe('false');

    await user.click(wifi);
    expect(wifi.getAttribute('aria-pressed')).toBe('true');
    expect(playSfx).toHaveBeenCalledTimes(1);
    expect(playSfx).toHaveBeenCalledWith('click');

    await user.click(budget);
    expect(budget.getAttribute('aria-pressed')).toBe('false');
    expect(playSfx).toHaveBeenCalledTimes(2);
  });

  it('supports single-select mode', async () => {
    const user = userEvent.setup();
    function Wrapper() {
      const [selected, setSelected] = useState<string[]>([]);
      return (
        <TagSelector
          label="Primary Vibe"
          options={SAMPLE_TAGS}
          value={selected}
          onChange={setSelected}
          multiple={false}
        />
      );
    }

    render(<Wrapper />);
    const food = screen.getByRole('button', { name: /Food/ });
    const outdoor = screen.getByRole('button', { name: /Outdoor/ });

    await user.click(food);
    expect(food.getAttribute('aria-pressed')).toBe('true');

    await user.click(outdoor);
    expect(food.getAttribute('aria-pressed')).toBe('false');
    expect(outdoor.getAttribute('aria-pressed')).toBe('true');

    await user.click(outdoor);
    expect(outdoor.getAttribute('aria-pressed')).toBe('false');
  });

  it('enforces maxSelected, allows deselecting, and skips audio when rejected', async () => {
    const user = userEvent.setup();
    function Wrapper() {
      const [selected, setSelected] = useState<string[]>(['Late Night', 'Budget']);
      return (
        <TagSelector
          label="Top 2 Tags"
          options={SAMPLE_TAGS}
          value={selected}
          onChange={setSelected}
          maxSelected={2}
        />
      );
    }

    render(<Wrapper />);
    const lateNight = screen.getByRole('button', { name: /Late Night/ });
    const wifi = screen.getByRole('button', { name: /Wi-Fi/ });

    await user.click(wifi);
    expect(wifi.getAttribute('aria-pressed')).toBe('false');
    expect(playSfx).not.toHaveBeenCalled();

    await user.click(lateNight);
    expect(lateNight.getAttribute('aria-pressed')).toBe('false');
    expect(playSfx).toHaveBeenCalledTimes(1);

    await user.click(wifi);
    expect(wifi.getAttribute('aria-pressed')).toBe('true');
    expect(playSfx).toHaveBeenCalledTimes(2);
  });

  it('respects disabled selector and disabled options without playing audio', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <TagSelector
        label="Locked Tags"
        options={[
          { value: 'Food', label: 'Food' },
          { value: 'Outdoor', label: 'Outdoor', disabled: true },
        ]}
        value={[]}
        onChange={onChange}
      />,
    );

    const outdoor = screen.getByRole('button', { name: /Outdoor/ }) as HTMLButtonElement;
    expect(outdoor.disabled).toBe(true);
    await user.click(outdoor);
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();

    cleanup();
    render(
      <TagSelector
        label="All Disabled"
        options={SAMPLE_TAGS}
        value={['Budget']}
        onChange={onChange}
        disabled
      />,
    );

    const budget = screen.getByRole('button', { name: /Budget/ }) as HTMLButtonElement;
    expect(budget.disabled).toBe(true);
    await user.click(budget);
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();
  });

  it('supports keyboard navigation and continues working if audio throws', async () => {
    const user = userEvent.setup();
    vi.mocked(playSfx).mockImplementation(() => {
      throw new Error('AudioContext unavailable');
    });

    function Wrapper() {
      const [selected, setSelected] = useState<string[]>([]);
      return (
        <TagSelector
          label="Keyboard Tags"
          options={['Late Night', 'Budget', 'Wi-Fi']}
          value={selected}
          onChange={setSelected}
        />
      );
    }

    render(<Wrapper />);
    const first = screen.getByRole('button', { name: /Late Night/ });
    const second = screen.getByRole('button', { name: /Budget/ });
    const third = screen.getByRole('button', { name: /Wi-Fi/ });

    first.focus();
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(second);

    fireEvent.keyDown(second, { key: 'End' });
    expect(document.activeElement).toBe(third);

    fireEvent.keyDown(third, { key: 'Home' });
    expect(document.activeElement).toBe(first);

    await user.keyboard(' ');
    expect(first.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('TimePicker', () => {
  it('submits only an enabled, valid controlled time and syncs the spinbuttons', () => {
    const onChange = vi.fn();
    const picker = (value: string, disabled = false) => (
      <form aria-label="Schedule">
        <TimePicker
          label="Start"
          name="start"
          value={value}
          disabled={disabled}
          onChange={onChange}
        />
      </form>
    );
    const { rerender } = render(picker('24:00'));
    const form = screen.getByRole<HTMLFormElement>('form', { name: 'Schedule' });
    expect(new FormData(form).get('start')).toBe('');

    rerender(picker('00:59'));
    const hours = screen.getByRole<HTMLInputElement>('spinbutton', {
      name: 'Start hours',
      value: { now: 0, max: 23 },
    });
    const minutes = screen.getByRole<HTMLInputElement>('spinbutton', {
      name: 'Start minutes',
      value: { now: 59, max: 59 },
    });
    expect([hours.value, minutes.value]).toEqual(['00', '59']);
    expect(new FormData(form).getAll('start')).toEqual(['00:59']);
    rerender(picker('00:59', true));
    expect(new FormData(form).has('start')).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('strictly emits HH:MM values such as 09:00 and 23:30', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function Wrapper({ initial = '' }: { initial?: string }) {
      const [time, setTime] = useState(initial);
      return (
        <TimePicker
          label="Opening Time"
          value={time}
          onChange={(next) => {
            onChange(next);
            setTime(next);
          }}
        />
      );
    }

    render(<Wrapper />);
    const hours = screen.getByLabelText('Opening Time hours') as HTMLInputElement;
    const minutes = screen.getByLabelText('Opening Time minutes') as HTMLInputElement;

    await user.type(hours, '09');
    expect(hours.value).toBe('09');
    expect(onChange).not.toHaveBeenCalled();

    await user.type(minutes, '00');
    expect(onChange).toHaveBeenLastCalledWith('09:00');
    expect(hours.value).toBe('09');
    expect(minutes.value).toBe('00');

    await user.clear(hours);
    await user.clear(minutes);
    onChange.mockClear();

    await user.type(hours, '23');
    await user.type(minutes, '30');
    expect(onChange).toHaveBeenLastCalledWith('23:30');
  });

  it('pads single-digit input on blur and never emits incomplete or invalid values', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function Wrapper() {
      const [time, setTime] = useState('');
      return (
        <TimePicker
          label="Closing Time"
          value={time}
          onChange={(next) => {
            onChange(next);
            setTime(next);
          }}
        />
      );
    }

    render(<Wrapper />);
    const hours = screen.getByLabelText('Closing Time hours') as HTMLInputElement;
    const minutes = screen.getByLabelText('Closing Time minutes') as HTMLInputElement;

    // Invalid hour 25 is rejected; only '2' stays
    await user.type(hours, '25');
    expect(hours.value).toBe('2');
    expect(onChange).not.toHaveBeenCalled();

    // Blur pads '2' -> '02', still no minutes so nothing emitted
    fireEvent.blur(hours);
    expect(hours.value).toBe('02');
    expect(onChange).not.toHaveBeenCalled();

    // Invalid minute 65 is rejected; only '6' stays
    await user.type(minutes, '65');
    expect(minutes.value).toBe('6');
    expect(onChange).not.toHaveBeenCalled();

    // Blur pads '6' -> '06' and emits valid '02:06'
    fireEvent.blur(minutes);
    expect(minutes.value).toBe('06');
    expect(onChange).toHaveBeenLastCalledWith('02:06');
  });

  it('clears value and resets segments when Clear button is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function Wrapper() {
      const [time, setTime] = useState('18:30');
      return (
        <TimePicker
          label="Open From"
          value={time}
          onChange={(next) => {
            onChange(next);
            setTime(next);
          }}
        />
      );
    }

    render(<Wrapper />);
    const hours = screen.getByLabelText('Open From hours') as HTMLInputElement;
    const minutes = screen.getByLabelText('Open From minutes') as HTMLInputElement;
    const clearBtn = screen.getByRole('button', { name: 'Clear Open From' });

    await user.click(clearBtn);
    expect(onChange).toHaveBeenLastCalledWith('');
    expect(hours.value).toBe('');
    expect(minutes.value).toBe('');
  });

  it('supports keyboard arrow stepping, segment navigation, and quick presets', async () => {
    const user = userEvent.setup();
    const emitted: string[] = [];

    function Wrapper() {
      const [time, setTime] = useState('23:59');
      return (
        <TimePicker
          label="Shift Start"
          value={time}
          onChange={(next) => {
            emitted.push(next);
            setTime(next);
          }}
        />
      );
    }

    render(<Wrapper />);
    const hours = screen.getByLabelText('Shift Start hours') as HTMLInputElement;
    const minutes = screen.getByLabelText('Shift Start minutes') as HTMLInputElement;

    hours.focus();
    fireEvent.keyDown(hours, { key: 'ArrowUp' });
    expect(emitted[emitted.length - 1]).toBe('00:59');

    minutes.focus();
    fireEvent.keyDown(minutes, { key: 'ArrowUp' });
    expect(emitted[emitted.length - 1]).toBe('00:00');

    fireEvent.keyDown(minutes, { key: 'ArrowDown' });
    expect(emitted[emitted.length - 1]).toBe('00:59');

    // ArrowLeft from start of minutes moves focus to hours
    minutes.setSelectionRange(0, 0);
    fireEvent.keyDown(minutes, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(hours);

    // Quick controls popover
    const toggleBtn = screen.getByRole('button', { name: 'Toggle quick time controls for Shift Start' });
    await user.click(toggleBtn);
    const preset = screen.getByRole('button', { name: '21:30' });
    await user.click(preset);
    expect(emitted[emitted.length - 1]).toBe('21:30');
  });

  it('renders error state and disabled state with proper accessibility attributes', () => {
    const onChange = vi.fn();
    render(
      <TimePicker
        label="Gate Hours"
        value="12:45"
        onChange={onChange}
        helperText="24-hour IST format"
        error="Closing time must be after opening time"
        disabled
      />,
    );

    const hours = screen.getByLabelText('Gate Hours hours') as HTMLInputElement;
    const minutes = screen.getByLabelText('Gate Hours minutes') as HTMLInputElement;
    const clearBtn = screen.getByRole('button', { name: 'Clear Gate Hours' }) as HTMLButtonElement;
    const errorEl = screen.getByRole('alert');
    const helperEl = screen.getByText('24-hour IST format');

    expect(hours.disabled).toBe(true);
    expect(minutes.disabled).toBe(true);
    expect(clearBtn.disabled).toBe(true);
    expect(hours.getAttribute('aria-invalid')).toBe('true');
    expect(hours.getAttribute('aria-describedby')).toContain(errorEl.id);
    expect(hours.getAttribute('aria-describedby')).toContain(helperEl.id);
  });
});
