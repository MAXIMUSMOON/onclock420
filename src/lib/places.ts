import { createServerFn } from "@tanstack/react-start";

export type PlaceHit = {
  id: string;
  label: string;
  lat: number;
  lng: number;
};

export type PlaceResult =
  | { ok: true; places: PlaceHit[] }
  | { ok: false; message: string };

const FAIL = "Couldn't search just now. Drop a pin from where you're standing instead.";

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    street?: string;
    housenumber?: string;
    city?: string;
    state?: string;
  };
};

function photonLabel(props: PhotonFeature["properties"]) {
  if (!props) return "";
  const street = [props.housenumber, props.street].filter(Boolean).join(" ");
  const place = [props.city, props.state].filter(Boolean).join(", ");
  return [props.name, street, place].filter(Boolean).join(" · ");
}

async function fromPhoton(query: string): Promise<PlaceHit[]> {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "6");
  url.searchParams.set("lat", "32.516");
  url.searchParams.set("lon", "-93.732");
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "Hours/1.0" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { features?: PhotonFeature[] };
  return (json.features ?? [])
    .map((feature, index) => {
      const [lng, lat] = feature.geometry?.coordinates ?? [];
      if (lat == null || lng == null) return null;
      const label = photonLabel(feature.properties);
      if (!label) return null;
      return { id: `p-${index}-${lat.toFixed(5)}`, label, lat, lng };
    })
    .filter((hit): hit is PlaceHit => hit !== null);
}

async function fromNominatim(query: string): Promise<PlaceHit[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("q", query);
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Hours/1.0 (personal shift tracker)",
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const json = (await res.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
  return json
    .map((row, index) => {
      const lat = Number(row.lat);
      const lng = Number(row.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || !row.display_name) return null;
      return { id: `n-${index}-${lat.toFixed(5)}`, label: row.display_name, lat, lng };
    })
    .filter((hit): hit is PlaceHit => hit !== null);
}

export const searchPlaces = createServerFn({ method: "GET" })
  .validator((input: string) => {
    const query = input.trim().slice(0, 140);
    if (query.length < 3) throw new Error("Type at least 3 letters");
    return query;
  })
  .handler(async ({ data }): Promise<PlaceResult> => {
    try {
      const photon = await fromPhoton(data);
      if (photon.length > 0) return { ok: true, places: photon };
      const backup = await fromNominatim(data);
      if (backup.length > 0) return { ok: true, places: backup };
      return { ok: true, places: [] };
    } catch {
      return { ok: false, message: FAIL };
    }
  });
