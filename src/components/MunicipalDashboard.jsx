import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  addDoc,
  Timestamp,
} from "firebase/firestore";

function MunicipalDashboard({ user }) {
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [reports, setReports] = useState([]);
  const [formData, setFormData] = useState({});
  const [openAlertId, setOpenAlertId] = useState(null);
  const [loading, setLoading] = useState(true);

  const waterQualityParameters = [
    { name: "pH Level", normal: "6.5 – 8.5" },
    { name: "Turbidity", normal: "< 5 NTU" },
    { name: "E. coli", normal: "0 CFU / 100ml" },
    { name: "Total Coliform", normal: "0 CFU / 100ml" },
    { name: "Chlorine Residual", normal: "0.2 – 1.0 mg/L" },
  ];

  useEffect(() => {
    const q = query(
      collection(db, "alerts"),
      where("status", "==", "active")
    );

    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setActiveAlerts(data);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, "reports")),
      (snap) => {
        const data = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setReports(data);
      }
    );

    return () => unsub();
  }, []);

  const getAlertCaseCounts = (alert) => {
    const now = new Date();
    const sixHoursAgo = new Date(now - 6 * 60 * 60 * 1000);
    const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const alertReports = reports.filter(r => r.pincode === alert.pincode);
    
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

  const updateForm = (alertId, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [alertId]: {
        ...prev[alertId],
        [field]: value,
      },
    }));
  };

  const submitClearance = async (alert) => {
    const form = formData[alert.id];

    if (!form?.testResults || !form?.safetyStatus) {
      alert("Please fill all required fields.");
      return;
    }

    await updateDoc(doc(db, "alerts", alert.id), {
      status: "cleared",
      clearedAt: Timestamp.now(),
      clearedBy: user.uid,
      testResults: form.testResults,
      safetyStatus: form.safetyStatus,
      notes: form.notes || "",
    });

    await addDoc(collection(db, "clearances"), {
      alertId: alert.id,
      pincode: alert.pincode,
      municipalId: user.uid,
      testResults: form.testResults,
      safetyStatus: form.safetyStatus,
      notes: form.notes || "",
      timestamp: Timestamp.now(),
    });

    setOpenAlertId(null);
  };

  if (loading) {
    return <div className="loading">Loading alerts...</div>;
  }

  return (
    <div className="main-content">
      {/* COMMON PARAMETERS */}
      <div className="card">
        <h3>Standard Water Quality Parameters Levels</h3>
        <div className="parameters-grid">
          {waterQualityParameters.map((p) => (
            <div key={p.name} className="parameter-box">
              <strong>{p.name}</strong>
              <span>: {p.normal}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ACTIVE ALERTS */}
      <div className="card">
        <h3>Active Water Contamination Alerts</h3>

        {activeAlerts.length === 0 ? (
          <p className="no-data">No active alerts at the moment.</p>
        ) : (
          activeAlerts.map((alert) => {
            const form = formData[alert.id] || {};
            const caseCounts = getAlertCaseCounts(alert);

            return (
              <div key={alert.id} className="alert-box">
                <div className="alert-header">
                  <div>
                    <strong>Pincode: {alert.pincode}</strong>
                    <p><strong>Cases Reported:</strong></p>
                    <ul style={{ margin: "0.5rem 0", paddingLeft: "1.5rem", fontSize: "0.9rem" }}>
                      <li>Last 6 hours: {caseCounts.sixH}</li>
                      <li>Last 24 hours: {caseCounts.day}</li>
                      <li>Last 7 days: {caseCounts.week}</li>
                    </ul>
                  </div>

                  <button
                    className="link-btn"
                    onClick={() =>
                      setOpenAlertId(
                        openAlertId === alert.id ? null : alert.id
                      )
                    }
                  >
                    {openAlertId === alert.id
                      ? "Hide clearance form"
                      : "Open clearance form"}
                  </button>
                </div>

                {openAlertId === alert.id && (
                  <div className="clearance-form">
                    <div className="form-group">
                      <label>Water Quality Test Results *</label>
                      <textarea
                        rows="4"
                        value={form.testResults || ""}
                        onChange={(e) =>
                          updateForm(
                            alert.id,
                            "testResults",
                            e.target.value
                          )
                        }
                        placeholder="Enter laboratory test values"
                      />
                    </div>

                    <div className="form-group">
                      <label>Safety Status *</label>
                      <select
                        value={form.safetyStatus || ""}
                        onChange={(e) =>
                          updateForm(
                            alert.id,
                            "safetyStatus",
                            e.target.value
                          )
                        }
                      >
                        <option value="">Select</option>
                        <option value="safe">Safe</option>
                        <option value="monitoring">Under Monitoring</option>
                        <option value="unsafe">Unsafe</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Additional Notes</label>
                      <textarea
                        rows="2"
                        value={form.notes || ""}
                        onChange={(e) =>
                          updateForm(alert.id, "notes", e.target.value)
                        }
                        placeholder="Optional remarks"
                      />
                    </div>

                    <button
                      className="success-btn full-width"
                      onClick={() => submitClearance(alert)}
                    >
                      Submit Clearance
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default MunicipalDashboard;