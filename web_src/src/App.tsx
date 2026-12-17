import { useEffect, useState } from "react";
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
  const [navKey, setNavKey] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setNavKey((k) => k + 1);
  }, [loc.pathname]);

  return (
    <>
      <div key={"bar-" + navKey} className="route-bar" aria-hidden="true" />
      <div className="demobar">
        <div className="wrap">
          <span>Demo · simulated payments (Stripe test mode) · all 3 models run on-device at $0 inference</span>
          <Link to="/method">How it works <span className="arr">→</span></Link>
        </div>
      </div>
      <Nav />
      <main>
        <div key={loc.pathname} className="page-stage">
          <Routes location={loc}>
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
        </div>
      </main>
      <Footer />
    </>
  );
}
