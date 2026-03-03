import { Suspense } from "react";
import BookingFormPage from "../../src/features/booking/pages/BookingFormPage";

function BookingContent() {
  return <BookingFormPage />;
}

export default function Booking() {
  return (
    <Suspense fallback={<div style={{ padding: "40px", textAlign: "center" }}>Đang tải...</div>}>
      <BookingContent />
    </Suspense>
  );
}

// Enable dynamic rendering for searchParams
export const dynamic = 'force-dynamic';

