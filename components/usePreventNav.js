import { useNavigation } from '@react-navigation/native';
import { useEffect } from 'react';
import { Alert } from 'react-native';

export default function usePreventNav({
    title = 'Anda yakin akan keluar?',
    message = 'Anda akan kehilangan informasi yang dibuat pada sesi ini!',
    yesLabel = 'Keluar',
    noLabel = 'Tidak',
    hasUnsavedChanges = false
}) {

    const navigation = useNavigation();
    useEffect(() => {
        const beforeRemove = (e) => {
            // lakukan pengecekan
            if (!hasUnsavedChanges) {
                // If we don't have unsaved changes, then we don't need to do anything
                return;
            }

            e.preventDefault();

            Alert.alert(
                title,
                message
                ,
                [
                    { text: noLabel, style: 'cancel', onPress: () => { } },
                    {
                        text: yesLabel,
                        style: 'destructive',
                        // If the user confirmed, then we dispatch the action we blocked earlier
                        // This will continue the action that had triggered the removal of the screen
                        onPress: () => {

                            return navigation.dispatch(e.data.action)
                        },
                    },
                ]
            );
        }
        navigation.addListener("beforeRemove", beforeRemove)

        return () => {
            navigation.removeListener("beforeRemove", beforeRemove)
        }
    }, [navigation, title, message, hasUnsavedChanges])

    return null
}