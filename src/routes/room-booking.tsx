import { createFileRoute } from "@tanstack/react-router";
import { RoomBooking } from "@/components/room-booking";

export const Route = createFileRoute("/room-booking")({ component: RoomBookingPage });

function RoomBookingPage() {
  return <RoomBooking />;
}
