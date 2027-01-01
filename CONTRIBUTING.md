# Contributing to Aselina Stitch Converter

Reproduce the problem with the smallest synthetic stitch path you can. Include the browser, source and destination formats, expected stitch count and observed difference. For machine-specific reports include the machine model, hoop, material and trim behaviour. Remove personal information and keep original designs private.

Use a branch based on the latest public release. Change the files under `src/` and regenerate `index.html` with `python3 build.py`. Add a regression test that fails before your fix. Run `node tests/check.js` and the independent decoder suite in the README. Check narrow and wide layouts in all three languages. Document any change to a format limit or fallback.

Use only code and example designs you can contribute under MIT. Keep attribution and compatible third-party notices. Do not copy the main editor, its logo, private exports, customer files, keys or hosting configuration into a contribution. Share only synthetic test cases. Never claim machine compatibility from a software test alone.
