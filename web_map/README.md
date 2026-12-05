# Web Map Using MapLibre GL -- ! In Progress !

# Data Requirements - Put these files in a folder outside of mapping and web_map called "data"

**Zoning_Application_Portal_(ZAP).csv**: from Zoning Application Portal on NYC Open Data

**PLUTO.csv**: From NYC Open Data Pluto

**CEQR_Project_Locations.csv**: From NYC Open Data CEQR Project locations

**TAX_LOT_POLYGON.csv**: From NYC Open Data Tax Lot Polygons
**2015_Street_Tree_Census.csv**: From NYC 2015 Tree Census
**CEQR_Project_Info.csv**: From NYC Open Data


Run `cleaning.py` and `tree_cleaning.py` from `web_map/data_cleaning/` to generate the map layers. The traffic overlay is optional. To generate it, place `traffic.csv` and `nyc_lion14d/lion.gdb` in `data/`. If the geodatabase is missing, `cleaning.py` skips traffic generation.
