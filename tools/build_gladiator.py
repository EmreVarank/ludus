"""Build both playable bodies with an isolated Blender 5.3 profile."""
import argparse
import hashlib
import os
from pathlib import Path
import subprocess
import tempfile
import urllib.request
import zipfile

MPFB = '30c159e4632ce72a6c0c6ec9650987cf432608cc'
UAL = 'https://opengameart.org/sites/default/files/universal_animation_librarystandard.zip'

def unpack(folder, name, url, checksum):
    path = folder / name
    if not path.is_file():
        with urllib.request.urlopen(url, timeout=180) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != checksum:
            raise ValueError(f'Unexpected archive from {url}. Verify source and license.')
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest() != checksum:
        raise ValueError(f'Archive checksum mismatch: {path}')
    with zipfile.ZipFile(path) as archive:
        for member in archive.namelist():
            if not (folder / member).resolve().is_relative_to(folder):
                raise ValueError(member)
            archive.extract(member, folder)

def main():
    args = argparse.ArgumentParser()
    args.add_argument('--blender', default='blender', help='Blender 5.3 executable')
    args.add_argument('--cache', type=Path, help='Optional directory for verified source archives')
    args.add_argument('--body', choices=('cassius','valeria','both'), default='both')
    cfg = args.parse_args()
    with tempfile.TemporaryDirectory(prefix='ludus-mpfb-') as temp:
        work = Path(temp)
        assets = (cfg.cache or work).resolve()
        assets.mkdir(parents=True, exist_ok=True)
        unpack(assets, 'exact.zip', f'https://codeload.github.com/makehumancommunity/mpfb2/zip/{MPFB}',
               'baf69086f830150770a4ff4cad5e57adaf5b8be35def8daf9b962b9528acb72a')
        unpack(assets, 'ual.zip', UAL,
               '18ff1a7215f4852b320203e8aaf02a1578b5c8eef9027fbaedfcedc7b85a3ac2')
        env = dict(os.environ, LAB=str(assets), MPFB_PATH=str(assets / f'mpfb2-{MPFB}/src/mpfb'))
        for key in ('RESOURCES', 'CONFIG', 'SCRIPTS', 'EXTENSIONS'):
            env['BLENDER_USER_' + key] = str(work / 'profile' / key.lower())
        for body in (('cassius','valeria') if cfg.body=='both' else (cfg.body,)):
            # Cassius then gets his own sculpted head and baked skin.
            for step in ('gladiator.py', 'portrait.py') if body == 'cassius' else ('gladiator.py',):
                subprocess.run([cfg.blender, '-b', '--factory-startup', '--python-exit-code', '1',
                                '-P', str(Path(__file__).with_name(step).resolve())],
                               env=dict(env, BODY=body, WORK=str(work)), check=True)

if __name__ == '__main__':
    main()
