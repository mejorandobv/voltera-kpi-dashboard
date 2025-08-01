import { useDispatch, useSelector } from 'react-redux';
import { setDateRange, selectDateRange } from '../store/slices/filtersSlice';

const DateTimeRangeSelector = () => {
  const dispatch = useDispatch();
  const dateRange = useSelector(selectDateRange);

  const handleDateTimeChange = (field, value) => {
    dispatch(setDateRange({
      ...dateRange,
      [field]: new Date(value).toISOString()
    }));
  };

  const setPresetRange = (preset) => {
    console.log('setPresetRange called with:', preset);
    // Use actual current date and time
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    let start, end;
    
    switch(preset) {
      case 'today':
        start = today;
        end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
        break;
      case 'yesterday':
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        start = new Date(yesterday.setHours(0, 0, 0, 0));
        end = new Date(yesterday.setHours(23, 59, 59, 999));
        break;
      case 'thisWeek':
        // Start from Monday of current week at 00:00
        const dayOfWeek = today.getDay();
        const monday = new Date(today);
        monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        start = new Date(monday.setHours(0, 0, 0, 0));
        // End on Sunday of current week at 23:59:59
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        end = new Date(sunday.setHours(23, 59, 59, 999));
        break;
      case 'lastWeek':
        // Start from Monday of last week
        const lastWeekDay = today.getDay();
        const lastMonday = new Date(today);
        lastMonday.setDate(today.getDate() - (lastWeekDay === 0 ? 6 : lastWeekDay - 1) - 7);
        start = new Date(lastMonday.setHours(0, 0, 0, 0));
        // End on Sunday of last week
        const lastSunday = new Date(lastMonday);
        lastSunday.setDate(lastMonday.getDate() + 6);
        end = new Date(lastSunday.setHours(23, 59, 59, 999));
        break;
      case 'last24h':
        start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        end = now;
        break;
      case 'last7d':
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        end = now;
        break;
      case 'last30d':
        start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        end = now;
        break;
      case 'next7d':
        // Start from tomorrow at 00:00
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        start = new Date(tomorrow.setHours(0, 0, 0, 0));
        // End 7 days from tomorrow at 23:59:59
        end = new Date(tomorrow);
        end.setDate(end.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        break;
      case 'last2h':
        // Last 2 hours from now
        start = new Date(now.getTime() - 2 * 60 * 60 * 1000);
        end = now;
        break;
      case 'allTime':
        // Set a very early start date and current time as end
        start = new Date('2020-01-01T00:00:00');
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        break;
      default:
        return;
    }
    
    dispatch(setDateRange({
      start: start.toISOString(),
      end: end.toISOString()
    }));
  };

  const formatDateTimeForInput = (isoString) => {
    if (!isoString) return '';
    // Convert to local datetime-local format (YYYY-MM-DDTHH:mm)
    const date = new Date(isoString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const formatDisplayDateTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleString('nl-NL', { 
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Quick Presets */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setPresetRange('today')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          title="Today from midnight"
        >
          Today
        </button>
        <button
          onClick={() => setPresetRange('yesterday')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          title="Yesterday"
        >
          Yesterday
        </button>
        <button
          onClick={() => setPresetRange('thisWeek')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          title="This week from Monday"
        >
          This Week
        </button>
        <button
          onClick={() => setPresetRange('lastWeek')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          title="Last week Monday-Sunday"
        >
          Last Week
        </button>
        <button
          onClick={() => setPresetRange('last24h')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          24H
        </button>
        <button
          onClick={() => setPresetRange('last7d')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          7D
        </button>
        <button
          onClick={() => setPresetRange('last30d')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          30D
        </button>
        <button
          onClick={() => setPresetRange('last2h')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          title="Last 2 hours"
        >
          2H
        </button>
        <button
          onClick={() => setPresetRange('next7d')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          title="Next 7 days starting tomorrow"
        >
          Next 7D
        </button>
        <button
          onClick={() => setPresetRange('allTime')}
          className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          title="All time data"
        >
          All Time
        </button>
      </div>

      {/* DateTime inputs */}
      <div className="flex items-center gap-2">
        <div className="relative">
          <input
            type="datetime-local"
            value={formatDateTimeForInput(dateRange.start)}
            onChange={(e) => handleDateTimeChange('start', e.target.value)}
            className="px-3 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          />
          <div className="absolute -bottom-5 left-0 text-xs text-gray-500">
            {formatDisplayDateTime(dateRange.start)}
          </div>
        </div>
        <span className="text-gray-500">to</span>
        <div className="relative">
          <input
            type="datetime-local"
            value={formatDateTimeForInput(dateRange.end)}
            onChange={(e) => handleDateTimeChange('end', e.target.value)}
            className="px-3 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          />
          <div className="absolute -bottom-5 right-0 text-xs text-gray-500">
            {formatDisplayDateTime(dateRange.end)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DateTimeRangeSelector;