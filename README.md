# Galaxy Curve Lab

A local viewer for your own radial measurements. Open `index.html` in a browser and choose a CSV file. Nothing needs to be installed for the viewer.

## Try it without using your data

1. Download or clone this repository and keep the files together. Open `index.html` directly in your browser.
2. Click **Open CSV** and choose [`examples/synthetic-curves.csv`](examples/synthetic-curves.csv). Column choices are filled in automatically.
3. **Synthetic A** should show **4 points** and **1 invalid row omitted**. Open **Table** to see radii ordered from 1 to 4. The blank supplied curve value at radius 3 creates a gap; the measurement is still plotted.
4. Switch **Object** to **Synthetic B**. Confirm it shows **3 points**, then click **Export SVG**. Open `radial-curve.svg`: it contains the active object's plot, even if you exported from Table view.

The example values are invented, in arbitrary units. The supplied curve column is sample input, not a fit or prediction produced by this app.

## Use your own CSV

Use a header row and select the radius and measured-value columns. Optional columns identify objects, give symmetric measurement uncertainties, or supply a curve you have already calculated in the same units. Rows without a numeric radius or measurement are counted and omitted. The data table and SVG export use the selected object.

No observational datasets, equations, fitting routines or reference models are included. Files are read in the browser and are not uploaded or saved by the app. Closing or reloading the page clears the session; SVG export writes a separate file only when requested.

## Browser regression test

The viewer itself has no dependencies. To run the developer-only smoke test with Node.js and Chromium:

```sh
npm ci --prefix tests
npm --prefix tests exec -- playwright install chromium
npm --prefix tests test
```

The test opens the actual HTML file offline, imports the synthetic CSV, checks both objects and the table, inspects the downloaded SVG, and verifies reload clears the session.
