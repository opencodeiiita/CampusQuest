// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/audio', () => ({
  playSfx: vi.fn(),
}));

import { playSfx } from '../../lib/audio';
import { TagSelector, TextArea, TextInput, TimePicker, type TagOption } from './index';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('TextInput', () => {
  it('associates label, renders helperText, handles controlled typing, and forwards ref', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLInputElement>();
    const onChange = vi.fn();

    function ControlledInput() {
      const [val, setVal] = useState('');
      return (
        <TextInput
          ref={ref}
          label="Place Name"
          helperText="Enter the official canteen name"
          placeholder="e.g. BH-1 Night Canteen"
          value={val}
          onChange={(e) => {
            setVal(e.target.value);
            onChange(e.target.value);
          }}
        />
      );
    }

    render(<ControlledInput />);

    const input = screen.getByLabelText('Place Name') as HTMLInputElement;
    expect(ref.current).toBe(input);
    expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-helper`);
    expect(input.hasAttribute('aria-invalid')).toBe(false);

    await user.type(input, 'Tango');
    expect(input.value).toBe('Tango');
    expect(onChange).toHaveBeenLastCalledWith('Tango');
  });

  it('wires error alert, aria-invalid, and aria-describedby with error before helperText', () => {
    render(
      <TextInput label="Email" helperText="Use your IIITA address" error="Email is required" />,
    );

    const input = screen.getByLabelText('Email');
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Email is required');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-error ${input.id}-helper`);
  });

  it('generates unique IDs and blocks typing when disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <TextInput label="First" disabled defaultValue="Locked" onChange={onChange} />
        <TextInput label="Second" />
      </>,
    );

    const first = screen.getByLabelText('First') as HTMLInputElement;
    const second = screen.getByLabelText('Second') as HTMLInputElement;
    expect(first.id).not.toBe(second.id);
    expect(first.disabled).toBe(true);

    await user.type(first, 'abc');
    expect(first.value).toBe('Locked');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('TextArea', () => {
  it('associates label, handles value typing, helperText, and forwards ref', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLTextAreaElement>();

    function ControlledArea() {
      const [val, setVal] = useState('');
      return (
        <TextArea
          ref={ref}
          label="Review"
          helperText="Max 200 characters"
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
      );
    }

    render(<ControlledArea />);

    const textarea = screen.getByLabelText('Review') as HTMLTextAreaElement;
    expect(ref.current).toBe(textarea);
    expect(textarea.rows).toBe(4);
    expect(textarea.getAttribute('aria-describedby')).toBe(`${textarea.id}-helper`);

    await user.type(textarea, 'Great chai');
    expect(textarea.value).toBe('Great chai');
  });

  it('wires error alert, aria-invalid, aria-describedby, and disabled state', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <TextArea
        label="Notes"
        helperText="Optional"
        error="Too short"
        disabled
        onChange={onChange}
      />,
    );

    const textarea = screen.getByLabelText('Notes') as HTMLTextAreaElement;
    expect(textarea.disabled).toBe(true);
    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    expect(textarea.getAttribute('aria-describedby')).toBe(
      `${textarea.id}-error ${textarea.id}-helper`,
    );
    expect(screen.getByRole('alert').textContent).toBe('Too short');

    await user.type(textarea, 'hi');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('TagSelector', () => {
  const options: TagOption[] = [
    { value: 'chai', label: 'Chai' },
    { value: 'maggi', label: 'Maggi', disabled: true },
    { value: 'wifi', label: 'Wi-Fi' },
    { value: 'late', label: 'Late Night' },
  ];

  it('supports multiple selection, deselecting, and plays click sound on valid toggles', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function MultiWrapper() {
      const [selected, setSelected] = useState<string[]>(['chai']);
      return (
        <TagSelector
          label="Amenities"
          options={options}
          value={selected}
          onChange={(next) => {
            setSelected(next);
            onChange(next);
          }}
        />
      );
    }

    render(<MultiWrapper />);
    expect(screen.getByRole('group', { name: 'Amenities' })).toBeTruthy();

    const chaiBtn = screen.getByRole('button', { name: 'Chai' });
    const wifiBtn = screen.getByRole('button', { name: 'Wi-Fi' });
    expect(chaiBtn.getAttribute('aria-pressed')).toBe('true');
    expect(wifiBtn.getAttribute('aria-pressed')).toBe('false');

    await user.click(wifiBtn);
    expect(onChange).toHaveBeenCalledWith(['chai', 'wifi']);
    expect(wifiBtn.getAttribute('aria-pressed')).toBe('true');
    expect(playSfx).toHaveBeenCalledTimes(1);
    expect(playSfx).toHaveBeenCalledWith('click');

    await user.click(chaiBtn);
    expect(onChange).toHaveBeenCalledWith(['wifi']);
    expect(chaiBtn.getAttribute('aria-pressed')).toBe('false');
    expect(playSfx).toHaveBeenCalledTimes(2);
  });

  it('supports single selection, replacement, and deselecting', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function SingleWrapper() {
      const [selected, setSelected] = useState<string | null>('chai');
      return (
        <TagSelector
          multiple={false}
          label="Category"
          options={options}
          value={selected}
          onChange={(next) => {
            setSelected(next);
            onChange(next);
          }}
        />
      );
    }

    render(<SingleWrapper />);

    const chaiBtn = screen.getByRole('button', { name: 'Chai' });
    const wifiBtn = screen.getByRole('button', { name: 'Wi-Fi' });
    expect(chaiBtn.getAttribute('aria-pressed')).toBe('true');

    // Selection replacement
    await user.click(wifiBtn);
    expect(onChange).toHaveBeenCalledWith('wifi');
    expect(chaiBtn.getAttribute('aria-pressed')).toBe('false');
    expect(wifiBtn.getAttribute('aria-pressed')).toBe('true');
    expect(playSfx).toHaveBeenCalledTimes(1);

    // Deselecting active option
    await user.click(wifiBtn);
    expect(onChange).toHaveBeenCalledWith(null);
    expect(wifiBtn.getAttribute('aria-pressed')).toBe('false');
    expect(playSfx).toHaveBeenCalledTimes(2);
  });

  it('enforces maxSelected and plays no sound on unsuccessful click or keyboard activation', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <TagSelector
        label="Top 1"
        options={options}
        value={['chai']}
        maxSelected={1}
        onChange={onChange}
      />,
    );

    const wifiBtn = screen.getByRole('button', { name: 'Wi-Fi' });
    expect(wifiBtn.getAttribute('aria-disabled')).toBe('true');

    await user.click(wifiBtn);
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();

    wifiBtn.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();

    // Deselecting an already-selected option at maxSelected still succeeds
    await user.click(screen.getByRole('button', { name: 'Chai' }));
    expect(onChange).toHaveBeenCalledWith([]);
    expect(playSfx).toHaveBeenCalledTimes(1);
  });

  it('ignores disabled options and disabled group without playing sound', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <TagSelector label="Tags" options={options} value={[]} onChange={onChange} />,
    );

    const maggiBtn = screen.getByRole('button', { name: 'Maggi' }) as HTMLButtonElement;
    expect(maggiBtn.disabled).toBe(true);
    await user.click(maggiBtn);
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();

    rerender(
      <TagSelector label="Tags" options={options} value={[]} disabled onChange={onChange} />,
    );
    await user.click(screen.getByRole('button', { name: 'Chai' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();
  });

  it('supports Arrow/Home/End navigation and Enter/Space activation', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TagSelector label="Tags" options={options} value={[]} onChange={onChange} />);

    const chaiBtn = screen.getByRole('button', { name: 'Chai' });
    const maggiBtn = screen.getByRole('button', { name: 'Maggi' });
    const wifiBtn = screen.getByRole('button', { name: 'Wi-Fi' });
    const lateBtn = screen.getByRole('button', { name: 'Late Night' });

    expect(chaiBtn.tabIndex).toBe(0);
    expect(maggiBtn.tabIndex).toBe(-1);
    expect(wifiBtn.tabIndex).toBe(-1);

    chaiBtn.focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(wifiBtn);
    expect(wifiBtn.tabIndex).toBe(0);
    expect(chaiBtn.tabIndex).toBe(-1);

    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(lateBtn);

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(chaiBtn);

    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(lateBtn);

    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(chaiBtn);

    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith(['chai']);
    expect(playSfx).toHaveBeenCalledTimes(1);

    await user.keyboard('{End}');
    expect(document.activeElement).toBe(lateBtn);

    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledWith(['late']);
    expect(playSfx).toHaveBeenCalledTimes(2);
  });
});

