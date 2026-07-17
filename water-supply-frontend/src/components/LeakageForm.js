import React, { useState } from "react";
import { leakageAPI } from "../api/apiService";

function LeakageForm() {

  const [leakage, setLeakage] = useState({
    location: "",
    severity: "",
    status: ""
  });

  const handleChange = (e) => {
    setLeakage({
      ...leakage,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {
      await leakageAPI.create(leakage);
      alert("Leakage Reported Successfully");
      setLeakage({
        location: "",
        severity: "",
        status: ""
      });
    } catch (error) {
      console.error("Error reporting leakage:", error);
      alert("Failed to report leakage");
    }
  };

  return (

    <div className="card">

      <h2>Leakage Detection</h2>

      <form onSubmit={handleSubmit}>

        <input
          type="text"
          name="location"
          placeholder="Location"
          value={leakage.location}
          onChange={handleChange}
        />

        <input
          type="text"
          name="severity"
          placeholder="Severity"
          value={leakage.severity}
          onChange={handleChange}
        />

        <input
          type="text"
          name="status"
          placeholder="Status"
          value={leakage.status}
          onChange={handleChange}
        />

        <button type="submit">
          Report Leakage
        </button>

      </form>

    </div>
  );
}

export default LeakageForm;