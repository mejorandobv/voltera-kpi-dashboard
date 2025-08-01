import { useSelector, useDispatch } from 'react-redux';
import { selectKPIData } from '../../store/slices/dashboardSlice';
import { selectResultCodeFilter, setResultCodeFilter } from '../../store/slices/filtersSlice';
import ResultCodePieChart from '../ResultCodePieChart';
import { getResultCodeInfo } from '../../config/resultCodeMappings';

const ResultCodeSection = () => {
  const dispatch = useDispatch();
  const kpiData = useSelector(selectKPIData);
  const resultCodeFilter = useSelector(selectResultCodeFilter);
  
  const handleFilterChange = (filter) => {
    dispatch(setResultCodeFilter(filter));
  };
  
  if (!kpiData || !kpiData.resultCodeData || kpiData.resultCodeData.length === 0) {
    return (
      <div className="mb-8 bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Resultaatcode Verdeling</h2>
        <p className="text-gray-500 text-center py-8">
          Geen gespreksdata beschikbaar voor de geselecteerde periode
        </p>
      </div>
    );
  }

  const { resultCodeData, totalCallsInPeriod, totalCallsInDistribution } = kpiData;

  return (
    <div className="mb-8 bg-white rounded-lg shadow p-6">
      <div className="mb-4">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Resultaatcode Verdeling</h2>
            <p className="text-sm text-gray-500">
              {resultCodeFilter === 'opgenomen' 
                ? 'Overzicht van alleen opgenomen gesprekken'
                : 'Overzicht van alle gespreksresultaten in de geselecteerde periode'}
            </p>
          </div>
          
          {/* Filter Radio Buttons */}
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="radio" 
                name="resultCodeFilter" 
                value="all" 
                checked={resultCodeFilter === 'all'}
                onChange={() => handleFilterChange('all')}
                className="text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Alle Resultaatcodes</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="radio" 
                name="resultCodeFilter" 
                value="opgenomen" 
                checked={resultCodeFilter === 'opgenomen'}
                onChange={() => handleFilterChange('opgenomen')}
                className="text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Alleen Opgenomen</span>
            </label>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <div className="flex items-center justify-center">
          <ResultCodePieChart 
            data={resultCodeData} 
            totalCalls={totalCallsInDistribution || totalCallsInPeriod}
          />
        </div>
        
        {/* Legend with details */}
        <div className="flex flex-col justify-center">
          <div className="space-y-3">
            {resultCodeData.map((item) => {
              const codeInfo = getResultCodeInfo(item.code);
              return (
                <div key={item.code} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div 
                      className="w-4 h-4 rounded mr-3 flex-shrink-0"
                      style={{ backgroundColor: codeInfo.color }}
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {codeInfo.name}
                      </p>
                      <p className="text-xs text-gray-500">Code {item.code}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      {item.count}
                    </p>
                    <p className="text-xs text-gray-500">{item.percentage}%</p>
                  </div>
                </div>
              );
            })}
          </div>
          
          {/* Summary stats */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">
                {resultCodeFilter === 'opgenomen' 
                  ? 'Totaal aantal opgenomen belletjes:' 
                  : 'Totaal aantal uitbel pogingen:'}
              </span>
              <span className="font-semibold text-gray-900">
                {totalCallsInDistribution || totalCallsInPeriod}
              </span>
            </div>
            <div className="flex justify-between text-sm mt-2">
              <span className="text-gray-500">Unieke resultaatcodes:</span>
              <span className="font-semibold text-gray-900">{resultCodeData.length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultCodeSection;