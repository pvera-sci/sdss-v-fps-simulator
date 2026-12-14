# SDSS-V FPS simulator

An educational, step-by-step animation of the SDSS-V robotic Focal Plane System (FPS) at the 2.5 m du Pont telescope (Las Campanas Observatory). It follows the process from choosing a field to collecting spectra:

1. Choosing the field (robostrategy)
2. Assigning targets to 500 robots
3. Moving without collisions (kaiju)
4. Pointing the telescope
5. Back-illumination: light runs backwards to the Fiber Viewing Camera
6. Measure and correct
7. Why 5 µm?
8. How precise is that?
9. Guiding (GFA cameras)
10. Light enters the fiber
11. Dispersing the light (BOSS and APOGEE)
12. Collecting the data

Open `index.html` in a browser. "Video mode" plays every stage full screen with captions, ready for screen recording. Original soft-jazz music (walking bass, brushes and electric piano) is generated live in the browser. It is on by default and starts with your first click or key press, since browsers block sound before that; the "Music" button turns it off.

Real numbers cite their source on the page; illustrative parts are marked as simplifications.

## Sources

- SDSS, Focal Plane Systems: https://sdss.org/instruments/fps/
- Kollmeier et al. 2025, SDSS-V: https://arxiv.org/abs/2507.06989
- Blanton et al. 2025, robostrategy: https://arxiv.org/abs/2505.21328
- Sayres et al. 2021, kaiju: https://arxiv.org/abs/2012.04721
- Jurgenson et al. 2020, SDSS-V focal plane robot positioning metrology
- Engelman et al. 2022, SDSS-V focal plane system high-precision metrology

Created by Pablo Vera · v30 · December 2026

## Real spectra (optional)

Stage 13 ("Collecting the data") shows synthetic spectra unless `data/spectra.json` contains real ones.
Download a BOSS `spec-*.fits` and an APOGEE `apStar-*.fits` from the SDSS DR19 Science Archive and run:

```
python3 tools/make_spectra_json.py --boss spec-XXXX.fits --boss-name "Quasar ..., z = 1.5" \
    --apogee apStar-XXXX.fits --apogee-name "Red giant 2M..."
```

Commit the new `data/spectra.json`; the page then labels them "real SDSS DR19 spectrum".
