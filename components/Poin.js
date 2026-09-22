import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { View } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { Button } from "react-native-paper";

import LottieView from "lottie-react-native";
import { useAuth } from "./AuthProvider";
import {
  FieldValue,
  leaderboardCollection,
  coinsCollection,
  userCollection
} from "../services/firebase";
import { useDocumentData } from "react-firebase-hooks/firestore";
const PoinContext = React.createContext();

export function usePoin() {
  return useContext(PoinContext);
}

export function PoinProvider({ children }) {
  const [poin, setPoin] = useState(0);
  const { user } = useAuth();
  const [opacity, setOpacity] = useState(0);
  const animation = useRef();
  const leadearbordDocRef = leaderboardCollection.doc(`${user?.user_id}`);
  const coinDocRef = coinsCollection.doc(`${user?.user_id}`);
  const userDocRef = userCollection.doc(`${user?.user_id}`);
  const [usercoin, loadingUsercoin] = useDocumentData(coinDocRef, {
    idField: "id",
  });
  const addPoin = useCallback(
    (poinEarned, save = false) => {
      setPoin((poin) => poin + poinEarned);

      setOpacity(1);
      animation?.current?.reset?.();
      animation?.current?.play?.();
      setTimeout(() => {
        setOpacity(0);
      }, 3030);
      if (user) {
        if (save) {
          leadearbordDocRef.set(
            {
              name: user?.name || user?.username || 'Anonym',
              nim: user?.code || '',
              poin: FieldValue.increment(poinEarned),
              lastEarnedAt: FieldValue.serverTimestamp(),
            },
            { merge: true }
          );
          userDocRef.set(
            {
              total_poin: FieldValue.increment(poinEarned)
            },
            { merge: true }
          );
        }
      }
    },
    [user?.name, user?.code]
  );

  const resetPoin = useCallback(() => {
    setPoin(0);
  }, []);

  //   useEffect(() => {
  //     if (poin) {
  //       leadearbordDocRef.set(
  //         {
  //           name: user?.name,
  //           nim: user?.code,
  //           poin: FieldValue.increment(poin),
  //         },
  //         { merge: true }
  //       );
  //     }
  //   }, [poin, user?.name, user?.code]);
  return (
    <PoinContext.Provider
      value={{
        usercoin,
        poin,
        addPoin,
        resetPoin,
        animation,
        opacity,
      }}
    >
      {children}
    </PoinContext.Provider>
  );
}

const Animation = React.forwardRef((props, ref) => (
  <LottieView
    loop={false}
    ref={(animation) => {
      ref.current = animation;
    }}
    source={require("../assets/animations/stars.json")}
    style={{
      width: "100%",
      height: "100%",
      backgroundColor: "transparent",
    }}
    {...props}
  />
));

export default function Poin({ ...props }) {
  const { poin, animation, opacity } = usePoin();

  return (
    <View {...props}>
      <Button
        icon={(props) => <Icon {...props} size={24} name="star-circle" />}
        labelStyle={{ fontSize: 18 }}
      >
        {poin}
      </Button>

      <View style={{ position: "absolute", top: -50, left: -50, opacity }}>
        <Animation ref={animation} />
      </View>
    </View>
  );
}
