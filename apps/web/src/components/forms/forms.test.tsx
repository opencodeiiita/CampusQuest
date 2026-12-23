// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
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
  it('renders label, helperText, placeholder and forwards ref', () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <TextInput
        ref={ref}
        label="Place Name"
        helperText="Enter the official canteen name"
        placeholder="e.g. BH-1 Night Canteen"
        defaultValue="Tango"
      />,
    );

    const input = screen.getByLabelText('Place Name') as HTMLInputElement;
    expect(ref.current).toBe(input);
    expect(input.value).toBe('Tango');
    expect(input.getAttribute('placeholder')).toBe('e.g. BH-1 Night Canteen');
    expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-helper`);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('wires error alert and aria-describedby with error before helperText', () => {
    render(
      <TextInput
        label="Email"
        helperText="Use your IIITA address"
        error="Email is required"
      />,
    );

    const input = screen.getByLabelText('Email');
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Email is required');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-error ${input.id}-helper`);
  });

  it('generates unique IDs across multiple instances and supports disabled', () => {
    render(
      <>
        <TextInput label="First" disabled />
        <TextInput label="Second" />
      </>,
    );

    const first = screen.getByLabelText('First') as HTMLInputElement;
    const second = screen.getByLabelText('Second') as HTMLInputElement;
    expect(first.id).not.toBe(second.id);
    expect(first.disabled).toBe(true);
  });
});

describe('TextArea', () => {
  it('renders label, default rows, error, and forwards ref', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <TextArea
        ref={ref}
        label="Review"
        error="Too short"
        placeholder="Share your tip"
      />,
    );

    const textarea = screen.getByLabelText('Review') as HTMLTextAreaElement;
    expect(ref.current).toBe(textarea);
    expect(textarea.rows).toBe(4);
    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('Too short');
  });
});

