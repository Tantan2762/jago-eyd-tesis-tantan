import { useDimensions } from "@react-native-community/hooks";
import { useDocumentData, useCollectionData } from 'react-firebase-hooks/firestore';
import React, { useRef, useEffect, useState } from "react";
import { View, FlatList, TouchableOpacity, StyleSheet, Dimensions, Modal, TextInput, Alert } from "react-native";
import { Button, Text, HelperText } from "react-native-paper";
import theme from "../../config/theme";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { FieldValue,collabCollection} from "../../services/firebase";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import { widthPercentageToDP as wp } from "react-native-responsive-screen";
import RenderHTML from "react-native-render-html";
import firestore from "@react-native-firebase/firestore";

export default function DiscussionPanel({
  item,
  index,
  event,
  participantDocRef,
  jumlah_soal,
  eventDocRef,
  username,
}) {
  const [selected, setSelected] = useState();
  const {
    window: { width },
  } = useDimensions();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalVisible2, setModalVisible2] = useState(false);
  const [message, setMessage] = useState('');
  const [newpesan, setpesan] = useState([]);
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef(null);

  const messagesColRef = eventDocRef.collection(`history_pesan_${event?.activeQuestionIndex}`);//TAMBAHAN BARU
  const [participantData, error] = useDocumentData(participantDocRef);

 const sessionIndex=event?.activeQuestionIndex;

  useEffect(() => {
    const unsubscribe = messagesColRef
        .orderBy("timestamp","asc")
        .onSnapshot((snapshot) => {
            const updatedMessages = snapshot.docs.map((doc) =>({
                id:doc.id,
                ...doc.data(),
            }));
            setpesan(updatedMessages);
        });

        return() =>unsubscribe();
  }, []);

  useEffect(() => {
    // Scroll ke bawah setiap kali pesan baru ditambahkan
    if (flatListRef.current) {
        flatListRef.current.scrollToEnd({ animated: true });
    }
  }, [newpesan]);     

  const sendMsg = async () => {
    const wordCount = message.trim().split(/\s+/).length;
    let pesan=0;
    let nilai=0;
    if (message.trim()==''){
        return
    }else{
      pesan=1;
    }

    if (wordCount <= 1) {
      nilai=5;
    } else if(wordCount>=2 && wordCount<=3){
      nilai=10;
    }else if (wordCount >3 && wordCount<=6) {
      nilai=20;
    } else {
      nilai=30;
    }
    
    try{
        await messagesColRef.add({
          text: message,
          sender : participantData?.name,
          timestamp : FieldValue.serverTimestamp(),
        });
        setMessage('');
    } catch (error){
        console.error("error sending Messages : ", error);
    }

    await participantDocRef.set(
      {
        sum_pesan:FieldValue.increment(pesan),
        //total_nilai:FieldValue.increment(nilai),
        poin_aktif:FieldValue.increment(nilai),
        session:{
          [sessionIndex]:
            {
              pesan_terkirim:FieldValue.increment(pesan),
              pesan_score:FieldValue.increment(nilai),
          }
        }
      },
      { merge: true }
    );

    await eventDocRef.set(
        {
            poin_aktif: FieldValue.increment(nilai),
            poin_tim : FieldValue.increment(nilai),
            sum_pesan : FieldValue.increment(pesan)
        },{
            merge:true
        }
    );

  };

  return (
    <View style={styles.container}>
      <View style={{flexDirection:'row', backgroundColor:theme.colors.primary,
              padding:18}}>
        {event?.created_by == username ?
        <TouchableOpacity
          style={{position:'absolute', top:5, right:10}}
          onPress={() => setModalVisible2(true)}
        >
          <View style={{
            }}>
            <Text style={{
              color:theme.colors.white,
              padding:5,
              fontWeight:'bold',
              textDecorationLine:'underline'           
              }}
            >
              Lanjutkan ke sesi kuis {">"}
            </Text>
          </View>
        </TouchableOpacity>
        :
        <TouchableOpacity
          style={{position:'absolute', top:5, right:5}}
        >
          <View style={{
            }}>
            <HelperText style={{
              color:theme.colors.white,
              padding:5,
              fontSize:10,
              }}
            >
              Koordinator grup yang dapat melanjutkan ke sesi kuis.
            </HelperText>
          </View>
        </TouchableOpacity>
        }

        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible2}
          onRequestClose={() => setModalVisible2(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={[styles.modalText,{fontWeight:'bold', color:theme.colors.accent}]}>
                  Lanjut ke sesi kuis?
              </Text>
              <Text style={{color:theme.colors.white, textAlign:'center',paddingVertical:15}}>
                Anda dan tim tidak dapat kembali setelah memasuki sesi kuis.
                Pastikan tim Anda telah siap ke sesi berikutnya!
              </Text>
              <View style={{flexDirection:'row'}}>
                <TouchableOpacity 
                  style={[styles.button,{
                      backgroundColor:theme.colors.red,
                      marginRight:15
                    }]}
                  onPress={() => setModalVisible2(false)}
                >
                  <Text style={styles.buttonText}>Batal</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button,{
                        backgroundColor:theme.colors.green,
                        marginLeft:15
                      }]}
                    onPress={() => {
                      setModalVisible2(false);
                      eventDocRef.set({status : "playing"}, {merge : true});
                    }}
                >
                  <Text style={styles.buttonText}>Lanjut</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
      <View style={{ justifyContent: "center", alignItems: "center", paddingVertical:5, paddingHorizontal:5}}>
        <Text style={{fontSize:15, paddingHorizontal:5, paddingBottom:5, textAlign:'center'}}>
          Diskusikan apakah kalimat berikut sesuai dengan kaidah{" "}
          <Text style={{fontWeight :'bold'}}>
            {item?.title}.
          </Text>
        </Text>        
        <View style={styles.sentenceBox}>
          <RenderHTML
            source={{ html: item.content?.sentence }}
            contentWidth={width - 20}
            tagsStyles={tagsStyles}
          />
        </View>
      </View>

      <View style={styles.discussionPanel}>
        <HelperText>Gunakanlah panel percakapan ini untuk memperoleh poin partisipasi!</HelperText>
        <FlatList style={styles.messagesContainer}
        ref={flatListRef}
        data={newpesan}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View 
            style={item.sender ==participantData?.name ? styles.myMessage : styles.otherMessage
            } 
          >
            <Text style={styles.sender}>
                {item.sender}</Text>
            <Text>{item.text}</Text>
          </View>
        )
        }
        onContentSizeChange={() => {
        try{
          flatListRef.current.scrollToEnd({ animated: true });
        }catch(e){
            console.error(e)
        }        
        }}
      />
      </View>
    
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={message}
          onChangeText={setMessage}
          placeholder="Ketik pesan..."
        />
      <Button
        loading={loading}
        // disabled={isShown || timesUp || isSubmitted}
        onPress={() => {
          try{
          sendMsg();
          }catch(e){
            console.log(e.message);
          }
        }}
        mode="contained"
        color={theme.colors.accent}
        style={{marginHorizontal:15}}
        icon={(props) => <Icon {...props} size={30} name="send"/>}
        contentStyle={{ height: 50 }}
      >
      </Button>
      </View>
    </View>
  );

}

