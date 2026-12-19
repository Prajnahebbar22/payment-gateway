
import { useState } from "react";

function TransactionHistory({ transactions }) {
  const [selected, setSelected] = useState(null);

  return (
    <div className="history-box">
      <h2>Transaction History</h2>

      {transactions.length === 0 ? (
        <p>No transactions available yet.</p>
      ) : (
        transactions.map(transaction => (
          <div
            key={transaction.transactionId}
            className="history-item"
            onClick={() => setSelected(transaction)}
          >
            <div>
              <strong>ID: {transaction.transactionId}</strong>

              <p>
                {transaction.currency || "INR"}{" "}
                {Number(transaction.amount).toFixed(2)}
              </p>

              <small>
                {new Date(transaction.timestamp).toLocaleString()}
              </small>
            </div>

            <strong className={`history-status ${transaction.status}`}>
              {transaction.status}
            </strong>
          </div>
        ))
      )}

      {selected && (
        <div className="transaction-details">
          <h3>Transaction Details</h3>

          <p>ID: {selected.transactionId}</p>

          <p>
            Amount: {selected.currency || "INR"}{" "}
            {Number(selected.amount).toFixed(2)}
          </p>

          <p>Status: {selected.status}</p>

          <p>
            Date: {new Date(selected.timestamp).toLocaleString()}
          </p>

          <button onClick={() => setSelected(null)}>
            Close
          </button>
        </div>
      )}
    </div>
  );
}

export default TransactionHistory;
