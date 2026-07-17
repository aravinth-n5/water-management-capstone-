import { useEffect, useState } from "react";
import { zoneAPI } from "../api/apiService";

function ZoneList() {
  const [zones, setZones] = useState([]);

  useEffect(() => {
    zoneAPI
      .getAll()
      .then((res) => setZones(res.data))
      .catch((error) => console.error("Error fetching zones:", error));
  }, []);

  return (
    <div className="card">
      <h2>Zone Submissions</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Zone Name</th>
            <th>Water Level</th>
            <th>Supply Status</th>
          </tr>
        </thead>
        <tbody>
          {zones.map((zone) => (
            <tr key={zone.id}>
              <td>{zone.id}</td>
              <td>{zone.zoneName}</td>
              <td>{zone.waterLevel}</td>
              <td>{zone.supplyStatus}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ZoneList;
