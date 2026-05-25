import {
  BlessedScreen,
  BlessedBox,
  BlessedLog,
  BlessedElement,
  BlessedOptions,
  BlessedBoxOptions,
  BlessedElementStyle,
} from './blessed-types';

/**
 * Check if terminal supports ANSI colors
 */
export function hasAnsiSupport(): boolean {
  return process.stdout.isTTY && process.env.TERM !== 'dumb';
}

/**
 * Initialize blessed screen for TUI
 */
export function createScreen(options?: BlessedOptions): BlessedScreen {
  const screen = new BlessedScreen({
    smartCSR: true,
    title: 'Nursing Handoff Queue Monitor',
    fullUnicode: true,
    ...options,
  });

  return screen;
}

/**
 * Create a box container for TUI layout
 */
export function createBox(options: BlessedBoxOptions): BlessedBox {
  const box = new BlessedBox({
    parent: options.parent,
    top: options.top || '0',
    left: options.left || '0',
    width: options.width || '100%',
    height: options.height || '100%',
    border: options.border || { type: 'line' },
    label: options.label,
    style: options.style || {},
  });

  if (options.parent) {
    options.parent.append(box);
  }

  return box;
}

/**
 * Create log/message display area
 */
export function createLogArea(options: BlessedBoxOptions & { label?: string }): BlessedLog {
  const log = new BlessedLog({
    parent: options.parent,
    top: options.top || '0',
    left: options.left || '0',
    width: options.width || '100%',
    height: options.height || '100%',
    label: options.label || ' Log ',
    border: { type: 'line' },
    style: {
      fg: 'cyan',
      border: { fg: 'cyan' },
    } as BlessedElementStyle,
  });

  if (options.parent) {
    options.parent.append(log);
  }

  return log;
}

export type { BlessedScreen, BlessedBox, BlessedLog, BlessedElement };