# Web Map Using MapLibre GL -- ! In Progress !

## Run the map locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` and open <http://localhost:8000/>. The map loads its published layers over the internet. The Traffic toggle appears when the map finds a local `web_map/data_cleaning/traffic.geojson` or reaches the hosted copy.

## Regenerate the map data

Put these files in a `data/` folder at the repository root.

**Zoning_Application_Portal_(ZAP).csv**: from Zoning Application Portal on NYC Open Data

**PLUTO.csv**: From NYC Open Data Pluto

**CEQR_Project_Locations.csv**: From NYC Open Data CEQR Project locations

**TAX_LOT_POLYGON.csv**: From NYC Open Data Tax Lot Polygons
**2015_Street_Tree_Census.csv**: From NYC 2015 Tree Census
**CEQR_Project_Info.csv**: From NYC Open Data
**CEQR_Project_Milestones.csv**: From NYC Open Data


Run `cleaning.py` and `tree_cleaning.py` from `web_map/data_cleaning/` to generate GeoJSON for the map layers. To generate the optional traffic overlay, place both `traffic.csv` and `nyc_lion14d/lion.gdb` in `data/`. If either input is missing, `cleaning.py` skips traffic generation.
