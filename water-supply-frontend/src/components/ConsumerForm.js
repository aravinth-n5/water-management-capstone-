import React, { useState } from "react";
import { consumerAPI } from "../api/apiService";


function ConsumerForm() {

  const [consumer, setConsumer] = useState({
    consumerName: "",
    address: "",
    waterUsage: ""
  });

  const handleChange = (e) => {

    setConsumer({
      ...consumer,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {
      const consumerData = {
        consumerName: consumer.consumerName,
        address: consumer.address,
        waterUsage: parseFloat(consumer.waterUsage) || 0
      };

      await consumerAPI.create(consumerData);
      alert("Consumer Registered Successfully");
      setConsumer({
        consumerName: "",
        address: "",
        waterUsage: ""
      });
    } catch (error) {
      console.error("Error registering consumer:", error);
      alert("Failed to register consumer");
    }
  };

  return (

    <div className="card">

      <h2>Consumer Registration</h2>

      <form onSubmit={handleSubmit}>

        <input
          type="text"
          name="consumerName"
          placeholder="Consumer Name"
          value={consumer.consumerName}
          onChange={handleChange}
        />

        <input
          type="text"
          name="address"
          placeholder="Address"
          value={consumer.address}
          onChange={handleChange}
        />

        <input
          type="number"
          name="waterUsage"
          placeholder="Water Usage"
          value={consumer.waterUsage}
          onChange={handleChange}
        />

        <button type="submit">
          Register Consumer
        </button>

      </form>

    </div>
  );
}

export default ConsumerForm;