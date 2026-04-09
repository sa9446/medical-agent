"""Hospital finder route."""
from fastapi import APIRouter, Query
from services.hospital import find_nearest

router = APIRouter(prefix="/hospitals", tags=["hospitals"])


@router.get("/nearby")
async def nearby_hospitals(
    lat: float = Query(..., description="Patient latitude"),
    lng: float = Query(..., description="Patient longitude"),
    radius: int = Query(5000, description="Search radius in meters"),
):
    hospitals = await find_nearest(lat, lng, radius)
    return {"hospitals": hospitals}
