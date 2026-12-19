
import { useState } from 'react';
import './App.css';

function App() {
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [touched, setTouched] = useState({});

  // Remove spaces and keep only numbers
  const digits = cardNumber.replace(/\D/g, "");

  // Detect card brand
  const isAmex = /^(34|37)/.test(digits);
  const isVisa = /^4/.test(digits);
  const isMastercard = /^(5[1-5]|2[2-7])/.test(digits);

  let cardBrand = "";
  if (isVisa) cardBrand = "VISA";
  else if (isMastercard) cardBrand = "MASTERCARD";
  else if (isAmex) cardBrand = "AMEX";

  // Automatically add a space after every 4 digits
  function handleCardNumberChange(event) {
    const numbers = event.target.value.replace(/\D/g, "").slice(0, 16);
    const formatted = numbers.replace(/(\d{4})(?=\d)/g, "$1 ");
    setCardNumber(formatted);
  }

  // Check expiry date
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

  // Validate every field
  const errors = {
    cardholder:
      cardholder.trim().length < 2
        ? "Please enter your name."
        : "",

    cardNumber:
      !cardBrand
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
      amount.trim() === "" ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0
        ? "Amount must be greater than zero."
        : ""
  };

  const isFormValid = Object.values(errors).every(
    (error) => error === ""
  );

  function showError(field) {
    return touched[field] ? errors[field] : "";
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (isFormValid) {
      alert("Your form is valid! Next, we'll connect the mock payment gateway.");
    }
  }

  // Mask the card number in the preview
  const maskedNumber =
    digits.length === 0
      ? "•••• •••• •••• ••••"
      : (
          "•".repeat(Math.max(0, digits.length - 4)) +
          digits.slice(-4)
        ).replace(/(.{4})/g, "$1 ").trim();

  return (
    <div className="container">
      <h1>PayFlow</h1>
      <p>Secure Payment Demo</p>

      {/* Live card preview */}
      <div className="card-preview">
        <div className="preview-top">
          <span>PAYFLOW</span>
          <strong>{cardBrand || "CARD"}</strong>
        </div>

        <h2>{maskedNumber}</h2>

        <div className="preview-bottom">
          <div>
            <small>CARDHOLDER</small>
            <p>{cardholder || "YOUR NAME"}</p>
          </div>
          <div>
            <small>EXPIRES</small>
            <p>{expiry || "MM/YY"}</p>
          </div>
        </div>
      </div>

      <div className="payment-box">
        <h2>Payment Details</h2>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="cardholder">Cardholder Name</label>
          <input
            id="cardholder"
            value={cardholder}
            onChange={(e) => setCardholder(e.target.value)}
            onBlur={() => setTouched({...touched, cardholder: true})}
            placeholder="Enter your name"
            aria-describedby="cardholder-error"
          />
          <p className="error" id="cardholder-error">{showError("cardholder")}</p>

          <label htmlFor="cardNumber">Card Number</label>
          <input
            id="cardNumber"
            value={cardNumber}
            onChange={handleCardNumberChange}
            onBlur={() => setTouched({...touched, cardNumber: true})}
            placeholder="1234 5678 9012 3456"
            inputMode="numeric"
            aria-describedby="cardNumber-error"
          />
          <p className="error" id="cardNumber-error">{showError("cardNumber")}</p>

          <label htmlFor="expiry">Expiry Date</label>
          <input
            id="expiry"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            onBlur={() => setTouched({...touched, expiry: true})}
            placeholder="MM/YY"
            aria-describedby="expiry-error"
          />
          <p className="error" id="expiry-error">{showError("expiry")}</p>

          <label htmlFor="cvv">CVV</label>
          <input
            id="cvv"
            type="password"
            value={cvv}
            onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
            onBlur={() => setTouched({...touched, cvv: true})}
            placeholder="Enter CVV"
            inputMode="numeric"
            aria-describedby="cvv-error"
          />
          <p className="error" id="cvv-error">{showError("cvv")}</p>

          <label htmlFor="currency">Currency</label>
          <select
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            <option value="INR">INR - Indian Rupee (₹)</option>
            <option value="USD">USD - US Dollar ($)</option>
          </select>

          <label htmlFor="amount">Amount</label>
          <input
            id="amount"
            type="number"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onBlur={() => setTouched({...touched, amount: true})}
            placeholder="Enter amount"
            aria-describedby="amount-error"
          />
          <p className="error" id="amount-error">{showError("amount")}</p>

          <p className="amount-preview">
            Amount: {currency === "INR" ? "₹" : "$"}{amount || "0"}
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
