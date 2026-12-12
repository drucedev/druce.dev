// NOAA fractional-year approximation. UTC and Berlin's longitude determine
// solar noon without relying on the viewer's time zone or DST rules.
function solarTimes(now: Date) {
  const year = now.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const days = (Date.UTC(year + 1, 0, 1) - start) / 86400000;
  const minutes = (now.getTime() - start) / 60000;
  const angle = (2 * Math.PI * Math.floor(minutes / 1440)) / days;
  const { sin, cos, tan, acos } = Math;
  const rad = Math.PI / 180;
  const latitude = 52.52 * rad;
  const longitude = 13.405;
  const equation =
    229.18 *
    (0.000075 +
      0.001868 * cos(angle) -
      0.032077 * sin(angle) -
      0.014615 * cos(2 * angle) -
      0.040849 * sin(2 * angle));
  const declination =
    0.006918 -
    0.399912 * cos(angle) +
    0.070257 * sin(angle) -
    0.006758 * cos(2 * angle) +
    0.000907 * sin(2 * angle) -
    0.002697 * cos(3 * angle) +
    0.00148 * sin(3 * angle);

  // Standard sunrise includes the solar radius and atmospheric refraction.
  const hourAngle = acos(
    cos(90.833 * rad) / (cos(latitude) * cos(declination)) - tan(latitude) * tan(declination),
  );
  const noon = 720 - 4 * longitude - equation;
  const halfDay = (4 * hourAngle) / rad;
  const midnight = start + Math.floor(minutes / 1440) * 86400000;
  return {
    sunrise: midnight + (noon - halfDay) * 60000,
    sunset: midnight + (noon + halfDay) * 60000,
  };
}

// One continuous path through sunrise, noon and sunset. Outside the visible
// interval, bend away from the screen with zero added velocity at either edge.
function position(ms: number, rise: number, set: number) {
  const hour = 3600000;
  const before = Math.min(1, Math.max(0, (rise - ms) / hour));
  const after = Math.min(1, Math.max(0, (ms - set) / hour));
  const t = (Math.max(rise - hour, Math.min(ms, set + hour)) - rise) / (set - rise);
  return {
    x: 44 + t * (97.4 - 42.8 * t) + 32 * after ** 2,
    y: 2 + t * (21 + 30 * t) - 36 * before ** 2,
  };
}

export function berlinSky(now: Date) {
  const ms = now.getTime();
  const { sunrise, sunset } = solarTimes(now);
  // Change to the next night's arc at solar noon, while the moon is offscreen.
  const morning = ms < (sunrise + sunset) / 2;
  const neighbour = solarTimes(new Date(ms + (morning ? -1 : 1) * 86400000));
  const moon = morning
    ? position(ms, neighbour.sunset, sunrise)
    : position(ms, sunset, neighbour.sunrise);

  // The sky fades over an hour; the discs themselves pass behind the edges.
  const inside = Math.min(ms - sunrise, sunset - ms);
  const t = Math.max(0, Math.min(1, 0.5 + inside / 3600000));
  return { sun: position(ms, sunrise, sunset), moon, daylight: t * t * (3 - 2 * t) };
}
