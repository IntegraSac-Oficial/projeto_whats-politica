import useSWR, { mutate } from 'swr';
import { useMemo } from 'react';

// Project-imports
// import { fetcher } from 'utils/axios';

const initialState = {
  isDashboardDrawerOpened: false
};

const endpoints = {
  key: 'api/menu',
  master: 'master',
  widget: '/widget' // server URL
};

// Disabled widget menu API call - not used in HelpChat
export function useGetMenu() {
  // Return empty/not loading state since we don't use dynamic widget menu
  const memoizedValue = useMemo(
    () => ({
      menu: undefined,
      menuLoading: false,
      menuError: null,
      menuValidating: false,
      menuEmpty: true
    }),
    []
  );

  return memoizedValue;
}

export function useGetMenuMaster() {
  const { data, isLoading } = useSWR(endpoints.key + endpoints.master, () => initialState, {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  const memoizedValue = useMemo(
    () => ({
      menuMaster: data,
      menuMasterLoading: isLoading
    }),
    [data, isLoading]
  );

  return memoizedValue;
}

export function handlerDrawerOpen(isDashboardDrawerOpened) {
  // to update local state based on key

  mutate(
    endpoints.key + endpoints.master,
    (currentMenuMaster) => {
      return { ...currentMenuMaster, isDashboardDrawerOpened };
    },
    false
  );
}
