import { useSelector } from 'react-redux';
import { selectKPIData } from '../../store/slices/dashboardSlice';
import KPICard from '../KPICard';

const QuoteMetricsSection = () => {
  const kpiData = useSelector(selectKPIData);

  if (!kpiData) return null;

  const openRate = kpiData.offertesGestuurd > 0 
    ? ((kpiData.offerteGeopend / kpiData.offertesGestuurd * 100) || 0).toFixed(2)
    : '0.00';

  const conversionRate = kpiData.offertesGestuurd > 0
    ? ((kpiData.offerteGetekend / kpiData.offertesGestuurd * 100) || 0).toFixed(2)
    : '0.00';

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Quote Metrics</h2>
        <div className="flex gap-4 text-sm text-gray-500">
          <span>Open rate: {openRate}%</span>
          <span>Conversion: {conversionRate}%</span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Offertes gestuurd"
          value={kpiData.offertesGestuurd || 0}
          trend={kpiData.offertesGestuurdTrend || 0}
          icon="📧"
          isMockData={kpiData.isMockData?.offertesGestuurd}
        />
        <KPICard
          title="Offerte geopend"
          value={kpiData.offerteGeopend || 0}
          trend={kpiData.offerteGeopendTrend || 0}
          icon="👀"
          subtitle={`${openRate}% open rate`}
          isMockData={kpiData.isMockData?.offerteGeopend}
        />
        <KPICard
          title="Offerte getekend"
          value={kpiData.offerteGetekend || 0}
          trend={kpiData.offerteGetekendTrend || 0}
          icon="✍️"
          subtitle={`${conversionRate}% conversion`}
          isMockData={kpiData.isMockData?.offerteGetekend}
        />
        <KPICard
          title="AOV (ex BTW)"
          value={`€${(kpiData.aovExBtw || 0).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          trend={kpiData.aovTrend || 0}
          icon="💰"
          valueSize="text-2xl"
          isMockData={kpiData.isMockData?.aovExBtw}
        />
      </div>
    </div>
  );
};

export default QuoteMetricsSection;