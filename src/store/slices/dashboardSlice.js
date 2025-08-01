import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fetchKPIMetrics } from '../../services/kpiService';

export const fetchKPIData = createAsyncThunk(
  'dashboard/fetchKPIData',
  async ({ dateRange, selectedAgentPids, resultCodeFilter, selectedSuppliers }) => {
    console.log('[TRACE Redux 1] Calling fetchKPIMetrics with:', { dateRange, selectedAgentPids, resultCodeFilter, selectedSuppliers });
    const data = await fetchKPIMetrics(dateRange, selectedAgentPids, resultCodeFilter, selectedSuppliers);
    console.log('[TRACE Redux 2] Received data from fetchKPIMetrics:', {
      uitgebeldeLeads: data?.uitgebeldeLeads,
      hasData: !!data
    });
    return data;
  }
);

const initialState = {
  kpiData: null,
  loading: false,
  error: null,
  lastUpdated: null,
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchKPIData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchKPIData.fulfilled, (state, action) => {
        state.loading = false;
        state.kpiData = action.payload;
        state.lastUpdated = new Date().toISOString();
        console.log('[TRACE Redux 3] Stored in Redux state:', {
          uitgebeldeLeads: action.payload?.uitgebeldeLeads,
          stateHasData: !!state.kpiData
        });
      })
      .addCase(fetchKPIData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});

export const { clearError } = dashboardSlice.actions;

export const selectKPIData = (state) => state.dashboard.kpiData;
export const selectLoading = (state) => state.dashboard.loading;
export const selectError = (state) => state.dashboard.error;
export const selectLastUpdated = (state) => state.dashboard.lastUpdated;

export default dashboardSlice.reducer;