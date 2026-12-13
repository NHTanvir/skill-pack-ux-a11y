/** Colour maths for computed styles. Anything that can't be read is undefined, never a guess. */
export interface Color { r: number; g: number; b: number; a: number }

export function parseColor(value: string): Color | undefined {
  const match = /^(rgba?|color)\((?:srgb )?([^()]+)\)$/.exec(value.trim());
  if (!match || (match[1] === "color" && !value.includes("(srgb "))) return;
  const parts = match[2]!.split(/[\s,/]+/).filter(Boolean).map((n) => (n.endsWith("%") ? Number(n.slice(0, -1)) / 100 : Number(n)));
  if (parts.length < 3 || parts.some(Number.isNaN)) return;
  const scale = match[1] === "color" ? 255 : 1;
  return { r: parts[0]! * scale, g: parts[1]! * scale, b: parts[2]! * scale, a: parts[3] ?? 1 };
}

/** Paint `top` over the opaque colour `under`. */
export function over(top: Color, under: Color): Color {
  const mix = (a: number, b: number) => a * top.a + b * (1 - top.a);
  return { r: mix(top.r, under.r), g: mix(top.g, under.g), b: mix(top.b, under.b), a: 1 };
}

function luminance({ r, g, b }: Color): number {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

export function contrast(a: Color, b: Color): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}
