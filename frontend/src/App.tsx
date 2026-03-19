import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthContext';
import MainLayout from './layouts/MainLayout';
import Login from './features/auth/Login';
import AccountList from './features/accounts/AccountList';
import PartnerList from './features/partners/PartnerList';
import JournalList from './features/journals/JournalList';
import InvoiceList from './features/invoicing/InvoiceList';
import PaymentList from './features/cash_bank/PaymentList';
import FixedAssetList from './features/fixed_assets/FixedAssetList';
import TrialBalance from './features/reports/TrialBalance';

import UserList from './features/users/UserList';
import UserProfile from './features/users/UserProfile';
import AccountDetail from './features/accounts/AccountDetail';
import PartnerDetail from './features/partners/PartnerDetail';
import InvoiceDetail from './features/invoicing/InvoiceDetail';
import FixedAssetDetail from './features/fixed_assets/FixedAssetDetail';
import PaymentDetail from './features/cash_bank/PaymentDetail';

import Dashboard from './features/dashboard/Dashboard';

import ProtectedRoute from './features/auth/ProtectedRoute';

import JournalDetail from './features/journals/JournalDetail';

import BalanceSheet from './features/reports/BalanceSheet';
import IncomeStatement from './features/reports/IncomeStatement';
import GeneralLedger from './features/reports/GeneralLedger';
import ClosingPage from './features/accounting/ClosingPage';

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="master/accounts" element={<AccountList />} />
          <Route path="master/accounts/:id" element={<AccountDetail />} />
          <Route path="master/partners" element={<PartnerList />} />
          <Route path="master/partners/:id" element={<PartnerDetail />} />
          <Route path="gl/journal-entries" element={<JournalList />} />
          <Route path="gl/journal-entries/:id" element={<JournalDetail />} />
          <Route path="gl/ledger" element={<GeneralLedger />} />
          <Route path="gl/closing" element={<ClosingPage />} />
          <Route path="sub-ledgers/invoices" element={<InvoiceList />} />
          <Route path="sub-ledgers/invoices/:id" element={<InvoiceDetail />} />
          <Route path="sub-ledgers/payments" element={<PaymentList />} />
          <Route path="sub-ledgers/payments/:id" element={<PaymentDetail />} />
          <Route path="sub-ledgers/fixed-assets" element={<FixedAssetList />} />
          <Route path="sub-ledgers/fixed-assets/:id" element={<FixedAssetDetail />} />
          <Route path="reports/trial-balance" element={<TrialBalance />} />
          <Route path="reports/balance-sheet" element={<BalanceSheet />} />
          <Route path="reports/income-statement" element={<IncomeStatement />} />
          <Route path="reports/general-ledger" element={<GeneralLedger />} />
          <Route path="admin/users" element={<UserList />} />
          <Route path="profile" element={<UserProfile />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
