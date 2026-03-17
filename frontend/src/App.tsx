import { Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Login from './features/auth/Login';
import AccountList from './features/accounts/AccountList';
import PartnerList from './features/partners/PartnerList';
import JournalList from './features/journals/JournalList';
import InvoiceList from './features/invoicing/InvoiceList';
import PaymentList from './features/cash_bank/PaymentList';
import FixedAssetList from './features/fixed_assets/FixedAssetList';
import TrialBalance from './features/reports/TrialBalance';
import Ledger from './features/reports/Ledger';
import UserList from './features/users/UserList';
import UserProfile from './features/users/UserProfile';
import AccountDetail from './features/accounts/AccountDetail';
import PartnerDetail from './features/partners/PartnerDetail';
import InvoiceDetail from './features/invoicing/InvoiceDetail';
import FixedAssetDetail from './features/fixed_assets/FixedAssetDetail';
import PaymentDetail from './features/cash_bank/PaymentDetail';

import Dashboard from './features/dashboard/Dashboard';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="master/accounts" element={<AccountList />} />
        <Route path="master/accounts/:id" element={<AccountDetail />} />
        <Route path="master/partners" element={<PartnerList />} />
        <Route path="master/partners/:id" element={<PartnerDetail />} />
        <Route path="gl/journal-entries" element={<JournalList />} />
        <Route path="gl/ledger" element={<Ledger />} />
        <Route path="sub-ledgers/invoices" element={<InvoiceList />} />
        <Route path="sub-ledgers/invoices/:id" element={<InvoiceDetail />} />
        <Route path="sub-ledgers/payments" element={<PaymentList />} />
        <Route path="sub-ledgers/payments/:id" element={<PaymentDetail />} />
        <Route path="sub-ledgers/fixed-assets" element={<FixedAssetList />} />
        <Route path="sub-ledgers/fixed-assets/:id" element={<FixedAssetDetail />} />
        <Route path="reports/trial-balance" element={<TrialBalance />} />
        <Route path="admin/users" element={<UserList />} />
        <Route path="profile" element={<UserProfile />} />
      </Route>
    </Routes>
  );
}

export default App;
