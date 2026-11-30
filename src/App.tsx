import { lazy, Suspense, useEffect, useState } from "react";
import { Dashboard } from "./components/Dashboard";
import { Gallery } from "./svg/Gallery";

/**
 * Routes: #/gallery[/<kind>] shows the model gallery; everything else is the tour.
 * The code profile's extra layer (analysis data, Errors and Improve) is loaded only
 * when the profile is "code", so a general tour never downloads it.
 */
const CodeApp = __PROFILE__ === "code" ? lazy(() => import("./code/CodeApp")) : null;

export function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const gallery = hash.match(/^#\/gallery(?:\/([a-z]+))?/);
  if (gallery) return <Gallery only={gallery[1]} />;
  if (CodeApp) {
    return (
      <Suspense fallback={<div className="boot" role="status">Loading the tour…</div>}>
        <CodeApp />
      </Suspense>
    );
  }
  return <Dashboard />;
}
