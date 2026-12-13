# MarkOrder Lab

[Open MarkOrder Lab](https://agcobra.github.io/markorder-lab/) to see how U+034F COMBINING GRAPHEME JOINER changes the NFC and NFD outputs for a lowercase a followed by an acute accent and a dot below.

## Use the lab

Open [docs/index.html](docs/index.html) in a browser. The two examples are readable without JavaScript. With JavaScript, the page checks all four outputs using `String.prototype.normalize`. Each copy button copies the displayed format. If the browser denies clipboard access, the page selects the result for manual copying.

In the workbench, enter up to 64 whitespace-separated Unicode scalar values in hex, with or without `U+`. Choose an insertion position and add CGJ, or remove every CGJ. The text view can hide differences in code point order. Switch to code points or JavaScript escapes to inspect the exact sequence.

All processing runs locally. The web files in [docs](docs/) work directly from disk without a build step or external libraries.

## Verify the examples

Run `python3 docs/verify.py` from this directory. The script loads [vectors.json](docs/vectors.json) next to it, prints the Python Unicode database version and checks each result with `unicodedata.normalize`. It exits with a failure status on a mismatch.

Each JSON object contains an `id` and three space-separated sequences of uppercase code points. The `input` is the source for both expected outputs, `NFD` and `NFC`. The page checks the values in the HTML independently, so keep the HTML and JSON in sync when editing.

The [Unicode Standard, §23.2.4](https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-23/) explains how CGJ prevents marks from reordering across it. [Unicode Standard Annex #15, §1.3](https://www.unicode.org/reports/tr15/) covers decomposition, canonical ordering and composition.
