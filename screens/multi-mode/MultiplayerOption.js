// screens/MultiplayerMode.js
import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Alert } from 'react-native';
import theme from "../../config/theme";
import { collaborative_userProgress } from '../../services/firebase';
import { useDocumentData } from 'react-firebase-hooks/firestore';
import { useAuth } from '../../components/AuthProvider';
import useDeviceUUID from '../../components/useDeviceUUID';

const MultiplayerMode = ({ navigation }) => {
  const {user, setting} = useAuth();
  const device_uuid = useDeviceUUID();
  const progressDocRef = collaborative_userProgress.doc(user?.user_id ? `${user?.user_id}` : device_uuid);//SEMENTARA DIAKTIFKAN UNTUK PENGUJIAN KOLABORATIF
  const [progress, loadinProgress] = useDocumentData(progressDocRef, {
    idField: "id",
  });
  // const handleMenuPress = (menuType) => {
  //   Alert.alert(`You selected the ${menuType} menu!`);
  //   // You can navigate to another screen based on the menu type if needed
  //   // For example: navigation.navigate('CollaborativeScreen');
  // };
 // console.log(progress?.progress?.quiz_11643?.done);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mode Permainan</Text>
      <TouchableOpacity //button mode kolaboratif
        style={styles.menuButton}
        onPress={() => {navigation.navigate('Mode Kolaboratif')}}
      >
        <Text style={styles.menuText}>KOLABORATIF</Text>
      </TouchableOpacity>
     
      <TouchableOpacity //button mode kompetitif
        style={styles.menuButton} 
        onPress={() => navigation.navigate('Mode Kompetitif')} 
      >
        <Text style={styles.menuText}>KOMPETITIF</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    marginBottom: 20,
    fontWeight : '500'
  },
  menuButton: {
    backgroundColor: theme.colors.primary,
    padding: 15,
    borderRadius: 5,
    width: '80%',
    alignItems: 'center',
    marginVertical: 10,
  },
  menuText: {
    color: '#ffffff',
    fontSize: 18,
  },
});

export default MultiplayerMode;