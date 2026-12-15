import { money } from "@/lib/format";
import { primeLocation } from "@/lib/location";
import { openSegment, openShift, useStore, type Zone } from "@/lib/store";
import { Button } from "@/components/ui";

function rateText(n: number) {
  return Number.isInteger(n) ? `$${n}` : money(n);
}

export function ShiftControls() {
  const settings = useStore((state) => state.settings);
  const shifts = useStore((state) => state.shifts);
  const override = useStore((state) => state.override);
  const gps = useStore((state) => state.gps);
  const startShift = useStore((state) => state.startShift);
  const endShift = useStore((state) => state.endShift);
  const setZone = useStore((state) => state.setZone);
  const setOverride = useStore((state) => state.setOverride);
  const followLocation = useStore((state) => state.followLocation);

  const shift = openShift(shifts);
  const segment = openSegment(shift);
  const zone = segment?.zone ?? null;
  const gpsLive = gps.status === "watching" || gps.status === "searching";

  function begin(next: Zone) {
    startShift(next);
    if (useStore.getState().settings.fence) void primeLocation();
  }

  function pin(next: Zone) {
    setZone(next, "pinned");
    if (settings.fence) setOverride(next);
  }

  if (!shift || !zone) {
    return (
      <Button onClick={() => begin("store")}>Clock in · {rateText(settings.storeRate)}/hr</Button>
    );
  }

  const canAuto = Boolean(settings.fence) && gpsLive && !override;

  return (
    <div className="grid gap-2">
      {!canAuto ? (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={zone === "store" ? "primary" : "secondary"}
            aria-pressed={zone === "store"}
            onClick={() => pin("store")}
          >
            In store
          </Button>
          <Button
            variant={zone === "drive" ? "primary" : "secondary"}
            aria-pressed={zone === "drive"}
            onClick={() => pin("drive")}
          >
            Driving
          </Button>
        </div>
      ) : null}
      {override && settings.fence ? (
        <Button variant="ghost" onClick={followLocation}>
          Follow location again
        </Button>
      ) : null}
      {settings.fence && !gpsLive ? (
        <Button variant="secondary" onClick={() => void primeLocation()}>
          Turn location on
        </Button>
      ) : null}
      <Button variant="secondary" onClick={endShift}>
        Clock out
      </Button>
    </div>
  );
}

export function LocationNote() {
  const fence = useStore((state) => state.settings.fence);
  const gps = useStore((state) => state.gps);
  const override = useStore((state) => state.override);
  const shift = useStore((state) => openShift(state.shifts));
  const zone = openSegment(shift)?.zone;

  if (!shift) return null;

  let text = "This rate stays until you change it.";
  if (!fence) {
    text = "No store circle yet, so this stays on store pay.";
  } else if (gps.status === "denied") {
    text = "Location is off. The rate will not switch on its own.";
  } else if (gps.status === "unavailable") {
    text = "This phone is not sharing a location.";
  } else if (gps.status === "searching" || gps.status === "idle") {
    text = "Finding your location.";
  } else if (override && zone) {
    text = "Holding this rate.";
  } else if (gps.status === "watching" && gps.distanceM != null) {
    const fuzzy = gps.accuracy != null && gps.accuracy > fence.radiusM;
    if (fuzzy) text = "Location is fuzzy, so this rate is holding.";
    else if (zone === "drive") text = "Switches when you come back.";
    else text = "Switches when you leave.";
  } else if (fence) {
    text = "Switches when you leave the store.";
  }

  return <p className="text-sm leading-relaxed text-muted">{text}</p>;
}
