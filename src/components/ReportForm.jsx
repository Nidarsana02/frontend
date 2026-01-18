import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

function ReportForm() {
  const [pincode, setPincode] = useState("");
  const [locality, setLocality] = useState("");
  const [symptoms, setSymptoms] = useState([]);
  const [waterIssue, setWaterIssue] = useState(false);

  const toggleSymptom = (symptom) => {
    setSymptoms((prev) =>
      prev.includes(symptom)
        ? prev.filter((s) => s !== symptom)
        : [...prev, symptom]
    );
  };

  const submitReport = async (e) => {
    e.preventDefault();

    await addDoc(collection(db, "reports"), {
      pincode,
      locality,
      symptoms,
      waterIssue,
      timestamp: serverTimestamp(),
      synthetic: false,
    });

    setPincode("");
    setLocality("");
    setSymptoms([]);
    setWaterIssue(false);
  };

  return (
    <div>
      <h2>Anonymous Report</h2>
      <p className="note">No personal data collected</p>

      <form onSubmit={submitReport}>
        <input
          placeholder="Pincode"
          value={pincode}
          onChange={(e) => setPincode(e.target.value)}
          required
        />

        <input
          placeholder="Locality"
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
          required
        />

        <label>
          <input
            type="checkbox"
            checked={symptoms.includes("diarrhoea")}
            onChange={() => toggleSymptom("diarrhoea")}
          />
          Diarrhoea
        </label>

        <label>
          <input
            type="checkbox"
            checked={symptoms.includes("vomiting")}
            onChange={() => toggleSymptom("vomiting")}
          />
          Vomiting
        </label>

        <label>
          <input
            type="checkbox"
            checked={symptoms.includes("fever")}
            onChange={() => toggleSymptom("fever")}
          />
          Fever
        </label>

        <label>
          <input
            type="checkbox"
            checked={waterIssue}
            onChange={() => setWaterIssue(!waterIssue)}
          />
          Water smells or looks unusual
        </label>

        <button type="submit">Submit</button>
      </form>
    </div>
  );
}

export default ReportForm;
