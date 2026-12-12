import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CompetitorFormModal } from "./components/CompetitorFormModal";
import { Layout } from "./components/Layout";
import { CategoriesPage } from "./pages/CategoriesPage";
import { ComparePage } from "./pages/ComparePage";
import { CompetitorDetailPage } from "./pages/CompetitorDetailPage";
import { CompetitorsPage } from "./pages/CompetitorsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { OpportunitiesPage } from "./pages/OpportunitiesPage";
import { ReportsPage } from "./pages/ReportsPage";
import { ResearchPage } from "./pages/ResearchPage";

export function App() {
  const [refreshToken, setRefreshToken] = useState(0);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const triggerRefresh = () => setRefreshToken((n) => n + 1);

  return (
    <BrowserRouter>
      <Layout onQuickAddCompetitor={() => setQuickAddOpen(true)}>
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage
                refreshToken={refreshToken}
                onAddCompetitor={() => setQuickAddOpen(true)}
              />
            }
          />
          <Route
            path="/competitors"
            element={
              <CompetitorsPage refreshToken={refreshToken} onDataChanged={triggerRefresh} />
            }
          />
          <Route
            path="/competitors/:id"
            element={
              <CompetitorDetailPage refreshToken={refreshToken} onDataChanged={triggerRefresh} />
            }
          />
          <Route path="/compare" element={<ComparePage refreshToken={refreshToken} />} />
          <Route
            path="/research"
            element={<ResearchPage refreshToken={refreshToken} onDataChanged={triggerRefresh} />}
          />
          <Route
            path="/opportunities"
            element={
              <OpportunitiesPage refreshToken={refreshToken} onDataChanged={triggerRefresh} />
            }
          />
          <Route
            path="/categories"
            element={
              <CategoriesPage refreshToken={refreshToken} onDataChanged={triggerRefresh} />
            }
          />
          <Route path="/reports" element={<ReportsPage refreshToken={refreshToken} />} />
        </Routes>
      </Layout>

      <CompetitorFormModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSaved={() => triggerRefresh()}
      />
    </BrowserRouter>
  );
}

export default App;
