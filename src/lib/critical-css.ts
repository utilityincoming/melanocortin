import critical from '../styles/critical.css?raw';
import global from '../styles/global.css?raw';

const LIMIT = 3072;

// The palette and font stacks are declared in global.css's @theme block, which
// a browser cannot read. Write their values into the inlined copy.
const theme = new Map(
  Array.from(global.slice(global.indexOf('@theme {')).matchAll(/(--(?:color|font)-[\w-]+):\s*([^;]+);/g),
    ([, name, value]) => [name, value]),
);

function resolve(css: string): string {
  return css.replace(/var\((--(?:color|font)-[\w-]+)\)/g, (use, name) => {
    const value = theme.get(name);
    if (!value) throw new Error(`critical.css: ${name} is not declared in global.css @theme`);
    return value;
  });
}

const minify = (css: string) => css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/ ?([{};,>]) ?/g, '$1')
  .replace(/: /g, ':')
  .replace(/;}/g, '}')
  .trim();

export const criticalCss = minify(resolve(critical));
const size = new TextEncoder().encode(criticalCss).length;
if (size > LIMIT) throw new Error(`critical.css inlines to ${size} bytes (limit ${LIMIT})`);
