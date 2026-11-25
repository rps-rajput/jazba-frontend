import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { ForgotPasswordPage } from "../features/auth/ForgotPasswordPage";
import { LoginPage } from "../features/auth/LoginPage";
import { LogoutPage } from "../features/auth/LogoutPage";
import { OnboardingPlaceholderPage } from "../features/auth/OnboardingPlaceholderPage";
import { RequireAuth } from "../features/auth/RequireAuth";
import { RequireGuest } from "../features/auth/RequireGuest";
import { SignupPage } from "../features/auth/SignupPage";
import { FoundationStatusPage } from "../features/dashboard/FoundationStatusPage";
import { AppShell } from "../layouts/AppShell";
import { AuthShell } from "../layouts/AuthShell";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RequireGuest />}>
          <Route element={<AuthShell />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
        </Route>

        <Route element={<AuthShell />}>
          <Route path="/logout" element={<LogoutPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route index element={<FoundationStatusPage />} />
            <Route path="/onboarding" element={<OnboardingPlaceholderPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
