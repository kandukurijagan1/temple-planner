"""Multi-stop pilgrimage route optimizer powered by OSRM distance matrices (nearest-neighbor + 2-opt)."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.config import settings
from app.schemas.temple import CoordinatePoint, TravelMode
from app.services.maps.osrm import (
    calculate_osrm_route,
    fetch_osrm_table_matrix,
    filter_coincident_destinations,
)


def solve_open_tsp_nearest_neighbor_2opt(
    distance_matrix: list[list[float]], start_idx: int = 0
) -> list[int]:
    """Deterministic open-path nearest-neighbor + 2-opt optimizer over road distance matrix."""
    n = len(distance_matrix)
    if n <= 2:
        return list(range(n))

    unvisited = [i for i in range(n) if i != start_idx]
    route = [start_idx]
    current = start_idx
    while unvisited:
        nxt = min(unvisited, key=lambda j: distance_matrix[current][j])
        route.append(nxt)
        unvisited.remove(nxt)
        current = nxt

    def total_cost(order: list[int]) -> float:
        return sum(distance_matrix[order[i]][order[i + 1]] for i in range(len(order) - 1))

    improved = True
    while improved:
        improved = False
        best = total_cost(route)
        for i in range(1, n - 1):
            for j in range(i + 1, n):
                candidate = route[:i] + list(reversed(route[i : j + 1])) + route[j + 1 :]
                cand_cost = total_cost(candidate)
                if cand_cost + 1e-6 < best:
                    route = candidate
                    best = cand_cost
                    improved = True
    return route


async def optimize_temple_sequence(
    db: Session,
    origin: CoordinatePoint,
    temples: list[tuple[str, CoordinatePoint, int]],
    travel_mode: TravelMode,
    break_minutes: int,
) -> dict:
    """Optimize visit sequence using REAL OSRM road distance/duration matrices."""
    dest_pairs = [(tid, pt) for tid, pt, _ in temples]
    visit_map = {tid: visit_mins for tid, _, visit_mins in temples}

    active_pairs, skipped = filter_coincident_destinations(origin, dest_pairs)
    all_points = [origin] + [pt for _, pt in active_pairs]

    if len(active_pairs) == 1:
        ordered_pairs = active_pairs
        orig_dist = 0.0
        orig_travel = 0.0
        matrix_cached = False
    else:
        dist_km, dur_min, matrix_cached = await fetch_osrm_table_matrix(db, all_points, travel_mode)
        best_indices = solve_open_tsp_nearest_neighbor_2opt(dist_km, start_idx=0)
        ordered_pairs = [active_pairs[idx - 1] for idx in best_indices[1:]]
        orig_dist = sum(dist_km[k][k + 1] for k in range(len(all_points) - 1))
        orig_travel = sum(dur_min[k][k + 1] for k in range(len(all_points) - 1))

    route_details = await calculate_osrm_route(db, origin, ordered_pairs, travel_mode)

    ordered_ids = [tid for tid, _ in ordered_pairs]
    full_visit_ids = skipped + ordered_ids

    driving_min = int(route_details["totalDurationMinutes"])
    total_visit_min = sum(visit_map.get(tid, 0) for tid in full_visit_ids)
    total_trip_min = driving_min + total_visit_min + break_minutes

    alternatives = []
    if ordered_ids != [tid for tid, _ in active_pairs]:
        alternatives.append(
            {
                "label": "Your original stop order (matrix estimate)",
                "orderedTempleIds": skipped + [tid for tid, _ in active_pairs],
                "totalDistanceKm": round(orig_dist, 2),
                "totalTravelMinutes": round(orig_travel),
            }
        )

    warnings = [
        "Travel times are OSRM routing estimates based on OpenStreetMap roads (no live traffic feed).",
        "Temple opening timings are unverified reference schedules — confirm locally before departure.",
    ]
    if settings.using_public_osrm_demo:
        warnings.append(
            "Public OSRM demo server used (cached, throttled for personal low-volume use). Self-host OSRM for production."
        )
    if skipped:
        warnings.append(
            f"Skipped routing leg for {', '.join(skipped)} because your starting point is already at that temple (< 35 m). Visit estimate is still included."
        )

    return {
        "orderedTempleIds": full_visit_ids,
        "routedTempleIds": ordered_ids,
        "skippedCoincidentIds": skipped,
        "totalDistanceKm": route_details["totalDistanceKm"],
        "totalTravelMinutes": driving_min,
        "totalVisitMinutes": total_visit_min,
        "breakMinutes": break_minutes,
        "totalTripMinutes": total_trip_min,
        "durationBreakdown": {
            "routingDrivingMinutes": driving_min,
            "templeVisitMinutes": total_visit_min,
            "breakMinutes": break_minutes,
            "totalTripMinutes": total_trip_min,
            "formula": (
                f"{driving_min} min driving (OSRM estimate) + "
                f"{total_visit_min} min visits ({len(full_visit_ids)} temples) + "
                f"{break_minutes} min break = {total_trip_min} min"
            ),
        },
        "algorithm": "osrm_table_nearest_neighbor_2opt",
        "isPublicDemoServer": settings.using_public_osrm_demo,
        "isEstimate": True,
        "trafficAware": False,
        "cached": route_details.get("cached", False) and (matrix_cached or len(active_pairs) == 1),
        "cacheStatus": route_details.get("cacheStatus", "MISS"),
        "coordinates": route_details["coordinates"],
        "legs": route_details["legs"],
        "steps": route_details.get("steps", []),
        "legValidation": route_details["legValidation"],
        "routeAlternatives": alternatives,
        "attribution": "© OpenStreetMap contributors · OSRM",
        "warnings": warnings,
        "diagnostics": route_details["diagnostics"],
    }
