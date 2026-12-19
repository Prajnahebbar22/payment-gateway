import { useState } from 'react';
import './App.css';

function App() {
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [amount, setAmount] = useState("");


  return (
    <div className="container">

      <h1>PayFlow</h1>

      <p>Welcome to our Payment Gateway</p>

      <div className="payment-box">

        <h2>Payment Details</h2>

        <label>Cardholder Name</label>
        <input
          type="text"
          placeholder="Enter your name"
          value={cardholder}
          onChange={(event) => setCardholder(event.target.value)}
        />
        <h3>Cardholder: {cardholder}</h3>
        <label>Card Number</label>
        <input
          type="text"
          placeholder="1234 5678 9012 3456"
          value={cardNumber}
          onChange={(event) => setCardNumber(event.target.value)}
        />
        

        <label>Expiry Date</label>
        <input
          type="text"
          placeholder="MM/YY"
          value={expiry}
          onChange={(event) => setExpiry(event.target.value)}
        />

        <h3>Expiry: {expiry}</h3>

        <label>CVV</label>
        <input
          type="password"
          placeholder="Enter CVV"
          value={cvv}
          onChange={(event) => setCvv(event.target.value)}
        />
        <h3>Expiry: {expiry}</h3>
        <label>Amount</label>
        <input
          type="number"
          placeholder="Enter amount"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <h3>Amount: {amount}</h3>
        <button>Pay Now</button>

      </div>

    </div>
  );
}

export default App;