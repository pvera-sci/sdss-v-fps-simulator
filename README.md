# SDSS-V FPS simulator

An educational, step-by-step animation of the SDSS-V robotic Focal Plane System (FPS) at the 2.5 m du Pont telescope (Las Campanas Observatory). It follows the process from choosing a field to collecting spectra:

1. What is SDSS-V?
2. Before the robots: plug plates
3. Choosing the field (robostrategy)
4. Meet the robots, then give them targets
5. Moving without collisions (kaiju)
6. Pointing the telescope
7. Back-illumination: light runs backwards to the Fiber Viewing Camera
8. Measure and correct
9. Why 5 µm?
10. How precise is that?
11. Opening the shutter: stars and quasars
12. Light enters the fiber
13. Guiding (GFA cameras)
14. To the spectrographs
15. Dispersing the light (BOSS and APOGEE)
16. From raw image to spectrum
17. Collecting the data
18. A whole night: then and now

Open `index.html` in a browser. Original music (soft strings and gently arpeggiated piano) is generated live in the browser; it has a calm, documentary feel. It is on by default and starts with your first click or key press, since browsers block sound before that; the "Music" button turns it off.

Real numbers cite their source on the page; illustrative parts are marked as simplifications.

## Sources

- SDSS, Focal Plane Systems: https://sdss.org/instruments/fps/
- Kollmeier et al. 2025, SDSS-V: https://arxiv.org/abs/2507.06989
- Blanton et al. 2025, robostrategy: https://arxiv.org/abs/2505.21328
- Sayres et al. 2021, kaiju: https://arxiv.org/abs/2012.04721
- Wilson et al. 2019, APOGEE spectrographs: https://arxiv.org/abs/1902.00928
- Jurgenson et al. 2020, SDSS-V focal plane robot positioning metrology
- Engelman et al. 2022, SDSS-V focal plane system high-precision metrology

Created by Pablo Vera · v118 · December 2026

## Real spectra (optional)

Stage 17 ("Collecting the data") shows synthetic spectra unless `data/spectra.json` contains real ones.
Download a BOSS `spec-*.fits` and an APOGEE `apStar-*.fits` from the SDSS DR19 Science Archive and run:

```
python3 tools/make_spectra_json.py --boss spec-XXXX.fits --boss-name "Quasar ..., z = 1.5" \
    --apogee apStar-XXXX.fits --apogee-name "Red giant 2M..."
```

Commit the new `data/spectra.json`; the page then labels them "real SDSS DR19 spectrum".

## Try it yourself

The interactive mode shows the whole FPS as a 3D model (drag to turn, scroll to zoom): thermal enclosure, focal plate with 500 robots, 60 fiducials and 6 guide cameras, glycol cooling, patch panels with the fibers running from the robots to the outside, the FBI integrating spheres, the BOSS slithead box and the APOGEE gang connector, latched to the du Pont Cassegrain focus. The enclosure turns see-through while the robots move. Component layout follows photos from the du Pont team and Kollmeier et al. 2025 (arXiv:2507.06989); proportions are approximate.

## Follow a photon

"Follow a photon" (Explore group) is one continuous 3D flight, from a quasar or a red giant, through the du Pont telescope and a robot's fiber, to a line in the spectrum. The scene is in `js/photon.js`. Distances and sizes are compressed and shapes are simplified; the spectra are synthetic. The quasar's light-travel time (9.5 billion years at z = 1.49) uses a flat ΛCDM cosmology with H0 = 67.4 km/s/Mpc and Ωm = 0.315 (Planck 2018). The red giant is in the Large Magellanic Cloud, at 49.6 kpc, about 160,000 light-years (Pietrzyński et al. 2019); it is an example, not a catalogued star. The narration (English and Spanish, one clip per sentence in `audio/photon/`) drives the pace: the flight waits for each sentence to end.

## 3D model

The "Try it yourself" model is drawn with WebGL using [three.js](https://threejs.org) (MIT license, bundled in `lib/`). The scene is built in `js/fps3d.js`. If WebGL is not available, the page falls back to a simpler 2D drawing.

## Pace

Since v118 the film runs in about 9:45 (English) or 10:00 (Spanish) instead of 11:37: the pauses between sentences are shorter and the voice plays 8% faster at the same pitch. No sentence, step or text was removed. Add `?pace=0` to the address for the original timing.
