import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import dashboardReducer from './slices/dashboardSlice';
import filtersReducer from './slices/filtersSlice';

// Persist config for filters only (we don't want to persist dashboard data)
const filtersPersistConfig = {
  key: 'filters',
  storage,
  whitelist: ['dateRange', 'agents'] // Only persist these fields
};

const persistedFiltersReducer = persistReducer(filtersPersistConfig, filtersReducer);

export const store = configureStore({
  reducer: {
    dashboard: dashboardReducer,
    filters: persistedFiltersReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }),
});

export const persistor = persistStore(store);