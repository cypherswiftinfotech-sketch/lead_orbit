export interface DetectedLocation {
  city: string;
  countryCode: string;
}

export async function detectLiveLocation(): Promise<DetectedLocation> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    throw new Error("Live location is not supported by your browser.");
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 60000,
    });
  });

  const { latitude, longitude } = position.coords;
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}&zoom=10`
  );

  if (!res.ok) {
    throw new Error("Could not resolve your city from coordinates.");
  }

  const data = await res.json();
  const addr = data?.address ?? {};
  const city =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.municipality ||
    addr.state_district ||
    addr.state ||
    "";
  const countryCode =
    typeof addr.country_code === "string" ? addr.country_code.toUpperCase() : "";

  if (!city) {
    throw new Error("Could not detect a city name for your current location.");
  }

  return { city, countryCode };
}
