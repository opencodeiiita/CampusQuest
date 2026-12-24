import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  buildDescribedBy,
  clampSegment,
  formatTimeValue,
  nextFocusableIndex,
  parseTimeValue,
  stepTimePart,
  toggleTagSelection,
} from './formHelpers';
import { TagSelector, TextArea, TextInput, TimePicker, type TagOption } from './index';

const SPOT_TAGS: TagOption[] = [
  { value: 'late-night', label: 'Late Night' },
  { value: 'budget', label: 'Budget' },
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'quiet', label: 'Quiet', disabled: true },
];

describe('TextInput & TextArea', () => {
  it('wires label htmlFor/id, value, helperText, and ref cleanly', () => {
    const ref = createRef<HTMLInputElement>();
    const html = renderToStaticMarkup(
      <TextInput
        ref={ref}
        id="spot-name"
        label="Spot Name"
        value="BH1 Nescafe"
        onChange={() => {}}
        helperText="Visible to everyone on the map"
        required
      />,
    );

    expect(html).toContain('<label for="spot-name"');
    expect(html).toContain('id="spot-name"');
    expect(html).toContain('value="BH1 Nescafe"');
    expect(html).toContain('aria-describedby="spot-name-helper"');
    expect(html).toContain('id="spot-name-helper"');
    expect(html).toContain('required=""');
    expect(html).not.toContain('aria-invalid="true"');
  });

  it('sets aria-invalid, error alert, and disabled attributes on TextInput', () => {
    const html = renderToStaticMarkup(
      <TextInput
        id="avg-cost"
        type="number"
        label="Average Cost"
        value="0"
        onChange={() => {}}
        helperText="Approximate cost for two"
        error="Enter a positive amount"
        disabled
      />,
    );

    expect(html).toContain('type="number"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="avg-cost-helper avg-cost-error"');
    expect(html).toContain('id="avg-cost-error" role="alert"');
    expect(html).toContain('Enter a positive amount');
  });

  it('renders TextArea with multiline attributes, error state, and ref support', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const html = renderToStaticMarkup(
      <TextArea
        ref={ref}
        id="spot-notes"
        label="Description"
        rows={5}
        value="Great chai spot near gate"
        onChange={() => {}}
        error="Description is too short"
      />,
    );

    expect(html).toContain('<textarea');
    expect(html).toContain('<label for="spot-notes"');
    expect(html).toContain('rows="5"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="spot-notes-error"');
    expect(html).toContain('Great chai spot near gate</textarea>');
  });
});