describe('TagSelector', () => {
  const options: TagOption[] = [
    { value: 'chai', label: 'Chai' },
    { value: 'maggi', label: 'Maggi', disabled: true },
    { value: 'wifi', label: 'Wi-Fi' },
    { value: 'late', label: 'Late Night' },
  ];

  it('supports multiple selection and plays click sound on valid toggles', () => {
    const onChange = vi.fn();
    render(
      <TagSelector
        label="Amenities"
        options={options}
        value={['chai']}
        onChange={onChange}
      />,
    );

    const group = screen.getByRole('group', { name: 'Amenities' });
    expect(group).toBeTruthy();

    const chaiBtn = screen.getByRole('button', { name: 'Chai' });
    const wifiBtn = screen.getByRole('button', { name: 'Wi-Fi' });
    expect(chaiBtn.getAttribute('aria-pressed')).toBe('true');
    expect(wifiBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(wifiBtn);
    expect(onChange).toHaveBeenCalledWith(['chai', 'wifi']);
    expect(playSfx).toHaveBeenCalledTimes(1);
    expect(playSfx).toHaveBeenCalledWith('click');
  });

  it('supports single selection mode', () => {
    const onChange = vi.fn();
    render(
      <TagSelector
        multiple={false}
        label="Category"
        options={options}
        value="chai"
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Wi-Fi' }));
    expect(onChange).toHaveBeenCalledWith('wifi');
    expect(playSfx).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Chai' }));
    expect(onChange).toHaveBeenCalledWith(null);
    expect(playSfx).toHaveBeenCalledTimes(2);
  });

  it('enforces maxSelected and never plays sound on unsuccessful selection', () => {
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
    fireEvent.click(wifiBtn);
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();

    // Deselecting an already-selected option at maxSelected still succeeds
    fireEvent.click(screen.getByRole('button', { name: 'Chai' }));
    expect(onChange).toHaveBeenCalledWith([]);
    expect(playSfx).toHaveBeenCalledTimes(1);
  });

  it('ignores disabled options and disabled group without playing sound', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <TagSelector label="Tags" options={options} value={[]} onChange={onChange} />,
    );

    const maggiBtn = screen.getByRole('button', { name: 'Maggi' }) as HTMLButtonElement;
    expect(maggiBtn.disabled).toBe(true);
    fireEvent.click(maggiBtn);
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();

    rerender(
      <TagSelector label="Tags" options={options} value={[]} disabled onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Chai' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();
  });

  it('supports roving tabindex and Arrow/Home/End keyboard navigation skipping disabled', () => {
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
    fireEvent.keyDown(chaiBtn, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(wifiBtn);
    expect(wifiBtn.tabIndex).toBe(0);
    expect(chaiBtn.tabIndex).toBe(-1);

    fireEvent.keyDown(wifiBtn, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(lateBtn);

    fireEvent.keyDown(lateBtn, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(chaiBtn);

    fireEvent.keyDown(chaiBtn, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(lateBtn);

    fireEvent.keyDown(lateBtn, { key: 'Home' });
    expect(document.activeElement).toBe(chaiBtn);

    fireEvent.keyDown(chaiBtn, { key: 'End' });
    expect(document.activeElement).toBe(lateBtn);
  });
});

describe('TimePicker', () => {
  it('displays canonical HH:MM and emits canonical output on valid input', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Opens at" value="09:30" onChange={onChange} />);

    const hourInput = screen.getByLabelText('Hours') as HTMLInputElement;
    const minuteInput = screen.getByLabelText('Minutes') as HTMLInputElement;
    expect(hourInput.value).toBe('09');
    expect(minuteInput.value).toBe('30');

    fireEvent.change(hourInput, { target: { value: '18' } });
    expect(onChange).toHaveBeenCalledWith('18:30');
    expect(document.activeElement).toBe(minuteInput);
  });

  it('never emits incomplete or invalid 24-hour values and reverts on blur', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Closes at" value="" onChange={onChange} />);

    const hourInput = screen.getByLabelText('Hours') as HTMLInputElement;
    const minuteInput = screen.getByLabelText('Minutes') as HTMLInputElement;

    fireEvent.change(hourInput, { target: { value: '2' } });
    fireEvent.change(hourInput, { target: { value: '25' } });
    expect(hourInput.value).toBe('2');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(minuteInput, { target: { value: '65' } });
    expect(minuteInput.value).toBe('');
    expect(onChange).not.toHaveBeenCalled();

    // Blurring incomplete draft reverts to ''
    fireEvent.blur(hourInput);
    expect(hourInput.value).toBe('');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('supports arrow-key adjustment with wrap-around and segment navigation', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <TimePicker label="Time" value="23:59" onChange={onChange} />,
    );

    const hourInput = screen.getByLabelText('Hours') as HTMLInputElement;
    const minuteInput = screen.getByLabelText('Minutes') as HTMLInputElement;

    fireEvent.keyDown(hourInput, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith('00:59');

    rerender(<TimePicker label="Time" value="00:00" onChange={onChange} />);
    fireEvent.keyDown(hourInput, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledWith('23:00');

    fireEvent.keyDown(minuteInput, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledWith('00:59');

    hourInput.focus();
    fireEvent.keyDown(hourInput, { key: ':' });
    expect(document.activeElement).toBe(minuteInput);

    minuteInput.setSelectionRange(0, 0);
    fireEvent.keyDown(minuteInput, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(hourInput);
  });

  it('supports clear button, disabled state, and error alert', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <TimePicker label="Shift" value="14:15" error="Invalid shift" onChange={onChange} />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Invalid shift');
    expect(screen.getByLabelText('Hours').getAttribute('aria-invalid')).toBe('true');

    const clearBtn = screen.getByRole('button', { name: 'Clear time' });
    fireEvent.click(clearBtn);
    expect(onChange).toHaveBeenCalledWith('');
    expect(playSfx).toHaveBeenCalledWith('click');

    rerender(<TimePicker label="Shift" value="14:15" disabled onChange={onChange} />);
    expect((screen.getByLabelText('Hours') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText('Minutes') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Clear time' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});
