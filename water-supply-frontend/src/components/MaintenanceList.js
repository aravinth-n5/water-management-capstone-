import React, { useEffect, useState } from "react";
import { maintenanceAPI } from "../api/apiService";

function MaintenanceList() {

  const [maintenance, setMaintenance] = useState([]);

  useEffect(() => {
    maintenanceAPI
      .getAll()
      .then((res) => setMaintenance(res.data))
      .catch((error) => console.error("Error fetching maintenance:", error));
  }, []);

  return (

    <div className="card">

      <h2>Maintenance Requests</h2>

      <table>

        <thead>

          <tr>
            <th>ID</th>
            <th>Work Description</th>
            <th>Type</th>
            <th>Assigned To</th>
            <th>Status</th>
          </tr>

        </thead>

        <tbody>

          {maintenance.map((item) => (

            <tr key={item.id}>
              <td>{item.id}</td>
              <td>{item.workDescription}</td>
              <td>{item.workType}</td>
              <td>{item.assignedTo}</td>
              <td>{item.status}</td>
            </tr>

          ))}

        </tbody>

      </table>

    </div>
  );
}

export default MaintenanceList;