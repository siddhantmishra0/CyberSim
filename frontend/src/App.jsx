import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import SqlInjection from './pages/SqlInjection';
import PasswordChecker from './pages/PasswordChecker';
import EncryptionTool from './pages/EncryptionTool';
import PhishingDetector from './pages/PhishingDetector';
import RbacSimulator from './pages/RbacSimulator';
import MitmSimulator from './pages/MitmSimulator';

function App() {
  return (
    <>
      {/* Background ambient orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      <Navbar />

      <main style={{ position: 'relative', zIndex: 1 }}>
        <Routes>
          <Route path="/"          element={<Home />} />
          <Route path="/sql"       element={<SqlInjection />} />
          <Route path="/password"  element={<PasswordChecker />} />
          <Route path="/encrypt"   element={<EncryptionTool />} />
          <Route path="/phishing"  element={<PhishingDetector />} />
          <Route path="/rbac"      element={<RbacSimulator />} />
          <Route path="/mitm"      element={<MitmSimulator />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
