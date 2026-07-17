import { useEffect, useState } from "react";
import { leakageAPI } from "../api/apiService";

function LeakageList() {
  const [leakages, setLeakages] = useState([]);

  useEffect(() => {
    leakageAPI
      .getAll()
      .then((res) => setLeakages(res.data))
      .catch((error) => console.error("Error fetching leakages:", error));
  }, []);

  return (
    <div className="card">
      <h2>Leakage Submissions</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Zone</th>
            <th>Location</th>
            <th>Severity</th>
          </tr>
        </thead>
        <tbody>
          {leakages.map((leakage) => (
            <tr key={leakage.id}>
              <td>{leakage.id}</td>
              <td>{leakage.zone}</td>
              <td>{leakage.location}</td>
              <td>{leakage.severity}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default LeakageList;
