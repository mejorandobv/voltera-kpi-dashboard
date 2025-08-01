import { useSelector } from 'react-redux';
import { selectKPIData } from '../../store/slices/dashboardSlice';
import KPICard from '../KPICard';

const FinancialMetricsSection = () => {
  const kpiData = useSelector(selectKPIData);

  if (!kpiData) return null;

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Financial Performance</h2>
        <span className="text-sm text-gray-500">
          Target margin: {(kpiData.beoogdeBrutomarge || 0).toFixed(2)}%
        </span>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <KPICard
          title="Beoogde Brutomarge %"
          value={`${(kpiData.beoogdeBrutomarge || 0).toFixed(2)}%`}
          trend={kpiData.brutomargeTrend || 0}
          icon="📊"
        />
        <KPICard
          title="Door bedenktijd heen"
          value={kpiData.doorBedenktijdHeen || 0}
          trend={kpiData.bedenktijdTrend || 0}
          icon="⏰"
        />
        <KPICard
          title="AOV (incl. bedenktijd)"
          value={`€${(kpiData.aovInclBedenktijd || 0).toLocaleString('nl-NL', { 
            minimumFractionDigits: 2, 
            maximumFractionDigits: 2 
          })}`}
          trend={kpiData.aovBedenktijdTrend || 0}
          icon="💶"
          valueSize="text-2xl"
        />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <KPICard
          title="Totale Omzet ex BTW"
          value={`€${(kpiData.totaleOmzetExBtw || 0).toLocaleString('nl-NL', { 
            minimumFractionDigits: 2, 
            maximumFractionDigits: 2 
          })}`}
          trend={kpiData.omzetTrend || 0}
          icon="💵"
          size="large"
          valueSize="text-3xl"
          isMockData={kpiData.isMockData?.totaleOmzetExBtw}
        />
        <KPICard
          title="Totale beoogde brutowinst"
          value={`€${(kpiData.totaleBrutowinst || 0).toLocaleString('nl-NL', { 
            minimumFractionDigits: 2, 
            maximumFractionDigits: 2 
          })}`}
          trend={kpiData.brutowinstTrend || 0}
          icon="📈"
          size="large"
          valueSize="text-3xl"
          subtitle={`${(kpiData.beoogdeBrutomarge || 0).toFixed(2)}% margin`}
          isMockData={kpiData.isMockData?.totaleBrutowinst}
        />
      </div>
    </div>
  );
};

export default FinancialMetricsSection;