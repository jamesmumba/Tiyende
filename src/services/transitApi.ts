import { lusakaRoutes, intercityTrips, sampleNotifications, sampleTickets } from "../constants/sampleData";
import { Route, Ticket, TrackingUpdate, Trip } from "../types/domain";
import { config } from "./config";
import { supabase } from "./supabase";

const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

function interpolateRoute(route: Route, vehicleOffsetSeconds: number): TrackingUpdate {
  const segmentCount = Math.max(route.stops.length - 1, 1);
  const routeCycleSeconds = 140;
  const progress = (((Date.now() / 1000 + vehicleOffsetSeconds) % routeCycleSeconds) / routeCycleSeconds) * segmentCount;
  const segmentIndex = Math.min(Math.floor(progress), segmentCount - 1);
  const fraction = progress - segmentIndex;
  const start = route.stops[segmentIndex];
  const end = route.stops[Math.min(segmentIndex + 1, route.stops.length - 1)];
  const latitude = start.latitude + (end.latitude - start.latitude) * fraction;
  const longitude = start.longitude + (end.longitude - start.longitude) * fraction;
  const etaMinutes = Math.max(1, Math.round((1 - fraction) * 8));

  return {
    routeId: route.id,
    vehicleId: `${route.shortName}-${vehicleOffsetSeconds > 0 ? "LOCAL-2" : "LOCAL-1"}`,
    latitude,
    longitude,
    speed: 26 + Math.round(fraction * 10),
    etaMinutes,
    delayMinutes: 0,
    status: "on_time",
    lastUpdated: new Date().toISOString(),
    nextStop: end.name
  };
}

export async function searchRoutes(query: string, filter?: string): Promise<Route[]> {
  await wait();
  const term = query.trim().toLowerCase();
  return lusakaRoutes.filter((route) => {
    const matchesFilter = !filter || filter === "all" || route.transportType === filter;
    const haystack = [route.name, route.shortName, route.origin, route.destination, ...route.stops.map((s) => s.name)]
      .join(" ")
      .toLowerCase();
    return matchesFilter && (!term || haystack.includes(term));
  });
}

export async function getRoute(routeId: string): Promise<Route | undefined> {
  await wait();
  return lusakaRoutes.find((route) => route.id === routeId);
}

export async function getTracking(routeId: string): Promise<TrackingUpdate[]> {
  try {
    const response = await fetch(`${config.simulatorUrl}/routes/${routeId}/tracking`);
    if (!response.ok) throw new Error("Simulator unavailable");
    const data = (await response.json()) as { vehicles: TrackingUpdate[] };
    return data.vehicles;
  } catch {
    const route = lusakaRoutes.find((item) => item.id === routeId) ?? lusakaRoutes[0];
    return [interpolateRoute(route, 0), interpolateRoute(route, 29)];
  }
}

export async function searchTrips(params: {
  origin: string;
  destination: string;
  seatClass?: string;
  passengers?: number;
}): Promise<Trip[]> {
  await wait();
  return intercityTrips.filter((trip) => {
    const origin = !params.origin || trip.origin.toLowerCase().includes(params.origin.toLowerCase());
    const destination = !params.destination || trip.destination.toLowerCase().includes(params.destination.toLowerCase());
    const seatClass = !params.seatClass || params.seatClass === "any" || trip.seatClass === params.seatClass;
    return origin && destination && seatClass && trip.seatsAvailable >= (params.passengers ?? 1);
  });
}

export async function reserveTicket(input: {
  trip: Trip;
  passengerName: string;
  seatNumbers: string[];
}): Promise<Ticket> {
  await wait();
  const ticket: Ticket = {
    id: `ticket-${Date.now()}`,
    bookingReference: `TYD-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    trip: input.trip,
    passengerName: input.passengerName,
    seatNumbers: input.seatNumbers,
    status: "reserved",
    validFrom: input.trip.departureTime,
    cancellationRules: "Reservation-only pilot: pay at operator desk or supported mobile money agent before departure."
  };

  try {
    await supabase.from("tickets").insert({
      booking_reference: ticket.bookingReference,
      passenger_name: ticket.passengerName,
      seat_numbers: ticket.seatNumbers,
      status: ticket.status,
      trip_id: ticket.trip.id
    });
  } catch {
    // Local reservation continues when Supabase is not configured.
  }
  return ticket;
}

export async function getTickets(): Promise<Ticket[]> {
  await wait();
  return sampleTickets;
}

export async function getNotifications() {
  await wait();
  return sampleNotifications;
}
