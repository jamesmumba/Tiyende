export type TransportType = "intercity" | "city_bus" | "minibus" | "taxi";
export type TrackingStatus = "on_time" | "delayed" | "offline" | "scheduled_only";
export type TicketStatus = "reserved" | "paid" | "cancelled" | "used";

export type City = {
  id: string;
  name: string;
  country: string;
};

export type Stop = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  zone?: string;
};

export type Route = {
  id: string;
  name: string;
  shortName: string;
  origin: string;
  destination: string;
  transportType: TransportType;
  fareNote: string;
  crowdLevel?: "low" | "medium" | "high";
  stops: Stop[];
};

export type TrackingUpdate = {
  routeId: string;
  vehicleId: string;
  latitude: number;
  longitude: number;
  speed: number;
  etaMinutes: number;
  delayMinutes: number;
  status: TrackingStatus;
  lastUpdated: string;
  nextStop?: string;
};

export type Trip = {
  id: string;
  origin: string;
  destination: string;
  operatorName: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  fare: number;
  currency: "ZMW";
  amenities: string[];
  seatsAvailable: number;
  seatClass: "standard" | "executive";
};

export type Ticket = {
  id: string;
  bookingReference: string;
  trip: Trip;
  passengerName: string;
  seatNumbers: string[];
  status: TicketStatus;
  validFrom: string;
  cancellationRules: string;
};

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  category: "trip" | "delay" | "arrival" | "booking" | "payment";
  read: boolean;
  createdAt: string;
};
