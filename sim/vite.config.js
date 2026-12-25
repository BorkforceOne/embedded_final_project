import { readFileSync } from 'node:fs';

/** Puts the script and styles inside index.html, so the build is one file that works from anywhere. */
const singleFile = {
  name: 'single-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html'];
    const license = readFileSync(new URL('node_modules/avr8js/LICENSE', import.meta.url), 'utf8');
    let html = page.source.replace('<head>', () => `<head>\n<!--\nIncludes avr8js, https://github.com/wokwi/avr8js\n\n${license}-->`);
    for (const [name, file] of Object.entries(bundle)) {
      if (file === page) continue;
      const tag = new RegExp(`<(script|link)[^>]*${name}"[^>]*>(</script>)?`);
      if (!tag.test(html)) throw new Error(`Don't know how to inline ${name}`);
      html = html.replace(tag, () => (file.type === 'chunk'
        ? `<script type="module">${file.code.replaceAll('</script', '<\\/script')}</script>`
        : `<style>${file.source}</style>`));
      delete bundle[name];
    }
    page.source = html;
  },
};

export default {
  // The firmware is built outside this folder, in ../build.
  server: { fs: { allow: ['..'] } },
  build: { assetsInlineLimit: () => true, modulePreload: false },
  plugins: [singleFile],
};