const tagsStyles = {
    body: {
      fontSize: RFValue(18, standardScreenHeigh),
      // textAlign: 'justify'
      color: theme.colors.primary,
    },
  };
  
  const tagsStyles2 = {
    ...tagsStyles,
    span: {
      color: theme.colors.red,
    },
  };

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
  container: {
    flex: 1,
    //justifyContent: "space-around",
    //alignItems: "center",
  },

  discussionPanel: {
    //marginBottom: 10,
    flex: 1,
    paddingHorizontal: 15,
    borderColor:theme.colors.accent
  },

  messagesContainer: {
    borderWidth: 3,
    borderColor: theme.colors.accent2,
    height: 350,
    paddingHorizontal:10,

  },
  
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.accent,
    padding:10,
    //marginRight:,
    marginLeft:15,
    marginVertical:20,
  },

title: {
    align:'center',
    justifyContent: "space-around",
    textAlign: "center",
    marginBottom:10,
},

myMessage: {
  alignSelf: "flex-end",
  backgroundColor:"#DCF8C6",
  padding: 5,
  borderRadius: 5,
  marginVertical: 5,
},

otherMessage: {
  alignSelf: "flex-start",
  backgroundColor: theme.colors.accent2,
  padding: 5,
  borderRadius: 5,
  marginVertical: 5,
},

  question: {
    fontSize: RFValue(16, standardScreenHeigh),
    marginBottom: 10,
    textAlign: 'center',
    //padding:5,
  },
  answerContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
  },
  answer: {
    width: wp("42%"),
    height: wp("21%"),
    // padding: 10,
    justifyContent: "center",
    alignItems: "center",
    //borderStyle: "solid",
    //borderWidth: 1,
    margin: 10,
    padding: 10,
    borderRadius: 15,
    //borderColor: theme.colors.greyDark,
  },
  selected: {
    borderStyle: "solid",
    borderWidth: 4,
    borderColor: theme.colors.accent,
  },
  textAnswer: {
    fontSize: RFValue(20, standardScreenHeigh),
  },
  sentenceBox: {
    borderWidth: 2,
    borderColor: theme.colors.accent,
    borderRadius: 20,
    // borderBottomRightRadius: 0,
    // width: width - 40,
    padding: 10,
    //marginHorizontal: 6,
    justifyContent: "center",
    alignItems: "center",
  },

  correctSentenceBox: {
    borderColor: theme.colors.red,
    marginTop: 10,
  },

  sender: {
    fontWeight: 'bold',
  },
  textBoxButton: {
    position: 'absolute',
    right: 0,
    top:0,
    //zIndex: 100,
    width: 20,
    height: 20,
    borderWidth: 1,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "80%",
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  modalText: {
    fontSize: 18,
    textAlign: "center",
    color:'white',
  },
  button: {
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderRadius: 5,
  },
  buttonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: "bold",
  },
});
