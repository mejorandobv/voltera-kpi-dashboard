import PropTypes from 'prop-types';

const TrendChart = ({ title, data, lines, format = 'number' }) => {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-sm font-medium text-gray-600 mb-4">{title}</h3>
        <div className="flex items-center justify-center h-64 text-gray-400">
          No data available
        </div>
      </div>
    );
  }

  // Calculate max value for scaling
  const allValues = data.flatMap(d => lines.map(line => d[line] || 0));
  const maxValue = Math.max(...allValues, 1);
  const minValue = Math.min(...allValues, 0);
  const range = maxValue - minValue;

  // Line colors
  const lineColors = {
    leads: 'text-blue-600',
    calls: 'text-green-600',
    quotes: 'text-yellow-600',
    signed: 'text-purple-600',
    revenue: 'text-blue-600',
    profit: 'text-green-600',
  };

  const formatValue = (value) => {
    if (format === 'currency') {
      return `€${(value / 1000).toFixed(0)}k`;
    }
    return value.toLocaleString();
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('nl-NL', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h3 className="text-sm font-medium text-gray-600 mb-4">{title}</h3>
      
      {/* Legend */}
      <div className="flex flex-wrap gap-4 mb-4">
        {lines.map(line => (
          <div key={line} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full bg-current ${lineColors[line]}`} />
            <span className="text-sm text-gray-600 capitalize">{line}</span>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="relative h-64">
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 bottom-0 w-12 flex flex-col justify-between text-xs text-gray-500">
          <span>{formatValue(maxValue)}</span>
          <span>{formatValue((maxValue + minValue) / 2)}</span>
          <span>{formatValue(minValue)}</span>
        </div>

        {/* Chart area */}
        <div className="ml-14 h-full relative">
          {/* Grid lines */}
          <div className="absolute inset-0">
            {[0, 25, 50, 75, 100].map(pct => (
              <div
                key={pct}
                className="absolute w-full border-t border-gray-100"
                style={{ top: `${pct}%` }}
              />
            ))}
          </div>

          {/* SVG for lines */}
          <svg className="absolute inset-0 w-full h-full">
            {lines.map(line => {
              const points = data.map((d, i) => {
                const x = (i / (data.length - 1)) * 100;
                const value = d[line] || 0;
                const y = 100 - ((value - minValue) / range) * 100;
                return `${x}%,${y}%`;
              }).join(' ');

              return (
                <polyline
                  key={line}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={lineColors[line]}
                  points={points}
                />
              );
            })}

            {/* Data points */}
            {lines.map(line => 
              data.map((d, i) => {
                const x = (i / (data.length - 1)) * 100;
                const value = d[line] || 0;
                const y = 100 - ((value - minValue) / range) * 100;
                
                return (
                  <circle
                    key={`${line}-${i}`}
                    cx={`${x}%`}
                    cy={`${y}%`}
                    r="3"
                    fill="white"
                    stroke="currentColor"
                    strokeWidth="2"
                    className={lineColors[line]}
                  />
                );
              })
            )}
          </svg>

          {/* X-axis labels */}
          <div className="absolute bottom-0 left-0 right-0 -mb-6 flex justify-between text-xs text-gray-500">
            {data.map((d, i) => (
              <span key={i}>{formatDate(d.date)}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

TrendChart.propTypes = {
  title: PropTypes.string.isRequired,
  data: PropTypes.arrayOf(PropTypes.object),
  lines: PropTypes.arrayOf(PropTypes.string).isRequired,
  format: PropTypes.oneOf(['number', 'currency']),
};

export default TrendChart;