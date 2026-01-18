import { useState, useEffect } from "react";
import { db } from "../firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  getDocs,
  addDoc,
  Timestamp,
} from "firebase/firestore";
import RiskMap from "./RiskMap";

function PublicDashboard() {
  const [alerts, setAlerts] = useState([]);
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({
    activeAlerts: 0,
    clearedAreas: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchPincode, setSearchPincode] = useState("");

  /* ===================== REAL-TIME LISTENERS ===================== */
  useEffect(() => {
    let alertsLoaded = false;
    let reportsLoaded = false;

    const checkLoading = () => {
      if (alertsLoaded && reportsLoaded) {
        setLoading(false);
      }
    };

    const unsubscribeAlerts = onSnapshot(
      query(collection(db, "alerts")),
      (snapshot) => {
        const alertsData = [];
        snapshot.forEach((doc) =>
          alertsData.push({ id: doc.id, ...doc.data() })
        );
        
        console.log("🔔 Alerts loaded:", alertsData.length);
        console.log("✅ Active alerts:", alertsData.filter(a => a.status === "active").length);
        console.log("✅ Cleared alerts:", alertsData.filter(a => a.status === "cleared").length);
        
        // Set alerts first
        setAlerts(alertsData);
        
        // Then immediately calculate and set stats
        const activeCount = alertsData.filter((a) => a.status === "active").length;
        const clearedCount = alertsData.filter((a) => a.status === "cleared").length;
        
        console.log("📊 Setting stats - Active:", activeCount, "Cleared:", clearedCount);
        
        setStats({
          activeAlerts: activeCount,
          clearedAreas: clearedCount,
        });
        
        alertsLoaded = true;
        checkLoading();
      },
      (error) => {
        console.error("Alerts listener error:", error);
        alertsLoaded = true;
        checkLoading();
      }
    );

    const unsubscribeReports = onSnapshot(
      query(collection(db, "reports")),
      (snapshot) => {
        const reportsData = [];
        snapshot.forEach((doc) =>
          reportsData.push({ id: doc.id, ...doc.data() })
        );
        
        console.log("📄 Reports loaded:", reportsData.length);
        setReports(reportsData);
        reportsLoaded = true;
        checkLoading();
      },
      (error) => {
        console.error("Reports listener error:", error);
        reportsLoaded = true;
        checkLoading();
      }
    );

    return () => {
      unsubscribeAlerts();
      unsubscribeReports();
    };
  }, []);

  /* ===================== AUTO ALERT GENERATION ===================== */
  useEffect(() => {
    if (loading) return;

    const generateAlerts = async () => {
      const sixHoursAgo = Timestamp.fromDate(
        new Date(Date.now() - 6 * 60 * 60 * 1000)
      );

      try {
        const reportsSnapshot = await getDocs(
          query(
            collection(db, "reports"),
            where("timestamp", ">=", sixHoursAgo)
          )
        );

        const pincodeCounts = {};
        reportsSnapshot.forEach((doc) => {
          const data = doc.data();
          if (!data.pincode) return;

          if (!pincodeCounts[data.pincode]) {
            pincodeCounts[data.pincode] = {
              count: 0,
              hospitals: new Set(),
              symptoms: new Set(),
              hospitalName: data.hospitalName,
            };
          }

          pincodeCounts[data.pincode].count += data.patientCount || 1;
          pincodeCounts[data.pincode].hospitals.add(data.hospitalName);
          if (Array.isArray(data.symptoms)) {
            data.symptoms.forEach((s) =>
              pincodeCounts[data.pincode].symptoms.add(s)
            );
          }
        });

        for (const [pincode, data] of Object.entries(pincodeCounts)) {
          if (data.count >= 5) {
            const existing = await getDocs(
              query(
                collection(db, "alerts"),
                where("pincode", "==", pincode),
                where("status", "==", "active")
              )
            );

            if (existing.empty) {
              console.log("Creating new alert for pincode:", pincode);
              await addDoc(collection(db, "alerts"), {
                pincode,
                caseCount: data.count,
                hospitalName: data.hospitalName,
                affectedHospitals: data.hospitals.size,
                symptoms: Array.from(data.symptoms),
                status: "active",
                createdAt: Timestamp.now(),
              });
            }
          }
        }
      } catch (err) {
        console.error("Alert generation error:", err);
      }
    };

    generateAlerts();
    const interval = setInterval(generateAlerts, 30000);
    return () => clearInterval(interval);
  }, [loading]);

  // Calculate time-based case counts for each active alert
  const getAlertCaseCounts = (alert) => {
    const now = new Date();
    const sixHoursAgo = new Date(now - 6 * 60 * 60 * 1000);
    const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const alertReports = reports.filter(r => String(r.pincode) === String(alert.pincode));
    
    const sixH = alertReports.filter(r => {
      const reportDate = r.timestamp?.toDate?.();
      return reportDate && reportDate >= sixHoursAgo;
    }).length;

    const day = alertReports.filter(r => {
      const reportDate = r.timestamp?.toDate?.();
      return reportDate && reportDate >= dayAgo;
    }).length;

    const week = alertReports.filter(r => {
      const reportDate = r.timestamp?.toDate?.();
      return reportDate && reportDate >= weekAgo;
    }).length;

    return { sixH, day, week };
  };

  // Calculate filtered alerts
  const activeAlerts = alerts.filter((a) => a.status === "active");
  
  const filteredAlerts = searchPincode.trim() 
    ? activeAlerts.filter((alert) => {
        const pincodeStr = String(alert.pincode);
        const searchStr = searchPincode.trim();
        return pincodeStr.includes(searchStr);
      })
    : activeAlerts;

  if (loading) {
    return (
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "400px",
        gap: "1rem"
      }}>
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="public-dashboard">
      {/* ===================== STATS ===================== */}
      <div className="stats-grid">
        <div className="stat-card alert">
          <h3>{stats.activeAlerts}</h3>
          <p>Active Alerts</p>
        </div>
        <div className="stat-card safe">
          <h3>{stats.clearedAreas}</h3>
          <p>Cleared Areas</p>
        </div>
      </div>

      {/* ===================== MAP ===================== */}
      <div className="card" style={{ marginBottom: "2rem" }}>
        <h3>Real-time Water Safety Map</h3>
        <p className="map-subtitle" style={{ marginBottom: "1rem" }}>
          Red: Active Alert | Green: Cleared / Safe
        </p>
        <div style={{ 
          height: "450px", 
          width: "100%",
          overflow: "hidden",
          borderRadius: "8px",
          border: "1px solid #e5e7eb"
        }}>
          <RiskMap alerts={alerts} reports={reports} />
        </div>
      </div>

      {/* ===================== ACTIVE ALERTS ===================== */}
      <div className="card">
        <div className="card-header" style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
          gap: "1rem"
        }}>
          <h3 style={{ margin: 0 }}>Active Alerts ({activeAlerts.length})</h3>
          <input
            type="text"
            placeholder="Search by pincode..."
            value={searchPincode}
            onChange={(e) => {
              setSearchPincode(e.target.value);
            }}
            style={{
              maxWidth: "220px",
              padding: "0.5rem 0.75rem",
              borderRadius: "8px",
              border: "2px solid #e5e7eb",
              fontSize: "14px"
            }}
          />
        </div>

        {activeAlerts.length === 0 ? (
          <div style={{
            padding: "3rem 2rem",
            textAlign: "center",
            backgroundColor: "#f9fafb",
            borderRadius: "8px"
          }}>
            <p style={{ margin: 0, color: "#6b7280" }}>
              No active alerts at this time.
            </p>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div style={{
            padding: "3rem 2rem",
            textAlign: "center",
            backgroundColor: "#f9fafb",
            borderRadius: "8px"
          }}>
            <p style={{ margin: 0, color: "#6b7280" }}>
              No active alerts found for pincode "{searchPincode}"
            </p>
          </div>
        ) : (
          <div className="alerts-grid">
            {filteredAlerts
              .sort((a, b) => (b.caseCount || 0) - (a.caseCount || 0))
              .map((alert) => {
                const caseCounts = getAlertCaseCounts(alert);
                return (
                  <div key={alert.id} className="alert-card compact">
                    <div className="alert-header">
                      <h4>Pincode {alert.pincode}</h4>
                      <span className="alert-badge">Active</span>
                    </div>
                    <p>
                      <strong>Cases Reported:</strong>
                    </p>
                    <ul style={{ margin: "0.5rem 0", paddingLeft: "1.5rem", fontSize: "0.9rem" }}>
                      <li>Last 6 hours: {caseCounts.sixH}</li>
                      <li>Last 24 hours: {caseCounts.day}</li>
                      <li>Last 7 days: {caseCounts.week}</li>
                    </ul>
                    <p>
                      {alert.affectedHospitals || 1} hospital(s) reporting
                    </p>
                    {alert.symptoms?.length > 0 && (
                      <div className="symptoms-tags">
                        {alert.symptoms.map((s, i) => (
                          <span key={i} className="symptom-tag">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="timestamp">
                      Created:{" "}
                      {alert.createdAt?.toDate?.()?.toLocaleString() || "N/A"}
                    </p>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* ===================== PINCODE SUMMARY ===================== */}
      <div className="card">
        <h3>Recent Reports by Pincode (24 Hours)</h3>
        {reports.length === 0 ? (
          <p className="no-data">No reports available</p>
        ) : (
          <div className="pincode-summary">
            {Object.entries(
              reports.reduce((acc, r) => {
                if (!r.pincode) return acc;
                const pincode = String(r.pincode);
                const reportDate = r.timestamp?.toDate?.();
                const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
                
                if (reportDate && reportDate >= dayAgo) {
                  acc[pincode] ??= {
                    patients: 0,
                    hospitals: new Set(),
                  };
                  acc[pincode].patients += r.patientCount || 1;
                  acc[pincode].hospitals.add(r.hospitalName);
                }
                return acc;
              }, {})
            )
            .sort(([, a], [, b]) => b.patients - a.patients)
            .map(([pincode, data]) => (
              <div
                key={pincode}
                className={`pincode-card ${
                  data.patients >= 5 ? "high-risk" : ""
                }`}
              >
                <div className="pincode-header">
                  <h4>Pincode {pincode}</h4>
                  {data.patients >= 5 && (
                    <span className="risk-badge">High Risk</span>
                  )}
                </div>
                <div className="pincode-stats">
                  <div className="stat-item">
                    <span className="stat-value">{data.patients}</span>
                    <span className="stat-label">Patients</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-value">
                      {data.hospitals.size}
                    </span>
                    <span className="stat-label">Hospitals</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default PublicDashboard;