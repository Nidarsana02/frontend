import { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, onSnapshot } from "firebase/firestore";

function RiskDashboard() {
  const [riskData, setRiskData] = useState({});

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "reports"), (snapshot) => {
      const counts = {};
      const now = new Date();

      // Time windows in milliseconds
      const WINDOWS = {
        sixH: 6 * 60 * 60 * 1000,        // 6 hours
        day: 24 * 60 * 60 * 1000,        // 24 hours
        week: 7 * 24 * 60 * 60 * 1000,   // 7 days
      };

      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (!data.timestamp) return;

        const reportTime = data.timestamp.toDate();
        const diff = now - reportTime;

        const key = `${data.locality} (${data.pincode})`;

        if (!counts[key]) {
          counts[key] = { sixH: 0, day: 0, week: 0 };
        }

        if (diff <= WINDOWS.week) counts[key].week++;
        if (diff <= WINDOWS.day) counts[key].day++;
        if (diff <= WINDOWS.sixH) counts[key].sixH++;
      });

      setRiskData(counts);
    });

    return () => unsubscribe();
  }, []);

  // Risk classification (simple & explainable)
  const classifyRisk = (count) => {
    if (count >= 5) return "🔴 High Risk";
    if (count >= 2) return "🟡 Suspected";
    return "🟢 Low Risk";
  };

  // Alert escalation logic
  const classifyAlert = (data) => {
    if (data.sixH >= 5) return "🚨 Emergency Alert";
    if (data.day >= 5) return "⚠️ Advisory Alert";
    if (data.week >= 5) return "ℹ️ Monitor";
    return "No Alert";
  };

  return (
    <div style={{ marginTop: "30px" }}>
      <h2>Water Contamination Risk & Alert Dashboard</h2>

      {Object.keys(riskData).length === 0 && (
        <p>No reports available yet.</p>
      )}

      {Object.entries(riskData).map(([area, data]) => (
        <div
          key={area}
          style={{
            border: "1px solid #ccc",
            borderRadius: "8px",
            padding: "15px",
            marginBottom: "15px",
            backgroundColor: "#f9f9f9",
          }}
        >
          <h3>{area}</h3>

          <ul>
            <li>
              <strong>Last 6 hours:</strong>{" "}
              {classifyRisk(data.sixH)} ({data.sixH} reports)
            </li>
            <li>
              <strong>Last 24 hours:</strong>{" "}
              {classifyRisk(data.day)} ({data.day} reports)
            </li>
            <li>
              <strong>Last 7 days:</strong>{" "}
              {classifyRisk(data.week)} ({data.week} reports)
            </li>
            <li>
              <strong>Alert Status:</strong>{" "}
              {classifyAlert(data)}
            </li>
          </ul>
        </div>
      ))}
    </div>
  );
}

export default RiskDashboard;
