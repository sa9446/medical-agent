import { useState, useCallback } from "react";
import * as Location from "expo-location";

export function useLocation() {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState<string>("");

  const fetchLocation = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;

    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    const { latitude, longitude } = loc.coords;
    setCoords({ lat: latitude, lng: longitude });

    // Reverse geocode to get human-readable address
    const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (geo) {
      const addr = [geo.streetNumber, geo.street, geo.city, geo.region, geo.country]
        .filter(Boolean)
        .join(", ");
      setAddress(addr);
    }

    return { lat: latitude, lng: longitude };
  }, []);

  return { coords, address, fetchLocation };
}
