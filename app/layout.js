import { AuthProvider } from "@/context/AuthContext";
import "./globals.css"; // Keep your globals import if Next.js generated it

export const metadata = {
  title: "Electric Store",
  description: "Inventory Management System",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}