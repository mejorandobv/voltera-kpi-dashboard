import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../services/api';

export const useApiGet = (key, url, options = {}) => {
  return useQuery({
    queryKey: [key],
    queryFn: () => apiClient.get(url).then(res => res.data),
    ...options,
  });
};

export const useApiPost = (key, url, options = {}) => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data) => apiClient.post(url, data).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [key] });
    },
    ...options,
  });
};

export const useApiPut = (key, url, options = {}) => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data) => apiClient.put(url, data).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [key] });
    },
    ...options,
  });
};

export const useApiDelete = (key, url, options = {}) => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: () => apiClient.delete(url).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [key] });
    },
    ...options,
  });
};