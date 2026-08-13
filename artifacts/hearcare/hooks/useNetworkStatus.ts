import { useEffect, useRef, useState } from 'react';
import * as Network from 'expo-network';

/** Returns whether the device has internet connectivity. Polls every 5 s. */
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    const check = async () => {
      try {
        const state = await Network.getNetworkStateAsync();
        // isInternetReachable can be null when undetermined — treat null as online
        const online =
          state.isConnected === true && state.isInternetReachable !== false;
        if (mounted.current) setIsOnline(online);
      } catch {
        // Can't determine — assume online so we don't block the user
      }
    };

    check();
    const interval = setInterval(check, 5000);

    return () => {
      mounted.current = false;
      clearInterval(interval);
    };
  }, []);

  return { isOnline };
}
