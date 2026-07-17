import React, { useState } from "react";
import { zoneAPI } from "../api/apiService";

function ZoneForm() {

  const [zone, setZone] = useState({
    zoneName: "",
    waterLevel: "",
    supplyStatus: ""
  });

  const handleChange = (e) => {
    setZone({
      ...zone,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {
      const zoneData = {
        zoneName: zone.zoneName,
        waterLevel: parseFloat(zone.waterLevel) || 0,
        supplyStatus: zone.supplyStatus
      };

      await zoneAPI.create(zoneData);

      alert("Zone Added Successfully");

      setZone({
        zoneName: "",
        waterLevel: "",
        supplyStatus: ""
      });

    } catch (error) {
      console.error("Error adding zone:", error.response?.data || error.message);
      alert(`Failed to add zone: ${error.response?.data?.message || error.message}`);
    }
  };

  return (
    <div className="card">

      <h2>Add Water Zone</h2>

      <form onSubmit={handleSubmit}>

        <input
          type="text"
          name="zoneName"
          placeholder="Zone Name"
          value={zone.zoneName}
          onChange={handleChange}
        />

        <input
          type="number"
          name="waterLevel"
          placeholder="Water Level"
          value={zone.waterLevel}
          onChange={handleChange}
        />

        <input
          type="text"
          name="supplyStatus"
          placeholder="Supply Status"
          value={zone.supplyStatus}
          onChange={handleChange}
        />

        <button type="submit">
          Add Zone
        </button>

      </form>

    </div>
  );
}

export default ZoneForm;