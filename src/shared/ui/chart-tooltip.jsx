function ChartTooltip({ active, payload, label, formatter = (v) => v }) {
  if (!active || !payload?.length) return null

  return (
    <div>
      {label != null && <p>{label}</p>}
      <div>
        {payload.map((entry) => (
          <div key={entry.dataKey ?? entry.name}>
            <span  style={{ backgroundColor: entry.color }} />
            <span>{entry.name}</span>
            <span>{formatter(entry.value)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export { ChartTooltip }
