import { useSelector } from 'react-redux';
import { selectKPIData } from '../../store/slices/dashboardSlice';
import KPICard from '../KPICard';

const OperationsSection = () => {
  const kpiData = useSelector(selectKPIData);

  if (!kpiData) return null;

  const successRate = kpiData.offerteGetekend > 0
    ? ((kpiData.installatieSuccesvol / kpiData.offerteGetekend * 100) || 0).toFixed(2)
    : '0.00';

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Operations</h2>
        <span className="text-sm text-gray-500">
          Installation success rate: {successRate}%
        </span>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <KPICard
          title="Installatie succesvol"
          value={kpiData.installatieSuccesvol || 0}
          trend={kpiData.installatieTrend || 0}
          icon="🏗️"
          subtitle={`${successRate}% success rate`}
          isMockData={kpiData.isMockData?.installatieSuccesvol}
        />
        <KPICard
          title="Subsidie gedeclareerd"
          value={kpiData.subsidieGedeclareerd || 0}
          trend={kpiData.subsidieTrend || 0}
          icon="🏛️"
          isMockData={kpiData.isMockData?.subsidieGedeclareerd}
        />
        <KPICard
          title="Gemiddelde installatietijd"
          value={`${(kpiData.avgInstallatietijd || 0).toFixed(2)} dagen`}
          trend={kpiData.installatietijdTrend || 0}
          icon="⏱️"
          isMockData={kpiData.isMockData?.avgInstallatietijd}
        />
      </div>
    </div>
  );
};

export default OperationsSection;