import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { PreferencesProvider } from "./context/PreferencesContext";
import Layout from "./components/Layout";
import Markets from "./pages/Markets";

// The detail page pulls in the charting library, so load it on demand.
const CoinDetail = lazy(() => import("./pages/CoinDetail"));
const Watchlist = lazy(() => import("./pages/Watchlist"));
const NotFound = lazy(() => import("./pages/NotFound"));

export default function App() {
  return (
    <PreferencesProvider>
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Markets />} />
              <Route path="coins/:id" element={<CoinDetail />} />
              <Route path="watchlist" element={<Watchlist />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Analytics />
    </PreferencesProvider>
  );
}
