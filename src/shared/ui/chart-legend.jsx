function ChartLegend({ items }) {
  return (
    <div>
      {items.map((item) => (
        <div key={item.label}>
          <span  style={{ backgroundColor: item.color }} />
          {item.label}
        </div>
      ))}
    </div>
  )
}

export { ChartLegend }
