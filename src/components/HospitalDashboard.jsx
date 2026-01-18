import { useState, useEffect } from "react";
import { db } from "../firebase";
import {
  collection,
  addDoc,
  doc,
  getDoc,
  query,
  where,
  getDocs,
  Timestamp,
  orderBy,
  limit,
  onSnapshot,
} from "firebase/firestore";

function HospitalDashboard({ user }) {
  const [hospitalInfo, setHospitalInfo] = useState(null);
  const [recentReports, setRecentReports] = useState([]);
  const [allReports, setAllReports] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [pincodeStats, setPincodeStats] = useState({
    activeAlerts: 0,
    sixH: 0,
    day: 0,
    week: 0,
  });

  const [reportForm, setReportForm] = useState({
    patientPincode: "",
    symptoms: [],
    otherSymptoms: "",
    waterSource: "tap",
    additionalNotes: "",
  });

  const symptomsList = [
    "Diarrhea",
    "Vomiting",
    "Nausea",
    "Abdominal Pain",
    "Fever",
    "Dehydration",
    "Bloody Stool",
    "Severe Cramps",
    "Skin Irritation",
    "Eye Irritation",
    "Other",
  ];

  const waterSources = [
    { value: "tap", label: "Municipal Tap Water" },
    { value: "well", label: "Well Water" },
    { value: "borewell", label: "Borewell" },
    { value: "tanker", label: "Water Tanker" },
    { value: "bottled", label: "Bottled Water" },
    { value: "other", label: "Other" },
  ];

  useEffect(() => {
    if (!user) return;
    loadHospitalInfo();
  }, [user]);

  useEffect(() => {
    if (!hospitalInfo) return;
    loadRecentReports();
    setReportForm((prev) => ({
      ...prev,
      patientPincode: hospitalInfo.pincode || "",
    }));
  }, [hospitalInfo]);

  useEffect(() => {
    if (!hospitalInfo?.pincode) return;

    const unsub = onSnapshot(
      query(collection(db, "reports")),
      (snap) => {
        const data = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setAllReports(data);
      }
    );

    return () => unsub();
  }, [hospitalInfo?.pincode]);

  useEffect(() => {
    if (!hospitalInfo?.pincode) return;

    console.log("Setting up alerts listener for pincode:", hospitalInfo.pincode);

    const unsubscribe = onSnapshot(
      query(
        collection(db, "alerts"),
        where("pincode", "==", hospitalInfo.pincode),
        where("status", "==", "active")
      ),
      (snapshot) => {
        const activeCount = snapshot.size;
        console.log("Active alerts updated:", activeCount);
        
        setPincodeStats(prev => ({
          ...prev,
          activeAlerts: activeCount,
        }));
      },
      (error) => {
        console.error("Error loading alerts:", error);
      }
    );

    return () => unsubscribe();
  }, [hospitalInfo?.pincode]);

  useEffect(() => {
    if (!hospitalInfo?.pincode || allReports.length === 0) return;

    const now = new Date();
    const sixHoursAgo = new Date(now - 6 * 60 * 60 * 1000);
    const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const pincodeReports = allReports.filter(r => r.pincode === hospitalInfo.pincode);
    
    const sixH = pincodeReports.filter(r => {
      const reportDate = r.timestamp?.toDate?.();
      return reportDate && reportDate >= sixHoursAgo;
    }).length;

    const day = pincodeReports.filter(r => {
      const reportDate = r.timestamp?.toDate?.();
      return reportDate && reportDate >= dayAgo;
    }).length;

    const week = pincodeReports.filter(r => {
      const reportDate = r.timestamp?.toDate?.();
      return reportDate && reportDate >= weekAgo;
    }).length;

    setPincodeStats(prev => ({
      ...prev,
      sixH,
      day,
      week,
    }));
  }, [allReports, hospitalInfo?.pincode]);

  const loadHospitalInfo = async () => {
    try {
      const snap = await getDoc(doc(db, "hospitals", user.uid));
      if (snap.exists()) {
        console.log("Hospital info loaded:", snap.data());
        setHospitalInfo(snap.data());
      }
    } catch (error) {
      console.error("Error loading hospital info:", error);
    }
  };

  const loadRecentReports = () => {
    const q = query(
      collection(db, "reports"),
      where("hospitalId", "==", user.uid),
      orderBy("timestamp", "desc"),
      limit(10)
    );

    return onSnapshot(q, (snap) => {
      const reports = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        timestamp: d.data().timestamp?.toDate(),
      }));
      
      console.log("Recent reports loaded:", reports.length);
      setRecentReports(reports);
    });
  };

  const toggleSymptom = (symptom) => {
    setReportForm((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(symptom)
        ? prev.symptoms.filter((s) => s !== symptom)
        : [...prev.symptoms, symptom],
    }));
  };

  const handleSubmit = async () => {
    if (!hospitalInfo || reportForm.symptoms.length === 0) return;

    setSubmitting(true);

    try {
      const finalSymptoms = reportForm.symptoms.includes("Other")
        ? [
            ...reportForm.symptoms.filter((s) => s !== "Other"),
            `Other: ${reportForm.otherSymptoms}`,
          ]
        : reportForm.symptoms;

      await addDoc(collection(db, "reports"), {
        hospitalId: user.uid,
        hospitalName: hospitalInfo.name,
        hospitalPincode: hospitalInfo.pincode,
        pincode: reportForm.patientPincode,
        symptoms: finalSymptoms,
        waterSource: reportForm.waterSource,
        additionalNotes: reportForm.additionalNotes,
        timestamp: Timestamp.now(),
        status: "submitted",
      });

      console.log("Report submitted successfully");
      setShowSuccess(true);

      setReportForm({
        patientPincode: hospitalInfo.pincode,
        symptoms: [],
        otherSymptoms: "",
        waterSource: "tap",
        additionalNotes: "",
      });

      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Error submitting report:", error);
    } finally {
      setSubmitting(false);
    }
  };

  if (!hospitalInfo) {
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
        <p>Loading hospital information...</p>
      </div>
    );
  }

  return (
    <div className="main-content">
      {showSuccess && (
        <div className="card" style={{ background: "#ECFDF5", marginBottom: "1rem" }}>
          Report submitted successfully.
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card alert">
          <h3>{pincodeStats.activeAlerts}</h3>
          <p>Active Alerts</p>
        </div>
        <div className="stat-card safe">
          <h3>{recentReports.length}</h3>
          <p>Your Reports</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <h3>Cases in Your Pincode ({hospitalInfo.pincode})</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem", marginTop: "1rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "#f9fafb", borderRadius: "8px", textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#dc2626" }}>{pincodeStats.sixH}</div>
            <div style={{ fontSize: "0.875rem", color: "#6b7280", marginTop: "0.25rem" }}>Last 6 Hours</div>
          </div>
          <div style={{ padding: "1rem", backgroundColor: "#f9fafb", borderRadius: "8px", textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#ea580c" }}>{pincodeStats.day}</div>
            <div style={{ fontSize: "0.875rem", color: "#6b7280", marginTop: "0.25rem" }}>Last 24 Hours</div>
          </div>
          <div style={{ padding: "1rem", backgroundColor: "#f9fafb", borderRadius: "8px", textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#2563eb" }}>{pincodeStats.week}</div>
            <div style={{ fontSize: "0.875rem", color: "#6b7280", marginTop: "0.25rem" }}>Last 7 Days</div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h3>Submit Patient Report</h3>

          <div>
            <div className="form-group">
              <label>Patient Pincode *</label>
              <input
                type="text"
                value={reportForm.patientPincode}
                onChange={(e) =>
                  setReportForm({
                    ...reportForm,
                    patientPincode: e.target.value,
                  })
                }
                required
              />
            </div>

            <div className="form-group">
              <label>Observed Symptoms *</label>
              <div className="symptoms-grid compact">
                {symptomsList.map((symptom) => (
                  <label
                    key={symptom}
                    className="checkbox-label compact"
                  >
                    <input
                      type="checkbox"
                      checked={reportForm.symptoms.includes(symptom)}
                      onChange={() => toggleSymptom(symptom)}
                    />
                    <span>{symptom}</span>
                  </label>
                ))}
              </div>
            </div>

            {reportForm.symptoms.includes("Other") && (
              <div className="form-group">
                <label>Other Symptoms</label>
                <input
                  type="text"
                  placeholder="Specify other symptoms"
                  value={reportForm.otherSymptoms}
                  onChange={(e) =>
                    setReportForm({
                      ...reportForm,
                      otherSymptoms: e.target.value,
                    })
                  }
                />
              </div>
            )}

            <div className="form-group">
              <label>Primary Water Source</label>
              <select
                value={reportForm.waterSource}
                onChange={(e) =>
                  setReportForm({
                    ...reportForm,
                    waterSource: e.target.value,
                  })
                }
              >
                {waterSources.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Additional Notes</label>
              <textarea
                rows="3"
                placeholder="Optional clinical observations"
                value={reportForm.additionalNotes}
                onChange={(e) =>
                  setReportForm({
                    ...reportForm,
                    additionalNotes: e.target.value,
                  })
                }
              />
            </div>

            <button onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Report"}
            </button>
          </div>
        </div>

        <div className="card">
          <h3>Recent Reports</h3>

          <div className="reports-list">
            {recentReports.length === 0 ? (
              <p className="no-data">No reports submitted yet.</p>
            ) : (
              recentReports.map((r) => (
                <div key={r.id} className="report-item">
                  <div className="report-header">
                    <span className="patient-count">
                      Case reported
                    </span>
                    <span className="timestamp">
                      {r.timestamp?.toLocaleString()}
                    </span>
                  </div>
                  <p>Pincode: {r.pincode}</p>
                  <div className="symptoms-tags">
                    {r.symptoms?.map((s, i) => (
                      <span key={i} className="symptom-tag">
                        {s}
                      </span>
                    ))}
                  </div>
                  <p className="timestamp">
                    Water source: {r.waterSource}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default HospitalDashboard;