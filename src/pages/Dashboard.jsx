import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchKPIData, selectLoading, selectError, selectLastUpdated } from '../store/slices/dashboardSlice';
import { 
  selectDateRange, 
  selectRefreshInterval, 
  selectSelectedAgentPids, 
  selectResultCodeFilter,
  selectSelectedSuppliers,
  selectAvailableSuppliers,
  setAvailableSuppliers,
  setSuppliersLoading
} from '../store/slices/filtersSlice';
import DateTimeRangeSelector from '../components/DateTimeRangeSelector';
import AgentSelector from '../components/AgentSelector';
import SupplierSelector from '../components/SupplierSelector';
import LeadFunnelSection from '../components/dashboard/LeadFunnelSection';
import ResultCodeSection from '../components/dashboard/ResultCodeSection';
import QuoteMetricsSection from '../components/dashboard/QuoteMetricsSection';
import FinancialMetricsSection from '../components/dashboard/FinancialMetricsSection';
import OperationsSection from '../components/dashboard/OperationsSection';
import TrendChart from '../components/TrendChart';
import { selectKPIData } from '../store/slices/dashboardSlice';

export default function Dashboard() {
  const dispatch = useDispatch();
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  const dateRange = useSelector(selectDateRange);
  const selectedAgentPids = useSelector(selectSelectedAgentPids);
  const selectedSuppliers = useSelector(selectSelectedSuppliers);
  const availableSuppliers = useSelector(selectAvailableSuppliers);
  const resultCodeFilter = useSelector(selectResultCodeFilter);
  const refreshInterval = useSelector(selectRefreshInterval);
  const lastUpdated = useSelector(selectLastUpdated);
  const kpiData = useSelector(selectKPIData);

  // Fetch suppliers on mount
  useEffect(() => {
    const fetchSuppliers = async () => {
      dispatch(setSuppliersLoading(true));
      try {
        const { fetchSuppliers } = await import('../services/kpiService');
        const suppliers = await fetchSuppliers();
        dispatch(setAvailableSuppliers(suppliers));
      } catch (error) {
        console.error('Error fetching suppliers:', error);
      } finally {
        dispatch(setSuppliersLoading(false));
      }
    };
    
    if (availableSuppliers.length === 0) {
      fetchSuppliers();
    }
  }, [dispatch, availableSuppliers.length]);

  // Initial data fetch
  useEffect(() => {
    dispatch(fetchKPIData({ dateRange, selectedAgentPids, resultCodeFilter, selectedSuppliers }));
  }, [dispatch, dateRange, selectedAgentPids, resultCodeFilter, selectedSuppliers]);

  // Auto-refresh
  useEffect(() => {
    const interval = setInterval(() => {
      dispatch(fetchKPIData({ dateRange, selectedAgentPids, resultCodeFilter, selectedSuppliers }));
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [dispatch, dateRange, selectedAgentPids, resultCodeFilter, selectedSuppliers, refreshInterval]);

  if (loading && !kpiData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading dashboard</h3>
          <p className="text-gray-600">{error}</p>
          <button
            onClick={() => dispatch(fetchKPIData({ dateRange, selectedAgentPids, resultCodeFilter, selectedSuppliers }))}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const formatLastUpdated = () => {
    if (!lastUpdated) return '';
    const date = new Date(lastUpdated);
    return date.toLocaleString('nl-NL');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4 py-4">
            <div className="flex flex-col lg:flex-row lg:items-start gap-4">
              <div className="flex gap-2">
                <SupplierSelector />
                <AgentSelector />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">KPI Dashboard</h1>
                <p className="text-sm text-gray-500">
                  Real-time business metrics
                  {lastUpdated && (
                    <span className="ml-2">• Last updated: {formatLastUpdated()}</span>
                  )}
                </p>
              </div>
            </div>
            <div className="pb-6 lg:pb-0">
              <DateTimeRangeSelector />
            </div>
          </div>
        </div>
      </div>

      {/* Loading overlay for refresh */}
      {loading && kpiData && (
        <div className="fixed top-0 left-0 right-0 bg-blue-500 text-white text-center py-1 text-sm z-40">
          Refreshing data...
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Sections */}
        <LeadFunnelSection />
        <ResultCodeSection />
        <QuoteMetricsSection />
        <FinancialMetricsSection />
        <OperationsSection />

        {/* Trend Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          <TrendChart 
            title="Lead Conversion Trend" 
            data={kpiData?.leadTrendData || []}
            lines={['leads', 'calls', 'quotes', 'signed']}
          />
          <TrendChart 
            title="Revenue & Margin Trend" 
            data={kpiData?.revenueTrendData || []}
            lines={['revenue', 'profit']}
            format="currency"
          />
        </div>
      </div>
    </div>
  );
}