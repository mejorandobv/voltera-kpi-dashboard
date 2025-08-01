import { createSlice } from '@reduxjs/toolkit';

// Get last 7 days as default date range
const getDefaultDateRange = () => {
  const now = new Date();
  // End date: today at 23:59:59
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  // Start date: 7 days ago at 00:00:00
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
  return {
    start: start.toISOString(),
    end: end.toISOString()
  };
};

const initialState = {
  dateRange: getDefaultDateRange(),
  selectedMetrics: [],
  refreshInterval: 30000, // 30 seconds
  agents: {
    selectedAgentPids: [], // Empty array means all agents
    availableAgents: [], // List of {pid, name, callCount}
    isLoadingAgents: false,
    agentLoadError: null,
  },
  resultCodeFilter: 'all', // 'all' or 'opgenomen'
  suppliers: {
    selectedSuppliers: [], // Empty array means all suppliers
    availableSuppliers: [], // List of {supplier_id, name, leadCount}
    isLoadingSuppliers: false,
    supplierLoadError: null,
    lastFetched: null,
  },
};

const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setDateRange: (state, action) => {
      state.dateRange = action.payload;
    },
    setSelectedMetrics: (state, action) => {
      state.selectedMetrics = action.payload;
    },
    setRefreshInterval: (state, action) => {
      state.refreshInterval = action.payload;
    },
    setSelectedAgentPids: (state, action) => {
      state.agents.selectedAgentPids = action.payload;
    },
    setAvailableAgents: (state, action) => {
      state.agents.availableAgents = action.payload;
    },
    setAgentsLoading: (state, action) => {
      state.agents.isLoadingAgents = action.payload;
    },
    setAgentLoadError: (state, action) => {
      state.agents.agentLoadError = action.payload;
    },
    setResultCodeFilter: (state, action) => {
      state.resultCodeFilter = action.payload;
    },
    setSelectedSuppliers: (state, action) => {
      state.suppliers.selectedSuppliers = action.payload;
    },
    setAvailableSuppliers: (state, action) => {
      state.suppliers.availableSuppliers = action.payload;
      state.suppliers.lastFetched = Date.now();
    },
    setSuppliersLoading: (state, action) => {
      state.suppliers.isLoadingSuppliers = action.payload;
    },
    setSupplierLoadError: (state, action) => {
      state.suppliers.supplierLoadError = action.payload;
    },
  },
});

export const { 
  setDateRange, 
  setSelectedMetrics, 
  setRefreshInterval,
  setSelectedAgentPids,
  setAvailableAgents,
  setAgentsLoading,
  setAgentLoadError,
  setResultCodeFilter,
  setSelectedSuppliers,
  setAvailableSuppliers,
  setSuppliersLoading,
  setSupplierLoadError
} = filtersSlice.actions;

export const selectDateRange = (state) => state.filters.dateRange;
export const selectSelectedMetrics = (state) => state.filters.selectedMetrics;
export const selectRefreshInterval = (state) => state.filters.refreshInterval;
export const selectSelectedAgentPids = (state) => state.filters.agents.selectedAgentPids;
export const selectAvailableAgents = (state) => state.filters.agents.availableAgents;
export const selectAgentsLoading = (state) => state.filters.agents.isLoadingAgents;
export const selectAgentLoadError = (state) => state.filters.agents.agentLoadError;
export const selectResultCodeFilter = (state) => state.filters.resultCodeFilter;
export const selectSelectedSuppliers = (state) => state.filters.suppliers.selectedSuppliers;
export const selectAvailableSuppliers = (state) => state.filters.suppliers.availableSuppliers;
export const selectSuppliersLoading = (state) => state.filters.suppliers.isLoadingSuppliers;
export const selectSupplierLoadError = (state) => state.filters.suppliers.supplierLoadError;

export default filtersSlice.reducer;