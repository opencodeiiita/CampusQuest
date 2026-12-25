// @vitest-environment happy-dom
import { createPlaceSchema, isOpenAt, placeHourSchema } from '@campusquest/shared';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playSfx } from '../../lib/audio';
import {
  TagSelector,
  TextArea,
  TextInput,
  TimePicker,
  type TagSelectorProps,
  type TimePickerProps,
} from '.';

vi.mock('../../lib/audio', () => ({ playSfx: vi.fn() }));

const FORMAT_ERROR = 'Use a 24-hour time like 09:30';
const TAGS = [
  { value: 'late-night', label: 'Late Night' },
  { value: 'budget', label: 'Budget' },
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'quiet', label: 'Quiet' },
] as const;
type Tag = (typeof TAGS)[number]['value'];

const describedTexts = (element: HTMLElement) =>
  element
    .getAttribute('aria-describedby')
    ?.split(' ')
    .map((id) => document.getElementById(id)?.textContent);

// happy-dom has no popovers yet, so this fires the events a browser would: "toggle" comes later.
function togglePopover(popover: HTMLElement, newState: 'open' | 'closed') {
  const fire = (type: string) =>
    popover.dispatchEvent(Object.assign(new Event(type), { newState }));
  fire('beforetoggle');
  setTimeout(() => act(() => fire('toggle')));
}

function clickPopoverButton({ target }: MouseEvent) {
  const button = (target as HTMLElement).closest('[popovertarget]');
  const popover = document.getElementById(button?.getAttribute('popovertarget') ?? '');
  if (popover) togglePopover(popover, 'open');
}

beforeEach(() => {
  HTMLElement.prototype.showPopover = function () {
    togglePopover(this, 'open');
  };
  HTMLElement.prototype.hidePopover = function () {
    togglePopover(this, 'closed');
  };
  document.addEventListener('click', clickPopoverButton);
});

afterEach(() => {
  cleanup();
  document.removeEventListener('click', clickPopoverButton);
  vi.clearAllMocks();
});

describe.each([
  { name: 'TextInput', Component: TextInput },
  { name: 'TextArea', Component: TextArea as unknown as typeof TextInput },
])('$name', ({ Component }) => {
  it('ties the label, helper text and error to the field', () => {
    render(
      <>
        <Component
          label="Spot name"
          helperText="The name on the signboard"
          error="Name is required"
          aria-describedby="page-note"
        />
        <p id="page-note">Everyone can see this</p>
      </>,
    );
    const field = screen.getByLabelText('Spot name');

    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(describedTexts(field)).toEqual([
      'Name is required',
      'The name on the signboard',
      'Everyone can see this',
    ]);
  });

  it('adds no error attributes when there is nothing to describe', () => {
    render(<Component label="Spot name" />);
    const field = screen.getByLabelText('Spot name');

    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(field.hasAttribute('aria-describedby')).toBe(false);
  });

  it('focuses from its label and reports what is typed', async () => {
    const onChange = vi.fn();
    render(<Component label="Spot name" onChange={(event) => onChange(event.target.value)} />);

    await userEvent.click(screen.getByText('Spot name'));
    await userEvent.keyboard('Maggi');

    expect(onChange).toHaveBeenLastCalledWith('Maggi');
  });

  it('ignores typing when disabled', async () => {
    render(<Component label="Spot name" disabled defaultValue="Gate 2" />);
    const field = screen.getByLabelText<HTMLInputElement>('Spot name');

    await userEvent.type(field, 'x');

    expect(field.value).toBe('Gate 2');
  });

  it('passes the ref, id and native attributes to the field, and className to the wrapper', () => {
    const ref = createRef<HTMLInputElement>();
    const native = { id: 'spot', name: 'spot', required: true, maxLength: 80 };
    render(<Component ref={ref} label="Spot name" className="mt-4" {...native} />);
    const field = screen.getByLabelText<HTMLInputElement>('Spot name');

    expect(ref.current).toBe(field);
    expect(field).toMatchObject(native);
    expect(field.classList.contains('mt-4')).toBe(false);
    expect(field.closest('.mt-4')).toBeTruthy();
  });

  it('gives two fields with the same label their own ids', () => {
    render(
      <>
        <Component label="Item" />
        <Component label="Item" />
      </>,
    );
    const [first, second] = screen.getAllByLabelText('Item');

    expect(first?.id).toBeTruthy();
    expect(first?.id).not.toBe(second?.id);
  });
});