describe('TimePicker', () => {
  it('supports 00:00, 09:05, and 23:59 canonical HH:MM output', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function ControlledTime() {
      const [time, setTime] = useState('00:00');
      return (
        <TimePicker
          label="Opens at"
          value={time}
          onChange={(next) => {
            setTime(next);
            onChange(next);
          }}
        />
      );
    }

    render(<ControlledTime />);
    const hourInput = screen.getByLabelText('Hours') as HTMLInputElement;
    const minuteInput = screen.getByLabelText('Minutes') as HTMLInputElement;

    expect(hourInput.value).toBe('00');
    expect(minuteInput.value).toBe('00');

    await user.clear(hourInput);
    await user.type(hourInput, '09');
    expect(document.activeElement).toBe(minuteInput);

    await user.clear(minuteInput);
    await user.type(minuteInput, '05');
    expect(onChange).toHaveBeenLastCalledWith('09:05');

    await user.clear(hourInput);
    await user.type(hourInput, '23');
    await user.clear(minuteInput);
    await user.type(minuteInput, '59');
    expect(onChange).toHaveBeenLastCalledWith('23:59');
  });

  it('rejects invalid hour 24, invalid minute 60, and incomplete input on blur', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <TimePicker label="Closes at" value="" onChange={onChange} />
        <button type="button">Outside</button>
      </>,
    );

    const hourInput = screen.getByLabelText('Hours') as HTMLInputElement;
    const minuteInput = screen.getByLabelText('Minutes') as HTMLInputElement;
    const outsideBtn = screen.getByRole('button', { name: 'Outside' });

    // Invalid hour 24
    await user.type(hourInput, '24');
    expect(hourInput.value).toBe('2');
    expect(onChange).not.toHaveBeenCalled();

    // Invalid minute 60
    await user.type(minuteInput, '60');
    expect(minuteInput.value).toBe('6');
    expect(onChange).not.toHaveBeenCalled();

    // Incomplete input (hour only, minute empty) reverts to '' on blur
    await user.clear(minuteInput);
    await user.click(outsideBtn);
    expect(hourInput.value).toBe('');
    expect(minuteInput.value).toBe('');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('supports arrow-key adjustments and segment navigation', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<TimePicker label="Time" value="23:59" onChange={onChange} />);

    const hourInput = screen.getByLabelText('Hours') as HTMLInputElement;
    const minuteInput = screen.getByLabelText('Minutes') as HTMLInputElement;

    hourInput.focus();
    await user.keyboard('{ArrowUp}');
    expect(onChange).toHaveBeenCalledWith('00:59');

    rerender(<TimePicker label="Time" value="00:00" onChange={onChange} />);
    hourInput.focus();
    await user.keyboard('{ArrowDown}');
    expect(onChange).toHaveBeenCalledWith('23:00');

    minuteInput.focus();
    await user.keyboard('{ArrowDown}');
    expect(onChange).toHaveBeenCalledWith('00:59');

    hourInput.focus();
    await user.keyboard(':');
    expect(document.activeElement).toBe(minuteInput);

    minuteInput.setSelectionRange(0, 0);
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(hourInput);
  });

  it('supports clear button, disabled state, and error state', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <TimePicker label="Shift" value="14:15" error="Invalid shift" onChange={onChange} />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Invalid shift');
    expect(screen.getByLabelText('Hours').getAttribute('aria-invalid')).toBe('true');

    const clearBtn = screen.getByRole('button', { name: 'Clear time' });
    await user.click(clearBtn);
    expect(onChange).toHaveBeenCalledWith('');
    expect(playSfx).toHaveBeenCalledWith('click');

    rerender(<TimePicker label="Shift" value="14:15" disabled onChange={onChange} />);
    const hourInput = screen.getByLabelText('Hours') as HTMLInputElement;
    const minuteInput = screen.getByLabelText('Minutes') as HTMLInputElement;
    expect(hourInput.disabled).toBe(true);
    expect(minuteInput.disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Clear time' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});
