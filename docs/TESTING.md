# Verifying a conversion

## Repeat the 1.1 software checks

Use Node.js 18 or newer and Python 3. Run from the repository root. The optional Python reader is only a development dependency.

```sh
python3 build.py
git diff --exit-code -- index.html
node tests/check.js
python3 -m venv .venv
.venv/bin/python -m pip install pyembroidery==1.5.1
.venv/bin/python tests/interop.py
```

On Windows use the interpreter in `.venv\Scripts\python.exe`. Run Python with assertions enabled.

| Check | Expected result | How to interpret it |
| --- | --- | --- |
| [Regression suite](../tests/check.js) | 14 groups | Examples include malformed records, asymmetric JEF offsets, colour changes, hoop limits, marker counts and altered coordinates. |
| [Format matrix](../tests/interop.py) | 25 pairs | Python writes a synthetic example in each format, JavaScript converts every input to five outputs, then Python reads the results. The comparison covers needle positions and colour change commands in order. Five pairs are same-format rewrites. |
| [Qanat](../examples/Qanat.jef) | 95.6 × 95.6 mm, 8,064 stitches and five blocks | All five writers must preserve these values. The length review should show 84 short, zero long and zero repeated punctures. |

The tests cover selected examples. They cannot establish compatibility with every version of a file format, trim convention or machine. Colour tables may differ between formats.

## Check the user interface

1. Load Qanat, play the sequence and inspect a short stitch. Move to the next marker and return to the whole design. Switching languages should preserve the design.
2. Export a copy. Reopen it and compare dimensions and blocks. Try the same steps in a narrow browser window.
3. Try opening a damaged file. Confirm that the program reports an error instead of offering a new export of stale data.
4. Save the offline app after opening your file. Reopen that HTML offline. It should show Qanat and contain no data from the file you loaded.

## Share a useful machine report

Check the output in the software for your machine. If you sew a sample, record the machine model, format pair, hoop, stabilizer, fabric, thread order, trims and any unexpected stops. Include the block and stitch number for a specific problem. Please [report reproducible results](https://github.com/aselina-batyr/aselina-stitch-converter/issues) with a synthetic example. Keep client files, private designs and contact details out of public reports.
