import type { Metadata } from "next";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "KREDIK | Finance that moves with you",
  description: "Straightforward loans for the people and businesses moving Kenya forward.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
