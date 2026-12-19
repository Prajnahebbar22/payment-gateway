
import { useState } from 'react';
import './App.css';

function App() {
  // Store the five input values
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [amount, setAmount] = useState("");

  // Remember which fields the user has interacted with
  const [touched, setTouched] = useState({});

  // Remove spaces from the card number
  const digits = cardNumber.replace(/\D/g, "");

  // Identify the card brand
  const isAmex = /^(34|37)/.test(digits);
  const isVisa = /^4/.test(digits);
  const isMastercard = /^(5[1-5]|2[2-7])/.test(digits);

  // Check whether the expiry date is in the future
  function isFutureExpiry(value) {
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(value)) {
      return false;
    }

    const [month, year] = value.split("/").map(Number);
    const fullYear = 2000 + year;
    const now = new Date();

    return (
      fullYear > now.getFullYear() ||
      (fullYear === now.getFullYear() &&
        month >= now.getMonth() + 1)
    );
  }

  // Check all five fields
  const errors = {
    cardholder:
      cardholder.trim().length < 2
        ? "Please enter your name."

        : "",

    cardNumber:
      !isVisa && !isMastercard && !isAmex
        ? "Enter a supported Visa, Mastercard or Amex number."
        : isAmex && digits.length !== 15
          ? "Amex cards must have 15 digits."
          : !isAmex && digits.length !== 16
            ? "Card number must have 16 digits."
            : "",

    expiry:
      !isFutureExpiry(expiry)
        ? "Enter a valid future date in MM/YY format."
        : "",

    cvv:
      !/^\d+$/.test(cvv) ||
      cvv.length !== (isAmex ? 4 : 3)
        ? `CVV must contain ${isAmex ? 4 : 3} digits.`
        : "",

    amount:
      !Number.isFinite(Number(amount)) ||
      amount.trim() === "" ||
      Number(amount) <= 0
        ? "Amount must be greater than zero."
        : ""
  };

  // Check if every field is valid
  const isFormValid = Object.values(errors).every(
    (error) => error === ""
  );

  // Handle form submission
  function handleSubmit(event) {
    event.preventDefault();

    if (isFormValid) {
      alert("All fields are valid! Ready for the next payment feature.");
    }
  }

  // Show an error when a field has been touched
  function showError(field) {
    return touched[field] && errors[field];
  }

  return (
    <div className="container">
      <h1>PayFlow</h1>
      <p>Welcome to our Payment Gateway</p>

      <div className="payment-box">
        <h2>Payment Details</h2>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="cardholder">Cardholder Name</label>
          <input
            id="cardholder"
            type="text"
            placeholder="Enter your full name"
            value={cardholder}
            onChange={(event) => setCardholder(event.target.value)}
            onBlur={() => setTouched({...touched, cardholder: true})}
            aria-describedby="cardholder-error"
          />
          <p className="error" id="cardholder-error">
            {showError("cardholder")}
          </p>

          <label htmlFor="cardNumber">Card Number</label>
          <input
            id="cardNumber"
            type="text"
            inputMode="numeric"
            placeholder="1234 5678 9012 3456"
            value={cardNumber}
            onChange={(event) => setCardNumber(event.target.value)}
            onBlur={() => setTouched({...touched, cardNumber: true})}
            aria-describedby="cardNumber-error"
          />
          <p className="error" id="cardNumber-error">
            {showError("cardNumber")}
          </p>

          <label htmlFor="expiry">Expiry Date</label>
          <input
            id="expiry"
            type="text"
            placeholder="MM/YY"
            value={expiry}
            onChange={(event) => setExpiry(event.target.value)}
            onBlur={() => setTouched({...touched, expiry: true})}
            aria-describedby="expiry-error"
          />
          <p className="error" id="expiry-error">
            {showError("expiry")}
          </p>

          <label htmlFor="cvv">CVV</label>
          <input
            id="cvv"
            type="password"
            inputMode="numeric"
            placeholder="Enter CVV"
            value={cvv}
            onChange={(event) => setCvv(event.target.value)}
            onBlur={() => setTouched({...touched, cvv: true})}
            aria-describedby="cvv-error"
          />
          <p className="error" id="cvv-error">
            {showError("cvv")}
          </p>

          <label htmlFor="amount">Amount</label>
          <input
            id="amount"
            type="number"
            placeholder="Enter amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            onBlur={() => setTouched({...touched, amount: true})}
            aria-describedby="amount-error"
          />
          <p className="error" id="amount-error">
            {showError("amount")}
          </p>

          <button type="submit" disabled={!isFormValid}>
            Pay Now
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
