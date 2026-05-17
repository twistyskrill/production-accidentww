import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useInitAuth } from './hooks/useInitAuth';
import { Header } from './components/shared/Header';
import { Footer } from './components/shared/Footer';
import { CartDrawer } from './components/shared/CartDrawer';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { AdminPage } from './pages/AdminPage';
import { AccountPage } from './pages/AccountPage';
import { InfoPage } from './pages/InfoPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { PaymentPage } from './pages/PaymentPage';
import { PolicyPage } from './pages/PolicyPage';
import { ContactsPage } from './pages/ContactsPage';
import { TrackPage } from './pages/TrackPage';
import { PhotosPage } from './pages/PhotosPage';
import { Toaster } from './components/shared/Toaster';
import { ConfirmHost } from './components/shared/ConfirmHost';
import './App.css';

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  useInitAuth();

  return (
    <>
      <Header />
      <main style={{ paddingTop: 'var(--header-h)' }}>
        <div key={location.pathname} className="page-transition">
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-success" element={<OrderSuccessPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="/info" element={<InfoPage />} />
            <Route path="/policy" element={<PolicyPage />} />
            <Route path="/payment" element={<PaymentPage />} />
            <Route path="/delivery" element={<DeliveryPage />} />
            <Route path="/track" element={<TrackPage />} />
            <Route path="/photos" element={<PhotosPage />} />
          </Routes>
        </div>
      </main>
      <Footer />
      <CartDrawer onCheckout={() => navigate('/checkout')} />
      <Toaster />
      <ConfirmHost />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
