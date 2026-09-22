/* eslint-disable max-len */
import { useEffect } from 'react';
import { Alert } from 'react-native';
import * as Updates from 'expo-updates';

export default function useUpdateAlert() {
    const { isUpdateAvailable } = Updates.useUpdates();
    useEffect(() => {
        if (isUpdateAvailable) {
            Alert.alert(
                'Update Available!',
                'Do you want to reload the app?',
                [
                    { text: 'No', style: 'cancel', onPress: () => { } },
                    {
                        text: 'Yes',
                        // If the user confirmed, then we dispatch the action we blocked earlier
                        // This will continue the action that had triggered the removal of the screen
                        onPress: () => {
                            Updates.reloadAsync();
                        },
                    },
                ],
            );
        }
    }, [
        isUpdateAvailable,
    ]);

    return null;
}