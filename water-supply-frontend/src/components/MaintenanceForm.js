import React, { useState } from "react";
import axios from "axios";

function MaintenanceForm() {

  const [maintenance, setMaintenance] = useState({
    issueDescription: "",
    assignedTo: "",
    status: ""
  });

  const handleChange = (e) => {
    setMaintenance({
      ...maintenance,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    await axios.post(
      "http://localhost:8080/api/maintenance",
      maintenance
    );

    alert("Maintenance Added Successfully");

    setMaintenance({
      issueDescription: "",
      assignedTo: "",
      status: ""
    });
  };

  return (
    <div className="card">

      <h2>Maintenance Management</h2>

      <form onSubmit={handleSubmit}>

        <input
          type="text"
          name="issueDescription"
          placeholder="Issue Description"
          value={maintenance.issueDescription}
          onChange={handleChange}
        />

        <input
          type="text"
          name="assignedTo"
          placeholder="Assigned To"
          value={maintenance.assignedTo}
          onChange={handleChange}
        />

        <input
          type="text"
          name="status"
          placeholder="Status"
          value={maintenance.status}
          onChange={handleChange}
        />

        <button type="submit">
          Add Maintenance
        </button>

      </form>

    </div>
  );
}

export default MaintenanceForm;