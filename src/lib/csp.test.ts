import { describe, expect, it } from 'vitest';
import { applyScriptHashes, collectInlineScriptHashes, hashScript } from './csp';

describe('hashScript', () => {
  it('matches a known SHA-256 value', () => {
    // sha256("") in base64.
    expect(hashScript('')).toBe("'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='");
  });

  it('depends on every byte, whitespace included', () => {
    expect(hashScript('a')).not.toBe(hashScript('a '));
  });
});

describe('collectInlineScriptHashes', () => {
  it('hashes inline scripts exactly as written', () => {
    const html = '<script>var a = 1;</script><script type="module">import "x";</script>';
    expect(collectInlineScriptHashes(html)).toEqual(
      [hashScript('var a = 1;'), hashScript('import "x";')].sort(),
    );
  });

  it('skips external scripts, JSON data blocks and empty scripts', () => {
    const html = [
      '<script type="module" src="/a.js"></script>',
      '<script type="application/ld+json">{"a":1}</script>',
      '<script type="application/json" id="console-data">{"a":1}</script>',
      '<script> </script>',
    ].join('');
    expect(collectInlineScriptHashes(html)).toEqual([]);
  });

  it('deduplicates identical scripts and sorts the result', () => {
    const html = '<script>b</script><script>a</script><script>b</script>';
    const hashes = collectInlineScriptHashes(html);
    expect(hashes).toHaveLength(2);
    expect(hashes).toEqual([...hashes].sort());
  });

  it('keeps multi-line bodies intact', () => {
    const body = '\n  (function () {\n    x();\n  })();\n';
    expect(collectInlineScriptHashes(`<script is:inline>${body}</script>`)).toEqual([
      hashScript(body),
    ]);
  });
});

describe('applyScriptHashes', () => {
  it('fills every placeholder', () => {
    const out = applyScriptHashes('a __SCRIPT_HASHES__ b __SCRIPT_HASHES__', ["'x'", "'y'"]);
    expect(out).toBe("a 'x' 'y' b 'x' 'y'");
  });

  it('throws when the placeholder is missing', () => {
    expect(() => applyScriptHashes('nothing', ["'x'"])).toThrow(/placeholder/);
  });
});
