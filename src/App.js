import "./App.css";
import { useState, useEffect } from "react";
import { auth, db } from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import HospitalAuth from "./components/HospitalAuth";
import HospitalDashboard from "./components/HospitalDashboard";
import MunicipalDashboard from "./components/MunicipalDashboard";
import PublicDashboard from "./components/PublicDashboard";

function App() {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState("public");
  const [profileLabel, setProfileLabel] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setUserRole("public");
        setProfileLabel("");
        setLoading(false);
        return;
      }

      try {
        // Hospital check
        const hospitalDoc = await getDoc(
          doc(db, "hospitals", currentUser.uid)
        );
        if (hospitalDoc.exists()) {
          setUserRole("hospital");
          setProfileLabel(hospitalDoc.data().name || "Hospital");
          setLoading(false);
          return;
        }

        // Municipal check
        const municipalDoc = await getDoc(
          doc(db, "municipal", currentUser.uid)
        );
        if (municipalDoc.exists()) {
          setUserRole("municipal");
          setProfileLabel("Municipal Authority");
          setLoading(false);
          return;
        }

        // Fallback
        setUserRole("public");
        setProfileLabel(currentUser.email);
      } catch (err) {
        console.error("Role detection failed:", err);
        setUserRole("public");
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleRoleSwitch = (role) => {
    if (user) {
      alert("Please logout first to switch roles.");
      return;
    }
    setUserRole(role);
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setUserRole("public");
    setProfileLabel("");
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading H2O Guardian...</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* ================= GLOBAL HEADER ================= */}
      <header className="main-header">
        <div className="header-content">
          {/* Left: Branding */}
          <div className="logo-section">
            <h1>H2O Guardian</h1>
            <p>Real-time Water Contamination Monitoring</p>
          </div>

          {/* Center: Role Selector */}
          <div className="role-selector">
            <button
              className={userRole === "public" ? "active" : ""}
              onClick={() => handleRoleSwitch("public")}
            >
              Public
            </button>
            <button
              className={userRole === "hospital" ? "active" : ""}
              onClick={() => handleRoleSwitch("hospital")}
            >
              Hospital
            </button>
            <button
              className={userRole === "municipal" ? "active" : ""}
              onClick={() => handleRoleSwitch("municipal")}
            >
              Municipal
            </button>
          </div>

          {/* Right: Profile */}
          <div className="header-profile">
            {user ? (
              <>
                <div className="profile-info">
                  <span className="profile-role">
                    {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
                  </span>
                  <span className="profile-name">{profileLabel}</span>
                </div>
                <button className="logout-btn" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <span className="profile-guest">Guest</span>
            )}
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT ================= */}
      <main className="main-content">
        {userRole === "public" && <PublicDashboard />}

        {userRole === "hospital" &&
          (user ? <HospitalDashboard user={user} /> : <HospitalAuth />)}

        {userRole === "municipal" &&
          (user ? (
            <MunicipalDashboard user={user} />
          ) : (
            <HospitalAuth isMunicipal />
          ))}
      </main>
    </div>
  );
}

export default App;
