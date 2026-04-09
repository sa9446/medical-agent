"""Find nearest hospitals using Google Places API."""
import os
import httpx

GOOGLE_PLACES_API_KEY = os.getenv("GOOGLE_PLACES_API_KEY", "")
PLACES_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"


async def find_nearest(lat: float, lng: float, radius_m: int = 5000) -> list[dict]:
    """Return up to 5 nearest hospitals with name, address, phone, distance."""
    if not GOOGLE_PLACES_API_KEY:
        return [{"error": "GOOGLE_PLACES_API_KEY not configured"}]

    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(
            PLACES_URL,
            params={
                "location": f"{lat},{lng}",
                "radius": radius_m,
                "type": "hospital",
                "key": GOOGLE_PLACES_API_KEY,
            },
        )
        resp.raise_for_status()
        results = resp.json().get("results", [])[:5]

        hospitals = []
        for place in results:
            place_id = place["place_id"]
            # Fetch phone number via details API
            details_resp = await client.get(
                DETAILS_URL,
                params={
                    "place_id": place_id,
                    "fields": "name,formatted_address,formatted_phone_number,geometry",
                    "key": GOOGLE_PLACES_API_KEY,
                },
            )
            detail = details_resp.json().get("result", {})
            hospitals.append({
                "name": detail.get("name", place.get("name")),
                "address": detail.get("formatted_address", ""),
                "phone": detail.get("formatted_phone_number", "N/A"),
                "lat": detail.get("geometry", {}).get("location", {}).get("lat"),
                "lng": detail.get("geometry", {}).get("location", {}).get("lng"),
            })

    return hospitals
