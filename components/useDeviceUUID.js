import { useEffect, useState } from 'react'
import * as SecureStore from 'expo-secure-store';
import { v4 as uuidv4 } from 'uuid';
import { useAuth } from './AuthProvider';

export default function useDeviceUUID() {
    const { user } = useAuth();
    const [device_uuid, setDeviceUUID] = useState(`${user?.user_id}`);
    useEffect(() => {
        if (!user?.user_id) {
            async function checkDeviceUUID() {
                let deviceUUID = await SecureStore.getItemAsync("device_uuid");
                if (!deviceUUID) {
                    deviceUUID = uuidv4();

                    await SecureStore.setItemAsync("device_uuid", deviceUUID);

                }
                setDeviceUUID(deviceUUID)
            }
            checkDeviceUUID()
        }
    }, [user?.user_id])

    return device_uuid;
}