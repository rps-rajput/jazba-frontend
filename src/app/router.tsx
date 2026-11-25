import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { FoundationStatusPage } from "../features/dashboard/FoundationStatusPage";
import { AppShell } from "../layouts/AppShell";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<FoundationStatusPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
