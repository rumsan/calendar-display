import { createFileRoute } from "@tanstack/react-router";
import { RoomBooking } from "@/components/room-booking";

export const Route = createFileRoute("/")({ component: App });

function App() {
  return <RoomBooking />;
}