describe('TagSelector', () => {
  type MultiProps = Extract<TagSelectorProps<Tag>, { multiple?: true }>;

  function renderTags({ value: initial = [], ...props }: Partial<MultiProps> = {}) {
    const onChange = vi.fn();
    function Example() {
      const [value, setValue] = useState<readonly Tag[]>(initial);
      return (
        <TagSelector
          label="Tags"
          options={TAGS}
          {...props}
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      );
    }
    render(<Example />);
    return onChange;
  }

  const tag = (name: string) => screen.getByRole('button', { name });
  const isPressed = (name: string) => tag(name).getAttribute('aria-pressed') === 'true';

  it('picks and unpicks several tags, with a click sound each time', async () => {
    const onChange = renderTags();

    await userEvent.click(tag('Budget'));
    await userEvent.click(tag('Wi-Fi'));
    expect(onChange).toHaveBeenLastCalledWith(['budget', 'wifi']);
    expect([isPressed('Budget'), isPressed('Wi-Fi'), isPressed('Quiet')]).toEqual([
      true,
      true,
      false,
    ]);

    await userEvent.click(tag('Budget'));
    expect(onChange).toHaveBeenLastCalledWith(['wifi']);
    expect(playSfx).toHaveBeenCalledTimes(3);
    expect(playSfx).toHaveBeenCalledWith('click');
  });

  it('keeps one tag at a time in single mode, and lets it be unpicked', async () => {
    const onChange = vi.fn();
    function Example() {
      const [value, setValue] = useState<Tag | null>('budget');
      return (
        <TagSelector
          multiple={false}
          label="Tags"
          options={TAGS}
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      );
    }
    render(<Example />);

    await userEvent.click(tag('Quiet'));
    expect(onChange).toHaveBeenLastCalledWith('quiet');
    expect([isPressed('Budget'), isPressed('Quiet')]).toEqual([false, true]);

    await userEvent.click(tag('Quiet'));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('stops at maxSelected without a sound, until a tag is unpicked', async () => {
    const onChange = renderTags({ maxSelected: 2, value: ['budget', 'wifi'] });
    expect(screen.getByText('2 of 2 selected')).toBeTruthy();
    expect(tag('Quiet').getAttribute('aria-disabled')).toBe('true');

    await userEvent.click(tag('Quiet'));
    tag('Quiet').focus();
    await userEvent.keyboard('{Enter} ');
    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();

    await userEvent.click(tag('Budget'));
    await userEvent.click(tag('Quiet'));
    expect(onChange).toHaveBeenLastCalledWith(['wifi', 'quiet']);
  });

  it('is one Tab stop, with arrows, Home and End moving between tags', async () => {
    const options = TAGS.map((option) => ({ ...option, disabled: option.value === 'budget' }));
    const onChange = renderTags({ options, value: ['wifi'] });
    const focused = () => document.activeElement?.textContent;

    await userEvent.tab();
    expect(focused()).toBe('Wi-Fi');
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('Late Night');
    await userEvent.keyboard('{ArrowUp}');
    expect(focused()).toBe('Quiet');
    await userEvent.keyboard('{Home}{End}{ArrowRight}');
    expect(focused()).toBe('Late Night');
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(focused()).toBe('Late Night');
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(document.body);
    await userEvent.tab();
    expect(focused()).toBe('Late Night');
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.keyboard(' ');
    expect(onChange).toHaveBeenLastCalledWith(['wifi', 'late-night']);
    await userEvent.tab();
    expect(document.activeElement).toBe(document.body);
  });

  it('stays silent when the group or a tag is disabled', async () => {
    const onChange = renderTags({ disabled: true });
    await userEvent.click(tag('Quiet'));
    cleanup();
    renderTags({ options: [{ value: 'quiet', label: 'Quiet', disabled: true }] });
    await userEvent.click(tag('Quiet'));

    expect(onChange).not.toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();
  });

  it('names and describes the group', () => {
    renderTags({ error: 'Pick a tag', helperText: 'Up to three', required: true });
    const group = screen.getByRole('group', { name: 'Tags (required)' });

    expect(describedTexts(group)).toEqual(['Pick a tag', 'Up to three']);
  });

  it('can hide its label without hiding the counter', () => {
    renderTags({ hideLabel: true, maxSelected: 2 });

    expect(screen.getByText('Tags').classList.contains('sr-only')).toBe(true);
    expect(screen.getByText('0 of 2 selected').closest('.sr-only')).toBeNull();
    expect(screen.getByRole('group', { name: 'Tags' })).toBeTruthy();
  });
});

describe('TimePicker', () => {
  function renderTime(props: Partial<TimePickerProps> = {}) {
    const onChange = vi.fn();
    function Example() {
      const [value, setValue] = useState(props.value ?? '');
      return (
        <>
          <TimePicker
            label="Opens at"
            {...props}
            value={value}
            onChange={(next) => {
              onChange(next);
              setValue(next);
            }}
          />
          <button type="button" onClick={() => setValue('10:00')}>
            Reset
          </button>
        </>
      );
    }
    render(<Example />);
    return onChange;
  }

  const input = () => screen.getByLabelText<HTMLInputElement>('Opens at', { selector: 'input' });
  const openList = () =>
    userEvent.click(screen.getByRole('button', { name: 'Show times for Opens at' }));

  it.each([
    ['09:30', '09:30'],
    ['0930', '09:30'],
    ['9:30', '09:30'],
    ['930', '09:30'],
    ['9', '09:00'],
    ['12', '12:00'],
    ['00:00', '00:00'],
    ['23:59', '23:59'],
  ])('turns "%s" into %s', async (typed, expected) => {
    const onChange = renderTime();

    await userEvent.type(input(), typed);
    await userEvent.tab();

    expect(onChange.mock.calls).toEqual([[expected]]);
    expect(input().value).toBe(expected);
  });

  it.each(['24:00', '25:00', '2500', '12:60', '7:5', 'noon'])(
    'keeps "%s" on screen with an error and never turns it into another time',
    async (typed) => {
      const onChange = renderTime({ value: '09:00' });

      await userEvent.type(input(), typed, { initialSelectionStart: 0, initialSelectionEnd: 5 });
      await userEvent.tab();

      expect(onChange.mock.calls).toEqual([['']]);
      expect(input().value).toBe(typed);
      expect(input().getAttribute('aria-invalid')).toBe('true');
      expect(input().checkValidity()).toBe(false);
      expect(screen.getByText(FORMAT_ERROR)).toBeTruthy();
    },
  );

  it('waits for a full time before judging it, then reports it without a blur', async () => {
    const onChange = renderTime({ value: '09:00' });

    await userEvent.type(input(), '21:0', { initialSelectionStart: 0, initialSelectionEnd: 5 });
    expect(screen.queryByText(FORMAT_ERROR)).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.type(input(), '0');
    expect(onChange).toHaveBeenLastCalledWith('21:00');

    await userEvent.type(input(), '25:00', { initialSelectionStart: 0, initialSelectionEnd: 5 });
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('accepts a pasted time, and Enter finishes a short one', async () => {
    const onChange = renderTime();

    await userEvent.click(input());
    await userEvent.paste(' 09:30 ');
    expect(onChange).toHaveBeenLastCalledWith('09:30');

    await userEvent.clear(input());
    await userEvent.type(input(), '7{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('07:00');
  });

  it.each([
    ['', '{ArrowUp}', '09:00'],
    ['09:00', '{ArrowUp}', '09:30'],
    ['09:10', '{ArrowUp}', '09:30'],
    ['09:10', '{ArrowDown}', '09:00'],
    ['23:59', '{ArrowUp}', '00:00'],
    ['00:00', '{ArrowDown}', '23:30'],
  ])('steps from "%s" with %s to %s', async (value, key, expected) => {
    const onChange = renderTime({ value });

    await userEvent.type(input(), key);

    expect(onChange.mock.calls).toEqual([[expected]]);
  });

  it('opens a list at the current time and picks from it', async () => {
    const onChange = renderTime({ value: '18:10' });

    await openList();
    const list = screen.getByRole('listbox', { name: 'Opens at' });
    expect(within(list).getAllByRole('option')).toHaveLength(48);
    expect(document.activeElement?.textContent).toBe('18:00');

    await userEvent.keyboard('{ArrowDown}{ArrowRight}{Enter}');
    expect(onChange.mock.calls).toEqual([['19:30']]);
    expect(screen.queryAllByRole('option')).toEqual([]);

    await openList();
    expect(screen.getByRole('option', { selected: true }).textContent).toBe('19:30');
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(playSfx).toHaveBeenCalledTimes(1);
  });

  it('opens the list from the field with Alt+ArrowDown, and Tab closes it', async () => {
    renderTime();

    await userEvent.type(input(), '{Alt>}{ArrowDown}{/Alt}');

    expect(document.activeElement?.textContent).toBe('09:00');
    await userEvent.tab();
    expect(screen.queryAllByRole('option')).toEqual([]);
  });

  it('clears the time and returns to the field', async () => {
    const onChange = renderTime({ value: '18:00' });

    await userEvent.click(screen.getByRole('button', { name: 'Clear Opens at' }));

    expect(onChange.mock.calls).toEqual([['']]);
    expect(playSfx).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(input());
    expect(screen.queryByRole('button', { name: 'Clear Opens at' })).toBeNull();
  });

  it('clears the value when the text is deleted by hand', async () => {
    const onChange = renderTime({ value: '18:00' });

    await userEvent.clear(input());

    expect(onChange.mock.calls).toEqual([['']]);
    expect(screen.queryByText(FORMAT_ERROR)).toBeNull();
  });

  it('leaves the time alone on Escape', async () => {
    const onChange = renderTime({ value: '18:00' });

    await userEvent.type(input(), '{Escape}');

    expect(input().value).toBe('18:00');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('follows a new value from the parent, even over text with an error', async () => {
    renderTime();

    await userEvent.type(input(), '25:00');
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));

    expect(input().value).toBe('10:00');
    expect(screen.queryByText(FORMAT_ERROR)).toBeNull();
  });

  it('shows the error it is given, and flags a saved value that is not a time', () => {
    renderTime({ value: '18:00', error: 'Open too early', helperText: '24-hour time' });
    expect(describedTexts(input())).toEqual(['Open too early', '24-hour time']);
    expect(input().getAttribute('aria-invalid')).toBe('true');
    cleanup();

    renderTime({ value: '25:70' });
    expect(screen.getByText(FORMAT_ERROR)).toBeTruthy();
  });

  it('cannot be changed when disabled', async () => {
    const onChange = renderTime({ value: '18:00', disabled: true });

    await userEvent.type(input(), '{ArrowUp}9');
    await openList();

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryAllByRole('option')).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Clear Opens at' })).toBeNull();
  });

  it('passes the ref, name and event handlers a form library needs', async () => {
    const ref = createRef<HTMLInputElement>();
    const onBlur = vi.fn();
    const onChange = renderTime({
      ref,
      name: 'openTime',
      onBlur,
      onKeyDown: (event) => event.key === 'ArrowUp' && event.preventDefault(),
    });

    await userEvent.type(input(), '{ArrowUp}');
    await userEvent.tab();

    expect(ref.current).toBe(input());
    expect(input().name).toBe('openTime');
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('an Add-Spot form', () => {
  function AddSpotForm({ onSave }: { onSave: (hours: unknown) => void }) {
    const [name, setName] = useState('');
    const [openTime, setOpenTime] = useState('');
    const [closeTime, setCloseTime] = useState('');
    const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});

    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const place = createPlaceSchema.safeParse({ name });
          setErrors(place.error?.flatten().fieldErrors ?? {});
          onSave({ dayOfWeek: 5, openTime, closeTime, crossesMidnight: closeTime < openTime });
        }}
      >
        <TextInput
          label="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name?.[0]}
        />
        <TimePicker label="Opens" value={openTime} onChange={setOpenTime} />
        <TimePicker label="Closes" value={closeTime} onChange={setCloseTime} />
        <button type="submit">Save</button>
      </form>
    );
  }

  it('shows schema errors, and its times work in the hours engine', async () => {
    const onSave = vi.fn();
    render(<AddSpotForm onSave={onSave} />);

    await userEvent.type(screen.getByLabelText('Name'), 'B');
    await userEvent.type(screen.getByLabelText('Opens', { selector: 'input' }), '1800');
    await userEvent.type(screen.getByLabelText('Closes', { selector: 'input' }), '330{Enter}');

    expect(screen.getByLabelText('Name').getAttribute('aria-invalid')).toBe('true');
    const friday = placeHourSchema.parse(onSave.mock.lastCall?.[0]);
    expect(friday).toMatchObject({ openTime: '18:00', closeTime: '03:30' });
    expect(isOpenAt([friday], '2026-12-26T02:00:00+05:30')).toBe(true);
    expect(isOpenAt([friday], '2026-12-26T04:00:00+05:30')).toBe(false);
  });
});
