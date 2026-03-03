import RoomsByTypePage from "../../../../src/features/hotel/pages/RoomsByTypePage";

export default function RoomsByType({ params }) {
  return <RoomsByTypePage roomTypeId={params.id} />;
}

