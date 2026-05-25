// Blessed type definitions for this project
// Using a simpler approach since @types/blessed is incomplete

export interface BlessedOptions {
  smartCSR?: boolean;
  title?: string;
  fullUnicode?: boolean;
  tty?: boolean;
}

export interface BlessedElementStyle {
  fg?: string | number;
  bg?: string | number;
  bold?: boolean;
  align?: string;
}

export interface BlessedBorder {
  type?: string;
  fg?: string | number;
}

export interface BlessedBoxOptions {
  parent?: BlessedElement;
  top?: string | number;
  left?: string | number;
  width?: string | number;
  height?: string | number;
  border?: BlessedBorder;
  label?: string;
  style?: BlessedElementStyle;
  content?: string;
  align?: string;
}

export interface BlessedTextOptions {
  parent?: BlessedElement;
  top?: string | number;
  left?: string | number;
  width?: string | number;
  height?: string | number;
  content?: string;
  align?: string;
  style?: BlessedElementStyle;
}

export class BlessedElement {
  parent?: BlessedElement;
  children: BlessedElement[] = [];
  options: any;

  constructor(options?: any) {
    this.options = options || {};
  }

  append(child: BlessedElement): void {
    child.parent = this;
    this.children.push(child);
  }

  remove(child: BlessedElement): void {
    const idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
    }
  }

  setContent(_content: string): void {
    // Override in subclass
  }

  render(): void {
    // Override in subclass
  }
}

export class BlessedBox extends BlessedElement {
  constructor(options?: BlessedBoxOptions) {
    super(options);
  }

  setContent(content: string): void {
    this.options.content = content;
  }
}

export class BlessedText extends BlessedElement {
  constructor(options?: BlessedTextOptions) {
    super(options);
  }

  setContent(content: string): void {
    this.options.content = content;
  }
}

export class BlessedLog extends BlessedBox {
  constructor(options?: BlessedBoxOptions) {
    super(options);
  }
}

export class BlessedScreen extends BlessedElement {
  options: BlessedOptions;

  constructor(options?: BlessedOptions) {
    super(options);
    this.options = options || {};
  }

  key(_keys: string[], _handler: () => void): void {
    // Placeholder for key binding
  }

  render(): void {
    // Placeholder for rendering
  }

  destroy(): void {
    // Cleanup
  }
}

// Module exports
export function screen(options?: BlessedOptions): BlessedScreen {
  return new BlessedScreen(options);
}

export function box(options?: BlessedBoxOptions): BlessedBox {
  return new BlessedBox(options);
}

export function text(options?: BlessedTextOptions): BlessedText {
  return new BlessedText(options);
}

export function log(options?: BlessedBoxOptions): BlessedLog {
  return new BlessedLog(options);
}

// Export types
export type Widget = BlessedElement;
export type Screen = BlessedScreen;
export type Box = BlessedBox;
export type Text = BlessedText;
export type Log = BlessedLog;
export type BorderOptions = BlessedBorder;
export type ElementStyle = BlessedElementStyle;