import React, { useState,useEffect } from 'react';
import { View, StyleSheet, Alert, FlatList } from 'react-native';
import { Text, Button, RadioButton, HelperText } from 'react-native-paper';
import { useCollectionData, useDocumentData,} from "react-firebase-hooks/firestore";
import { FieldValue, collabCollection, collaborative_userProgress } from "../../services/firebase"; // Import Firestore instance
import theme from '../../config/theme';
import { useAuth } from "../../components/AuthProvider";

export default function PeerFeedback({ participants, eventDocRef, playerName, device_uuid}) {
  const [feedback, setFeedback] = useState({});
  const [currentStep, setCurrentStep] = useState(1); // Mengontrol tampilan (1 = Individual Peer, 2 = Peer Feedback Tim)
  const [teamFeedback, setTeamFeedback] = useState({}); // Menyimpan feedback tim
  const participantColRef = eventDocRef.collection("participants");
  const [isButtonPressed, setIsButtonPressed] = useState(false);
  const [firstButtonPressed, setFirstButtonPressed] = useState(false);
  const { user, setting } = useAuth();
  const progressDocRef = collaborative_userProgress.doc(
    user?.user_id ? `${user.user_id}` : device_uuid
  );

  const collaborative_done = {
    done: true,
    try: 1,
  };
  
  //console.log("participan", Array.isArray(participants));
  //console.log("isi", participants);

  const questions = [
    { id: 1, text: "Rekan tim saya mengikuti sesi dengan baik?" },
    { id: 2, text: "Rekan tim saya berkontribusi dalam diskusi?" },
    { id: 3, text: "Rekan tim saya tanggap dalam sesi diskusi?" },
    { id: 4, text: "Rekan tim saya mengerjakan kuis dengan baik?" },
    { id: 5, text: "Rekan tim saya bekerjasama dengan baik?" },
  ];  

  let filterParticipants={};
  {Array.isArray(participants) ? filterParticipants = participants.filter(item => item.id!=device_uuid): filterParticipants[participants={}]};

  const handleFeedbackChange = (memberId, value) => {
    setFeedback((prev) => ({
      ...prev,
      [memberId]: value,
    }));
  };

  const handleTeamFeedbackAnswer = (questionId, score) => {
    setTeamFeedback({ ...teamFeedback, [questionId]: score });
  };

  const nextPage = () =>{
    const allIndividualFeedbackGiven = filterParticipants.every(
      (filterParticipants) => feedback[filterParticipants?.id] !== undefined
    );

    if(!allIndividualFeedbackGiven){
      Alert.alert("Penting", "Harap beri penilaian untuk semua teman.")
      return;
    }
    setCurrentStep(2);
  }

  const aloneSubmit = async () => {
    await participantColRef.doc(device_uuid).set({
      peer_submitted: true,
    },{merge:true});

    await eventDocRef.set({
      peer_submitted: FieldValue.increment(1),
    },{
      merge:true
    });
    setIsButtonPressed(true);
  }
  // Submit feedback to Firestore
  const submitFeedback = async () => {
    const allPeerQuestionAnswered = questions.every(
      (questions) => teamFeedback[questions?.id] !== undefined
    );

    if(!allPeerQuestionAnswered){
      Alert.alert("Penting", "Harap beri penilaian untuk setiap parameter.")
      return;
    }

    const teamPeerParams = questions.map(question => ({
      question: question.text, // hanya menampilkan 'text' dari question
      value: teamFeedback[question.id], // tambahkan nilai feedback
    }));

    await participantColRef.doc(device_uuid).set({
      peer_submitted: true,
      teamPeerParams,
    },{merge:true});
    
    try{
      for (let member of filterParticipants) {
        const feedbackValue = feedback[member.id];
        if (feedbackValue) {
          await  participantColRef.doc(member.id).set({
            feedback_poin: FieldValue.increment(feedbackValue),
          },
          {
            merge:true
          });
        }
      };

      const teamFeedbackValue = Object.values(teamFeedback).reduce((sum, value) => sum + value, 0);
      await eventDocRef.set({
        peer_submitted: FieldValue.increment(1),
        team_peerPoin:FieldValue.increment(teamFeedbackValue)
      },{
        merge:true
      });

      await progressDocRef.set({
        progress:{
          collaborative_done
        }
      },{merge:true})
      setIsButtonPressed(true);
    } catch (error) {
      Alert.alert('Error', `Failed to submit feedback: ${error.message}`);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header,{backgroundColor: theme.colors.primary}]}>
        <Text style={{paddingTop: 10, textAlign:'center', fontWeight:'bold', fontSize:16 ,color:theme.colors.white}}>
          PENILAIAN AKTIVITAS TIM
        </Text>
        <Text style={{marginBottom:10, textAlign:'center', color:theme.colors.white}}>
          evaluasi tingkat kontribusi rekan tim selama sesi kolaboratif.
        </Text>
      </View>

      {Array.isArray(filterParticipants) && filterParticipants.length > 0 ? <View style={{flexDirection:'row', alignSelf:'center'}}>
        <HelperText style={{alignSelf:'center', fontStyle:'italic',paddingTop:10}}>
            1:sangat kurang
          </HelperText>
          <HelperText style={{alignSelf:'center', fontStyle:'italic',paddingTop:10}}>
            2:kurang
          </HelperText>
          <HelperText style={{alignSelf:'center', fontStyle:'italic',paddingTop:10}}>
            3:cukup
          </HelperText>
          <HelperText style={{alignSelf:'center', fontStyle:'italic',paddingTop:10}}>
            4:baik
          </HelperText>
          <HelperText style={{alignSelf:'center', fontStyle:'italic',paddingTop:10}}>
            5:sangat baik
          </HelperText>
      </View>
      : 
      <View>
        <Text style={{ textAlign: 'center', paddingTop : 10}}> Tidak ada teman satu tim yang memerlukan penilaian. </Text>
        <HelperText style={{ textAlign: 'center'}}> Silakan melanjutkan dengan menekan 'Selesai'. </HelperText>
      </View>
      }

      {currentStep=== 1 ? (
      <>  
        <FlatList
          data={filterParticipants}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.feedbackItem}>
              <Text style={styles.memberName}>{item.name}</Text>
              <RadioButton.Group
                onValueChange={(value) => handleFeedbackChange(item.id, value)}
                value={feedback[item.id] || ''}
              >
                <View style={styles.radioGroup}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <RadioButton.Item
                      key={value}
                      label={value.toString()}
                      value={value}
                      style={styles.radioItem}
                    />
                  ))}
                </View>
              </RadioButton.Group>
            </View>
          )}
        />
        
        {Array.isArray(filterParticipants) && filterParticipants.length > 0 ? (
        <Button
          mode="contained"
          onPress={nextPage}
          style={styles.submitButton}
        >
          Selanjutnya
        </Button>
        ):(
          <Button
          mode="contained"
          onPress={aloneSubmit}
          style={styles.submitButton}
        >
          Selesai
        </Button>
        )
        }
      </>
      ):(
      <>
        <FlatList
          data={questions}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.feedbackItem}>
              <Text style={styles.questionText}>{item.text}</Text>
              <RadioButton.Group
                onValueChange={(score) => handleTeamFeedbackAnswer(item.id, score)}
                value={teamFeedback[item.id] || ''}
              >
                <View style={styles.radioGroup}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <RadioButton.Item
                      key={value}
                      label={value.toString()}
                      value={value}
                      style={styles.radioItem}
                    />
                  ))}
                </View>
              </RadioButton.Group>
            </View>
          )}
        />
        
        <Button
          mode="contained"
          onPress={submitFeedback}
          style={styles.submitButton}
        >
          Submit Penilaian
        </Button>
      </>
      )}

      {/* {Array.isArray(filterParticipants) && filterParticipants.length > 0 && !isButtonPressed && !firstButtonPressed ? 
        <Button
          mode="contained"
          onPress={submitFeedback}
          style={styles.submitButton}
        >
          Submit Penilaian Individu
        </Button>
        :
        <Button
          mode="contained"
          onPress={submitFeedback}
          style={styles.submitButton}
        >
          Selesai
        </Button>
      } */}
    
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    //padding: 16,
    backgroundColor: '#f9f9f9',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    //marginBottom: 16,
  },
  feedbackItem: {
    marginBottom: 15,
    marginHorizontal:10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor:theme.colors.accent
  },
  memberName: {
    fontSize: 16,
    fontWeight: 'bold',
    paddingHorizontal:10,
    paddingTop:5,
  },
  questionText: {
    fontSize: 16,
    paddingHorizontal:10,
    paddingTop:5,
  },
  radioGroup: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  radioItem: {
    marginHorizontal: 8,
  },
  submitButton: {
    marginTop: 16,
    padding:10,
    margin:10,
  },
  header: {
    paddingVertical:15,
    paddingHorizontal:10,
  },
});
