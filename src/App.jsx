// src/App.jsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import IntroPage from "./pages/IntroPage";
import AuthPage from "./pages/AuthPage";
import PageForAdmin from "./pages/PageForAdmin";
import AccountVerificationPage from "./pages/AccountVerificationPage";
import FindAccountPage from "./pages/FindAccountPage";
import HomePage from "./pages/HomePage";
import ProfileSettingPage from "./pages/ProfileSettingPage";
import JobsPage from "./pages/JobsPage";
import NewWorkplacePage from "./pages/NewWorkplacePage";
import WorkingStartPage from "./pages/WorkingStartPage";
import AllWorksPage from "./pages/AllWorksPage";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<IntroPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/admin" element={<PageForAdmin />} />

        <Route
          path="/account-verification"
          element={<AccountVerificationPage />}
        />
        <Route path="/find-account" element={<FindAccountPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/profile-setting" element={<ProfileSettingPage />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/jobs/new" element={<NewWorkplacePage />} />
        <Route path="/jobs/:id/start" element={<WorkingStartPage />} />
        <Route path="/jobs/all" element={<AllWorksPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
