"""Build the portable app and its matching MIT source archive outside the checkout."""
from base64 import b64encode
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
FILES = """
.gitignore LICENSE README.md GUIDE.md CONTRIBUTING.md CHANGELOG.md THIRD-PARTY-NOTICES.txt
build.py package_release.py index.html examples/Qanat.jef examples/ornament.py
src/app.js src/codec.js src/shell.html src/style.css src/words.js
tests/check.js tests/convert.js tests/interop.py
docs/TESTING.md docs/converter.jpg docs/mobile-kk.jpg docs/inspection-ru.jpg
""".split()


def package(output):
    if output == ROOT or ROOT in output.parents:
        raise ValueError("Choose an output folder outside this repository")
    output.mkdir(parents=True, exist_ok=True)
    subprocess.run([sys.executable, str(ROOT / 'build.py')], check=True)
    archive = output / 'Aselina-Stitch-Source-1.1.zip'
    with ZipFile(archive, 'w', compression=ZIP_DEFLATED) as z:
        for name in FILES:
            path = ROOT / name
            if path.resolve() != path or not path.is_file():
                raise ValueError(name)
            # Normalise dates and modes so repeated builds have the same digest.
            info = ZipInfo('aselina-stitch-converter/' + name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, path.read_bytes(), compress_type=ZIP_DEFLATED)
    page = (ROOT / 'index.html').read_text(encoding='utf-8')
    assert page.count('__SOURCE_ZIP__') == 1
    page = page.replace('__SOURCE_ZIP__', b64encode(archive.read_bytes()).decode('ascii'))
    (output / 'Aselina-Stitch-Converter-1.1.html').write_text(page, encoding='utf-8')


if __name__ == '__main__':
    package(Path(sys.argv[1]).resolve())
