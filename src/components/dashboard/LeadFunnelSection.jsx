import { useSelector } from 'react-redux';
import { selectKPIData } from '../../store/slices/dashboardSlice';
import KPICard from '../KPICard';
import FunnelChart from '../FunnelChart';
import { formatTimeToContact } from '../../utils/timeFormatters';

const LeadFunnelSection = () => {
  const kpiData = useSelector(selectKPIData);
  
  console.log('[TRACE Component] LeadFunnelSection received kpiData:', {
    uitgebeldeLeads: kpiData?.uitgebeldeLeads,
    binnenGekomenLeads: kpiData?.binnenGekomenLeads,
    hasData: !!kpiData
  });

  if (!kpiData) return null;

  const leadFunnelData = [
    { 
      name: 'Uitgebeld', 
      value: kpiData.uitgebeldeLeads || 0, 
      percentage: 100 
    },
    { 
      name: 'Opgenomen belletjes', 
      value: kpiData.opgenomenLeads || 0, 
      percentage: kpiData.uitgebeldeLeads > 0 
        ? Math.round(kpiData.opgenomenLeads / kpiData.uitgebeldeLeads * 100) 
        : 0 
    },
    { 
      name: 'Gesproken', 
      value: kpiData.gesprokenLeads || 0, 
      percentage: kpiData.opgenomenLeads > 0 
        ? Math.round(kpiData.gesprokenLeads / kpiData.opgenomenLeads * 100) 
        : 0 
    },
  ];

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Lead Funnel</h2>
      </div>
      
      {/* Unique KPIs Row */}
      <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="text-sm font-medium text-blue-900 mb-3">Unieke Leads</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <KPICard
            title="Unieke Binnengekomen Leads"
            value={kpiData.uniekeBinnenGekomenLeads || 0}
            icon="📥"
            isMockData={kpiData.isMockData?.uniekeBinnenGekomenLeads}
            className="!bg-blue-50 !border-blue-300"
          />
          <KPICard
            title="Unieke Niet Gebelde Leads"
            value={kpiData.uniekeNietGebeldeLeads || 0}
            icon="⏳"
            isMockData={kpiData.isMockData?.uniekeNietGebeldeLeads}
            className="!bg-orange-50 !border-orange-300"
          />
          <KPICard
            title="Unieke Uitgebelde Leads"
            value={kpiData.uniekeUitgebeldeLeads || 0}
            icon="📞"
            isMockData={kpiData.isMockData?.uniekeUitgebeldeLeads}
            className="!bg-blue-50 !border-blue-300"
          />
          <KPICard
            title="Unieke Opgenomen Belletjes"
            value={kpiData.uniekeOpgenomenBelletjes || 0}
            trend={kpiData.uniekeOpgenomenLeadsPercentage}
            icon="✅"
            isMockData={kpiData.isMockData?.uniekeOpgenomenBelletjes}
            showAsPercentage={true}
            className="!bg-blue-50 !border-blue-300"
          />
          <KPICard
            title="Unieke Gesproken Leads"
            value={kpiData.uniekeGesprokenLeads || 0}
            trend={kpiData.uniekeGesprokenLeadsPercentage}
            icon="💬"
            isMockData={kpiData.isMockData?.uniekeGesprokenLeads}
            showAsPercentage={true}
            className="!bg-blue-50 !border-blue-300"
          />
          <KPICard
            title="Unieke Geplande Calls"
            value={kpiData.uniekeGeplandeCallbacks || 0}
            icon="📅"
            isMockData={kpiData.isMockData?.uniekeGeplandeCallbacks}
            className="!bg-blue-50 !border-blue-300"
          />
        </div>
      </div>
      
      {/* Total KPIs Row */}
      <h3 className="text-sm font-medium text-gray-700 mb-3">Totale Aantallen</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <KPICard
          title="Binnengekomen leads"
          value={kpiData.binnenGekomenLeads || 0}
          trend={kpiData.binnenGekomenTrend || 0}
          icon="📥"
          isMockData={kpiData.isMockData?.binnenGekomenLeads}
        />
        <KPICard
          title="Niet Gebelde leads"
          value={kpiData.nietGebeldeLeadsCount || 0}
          icon="⏳"
          isMockData={kpiData.isMockData?.nietGebeldeLeadsCount}
          className="bg-orange-50 border-orange-200"
        />
        <KPICard
          title="Uitgebelde leads"
          value={(() => {
            const value = kpiData.uitgebeldeLeads || 0;
            console.log('[TRACE Component] Passing to KPICard:', { uitgebeldeLeads: value });
            return value;
          })()}
          trend={kpiData.uitgebeldeTrend || 0}
          icon="📞"
          isMockData={kpiData.isMockData?.uitgebeldeLeads}
        />
        <KPICard
          title="Opgenomen belletjes"
          value={kpiData.opgenomenLeads || 0}
          trend={kpiData.opgenomenLeadsPercentage}
          icon="✅"
          isMockData={kpiData.isMockData?.opgenomenLeads}
          showAsPercentage={true}
        />
        <KPICard
          title="Gesproken leads"
          value={kpiData.gesprokenLeads || 0}
          trend={kpiData.gesprokenLeadsPercentage}
          icon="💬"
          isMockData={kpiData.isMockData?.gesprokenLeads}
          showAsPercentage={true}
        />
        <KPICard
          title="Geplande Calls - Opvolgdatum"
          value={kpiData.geplandeCallbacks || 0}
          trend={kpiData.geplandeCallbacksTrend || 0}
          icon="📅"
          isMockData={kpiData.isMockData?.geplandeCallbacks}
        />
      </div>
      
      {/* Average Time to First Contact */}
      <div className="mt-4">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="lg:col-start-4 lg:col-span-1">
            <KPICard
              title="Gem. Tijd tot Eerste Contact"
              value={formatTimeToContact(kpiData.avgTimeToFirstContact)}
              icon="⏱️"
              subtitle="Responstijd"
              className="bg-purple-50 border-purple-200"
            />
          </div>
        </div>
      </div>
      
      <FunnelChart data={leadFunnelData} />
    </div>
  );
};

export default LeadFunnelSection;