// Review comments, types, properties, parameters, and function calls.
interface Palette { name: string; colors: string[]; }
const DEFAULT_NAME = 'NeuBrut';
function describePalette(palette: Palette, index: number): string {
  return `${index + 1}: ${palette.name} (${palette.colors.length} colors)`;
}
const palette: Palette = { name: DEFAULT_NAME, colors: ['#B84C61', '#006D77'] };
console.log(describePalette(palette, 0));
