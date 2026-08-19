import { format, formatDistanceToNowStrict } from "date-fns";

export function formatTime(value: string) {
  return format(new Date(value), "HH:mm");
}

export function formatDate(value: string) {
  return format(new Date(value), "dd MMM yyyy");
}

export function timeAgo(value: string) {
  return `${formatDistanceToNowStrict(new Date(value))} ago`;
}

export function minutesLabel(minutes: number) {
  if (minutes <= 0) return "Now";
  if (minutes === 1) return "1 min";
  return `${minutes} mins`;
}
