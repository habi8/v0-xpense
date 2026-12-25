export default function CurrencyAmount({ value, className = "", currency = "৳", sign = "" }) {
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0)
  const [whole, fraction] = formatted.split(".")

  return (
    <span className={`tabular-nums ${className}`}>
      {sign}{currency}{whole}
      <span className="currency-decimals">.{fraction || "00"}</span>
    </span>
  )
}
