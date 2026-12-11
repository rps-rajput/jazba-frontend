import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AttendancePage } from "../features/attendance/AttendancePage";
import { AttendanceQrPage } from "../features/attendance/AttendanceQrPage";
import { AttendanceReportsPage } from "../features/attendance/AttendanceReportsPage";
import { PublicCheckInPage } from "../features/attendance/PublicCheckInPage";
import { AcceptInvitePage } from "../features/auth/AcceptInvitePage";
import { ForgotPasswordPage } from "../features/auth/ForgotPasswordPage";
import { LoginPage } from "../features/auth/LoginPage";
import { LogoutPage } from "../features/auth/LogoutPage";
import { RequireAuth } from "../features/auth/RequireAuth";
import { RequireGuest } from "../features/auth/RequireGuest";
import { RequireOwner } from "../features/auth/RequireOwner";
import { RequirePermission } from "../features/auth/RequirePermission";
import { RequirePlatformAdmin } from "../features/auth/RequirePlatformAdmin";
import { ResetPasswordPage } from "../features/auth/ResetPasswordPage";
import { SignupPage } from "../features/auth/SignupPage";
import { BillingInvoiceDetailPage } from "../features/billing/BillingInvoiceDetailPage";
import { BillingPage } from "../features/billing/BillingPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { FoundationStatusPage } from "../features/dashboard/FoundationStatusPage";
import { ExpenseCategoriesPage } from "../features/expenses/ExpenseCategoriesPage";
import { ExpenseDetailPage } from "../features/expenses/ExpenseDetailPage";
import { ExpenseFormPage } from "../features/expenses/ExpenseFormPage";
import { ExpensesListPage } from "../features/expenses/ExpensesListPage";
import { ProductDetailPage } from "../features/inventory/ProductDetailPage";
import { ProductFormPage } from "../features/inventory/ProductFormPage";
import { ProductsListPage } from "../features/inventory/ProductsListPage";
import { PurchaseFormPage } from "../features/inventory/PurchaseFormPage";
import { SaleFormPage } from "../features/inventory/SaleFormPage";
import { StockAdjustFormPage } from "../features/inventory/StockAdjustFormPage";
import { OnboardingPage } from "../features/onboarding/OnboardingPage";
import { RefundsPage } from "../features/refunds/RefundsPage";
import { ReportsPage } from "../features/reports/ReportsPage";
import { MemberCreatePage } from "../features/members/MemberCreatePage";
import { MemberDetailPage } from "../features/members/MemberDetailPage";
import { MemberEnrollPage } from "../features/members/MemberEnrollPage";
import { MemberUpgradePage } from "../features/members/MemberUpgradePage";
import { MembersPage } from "../features/members/MembersPage";
import { DuesPage } from "../features/payments/DuesPage";
import { PaymentsHistoryPage } from "../features/payments/PaymentsHistoryPage";
import { ReceiptPage } from "../features/payments/ReceiptPage";
import { PlanFormPage } from "../features/plans/PlanFormPage";
import { PlansPage } from "../features/plans/PlansPage";
import { PlatformBillingPage } from "../features/platform/PlatformBillingPage";
import { PlatformDashboardPage } from "../features/platform/PlatformDashboardPage";
import { PlatformGymDetailPage } from "../features/platform/PlatformGymDetailPage";
import { PlatformGymsPage } from "../features/platform/PlatformGymsPage";
import { PlatformInvoiceDetail } from "../features/platform/PlatformInvoiceDetail";
import { PlatformLayout } from "../features/platform/PlatformLayout";
import { PlatformPlansPage } from "../features/platform/PlatformPlansPage";
import { PlatformSupportPage } from "../features/platform/PlatformSupportPage";
import { PlatformModulesPage } from "../features/settings/PlatformModulesPage";
import { StaffSettingsPage } from "../features/settings/StaffSettingsPage";
import { AppShell } from "../layouts/AppShell";
import { AuthShell } from "../layouts/AuthShell";
import { MarketingShell } from "../layouts/MarketingShell";
import { PublicShell } from "../layouts/PublicShell";
import { LandingPage } from "../features/marketing/LandingPage";
import { PrivacyPage } from "../features/marketing/PrivacyPage";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MarketingShell />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Route>

        <Route element={<PublicShell />}>
          <Route path="/check-in/:token" element={<PublicCheckInPage />} />
        </Route>

        <Route element={<RequireGuest />}>
          <Route element={<AuthShell />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
        </Route>

        <Route element={<AuthShell />}>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/accept-invite" element={<AcceptInvitePage />} />
          <Route path="/logout" element={<LogoutPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route path="/app" element={<DashboardPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />

            <Route element={<RequirePermission permission="members.view" />}>
              <Route path="/members" element={<MembersPage />} />
              <Route path="/members/:memberId" element={<MemberDetailPage />} />
            </Route>
            <Route element={<RequirePermission permission="members.create" />}>
              <Route path="/members/new" element={<MemberCreatePage />} />
            </Route>
            <Route element={<RequirePermission permission="memberships.enroll" />}>
              <Route
                path="/members/:memberId/enroll"
                element={<MemberEnrollPage mode="enroll" />}
              />
              <Route path="/members/:memberId/upgrade" element={<MemberUpgradePage />} />
            </Route>
            <Route element={<RequirePermission permission="memberships.renew" />}>
              <Route
                path="/members/:memberId/renew"
                element={<MemberEnrollPage mode="renew" />}
              />
            </Route>

            <Route element={<RequirePermission permission="attendance.view" />}>
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/attendance/reports" element={<AttendanceReportsPage />} />
            </Route>
            <Route element={<RequireOwner />}>
              <Route path="/attendance/qr" element={<AttendanceQrPage />} />
            </Route>

            <Route element={<RequirePermission permission="payments.view" />}>
              <Route path="/payments/dues" element={<DuesPage />} />
              <Route path="/payments/history" element={<PaymentsHistoryPage />} />
              <Route path="/payments/:paymentId/receipt" element={<ReceiptPage />} />
            </Route>

            <Route element={<RequireOwner />}>
              <Route path="/billing" element={<BillingPage />} />
              <Route
                path="/billing/invoices/:invoiceId"
                element={<BillingInvoiceDetailPage />}
              />
              <Route path="/settings/staff" element={<StaffSettingsPage />} />
            </Route>

            <Route path="/refunds" element={<RefundsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/expenses" element={<ExpensesListPage />} />
            <Route path="/expenses/new" element={<ExpenseFormPage />} />
            <Route path="/expenses/categories" element={<ExpenseCategoriesPage />} />
            <Route path="/expenses/:expenseId" element={<ExpenseDetailPage />} />
            <Route path="/products" element={<ProductsListPage />} />
            <Route path="/products/new" element={<ProductFormPage />} />
            <Route path="/products/purchases/new" element={<PurchaseFormPage />} />
            <Route path="/products/sales/new" element={<SaleFormPage />} />
            <Route path="/products/adjustments/new" element={<StockAdjustFormPage />} />
            <Route path="/products/:productId" element={<ProductDetailPage />} />

            <Route element={<RequirePermission permission="plans.view" />}>
              <Route path="/plans" element={<PlansPage />} />
            </Route>
            <Route element={<RequireOwner />}>
              <Route path="/plans/new" element={<PlanFormPage />} />
              <Route path="/plans/:planId" element={<PlanFormPage />} />
            </Route>

            <Route path="/platform" element={<RequirePlatformAdmin />}>
              <Route element={<PlatformLayout />}>
                <Route index element={<PlatformDashboardPage />} />
                <Route path="gyms" element={<PlatformGymsPage />} />
                <Route path="gyms/:gymId" element={<PlatformGymDetailPage />} />
                <Route path="plans" element={<PlatformPlansPage />} />
                <Route path="billing" element={<PlatformBillingPage />} />
                <Route path="billing/:gymId" element={<PlatformBillingPage />} />
                <Route
                  path="billing/:gymId/invoices/:invoiceId"
                  element={<PlatformInvoiceDetail />}
                />
                <Route path="modules" element={<PlatformModulesPage />} />
                <Route path="support" element={<PlatformSupportPage />} />
              </Route>
            </Route>
            <Route path="/system" element={<FoundationStatusPage />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
