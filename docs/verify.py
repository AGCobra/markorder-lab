"""Run python3 verify.py beside vectors.json. Only the standard library is used."""

import json
from pathlib import Path
import unicodedata


def from_points(value):
    return "".join(chr(int(point[2:], 16)) for point in value.split())


def to_points(text):
    return " ".join(f"U+{ord(char):04X}" for char in text)


def main():
    data = Path(__file__).with_name("vectors.json")
    cases = json.loads(data.read_text(encoding="utf-8"))
    if [case["id"] for case in cases] != ["without-cgj", "with-cgj"]:
        raise SystemExit("Expected both MarkOrder Lab vectors in vectors.json.")

    failed = 0
    print("Python Unicode database", unicodedata.unidata_version)
    for case in cases:
        source = from_points(case["input"])
        if to_points(source) != case["input"]:
            raise SystemExit(f"Unexpected input notation in {case['id']}")
        for form in ("NFD", "NFC"):
            actual = to_points(unicodedata.normalize(form, source))
            passed = actual == case[form]
            print("PASS" if passed else "FAIL", case["id"], form, actual)
            if not passed:
                print("  Expected", case[form])
                failed += 1
    if failed:
        raise SystemExit(f"{failed} normalization checks failed.")


if __name__ == "__main__":
    main()
