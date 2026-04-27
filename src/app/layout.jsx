import "./globals.css";
import { AdminAuthProvider } from "@/components/AdminAuthProvider";

export const metadata = {
  title: "CricWave Admin",
  description: "Separate admin dashboard for CricWave",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AdminAuthProvider>{children}</AdminAuthProvider>
      </body>
    </html>
  );
}
