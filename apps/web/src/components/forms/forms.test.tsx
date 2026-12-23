// @vitest-environment jsdom

import { useState } from 'react';
import {
  render,
  screen,
  fireEvent,
  cleanup,
} from '@testing-library/react';

import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from 'vitest';

import {
  TextInput,
  TextArea,
  TagSelector,
  TimePicker,
} from './index';

vi.mock('../../lib/audio', () => ({
  playSfx: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('TextInput', () => {
  it('updates the input value', () => {
    function Example() {
      const [value, setValue] = useState('');

      return (
        <TextInput
          label="Name"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      );
    }

    render(<Example />);

    const input = screen.getByLabelText('Name') as HTMLInputElement;

    fireEvent.change(input, {
      target: { value: 'Campus Cafe' },
    });

    expect(input.value).toBe('Campus Cafe');
  });

  it('connects helper and error messages', () => {
    render(
      <TextInput
        id="price"
        label="Price"
        helperText="Enter the amount"
        error="Price must be positive"
      />
    );

    const input = screen.getByLabelText('Price');

    expect(input.getAttribute('aria-invalid')).toBe('true');

    expect(input.getAttribute('aria-describedby'))
      .toBe('price-helper price-error');

    expect(document.getElementById('price-error')?.textContent)
      .toBe('Price must be positive');
  });

  it('supports disabled inputs', () => {
    render(<TextInput label="Name" disabled />);

    const input = screen.getByLabelText('Name') as HTMLInputElement;

    expect(input.disabled).toBe(true);
  });
});

describe('TextArea', () => {
  it('accepts multiline text', () => {
    render(<TextArea label="Description" defaultValue="" />);

    const textarea = screen.getByLabelText(
      'Description'
    ) as HTMLTextAreaElement;

    fireEvent.change(textarea, {
      target: { value: 'First line\nSecond line' },
    });

    expect(textarea.value).toBe('First line\nSecond line');
    expect(textarea.rows).toBe(4);
  });
});

const tags = [
  { label: 'Budget', value: 'budget' },
  { label: 'Wi-Fi', value: 'wifi' },
  { label: 'Late Night', value: 'late-night' },
];

describe('TagSelector', () => {
  it('selects multiple tags and enforces the limit', () => {
    function Example() {
      const [value, setValue] = useState<string[]>([]);

      return (
        <TagSelector
          label="Tags"
          options={tags}
          value={value}
          onChange={setValue}
          maxSelected={2}
        />
      );
    }

    render(<Example />);

    const budget = screen.getByRole('button', {
      name: 'Budget',
    });

    const wifi = screen.getByRole('button', {
      name: 'Wi-Fi',
    });

    const lateNight = screen.getByRole('button', {
      name: 'Late Night',
    }) as HTMLButtonElement;

    fireEvent.click(budget);
    fireEvent.click(wifi);

    expect(budget.getAttribute('aria-pressed')).toBe('true');
    expect(wifi.getAttribute('aria-pressed')).toBe('true');
    expect(lateNight.disabled).toBe(true);

    fireEvent.click(budget);

    expect(budget.getAttribute('aria-pressed')).toBe('false');
    expect(lateNight.disabled).toBe(false);
  });

  it('replaces the selection in single mode', () => {
    const onChange = vi.fn();

    render(
      <TagSelector
        label="Category"
        options={tags}
        value={['budget']}
        onChange={onChange}
        mode="single"
      />
    );

    fireEvent.click(screen.getByRole('button', {
      name: 'Wi-Fi',
    }));

    expect(onChange).toHaveBeenCalledWith(['wifi']);
  });

  it('supports arrow-key navigation', () => {
    render(
      <TagSelector
        label="Tags"
        options={tags}
        value={[]}
        onChange={vi.fn()}
      />
    );

    const first = screen.getByRole('button', {
      name: 'Budget',
    });

    const second = screen.getByRole('button', {
      name: 'Wi-Fi',
    });

    first.focus();

    fireEvent.keyDown(first, {
      key: 'ArrowRight',
    });

    expect(document.activeElement).toBe(second);
  });
});

describe('TimePicker', () => {
  it('emits a valid 24-hour time', () => {
    const onChange = vi.fn();

    render(
      <TimePicker
        label="Opening Time"
        value="09:30"
        onChange={onChange}
      />
    );

    fireEvent.change(screen.getByLabelText('Hours'), {
      target: { value: '23' },
    });

    expect(onChange).toHaveBeenCalledWith('23:30');

    fireEvent.change(screen.getByLabelText('Minutes'), {
      target: { value: '45' },
    });

    expect(onChange).toHaveBeenCalledWith('09:45');
  });

  it('clears the selected time', () => {
    const onChange = vi.fn();

    render(
      <TimePicker
        label="Opening Time"
        value="09:30"
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', {
      name: 'Clear',
    }));

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('reports an invalid time', () => {
    render(
      <TimePicker
        label="Opening Time"
        value="25:70"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText(
      'Enter a valid 24-hour time.'
    )).toBeTruthy();

    expect(
      screen.getByLabelText('Hours')
        .getAttribute('aria-invalid')
    ).toBe('true');
  });

  it('prevents changes when disabled', () => {
    const onChange = vi.fn();

    render(
      <TimePicker
        label="Opening Time"
        value="09:30"
        onChange={onChange}
        disabled
      />
    );

    const hours = screen.getByLabelText('Hours');

    expect(hours.matches(':disabled')).toBe(true);

    fireEvent.change(hours, {
      target: { value: '15' },
    });

    expect(onChange).not.toHaveBeenCalled();
  });
});