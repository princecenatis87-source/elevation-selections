/* Elevation Home Services — Selections & Quantities v1
   The 40 curated items of Complete Selections Catalog v5 (16 flooring + 24 trim & doors).
   Source: Complete Selections Catalog v5. */
(function () {
  "use strict";
  var IMG = "assets/img/";

  var foundry = [
    ["Veil", "180126"], ["Drift", "180226"], ["Silt", "180326"],
    ["Grain", "180426"], ["Field", "180526"], ["Kiln", "180626"]
  ];
  var sonique = [
    ["Barley", "150124"], ["Tawny", "150224"], ["Harbor", "150324"], ["Russet", "150424"], ["Sable", "150524"],
    ["Hazelwood", "150624"], ["Cedar", "150724"], ["Chestnut", "150824"], ["Willow", "150924"], ["Brindle", "151024"]
  ];

  var items = [];

  foundry.forEach(function (f) {
    var slug = "foundry-" + f[0].toLowerCase();
    items.push({
      id: slug, category: "flooring", group: "Foundry Collection",
      name: "Foundry – " + f[0], code: "SKU " + f[1],
      badge: 'Foundry · 9" × 60" SPC',
      spec: 'Foundry Collection · 9" × 60" plank · 8 mm SPC · 20 mil wear layer',
      image: IMG + slug + "-room.webp", swatch: IMG + slug + "-swatch.webp", fit: "cover",
      search: "foundry " + f[0] + " " + f[1] + " flooring spc vinyl plank"
    });
  });
  sonique.forEach(function (f) {
    var slug = "sonique-" + f[0].toLowerCase();
    items.push({
      id: slug, category: "flooring", group: "Sonique Collection",
      name: "Sonique – " + f[0], code: "SKU " + f[1],
      badge: 'Sonique · 9" × 60" SPC',
      spec: 'Sonique Collection · 9" × 60" plank · 7 mm SPC · 20 mil wear layer',
      image: IMG + slug + "-room.webp", swatch: IMG + slug + "-swatch.webp", fit: "cover",
      search: "sonique " + f[0] + " " + f[1] + " flooring spc vinyl plank"
    });
  });

  function trim(category, group, code, dims, material, extra) {
    var slug = "trim-" + code.toLowerCase().replace(/ /g, "-");
    var it = {
      id: slug, category: category, group: group,
      name: code, code: code,
      badge: dims + " · " + material,
      spec: dims + " · " + material,
      image: IMG + slug + ".webp", fit: "contain",
      search: code + " " + dims + " " + material + " " + group
    };
    if (extra) { for (var k in extra) { it[k] = extra[k]; } }
    items.push(it);
  }

  // Baseboards (10): 3 1/4" (3) + 5 1/4" (6) + 6 1/4" (1), Primed Finger-Joint Pine
  trim("baseboards", '3 1/4" Baseboards', "366 B", '9/16" x 3-1/4"', "Primed FJ Pine");
  trim("baseboards", '3 1/4" Baseboards', "713", '9/16" x 3-1/4"', "Primed FJ Pine");
  trim("baseboards", '3 1/4" Baseboards', "623", '9/16" x 3-1/4"', "Primed FJ Pine");
  trim("baseboards", '5 1/4" Baseboards', "SD 5", '9/16" x 5-1/4"', "Primed FJ Pine");
  trim("baseboards", '5 1/4" Baseboards', "618", '9/16" x 5-1/4"', "Primed FJ Pine");
  trim("baseboards", '5 1/4" Baseboards', "218B", '9/16" x 5-1/4"', "Primed FJ Pine");
  trim("baseboards", '5 1/4" Baseboards', "688", '9/16" x 5-1/4"', "Primed FJ Pine");
  trim("baseboards", '5 1/4" Baseboards', "5180", '9/16" x 5-1/4"', "Primed FJ Pine");
  trim("baseboards", '5 1/4" Baseboards', "3665B", '9/16" x 5-1/4"', "Primed FJ Pine");
  trim("baseboards", '6 1/4" Baseboards', "6180", '11/16" x 6-1/4"', "Primed FJ Pine");

  // Casings (4)
  trim("casings", "Casings", "316L", '11/16" x 2-1/4"', "Primed FJ Pine");
  trim("casings", "Casings", "366L", '11/16" x 2-1/4"', "Primed FJ Pine");
  trim("casings", "Casings", "CA 258 FJWP", '11/16" x 2-5/8"', "Primed FJ Pine");
  trim("casings", "Casings", "445", '11/16" x 3-1/4"', "Primed FJ Pine");

  // Shoe Mould, Cove & Quarter Round (6)
  trim("shoe", "Shoe Mould, Cove & Quarter Round", "887 L", '3/8" x 1-1/4"', "Primed FJ Pine");
  trim("shoe", "Shoe Mould, Cove & Quarter Round", "916 L", '3/8" x 1-3/8"', "Primed FJ Pine");
  trim("shoe", "Shoe Mould, Cove & Quarter Round", "856 L", '3/8" x 1-3/8"', "Primed FJ Pine");
  trim("shoe", "Shoe Mould, Cove & Quarter Round", "129", '7/16" x 11/16"', "Primed FJ Pine");
  trim("shoe", "Shoe Mould, Cove & Quarter Round", "100", '11/16" x 11/16"', "Primed FJ Pine");
  trim("shoe", "Shoe Mould, Cove & Quarter Round", "106", '3/4" x 3/4"', "Primed FJ Pine", { tag: "Elevation Standard" });

  // Interior Doors — Plantation Series (4)
  function door(code, panels, style, extra) {
    var slug = "trim-" + code.toLowerCase().replace(/ /g, "-");
    var it = {
      id: slug, category: "doors", group: "Interior Doors — Plantation Series",
      name: code, code: code,
      badge: style ? panels + " · " + style : panels,
      spec: (style ? panels + " · " + style : panels) + " · Solid Core or Hollow Core",
      image: IMG + slug + ".webp", fit: "contain",
      search: code + " " + panels + " " + (style || "") + " door plantation interior"
    };
    if (extra) { for (var k in extra) { it[k] = extra[k]; } }
    items.push(it);
  }
  door("PN 101", "1 panel", "1-Panel Shaker");
  door("PN 201", "2 panels", "2-Panel Shaker");
  door("PN 301", "3 panels", "");
  door("PN 601", "6 panels", "6-Panel Shaker", { bifold: true, tag: "Bifold Available" });

  window.ELEVATION_PRODUCTS = items;
  window.ELEVATION_CATEGORIES = [
    { id: "all", label: "All" },
    { id: "flooring", label: "Flooring", title: "Flooring", sub: "Infinity Floors · Foundry & Sonique" },
    { id: "baseboards", label: "Baseboards", title: "Baseboards", sub: '3 1/4", 5 1/4" & 6 1/4" · Primed FJ Pine' },
    { id: "casings", label: "Casings", title: "Casings", sub: '2 1/4" through 3 1/4" widths' },
    { id: "shoe", label: "Shoe & Trim", title: "Shoe Mould, Cove & Quarter Round", sub: '3/8" and larger' },
    { id: "doors", label: "Doors", title: "Interior Doors — Plantation Series", sub: "Solid Core & Hollow Core options" }
  ];
})();
