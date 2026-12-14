#!/usr/bin/env python3
"""Turn real SDSS spectra into data/spectra.json for the simulator's "Collecting the data" stage.

Usage (needs numpy and astropy):
  python3 tools/make_spectra_json.py --boss spec-XXXX.fits --boss-name "Quasar SDSS J..., z = 1.52" \
      --apogee apStar-XXXX.fits --apogee-name "Red giant 2M..."

BOSS: an SDSS spec-*.fits file (HDU 1 table with columns loglam and flux).
APOGEE: an apStar-*.fits or aspcapStar-*.fits file (HDU 1 flux, wavelength from CRVAL1/CDELT1 in log10 Å).
Download them from the SDSS DR19 Science Archive (https://dr19.sdss.org/) and commit the resulting
data/spectra.json: the page loads it automatically and shows "real SDSS DR19 spectrum" instead of the synthetic one.
"""
import argparse, json, os
import numpy as np
from astropy.io import fits

def down(x, y, n=3000):
    ok = np.isfinite(x) & np.isfinite(y)
    x, y = x[ok], y[ok]
    if len(x) > n:
        k = len(x) // n
        m = (len(x) // k) * k
        x, y = x[:m].reshape(-1, k).mean(1), y[:m].reshape(-1, k).mean(1)
    return [round(float(v), 4) for v in x], [round(float(v), 5) for v in y]

def boss(path):
    d = fits.getdata(path, 1)
    lam = 10 ** np.asarray(d['loglam'], float) / 10.0  # nm
    return down(lam, np.asarray(d['flux'], float))

def apogee(path):
    with fits.open(path) as h:
        hd, f = h[1].header, np.asarray(h[1].data, float)
        if f.ndim > 1:
            f = f[0]
        lam = 10 ** (hd['CRVAL1'] + hd['CDELT1'] * np.arange(f.size)) / 1e4  # µm
    f[f <= 0] = np.nan
    return down(lam, f)

ap = argparse.ArgumentParser()
ap.add_argument('--boss'); ap.add_argument('--boss-name', default='BOSS spectrum')
ap.add_argument('--apogee'); ap.add_argument('--apogee-name', default='APOGEE spectrum')
ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '..', 'data', 'spectra.json'))
a = ap.parse_args()
out = {}
if a.boss:
    x, y = boss(a.boss); out['boss'] = {'name': a.boss_name, 'lam': x, 'flux': y}
if a.apogee:
    x, y = apogee(a.apogee); out['apogee'] = {'name': a.apogee_name, 'lam': x, 'flux': y}
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
json.dump(out, open(a.out, 'w'))
print('wrote', a.out, list(out))
