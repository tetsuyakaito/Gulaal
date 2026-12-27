"""Run after npm run release, with the project root as the current directory."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

files = [Path(name) for name in (
    '.gitignore', 'index.html', 'package.json', 'package-lock.json',
    'vite.config.js', 'README.md', 'ART.md', 'release/Gulaal.html'
)]
for folder in ['public', 'src', 'tests', 'scripts', 'docs/screenshots']:
    files.extend(sorted(f for f in Path(folder).rglob('*')
                        if f.is_file() and f.suffix not in {'.pyc', '.log'} and not f.name.startswith('.')))
for name, extra in [('Source', []), ('Transfer', [Path('HANDOFF.md')])]:
    if extra and not extra[0].is_file():
        continue
    dest = Path('release') / f'Gulaal-{name}.zip'
    temp = dest.with_suffix('.zip.tmp')
    with ZipFile(temp, 'w', ZIP_DEFLATED) as archive:
        for file in files + extra:
            archive.write(file, Path('Gulaal') / file)
    with ZipFile(temp) as archive:
        assert archive.testzip() is None
    temp.replace(dest)
    print(dest)
