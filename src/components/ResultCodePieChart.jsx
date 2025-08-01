import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { getResultCodeInfo } from '../config/resultCodeMappings';

const ResultCodePieChart = ({ data = [], totalCalls = 0 }) => {
  // Transform data to include names and colors
  const chartData = data.map(item => {
    const codeInfo = getResultCodeInfo(item.code);
    return {
      ...item,
      name: codeInfo.name,
      color: codeInfo.color,
      description: codeInfo.description
    };
  });

  // Custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div className="bg-white p-3 shadow-lg rounded-md border border-gray-200">
          <p className="font-semibold text-gray-900">{data.name}</p>
          <p className="text-sm text-gray-600">Code: {data.payload.code}</p>
          <p className="text-sm text-gray-900">
            Aantal: {data.payload.count} ({data.payload.percentage}%)
          </p>
        </div>
      );
    }
    return null;
  };

  // Custom label for center of donut
  const renderCenterLabel = () => (
    <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle">
      <tspan className="text-2xl font-bold" fill="#1f2937">{totalCalls}</tspan>
      <tspan x="50%" dy="1.5em" className="text-sm" fill="#6b7280">Totaal</tspan>
    </text>
  );

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          dataKey="count"
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        {renderCenterLabel()}
      </PieChart>
    </ResponsiveContainer>
  );
};

export default ResultCodePieChart;