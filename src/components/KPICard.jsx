import PropTypes from 'prop-types';

const KPICard = ({ 
  title, 
  value, 
  trend, 
  icon, 
  subtitle, 
  size = 'normal', 
  valueSize = 'text-3xl',
  isMockData = false,
  showAsPercentage = false,
  className = ''
}) => {
  const getTrendColor = () => {
    if (trend > 0) return 'text-green-600';
    if (trend < 0) return 'text-red-600';
    return 'text-gray-500';
  };

  const getTrendIcon = () => {
    if (trend > 0) return '↑';
    if (trend < 0) return '↓';
    return '→';
  };

  const sizeClasses = size === 'large' ? 'p-6' : 'p-4';

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${sizeClasses} hover:shadow-md transition-shadow ${className}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">{icon}</span>
            <h3 className="text-sm font-medium text-gray-600">
              {title}
              {isMockData && <span className="ml-1 text-xs text-red-500">(sample)</span>}
            </h3>
          </div>
          <p className={`${valueSize} font-bold ${isMockData ? 'text-red-600' : 'text-green-600'} mb-1`}>{value}</p>
          {subtitle && (
            <p className="text-sm text-gray-500">{subtitle}</p>
          )}
        </div>
        {trend !== undefined && (
          showAsPercentage ? (
            <div className="text-gray-600">
              <span className="text-sm font-medium">{trend}%</span>
            </div>
          ) : (
            <div className={`flex items-center gap-1 ${getTrendColor()}`}>
              <span className="text-lg">{getTrendIcon()}</span>
              <span className="text-sm font-medium">{Math.abs(trend).toFixed(2)}%</span>
            </div>
          )
        )}
      </div>
    </div>
  );
};

KPICard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  trend: PropTypes.number,
  icon: PropTypes.string,
  subtitle: PropTypes.string,
  size: PropTypes.oneOf(['normal', 'large']),
  valueSize: PropTypes.string,
  isMockData: PropTypes.bool,
  showAsPercentage: PropTypes.bool,
  className: PropTypes.string,
};

export default KPICard;