import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import ScrollToTop from './components/common/ScrollToTop.jsx';
import { AuthProvider } from './contexts/XacThucContext.jsx';
import { AdminDataProvider } from './contexts/DuLieuQuanTriContext.jsx';
import { ToastProvider } from './contexts/ThongBaoContext.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <AdminDataProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AdminDataProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
