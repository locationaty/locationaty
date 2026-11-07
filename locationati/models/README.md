# 3D human models

`human-female.bin` and `human-male.bin` are baked from the MakeHuman base mesh, body-shape
targets and default skin weights (makehumancommunity.org). Those assets are released under
CC0 1.0 (public domain), so they can be used commercially.

Format: see `js/mannequin.js` (`parse`). The baking script lives outside the site.

**After re-baking, bump `ASSET_V` in `js/mannequin.js`.** These files are cached by browsers for a
week; the version number makes returning visitors download the new ones.
