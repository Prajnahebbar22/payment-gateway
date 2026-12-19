
import { useState, useRef, useLayoutEffect } from "react";
import "./App.css";

import { processPayment } from "./services/mockGateway";
import { usePaymentStore } from "./store/paymentStore";
import TransactionHistory from "./components/TransactionHistory";

function App() {
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");

  const [touched, setTouched] = useState({});
  const [transactionId, setTransactionId] = useState(null);
  const [lastPaymentDetails, setLastPaymentDetails] = useState(null);

  const cardInputRef = useRef(null);
  const pendingCursorPosition = useRef(null);

  const status = usePaymentStore(state => state.status);
  const message = usePaymentStore(state => state.message);
  const currentTransactionId = usePaymentStore(state => state.transactionId);
  const attemptCount = usePaymentStore(state => state.attemptCount);
  const history = usePaymentStore(state => state.history);

  const startPayment = usePaymentStore(state => state.startPayment);
  const finishPayment = usePaymentStore(state => state.finishPayment);
  const resetPayment = usePaymentStore(state => state.resetPayment);

  // Format card number with spaces after every 4 digits.
  function formatCardNumber(value) {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  }

  // Keep the cursor at the correct position after formatting.
  useLayoutEffect(() => {
    if (pendingCursorPosition.current !== null && cardInputRef.current) {
      cardInputRef.current.setSelectionRange(
        pendingCursorPosition.current,
        pendingCursorPosition.current
      );

      pendingCursorPosition.current = null;
    }
  }, [cardNumber]);

  function handleCardNumberChange(event) {
    const input = event.target;
    const rawValue = input.value;
    const cursorPosition = input.selectionStart ?? rawValue.length;

    // Count how many actual digits are before the cursor.
    const digitsBeforeCursor = rawValue
      .slice(0, cursorPosition)
      .replace(/\D/g, "").length;

    const formattedValue = formatCardNumber(rawValue);

    // Find the correct cursor position in the formatted value.
    let newCursorPosition = 0;
    let digitCount = 0;

    while (
      newCursorPosition < formattedValue.length &&
      digitCount < digitsBeforeCursor
    ) {
      if (/\d/.test(formattedValue[newCursorPosition])) {
        digitCount++;
      }

      newCursorPosition++;
    }

    pendingCursorPosition.current = newCursorPosition;
    setCardNumber(formattedValue);
  }

  const digits = cardNumber.replace(/\D/g, "");

  const isAmex = /^(34|37)/.test(digits);
  const isVisa = /^4/.test(digits);
  const isMastercard = /^(5[1-5]|2[2-7])/.test(digits);

  let cardType = "";

  if (isAmex) {
    cardType = "American Express";
  } else if (isVisa) {
    cardType = "Visa";
  } else if (isMastercard) {
    cardType = "Mastercard";
  }

  function isValidExpiry(value) {
    if (!/^\d{2}\/\d{2}$/.test(value)) return false;

    const [month, year] = value.split("/").map(Number);

    if (month < 1 || month > 12) return false;

    const expiryDate = new Date(
      2000 + year,
      month,
      0,
      23,
      59,
      59
    );

    return expiryDate >= new Date();
  }

  const errors = {
    cardholder:
      cardholder.trim().length < 3
        ? "Enter a valid cardholder name"
        : "",

    cardNumber:
      !(
        (isAmex && digits.length === 15) ||
        (!isAmex && digits.length === 16)
      )
        ? "Enter a valid card number"
        : !cardType
          ? "Unsupported card type"
          : "",

    expiry: !isValidExpiry(expiry)
      ? "Enter a valid future expiry date (MM/YY)"
      : "",

    cvv: !new RegExp(`^\\d{${isAmex ? 4 : 3}}$`).test(cvv)
      ? `CVV must contain ${isAmex ? 4 : 3} digits`
      : "",

    amount:
      !amount || Number(amount) <= 0
        ? "Enter an amount greater than zero"
        : ""
  };

  const isFormValid = Object.values(errors).every(error => !error);

  function showError(field) {
    return touched[field] && errors[field];
  }

  function handleBlur(field) {
    setTouched(previous => ({
      ...previous,
      [field]: true
    }));
  }

  function getPaymentFingerprint() {
    return JSON.stringify({
      cardholder: cardholder.trim(),
      cardNumber: digits,
      expiry,
      cvv,
      amount: Number(amount),
      currency
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setTouched({
      cardholder: true,
      cardNumber: true,
      expiry: true,
      cvv: true,
      amount: true
    });

    if (!isFormValid) return;

    if (status === "processing" || status === "success") return;

    const currentDetails = getPaymentFingerprint();

    const isRetry =
      (status === "failed" || status === "timeout") &&
      transactionId &&
      lastPaymentDetails === currentDetails;

    const id = isRetry
      ? transactionId
      : crypto.randomUUID();

    const currentAttempt = isRetry ? attemptCount + 1 : 1;

    if (currentAttempt > 3) return;

    setTransactionId(id);
    setLastPaymentDetails(currentDetails);

    startPayment({
      transactionId: id,
      amount,
      currency,
      attemptCount: currentAttempt
    });

    const controller = new AbortController();
    let timedOut = false;

    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 6000);

    try {
      const result = await processPayment(
        {
          amount,
          cardNumber: digits,
          transactionId: id
        },
        controller.signal
      );

      clearTimeout(timeoutId);

      if (result.success) {
        finishPayment("success", result.message, currency);
      } else {
        finishPayment(
          "failed",
          currentAttempt === 3
            ? "Payment failed. Maximum 3 attempts reached."
            : result.message,
          currency
        );
      }
    } catch (error) {
      clearTimeout(timeoutId);

      if (timedOut || error.name === "AbortError") {
        finishPayment(
          "timeout",
          currentAttempt === 3
            ? "Payment timed out. Maximum 3 attempts reached."
            : "Payment timed out. Please try again.",
          currency
        );
      } else {
        finishPayment(
          "failed",
          "Network error. Please try again.",
          currency
        );
      }
    }
  }

  const retryLimitReached = attemptCount >= 3;

  const canRetry = status === "failed" || status === "timeout";

  const currencySymbol = currency === "INR" ? "₹" : "$";

  const maskedNumber = digits
    ? "**** **** **** " + digits.slice(-4)
    : "**** **** **** ****";

  function handleNewPayment() {
    resetPayment();

    setTransactionId(null);
    setLastPaymentDetails(null);

    setCardholder("");
    setCardNumber("");
    setExpiry("");
    setCvv("");
    setAmount("");
    setCurrency("INR");
    setTouched({});
  }

  return (
    <div className="container">
      <h1>PayFlow</h1>

      <p className="subtitle">
        Simple and secure payment simulation
      </p>

      <div className="payment-box">
        <h2>Payment Details</h2>

        <form onSubmit={handleSubmit} noValidate>
          <label>Cardholder Name</label>
          <input
            type="text"
            value={cardholder}
            placeholder="Enter cardholder name"
            onChange={e => setCardholder(e.target.value)}
            onBlur={() => handleBlur("cardholder")}
            aria-describedby="cardholder-error"
          />

          <p id="cardholder-error" className="error">
            {showError("cardholder")}
          </p>

          <label>Card Number</label>
          <input
            ref={cardInputRef}
            type="text"
            inputMode="numeric"
            value={cardNumber}
            placeholder="1234 5678 9012 3456"
            onChange={handleCardNumberChange}
            onBlur={() => handleBlur("cardNumber")}
            aria-describedby="card-number-error"
          />

          <p id="card-number-error" className="error">
            {showError("cardNumber")}
          </p>

          {cardType && <p>Card Type: {cardType}</p>}

          <label>Expiry Date (MM/YY)</label>
          <input
            type="text"
            value={expiry}
            placeholder="MM/YY"
            maxLength="5"
            onChange={e => {
              let value = e.target.value.replace(/\D/g, "").slice(0, 4);

              if (value.length > 2) {
                value = value.slice(0, 2) + "/" + value.slice(2);
              }

              setExpiry(value);
            }}
            onBlur={() => handleBlur("expiry")}
            aria-describedby="expiry-error"
          />

          <p id="expiry-error" className="error">
            {showError("expiry")}
          </p>

          <label>CVV</label>
          <input
            type="password"
            value={cvv}
            placeholder="CVV"
            maxLength={isAmex ? 4 : 3}
            onChange={e => setCvv(e.target.value.replace(/\D/g, ""))}
            onBlur={() => handleBlur("cvv")}
            aria-describedby="cvv-error"
          />

          <p id="cvv-error" className="error">
            {showError("cvv")}
          </p>

          <label>Amount</label>

          <div className="amount-row">
            <select
              value={currency}
              onChange={e => setCurrency(e.target.value)}
            >
              <option value="INR">INR ₹</option>
              <option value="USD">USD $</option>
            </select>

            <input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              placeholder="Enter amount"
              onChange={e => setAmount(e.target.value)}
              onBlur={() => handleBlur("amount")}
              aria-describedby="amount-error"
            />
          </div>

          <p id="amount-error" className="error">
            {showError("amount")}
          </p>

          <button
            type="submit"
            disabled={
              !isFormValid ||
              status === "processing" ||
              status === "success" ||
              retryLimitReached
            }
          >
            {status === "processing"
              ? "Processing..."
              : canRetry && !retryLimitReached
                ? "Retry / Pay with New Details"
                : "Pay Now"}
          </button>
        </form>

        <div className="card-preview">
          <div className="preview-top">
            <strong>{cardType || "BANK CARD"}</strong>
            <span>PayFlow</span>
          </div>

          <h3>{cardNumber || "**** **** **** ****"}</h3>

          <div className="preview-bottom">
            <span>{cardholder || "CARDHOLDER NAME"}</span>
            <span>{expiry || "MM/YY"}</span>
          </div>
        </div>

        <div className="payment-summary">
          <h3>Payment Summary</h3>
          <p>Cardholder: {cardholder || "Not entered"}</p>
          <p>Card: {maskedNumber}</p>
          <p>
            Total: {currencySymbol}
            {Number(amount || 0).toFixed(2)}
          </p>
        </div>

        {status !== "idle" && (
          <div className="payment-result">
            <h3>
              {status === "processing"
                ? "Processing Payment..."
                : status === "success"
                  ? "Payment Successful!"
                  : status === "timeout"
                    ? "Payment Timeout"
                    : "Payment Failed"}
            </h3>

            <p>{message}</p>
            <p>Attempt {attemptCount} of 3</p>
            <p>Transaction ID: {currentTransactionId}</p>

            {retryLimitReached && status !== "success" && (
              <p>
                You have used all 3 attempts. Please start a new payment.
              </p>
            )}
          </div>
        )}

        {status !== "idle" && status !== "processing" && (
          <button type="button" onClick={handleNewPayment}>
            Start New Payment
          </button>
        )}
      </div>

      <TransactionHistory transactions={history} />
    </div>
  );
}

export default App;
