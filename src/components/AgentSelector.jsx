import { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  selectSelectedAgentPids, 
  selectAvailableAgents,
  selectAgentsLoading,
  setSelectedAgentPids,
  setAvailableAgents,
  setAgentsLoading,
  setAgentLoadError
} from '../store/slices/filtersSlice';
import { fetchAgentMappings } from '../services/kpiService';

const AgentSelector = () => {
  const dispatch = useDispatch();
  const selectedAgentPids = useSelector(selectSelectedAgentPids);
  const availableAgents = useSelector(selectAvailableAgents);
  const isLoading = useSelector(selectAgentsLoading);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Fetch agents on component mount
  useEffect(() => {
    const loadAgents = async () => {
      dispatch(setAgentsLoading(true));
      try {
        const { agents } = await fetchAgentMappings();
        dispatch(setAvailableAgents(agents));
      } catch (error) {
        console.error('Failed to load agents:', error);
        dispatch(setAgentLoadError(error.message));
      } finally {
        dispatch(setAgentsLoading(false));
      }
    };
    
    if (availableAgents.length === 0) {
      loadAgents();
    }
  }, [dispatch, availableAgents.length]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAgentToggle = (agentPid) => {
    console.log('Agent toggle clicked:', agentPid);
    
    // If "All Agents" is currently selected, clicking an individual agent
    // should deselect "All" and select only that agent
    if (isAllSelected) {
      dispatch(setSelectedAgentPids([agentPid]));
      return;
    }
    
    const currentSelection = [...selectedAgentPids];
    const index = currentSelection.indexOf(agentPid);
    
    if (index > -1) {
      // If deselecting and this was the last agent, go back to "All Agents"
      if (currentSelection.length === 1) {
        dispatch(setSelectedAgentPids([])); // Empty array = All Agents
      } else {
        currentSelection.splice(index, 1);
        dispatch(setSelectedAgentPids(currentSelection));
      }
    } else {
      currentSelection.push(agentPid);
      dispatch(setSelectedAgentPids(currentSelection));
    }
  };

  const handleSelectAll = () => {
    console.log('Select all clicked');
    dispatch(setSelectedAgentPids([]));
  };

  const isAllSelected = selectedAgentPids.length === 0;
  
  const getButtonText = () => {
    if (isLoading) return 'Loading agents...';
    if (isAllSelected) return 'All Agents';
    if (selectedAgentPids.length === 1) {
      const agent = availableAgents.find(a => a.pid === selectedAgentPids[0]);
      return agent ? `${agent.name} (${agent.pid})` : 'Unknown Agent';
    }
    return `${selectedAgentPids.length} Agents Selected`;
  };

  return (
    <div className="relative inline-block text-left z-50" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center justify-between w-64 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        disabled={isLoading}
      >
        <span className="flex items-center">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          {getButtonText()}
        </span>
        <svg className="w-5 h-5 ml-2 -mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && !isLoading && (
        <div className="absolute left-0 z-50 w-full mt-2 origin-top-left bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5">
          <div className="py-1 max-h-96 overflow-y-auto">
            {/* All Agents option */}
            <div 
              onClick={() => {
                if (isAllSelected) {
                  // If all agents is selected, clicking it does nothing
                  return;
                } else {
                  // If not all agents, clicking selects all
                  handleSelectAll();
                }
              }}
              className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={isAllSelected}
                readOnly
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 pointer-events-none"
              />
              <span className="ml-3 font-medium">All Agents</span>
            </div>
            
            <div className="border-t border-gray-200"></div>
            
            {/* Individual agents */}
            {availableAgents.map((agent) => (
              <div
                key={agent.pid}
                onClick={() => handleAgentToggle(agent.pid)}
                className="flex items-center justify-between px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer"
              >
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedAgentPids.includes(agent.pid)}
                    readOnly
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 pointer-events-none"
                  />
                  <span className={`ml-3 ${isAllSelected ? 'text-gray-400' : ''}`}>
                    {agent.name} ({agent.pid})
                  </span>
                </div>
                <span className={`text-xs ${isAllSelected ? 'text-gray-400' : 'text-gray-500'}`}>
                  {agent.callCount} calls
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentSelector;