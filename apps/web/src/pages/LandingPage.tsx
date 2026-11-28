import { Nav } from "../components/Nav";
import { Hero } from "../components/Hero";
import { Sections } from "../components/Sections";
import { Footer } from "../components/Footer";
import { useAuth } from "../context/AuthContext";
import { DashboardPage } from "./DashboardPage";

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  // Signed-in students get their personal dashboard; guests see the landing page
  if (isAuthenticated) return <DashboardPage />;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Nav />
      <main id="main">
        <Hero />
        <Sections />
      </main>
      <Footer />
    </div>
  );
}
