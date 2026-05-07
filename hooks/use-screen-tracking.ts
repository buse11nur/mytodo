import { trackScreenView } from '@/utils/analytics';
import { useEffect } from 'react';

export const useScreenTracking = (screenName: string) => {
  useEffect(() => {
    trackScreenView(screenName);
  }, [screenName]);
};
