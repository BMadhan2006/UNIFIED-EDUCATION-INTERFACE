
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import "../styles/feeAnalytics.css";

const formatMoney = (value) =>
  Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

function FeeAnalytics({ fees = [] }) {
  const totals = fees.reduce(
    (result, fee) => {
      result.total += Number(fee.totalFee) || 0;
      result.paid += Number(fee.paidAmount) || 0;
      result.balance += Number(fee.balanceAmount) || 0;

      const status = String(
        fee.paymentStatus || ""
      ).trim().toLowerCase();

      if (status === "paid") {
        result.paidCount++;
      } else if (status === "partial") {
        result.partialCount++;
      } else if (
        status === "pending" ||
        status === "unpaid"
      ) {
        result.pendingCount++;
      } else {
        result.unknownCount++;
      }

      return result;
    },
    {
      total: 0,
      paid: 0,
      balance: 0,
      paidCount: 0,
      partialCount: 0,
      pendingCount: 0,
      unknownCount: 0,
    }
  );

  const paidPercentage =
    totals.total > 0
      ? (totals.paid / totals.total) * 100
      : 0;

  const balancePercentage =
    totals.total > 0
      ? (totals.balance / totals.total) * 100
      : 0;

  const barPercentage = Math.max(
    0,
    Math.min(100, paidPercentage)
  );

  const validAmounts =
    totals.total > 0 &&
    totals.paid >= 0 &&
    totals.balance >= 0 &&
    Math.abs(
      totals.total - totals.paid - totals.balance
    ) < 0.01;

  const paymentStatus =
    fees.length === 0
      ? "No Records"
      : !validAmounts
      ? "Check Amounts"
      : totals.balance === 0
      ? "Paid"
      : totals.paid > 0
      ? "Partial"
      : "Pending";

  const statusData = [
    {
      name: "Paid",
      value: totals.paidCount,
      color: "#22c55e",
    },
    {
      name: "Partial",
      value: totals.partialCount,
      color: "#f59e0b",
    },
    {
      name: "Pending",
      value: totals.pendingCount,
      color: "#ef4444",
    },
    {
      name: "Unknown",
      value: totals.unknownCount,
      color: "#94a3b8",
    },
  ];

  const summaryCards = [
    {
      title: "Total Expected Fees",
      value: formatMoney(totals.total),
      color: "#60a5fa",
      icon: "₹",
    },
    {
      title: "Total Collected",
      value: formatMoney(totals.paid),
      color: "#22c55e",
      icon: "✓",
    },
    {
      title: "Outstanding Balance",
      value: formatMoney(totals.balance),
      color: "#f59e0b",
      icon: "◷",
    },
    {
      title: "Collection Rate",
      value: validAmounts
        ? `${paidPercentage.toFixed(2)}%`
        : "—",
      color: "#a78bfa",
      icon: "%",
    },
  ];

  return (
    <section className="fee-analytics">
      <div className="fee-analytics-heading">
        <h2>Financial Analytics</h2>
        <p>
          Fee collection and payment overview
        </p>
      </div>

      <div className="fee-summary-grid">
        {summaryCards.map((card) => (
          <div
            className="fee-summary-card"
            key={card.title}
          >
            <div
              className="fee-summary-icon"
              style={{ color: card.color }}
            >
              {card.icon}
            </div>

            <p>{card.title}</p>

            <h3 style={{ color: card.color }}>
              {card.value}
            </h3>
          </div>
        ))}
      </div>

      <div className="fee-chart-grid">
        <div className="fee-progress-card">
          <p className="fee-chart-label">
            Overall Fee Collection
          </p>

          <h2 className="fee-total-value">
            {formatMoney(totals.total)}
          </h2>

          <div
            className="fee-progress-track"
            role="img"
            aria-label={
              validAmounts
                ? `${paidPercentage.toFixed(2)} percent collected`
                : "No valid collection percentage"
            }
          >
            {validAmounts && (
              <>
                <div
                  className="fee-paid-bar"
                  style={{
                    width: `${barPercentage}%`,
                  }}
                />

                <div
                  className="fee-balance-bar"
                  style={{
                    width: `${100 - barPercentage}%`,
                  }}
                />
              </>
            )}
          </div>

          <div className="fee-progress-details">
            <div>
              <p className="fee-chart-label">
                <span className="fee-dot paid-dot" />
                Paid Amount
              </p>

              <h3>{formatMoney(totals.paid)}</h3>

              <p className="fee-percentage">
                {validAmounts
                  ? `${paidPercentage.toFixed(2)}%`
                  : "—"}
              </p>
            </div>

            <div>
              <p className="fee-chart-label">
                <span className="fee-dot balance-dot" />
                Outstanding Balance
              </p>

              <h3>{formatMoney(totals.balance)}</h3>

              <p className="fee-percentage">
                {validAmounts
                  ? `${balancePercentage.toFixed(2)}%`
                  : "—"}
              </p>
            </div>
          </div>

          <div className="fee-status-row">
            <span>Payment Status</span>

            <span
              className={`fee-status-badge ${
                paymentStatus === "Paid"
                  ? "status-paid"
                  : paymentStatus === "Partial"
                  ? "status-partial"
                  : paymentStatus === "Pending"
                  ? "status-pending"
                  : "status-neutral"
              }`}
            >
              {paymentStatus}
            </span>
          </div>
        </div>

        <div className="fee-donut-card">
          <h3>Payment Status Distribution</h3>

          {fees.length > 0 ? (
            <ResponsiveContainer
              width="100%"
              height={250}
            >
              <PieChart>
                <Pie
                  data={statusData.filter(
                    (item) => item.value > 0
                  )}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={82}
                  paddingAngle={3}
                  stroke="none"
                  isAnimationActive={true}
                >
                  {statusData
                    .filter((item) => item.value > 0)
                    .map((item) => (
                      <Cell
                        key={item.name}
                        fill={item.color}
                      />
                    ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    background: "#1f2937",
                    border: "1px solid #374151",
                    borderRadius: "10px",
                  }}
                  itemStyle={{ color: "#ffffff" }}
                />

                <Legend
                  formatter={(value) => (
                    <span style={{ color: "#d1d5db" }}>
                      {value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p>No fee records available.</p>
          )}

          <p className="fee-record-count">
            Total Fee Records: {fees.length.toLocaleString("en-IN")}
          </p>
        </div>
      </div>
    </section>
  );
}

export default FeeAnalytics;
