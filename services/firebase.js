import firestore from "@react-native-firebase/firestore";
// import firebase from "firebase/app";
// import "firebase/firestore";

// import firebaseConfig from "../config/firebase";

// firebase.initializeApp(firebaseConfig);

// export const firestore2 = firestore();
export const FieldValue = firestore.FieldValue;
export const db = firestore();

export const eventsCollection = firestore().collection("events");
export const progressCollection = firestore().collection("userprogress");
export const leaderboardCollection = firestore().collection("leaderboard");
export const missionsCollection = firestore().collection("usermissions");
export const coinsCollection = firestore().collection("usercoins");
export const settingsDoc = firestore().collection("settings").doc("default");
export const pretestCollection = firestore().collection("pretests");
export const posttestCollection = firestore().collection("posttests");
export const learningpathCollection = firestore().collection("learningpath");

export const userCollection = firestore().collection("user");
export const bktCollection = firestore().collection("bkt");
export const bktHistoryCollection = firestore().collection("bkt_history");
export const reportCollection = firestore().collection("log_report");
export const soal_AF_Collection = firestore().collection("AF_soal");
export const questionBankCollection = firestore().collection("question_bank");
export const ddaConfigCollection = firestore().collection("dda_config");

export const collabCollection = firestore().collection("collaborativeGroup");
export const pretestCollab_Collection = firestore().collection("collaborative_pretest");
export const posttestCollab_Collection = firestore().collection("collaborative_posttest");
export const collaborative_users_Collection = firestore().collection("collaborative_users");
export const collaborative_userProgress = firestore().collection("collaborative_userProgress");
//export const leaderboardTeam = firestore().collection("leaderboardTeam")

export const DEFAULT_POINT_RULES = {
  cognitive_levels: {
    C1: 10,
    C2: 15,
    C3: 25,
    C4: 40,
    C5: 60,
    C6: 80
  },
  activities: {
    read_material: 5,
    watch_video: 5,
    menyelam_bonus: 100,
    decay_recovery_bonus: 50
  }
};

export const getPointRules = async () => {
  try {
    const doc = await ddaConfigCollection.doc("point_rules").get();
    if (doc.exists) {
      return { ...DEFAULT_POINT_RULES, ...doc.data() };
    } else {
      // Initialize if not exists
      await ddaConfigCollection.doc("point_rules").set(DEFAULT_POINT_RULES, { merge: true });
      return DEFAULT_POINT_RULES;
    }
  } catch (error) {
    console.warn("Failed to fetch point_rules, using defaults", error);
    return DEFAULT_POINT_RULES;
  }
};