describe('TagSelector', () => {
  it('renders accessible group, aria-pressed states, maxSelected counter, and disabled chips', () => {
    const html = renderToStaticMarkup(
      <TagSelector
        id="spot-tags"
        label="Spot Tags"
        options={SPOT_TAGS}
        value={['late-night', 'budget']}
        onChange={() => {}}
        maxSelected={2}
        helperText="Pick up to 2 tags"
      />,
    );

    expect(html).toContain('role="group"');
    expect(html).toContain('aria-labelledby="spot-tags-label"');
    expect(html).toContain('aria-describedby="spot-tags-helper"');
    expect(html).toContain('2/2');
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('disabled=""');
  });

  it('renders error and disabled states on TagSelector', () => {
    const html = renderToStaticMarkup(
      <TagSelector
        id="category-tags"
        label="Category"
        options={SPOT_TAGS.slice(0, 2)}
        value={[]}
        onChange={() => {}}
        multiple={false}
        error="Pick one category"
        disabled
      />,
    );

    expect(html).toContain('data-invalid="true"');
    expect(html).toContain('data-disabled="true"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('Pick one category');
  });

  it('handles multi-select toggling and maxSelected cap', () => {
    const added = toggleTagSelection(['late-night'], 'budget', {
      multiple: true,
      maxSelected: 2,
    });
    expect(added).toEqual({ next: ['late-night', 'budget'], changed: true });

    const blocked = toggleTagSelection(['late-night', 'budget'], 'wifi', {
      multiple: true,
      maxSelected: 2,
    });
    expect(blocked).toEqual({ next: ['late-night', 'budget'], changed: false });

    const removed = toggleTagSelection(['late-night', 'budget'], 'late-night', {
      multiple: true,
      maxSelected: 2,
    });
    expect(removed).toEqual({ next: ['budget'], changed: true });
  });

  it('handles single-select toggling', () => {
    const selected = toggleTagSelection(['late-night'], 'budget', { multiple: false });
    expect(selected).toEqual({ next: ['budget'], changed: true });

    const cleared = toggleTagSelection(['budget'], 'budget', { multiple: false });
    expect(cleared).toEqual({ next: [], changed: true });
  });

  it('navigates focusable chips with keyboard arrows while skipping disabled ones', () => {
    const flags = [false, false, true, false];
    expect(nextFocusableIndex(1, 'ArrowRight', flags)).toBe(3);
    expect(nextFocusableIndex(3, 'ArrowRight', flags)).toBe(0);
    expect(nextFocusableIndex(0, 'ArrowLeft', flags)).toBe(3);
    expect(nextFocusableIndex(1, 'End', flags)).toBe(3);
    expect(nextFocusableIndex(3, 'Home', flags)).toBe(0);
    expect(nextFocusableIndex(0, 'Enter', flags)).toBeNull();
  });
});

describe('TimePicker', () => {
  it('renders strict 24-hour HH:MM spinbuttons without native input[type=time]', () => {
    const html = renderToStaticMarkup(
      <TimePicker
        id="open-time"
        label="Opening Time"
        value="09:00"
        onChange={() => {}}
        helperText="24-hour format (HH:MM)"
      />,
    );

    expect(html).not.toContain('type="time"');
    expect(html).toContain('<label for="open-time-hour"');
    expect(html).toContain('role="spinbutton"');
    expect(html).toContain('aria-label="Hours"');
    expect(html).toContain('aria-valuenow="9"');
    expect(html).toContain('value="09"');
    expect(html).toContain('aria-label="Minutes"');
    expect(html).toContain('aria-valuenow="0"');
    expect(html).toContain('value="00"');
    expect(html).toContain('aria-label="Clear time"');
  });

  it('supports error, disabled, and empty states', () => {
    const emptyHtml = renderToStaticMarkup(
      <TimePicker id="close-time" label="Closing Time" value="" onChange={() => {}} />,
    );
    expect(emptyHtml).toContain('aria-label="Clear time" disabled=""');

    const errorDisabledHtml = renderToStaticMarkup(
      <TimePicker
        id="night-close"
        label="Closing Time"
        value="23:30"
        onChange={() => {}}
        error="Closing time cannot match opening time"
        disabled
      />,
    );
    expect(errorDisabledHtml).toContain('value="23"');
    expect(errorDisabledHtml).toContain('value="30"');
    expect(errorDisabledHtml).toContain('data-invalid="true"');
    expect(errorDisabledHtml).toContain('data-disabled="true"');
    expect(errorDisabledHtml).toContain('aria-invalid="true"');
    expect(errorDisabledHtml).toContain('aria-describedby="night-close-error"');
    expect(errorDisabledHtml).toContain('role="alert"');
  });

  it('parses, clamps, and steps strict 24-hour HH:MM strings', () => {
    expect(parseTimeValue('09:00')).toEqual({ hour: '09', minute: '00' });
    expect(parseTimeValue('23:30')).toEqual({ hour: '23', minute: '30' });
    expect(parseTimeValue('24:00')).toEqual({ hour: '', minute: '' });

    expect(formatTimeValue(9, 5)).toBe('09:05');
    expect(formatTimeValue(23, 30)).toBe('23:30');
    expect(clampSegment('29', 23)).toBe('23');
    expect(clampSegment('75', 59)).toBe('59');
    expect(clampSegment('7', 23)).toBe('07');

    expect(stepTimePart('23:30', 'hour', 1)).toBe('00:30');
    expect(stepTimePart('00:30', 'hour', -1)).toBe('23:30');
    expect(stepTimePart('09:45', 'minute', 15)).toBe('09:00');
    expect(stepTimePart('09:00', 'minute', -15)).toBe('09:45');
    expect(stepTimePart('', 'hour', 1)).toBe('01:00');
    expect(stepTimePart('', 'hour', -1)).toBe('23:00');
    expect(buildDescribedBy('h', 'e', false, false)).toBeUndefined();
  });
});
