import { NotificationItem, Route, Ticket, Trip } from "../types/domain";

export const lusakaRoutes: Route[] = [
  {
    id: "lusaka-kabwata-001",
    name: "Town Centre to Kabwata",
    shortName: "KBT-1",
    origin: "Kulima Tower",
    destination: "Kabwata Market",
    transportType: "minibus",
    fareNote: "Pay on board. Cash and mobile money commonly accepted.",
    crowdLevel: "medium",
    stops: [
      { id: "kulima", name: "Kulima Tower", latitude: -15.4167, longitude: 28.2869, zone: "CBD" },
      { id: "civic", name: "Civic Centre", latitude: -15.4216, longitude: 28.2928, zone: "CBD" },
      { id: "kabwata", name: "Kabwata Market", latitude: -15.4372, longitude: 28.3018, zone: "Kabwata" }
    ]
  },
  {
    id: "lusaka-manda-002",
    name: "CBD to Manda Hill",
    shortName: "MH-2",
    origin: "City Market",
    destination: "Manda Hill",
    transportType: "city_bus",
    fareNote: "Pay on board. Ask conductor for current fare.",
    crowdLevel: "low",
    stops: [
      { id: "city-market", name: "City Market", latitude: -15.4141, longitude: 28.2837, zone: "CBD" },
      { id: "arcades", name: "Arcades", latitude: -15.3927, longitude: 28.3138, zone: "Great East Road" },
      { id: "manda", name: "Manda Hill", latitude: -15.3948, longitude: 28.3078, zone: "Great East Road" }
    ]
  },
  {
    id: "lusaka-chilenje-003",
    name: "Town Centre to Chilenje",
    shortName: "CHL-3",
    origin: "Lusaka CBD",
    destination: "Chilenje",
    transportType: "minibus",
    fareNote: "Pay on board. Cash recommended during peak periods.",
    crowdLevel: "high",
    stops: [
      { id: "cbd", name: "Lusaka CBD", latitude: -15.416, longitude: 28.282, zone: "CBD" },
      { id: "longacres", name: "Longacres", latitude: -15.423, longitude: 28.313, zone: "Longacres" },
      { id: "chilenje", name: "Chilenje Market", latitude: -15.454, longitude: 28.326, zone: "Chilenje" }
    ]
  }
];

export const intercityTrips: Trip[] = [
  {
    id: "trip-lsk-ndola-0700",
    origin: "Lusaka",
    destination: "Ndola",
    operatorName: "Copperbelt Express",
    departureTime: new Date(Date.now() + 86400000).toISOString(),
    arrivalTime: new Date(Date.now() + 86400000 + 6 * 3600000).toISOString(),
    durationMinutes: 360,
    fare: 280,
    currency: "ZMW",
    amenities: ["AC", "USB", "Reclining seats"],
    seatsAvailable: 18,
    seatClass: "standard"
  },
  {
    id: "trip-lsk-lstone-0830",
    origin: "Lusaka",
    destination: "Livingstone",
    operatorName: "Southern Coach",
    departureTime: new Date(Date.now() + 90000000).toISOString(),
    arrivalTime: new Date(Date.now() + 90000000 + 7 * 3600000).toISOString(),
    durationMinutes: 420,
    fare: 330,
    currency: "ZMW",
    amenities: ["AC", "Refreshment stop"],
    seatsAvailable: 9,
    seatClass: "executive"
  }
];

export const sampleTickets: Ticket[] = [
  {
    id: "ticket-001",
    bookingReference: "TYD-24K9M",
    trip: intercityTrips[0],
    passengerName: "Tiyende Passenger",
    seatNumbers: ["7A"],
    status: "reserved",
    validFrom: intercityTrips[0].departureTime,
    cancellationRules: "Reservation may be cancelled up to 2 hours before departure."
  }
];

export const sampleNotifications: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Kabwata route running normally",
    body: "KBT-1 vehicles are currently on time near Civic Centre.",
    category: "delay",
    read: false,
    createdAt: new Date().toISOString()
  },
  {
    id: "notif-2",
    title: "Reservation confirmed",
    body: "Your Copperbelt Express reservation TYD-24K9M is in your ticket wallet.",
    category: "booking",
    read: true,
    createdAt: new Date(Date.now() - 3600000).toISOString()
  }
];
