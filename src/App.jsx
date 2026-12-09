import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Login from "./Components/Login";
import SignUp from "./Components/SignUp";
import ForgotPassword from "./Components/ForgotPassword";
import ResetPassword from "./Components/ResetPassword";
import Dashboard from "./Components/Dashboard";
import ProfileSettings from "./Components/ProfileSettings";
import Onboarding from "./Components/Onboarding";
import Courses from "./Components/Courses";
import Subject from "./Components/Subject";
import Topic from "./Components/Topic";
import Flashcards from "./Components/Flashcards";
import Exams from "./Components/Exams";
import Practice from "./Components/Practice";
import AttemptRunner from "./Components/AttemptRunner";
import Results from "./Components/Results";
import ResultDetail from "./Components/ResultDetail";
import Materials from "./Components/Materials";
import Notifications from "./Components/Notifications";
import Settings from "./Components/Settings";
import Mark from "./Components/Mark";
import "./App.css";

function Booting() {
    return (
        <div className="boot-screen" role="status">
            <Mark size={52} />
            <p>Loading your portal…</p>
        </div>
    );
}

function App() {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return <Booting />;

    const protect = (element) => (user
        ? element
        : <Navigate to="/login" replace state={{ from: location.pathname }} />);
    const guestOnly = (element) => (user ? <Navigate to={user.level ? "/dashboard" : "/onboarding"} replace /> : element);
    const homePath = user ? (user.level ? "/dashboard" : "/onboarding") : "/login";

    return (
        <Routes>
            <Route path="/login" element={guestOnly(<Login />)} />
            <Route path="/signup" element={guestOnly(<SignUp />)} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/dashboard" element={protect(<Dashboard />)} />
            <Route path="/onboarding" element={protect(<Onboarding />)} />
            <Route path="/profile" element={protect(<ProfileSettings />)} />
            <Route path="/courses" element={protect(<Courses />)} />
            <Route path="/courses/:code" element={protect(<Subject />)} />
            <Route path="/topics/:id" element={protect(<Topic />)} />
            <Route path="/flashcards" element={protect(<Flashcards />)} />
            <Route path="/exams" element={protect(<Exams />)} />
            <Route path="/practice" element={protect(<Practice />)} />
            <Route path="/practice/:attemptId" element={protect(<AttemptRunner />)} />
            <Route path="/results" element={protect(<Results />)} />
            <Route path="/results/:attemptId" element={protect(<ResultDetail />)} />
            <Route path="/materials" element={protect(<Materials />)} />
            <Route path="/notifications" element={protect(<Notifications />)} />
            <Route path="/settings" element={protect(<Settings />)} />
            <Route path="/" element={<Navigate to={homePath} replace />} />
            <Route path="*" element={<Navigate to={homePath} replace />} />
        </Routes>
    );
}

export default App;
