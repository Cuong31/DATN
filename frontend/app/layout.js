import "../src/style.css";
import { AuthProvider } from "../src/lib/contexts/AuthContext";

export const metadata = {
  title: "Hotel ROMANIA",
  description: "Đặt phòng khách sạn cao cấp",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

