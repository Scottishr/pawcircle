import { useEffect } from "react";
import { Routes, Route, useLocation, Link } from "react-router-dom";
import { Nav, Footer } from "./components/ui";
import Home from "./pages/Home";
import Pets from "./pages/Pets";
import PetPage from "./pages/PetPage";
import Studio from "./pages/Studio";
import Sponsors from "./pages/Sponsors";
import Trust from "./pages/Trust";
import Economics from "./pages/Economics";
import Method from "./pages/Method";

export default function App() {
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <>
      <div className="demobar"><div className="wrap"><span className="live-dot" /><span>Demo · every payment, pet, sponsor and amount is simulated (Stripe test mode). All models run in your browser at $0 inference.</span> <Link to="/method">How it works →</Link></div></div>
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/pets" element={<Pets />} />
          <Route path="/pet/:id" element={<PetPage />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/sponsors" element={<Sponsors />} />
          <Route path="/trust" element={<Trust />} />
          <Route path="/economics" element={<Economics />} />
          <Route path="/method" element={<Method />} />
          <Route path="*" element={<div className="wrap page"><h2>Not found.</h2><Link to="/">Home</Link></div>} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
