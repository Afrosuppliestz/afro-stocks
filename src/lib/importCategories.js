// Single source of truth for the catalog categories that can be bulk
// imported, either from a Google Sheet tab (matched by `label`) or an
// uploaded .xlsx/.xls/.csv file (matched by `slug`).
export const IMPORT_CATEGORIES = [
  { label: "Floor tiles", slug: "floor-tiles" },
  { label: "Wall tiles", slug: "wall-tiles" },
  { label: "WC", slug: "toilets" },
  { label: "Wash Basin", slug: "wash-basins" },
  { label: "Sinks", slug: "sinks" },
  { label: "Donald", slug: "donald-products" },
  { label: "Kludi", slug: "kludi-products" },
  { label: "Pool Tiles", slug: "pool-tiles" },
  { label: "Tile Accessories", slug: "tile-accessories" },
  { label: "Carpet Tiles", slug: "carpet-tiles" },
  { label: "Steps & Risers", slug: "step-tiles" },
  { label: "Bathroom Accessories", slug: "bathroom-accessories" },
  { label: "Roofing Tiles", slug: "roof-tiles" },
];
