// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SetStrip } from './SetStrip.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const LONG = 'Philippine TV & Pop Culture';
const strip = () => screen.getByRole('button');
const full = () => document.querySelector('[data-strip-full]');

/** jsdom has no layout: says whether the name is wider than its place. */
function layout(cut: boolean) {
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(cut ? 300 : 100);
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(100);
}

describe('SetStrip', () => {
  it.each([
    ['Animals – Easy', 'Animals', 'Easy', 'Animals · Easy'],
    ['Friday quiz', 'Science', null, 'Science'],
    ['Friday quiz', null, null, 'Friday quiz'],
    ['Friday quiz', null, 'Hard', 'Friday quiz · Hard'],
    ['Free play', null, null, 'Free play'],
  ])('%s with category %s and level %s reads "%s"', (title, category, level, text) => {
    render(<SetStrip title={title} category={category} level={level} />);
    expect(strip().textContent).toBe(text);
  });

  it('is one line: the name is cut, the level never is', () => {
    render(<SetStrip title="" category={LONG} level="Medium" />);
    expect(strip().className).toContain('whitespace-nowrap');
    expect(screen.getByText(LONG).className).toContain('truncate');
    expect(screen.getByText('Medium').parentElement!.className).toContain('shrink-0');
  });

  it.each(['pointerUp', 'pointerCancel', 'pointerLeave'] as const)(
    'a held long name shows in full until %s',
    (end) => {
      layout(true);
      render(<SetStrip title="" category={LONG} level="Medium" />);
      expect(full()).toBeNull();
      fireEvent.pointerDown(strip());
      expect(full()!.textContent).toBe(`${LONG} · Medium`);
      // Laid over the page, and out of the way of a screen reader, which has the text already.
      expect(full()!.className).toContain('absolute');
      expect(full()!.getAttribute('aria-hidden')).toBe('true');
      fireEvent[end](strip());
      expect(full()).toBeNull();
    },
  );

  it('a name that fits has nothing more to show', () => {
    layout(false);
    render(<SetStrip title="" category="Animals" level="Easy" />);
    fireEvent.pointerDown(strip());
    expect(full()).toBeNull();
  });

  it('shows a long name in full while the keyboard is on it', () => {
    layout(true);
    render(<SetStrip title="" category={LONG} level="Medium" />);
    const button = strip();
    vi.spyOn(button, 'matches').mockImplementation((s) => s === ':focus-visible');
    fireEvent.focus(button);
    expect(full()).not.toBeNull();
    fireEvent.blur(button);
    expect(full()).toBeNull();
  });

  it('a long press opens no menu of the phone', () => {
    render(<SetStrip title="" category={LONG} level="Medium" />);
    const menu = createEvent.contextMenu(strip());
    fireEvent(strip(), menu);
    expect(menu.defaultPrevented).toBe(true);
    expect(strip().className).toContain('select-none');
  });
});
