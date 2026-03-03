import HotelDetailPage from "../../../../src/features/hotel/pages/HotelDetailPage";

export default function HotelDetail({ params }) {
  // Pass params as a prop or use context if needed
  // For now, HotelDetailPage uses useParams() hook which will work
  return <HotelDetailPage />;
}

