
function DashboardCard({ title, value, icon, color }) {
  return (
    <div
      style={{
        flex: "1",
        minWidth: "230px",
        background: color,
        borderRadius: "15px",
        padding: "20px",
        color: "white",
        boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div>
        <h3
          style={{
            margin: 0,
            fontSize: "18px",
            color: "white",
          }}
        >
          {title}
        </h3>

        <h1
          style={{
            marginTop: "10px",
            fontSize: "35px",
            color: "white",
          }}
        >
          {Number(value ?? 0).toLocaleString("en-IN")}
        </h1>
      </div>

      <div
        style={{
          fontSize: "45px",
          color: "white",
        }}
      >
        {icon}
      </div>
    </div>
  );
}

export default DashboardCard;
