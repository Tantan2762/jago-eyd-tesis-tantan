import { useDimensions } from "@react-native-community/hooks";
import React, { useState } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
} from "react-native";
import { Button, Text } from "react-native-paper";
import theme from "../../config/theme";
import { useFeedback } from "./feedback";
import shuffle from "lodash/shuffle";
import randomColor from "randomcolor";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { RFValue } from "react-native-responsive-fontsize";
import { standardScreenHeigh } from "../../config/constants";
import { widthPercentageToDP as wp } from "react-native-responsive-screen";
import RenderHTML from "react-native-render-html";
import Markdown from "react-native-markdown-display";
import { bktCollection, bktHistoryCollection } from "../../services/firebase";

const tagsStyles = {
  body: {
    fontSize: RFValue(16, standardScreenHeigh),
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
function countWords(str) {
  return str.trim().split(/\s+/).length;
}

function countZRendah(u) {
  if (u === 1) return 0.1;
  if (u === 0) return 0.4;
  return (40 - u * (40 - 10)) / 100;
}
function countZTinggi(u) {
  if (u === 1) return 0.4;
  if (u === 0) return 0.1;
  return (10 + u * (40 - 10)) / 100;
}

function countFuzzySlip(waktu, kesulitan, pemahaman, jawaban) {
  /* FUZZIFIKASI */

  // WAKTU
  // lambat
  let u_waktu_lambat = 0;
  if (waktu <= 225) u_waktu_lambat = 1;
  else if (waktu >= 225 && waktu <= 250)
    u_waktu_lambat = (250 - waktu) / (250 - 225);
  else if (waktu >= 250) u_waktu_lambat = 0;
  // sedang
  let u_waktu_sedang = 0;
  if (waktu <= 225 || waktu >= 300) u_waktu_sedang = 0;
  else if (waktu > 225 && waktu < 250)
    u_waktu_sedang = (waktu - 225) / (250 - 225);
  else if (waktu >= 250 && waktu <= 275) u_waktu_sedang = 1;
  else if (waktu >= 275 && waktu <= 300)
    u_waktu_sedang = (300 - waktu) / (300 - 275);
  // cepat
  let u_waktu_cepat = 0;
  if (waktu <= 275) u_waktu_cepat = 0;
  else if (waktu >= 275 && waktu <= 300)
    u_waktu_cepat = (waktu - 275) / (300 - 275);
  else if (waktu >= 300) u_waktu_cepat = 1;

  // KESULITAN
  // mudah
  let u_kesulitan_mudah = 0;
  if (kesulitan <= 1) u_kesulitan_mudah = 1;
  else if (kesulitan >= 1 && kesulitan <= 2)
    u_kesulitan_mudah = (2 - kesulitan) / (2 - 1);
  else if (kesulitan >= 2) u_kesulitan_mudah = 0;
  // sedang
  let u_kesulitan_sedang = 0;
  if (kesulitan <= 1 || kesulitan >= 3) u_kesulitan_sedang = 0;
  else if (kesulitan >= 1 && kesulitan <= 2)
    u_kesulitan_sedang = (kesulitan - 1) / (2 - 1);
  else if (kesulitan >= 2 && kesulitan <= 3)
    u_kesulitan_sedang = (3 - kesulitan) / (3 - 2);
  // sukar
  let u_kesulitan_sukar = 0;
  if (kesulitan <= 2) u_kesulitan_sukar = 0;
  else if (kesulitan >= 2 && kesulitan <= 3)
    u_kesulitan_sukar = (kesulitan - 1) / (2 - 1);
  else if (kesulitan >= 3) u_kesulitan_sukar = 1;

  // PEMAHAMAN
  // rendah
  let u_pemahaman_rendah = 0;
  if (pemahaman <= 30) u_pemahaman_rendah = 1;
  else if (pemahaman >= 30 && pemahaman <= 50)
    u_pemahaman_rendah = (50 - pemahaman) / (50 - 30);
  else if (pemahaman >= 50) u_pemahaman_rendah = 0;
  // sedang
  let u_pemahaman_sedang = 0;
  if (pemahaman <= 30 || pemahaman >= 80) u_pemahaman_sedang = 0;
  else if (pemahaman >= 30 && pemahaman <= 50)
    u_pemahaman_sedang = (pemahaman - 30) / (50 - 30);
  else if (pemahaman >= 50 && pemahaman <= 60) u_pemahaman_sedang = 1;
  else if (pemahaman >= 60 && pemahaman <= 80)
    u_pemahaman_sedang = (80 - pemahaman) / (80 - 60);
  // tinggi
  let u_pemahaman_tinggi = 0;
  if (pemahaman <= 60) u_pemahaman_tinggi = 0;
  else if (pemahaman >= 60 && pemahaman <= 80)
    u_pemahaman_tinggi = (pemahaman - 60) / (80 - 60);
  else if (pemahaman >= 80) u_pemahaman_tinggi = 1;

  // JAWABAN
  // salah
  let u_jawaban_salah = 0;
  if (jawaban <= 1) u_jawaban_salah = 1;
  else if (jawaban >= 1 && jawaban <= 2)
    u_jawaban_salah = (2 - jawaban) / (2 - 1);
  else if (jawaban >= 2) u_jawaban_salah = 0;
  // benar
  let u_jawaban_benar = 0;
  if (jawaban <= 1) u_jawaban_benar = 0;
  else if (jawaban >= 1 && jawaban <= 2)
    u_jawaban_benar = (jawaban - 1) / (2 - 1);
  else if (jawaban >= 2) u_jawaban_benar = 1;

  /* INFERENSI */
  let alpha_1 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_1 = countZRendah(alpha_1);
  let alpha_2 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_2 = countZRendah(alpha_2);
  let alpha_3 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_3 = countZRendah(alpha_3);
  let alpha_4 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_4 = countZTinggi(alpha_4);
  let alpha_5 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_5 = countZTinggi(alpha_5);
  let alpha_6 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_6 = countZTinggi(alpha_6);
  let alpha_7 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_7 = countZTinggi(alpha_7);
  let alpha_8 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_8 = countZTinggi(alpha_8);
  let alpha_9 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_9 = countZTinggi(alpha_9);
  let alpha_10 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_10 = countZRendah(alpha_10);
  let alpha_11 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_11 = countZRendah(alpha_11);
  let alpha_12 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_12 = countZRendah(alpha_12);
  let alpha_13 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_13 = countZRendah(alpha_13);
  let alpha_14 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_14 = countZRendah(alpha_14);
  let alpha_15 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_15 = countZRendah(alpha_15);
  let alpha_16 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_16 = countZRendah(alpha_16);
  let alpha_17 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_17 = countZRendah(alpha_17);
  let alpha_18 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_18 = countZRendah(alpha_18);
  let alpha_19 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_19 = countZTinggi(alpha_19);
  let alpha_20 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_20 = countZTinggi(alpha_20);
  let alpha_21 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_21 = countZRendah(alpha_21);
  let alpha_22 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_22 = countZTinggi(alpha_22);
  let alpha_23 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_23 = countZTinggi(alpha_23);
  let alpha_24 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_24 = countZRendah(alpha_24);
  let alpha_25 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_25 = countZTinggi(alpha_25);
  let alpha_26 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_26 = countZTinggi(alpha_26);
  let alpha_27 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_27 = countZRendah(alpha_27);
  let alpha_28 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_28 = countZRendah(alpha_28);
  let alpha_29 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_29 = countZRendah(alpha_29);
  let alpha_30 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_30 = countZRendah(alpha_30);
  let alpha_31 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_31 = countZRendah(alpha_31);
  let alpha_32 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_32 = countZRendah(alpha_32);
  let alpha_33 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_33 = countZRendah(alpha_33);
  let alpha_34 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_34 = countZRendah(alpha_34);
  let alpha_35 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_35 = countZRendah(alpha_35);
  let alpha_36 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_36 = countZRendah(alpha_36);
  let alpha_37 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_37 = countZTinggi(alpha_37);
  let alpha_38 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_38 = countZTinggi(alpha_38);
  let alpha_39 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_39 = countZRendah(alpha_39);
  let alpha_40 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_40 = countZTinggi(alpha_40);
  let alpha_41 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_41 = countZTinggi(alpha_41);
  let alpha_42 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_42 = countZRendah(alpha_42);
  let alpha_43 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_43 = countZTinggi(alpha_43);
  let alpha_44 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_44 = countZTinggi(alpha_44);
  let alpha_45 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_45 = countZRendah(alpha_45);
  let alpha_46 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_46 = countZRendah(alpha_46);
  let alpha_47 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_47 = countZRendah(alpha_47);
  let alpha_48 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_48 = countZRendah(alpha_48);
  let alpha_49 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_49 = countZRendah(alpha_49);
  let alpha_50 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_50 = countZRendah(alpha_50);
  let alpha_51 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_51 = countZRendah(alpha_51);
  let alpha_52 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_52 = countZRendah(alpha_52);
  let alpha_53 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_53 = countZTinggi(alpha_53);
  let alpha_54 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_54 = countZTinggi(alpha_54);

  /* DEFUZIFIKASI */
  let z_star =
    (alpha_1 * z_1 +
      alpha_2 * z_2 +
      alpha_3 * z_3 +
      alpha_4 * z_4 +
      alpha_5 * z_5 +
      alpha_6 * z_6 +
      alpha_7 * z_7 +
      alpha_8 * z_8 +
      alpha_9 * z_9 +
      alpha_10 * z_10 +
      alpha_11 * z_11 +
      alpha_12 * z_12 +
      alpha_13 * z_13 +
      alpha_14 * z_14 +
      alpha_15 * z_15 +
      alpha_16 * z_16 +
      alpha_17 * z_17 +
      alpha_18 * z_18 +
      alpha_19 * z_19 +
      alpha_20 * z_20 +
      alpha_21 * z_21 +
      alpha_22 * z_22 +
      alpha_23 * z_23 +
      alpha_24 * z_24 +
      alpha_25 * z_25 +
      alpha_26 * z_26 +
      alpha_27 * z_27 +
      alpha_28 * z_28 +
      alpha_29 * z_29 +
      alpha_30 * z_30 +
      alpha_31 * z_31 +
      alpha_32 * z_32 +
      alpha_33 * z_33 +
      alpha_34 * z_34 +
      alpha_35 * z_35 +
      alpha_36 * z_36 +
      alpha_37 * z_37 +
      alpha_38 * z_38 +
      alpha_39 * z_39 +
      alpha_40 * z_40 +
      alpha_41 * z_41 +
      alpha_42 * z_42 +
      alpha_43 * z_43 +
      alpha_44 * z_44 +
      alpha_45 * z_45 +
      alpha_46 * z_46 +
      alpha_47 * z_47 +
      alpha_48 * z_48 +
      alpha_49 * z_49 +
      alpha_50 * z_50 +
      alpha_51 * z_51 +
      alpha_52 * z_52 +
      alpha_53 * z_53 +
      alpha_54 * z_54) /
    (alpha_1 +
      alpha_2 +
      alpha_3 +
      alpha_4 +
      alpha_5 +
      alpha_6 +
      alpha_7 +
      alpha_8 +
      alpha_9 +
      alpha_10 +
      alpha_11 +
      alpha_12 +
      alpha_13 +
      alpha_14 +
      alpha_15 +
      alpha_16 +
      alpha_17 +
      alpha_18 +
      alpha_19 +
      alpha_20 +
      alpha_21 +
      alpha_22 +
      alpha_23 +
      alpha_24 +
      alpha_25 +
      alpha_26 +
      alpha_27 +
      alpha_28 +
      alpha_29 +
      alpha_30 +
      alpha_31 +
      alpha_32 +
      alpha_33 +
      alpha_34 +
      alpha_35 +
      alpha_36 +
      alpha_37 +
      alpha_38 +
      alpha_39 +
      alpha_40 +
      alpha_41 +
      alpha_42 +
      alpha_43 +
      alpha_44 +
      alpha_45 +
      alpha_46 +
      alpha_47 +
      alpha_48 +
      alpha_49 +
      alpha_50 +
      alpha_51 +
      alpha_52 +
      alpha_53 +
      alpha_54);
  return z_star;
}

function countFuzzyGuess(waktu, kesulitan, pemahaman, jawaban) {
  /* FUZZIFIKASI */

  // WAKTU
  // lambat
  let u_waktu_lambat = 0;
  if (waktu <= 225) u_waktu_lambat = 1;
  else if (waktu >= 225 && waktu <= 250)
    u_waktu_lambat = (250 - waktu) / (250 - 225);
  else if (waktu >= 250) u_waktu_lambat = 0;
  // sedang
  let u_waktu_sedang = 0;
  if (waktu <= 225 || waktu >= 300) u_waktu_sedang = 0;
  else if (waktu > 225 && waktu < 250)
    u_waktu_sedang = (waktu - 225) / (250 - 225);
  else if (waktu >= 250 && waktu <= 275) u_waktu_sedang = 1;
  else if (waktu >= 275 && waktu <= 300)
    u_waktu_sedang = (300 - waktu) / (300 - 275);
  // cepat
  let u_waktu_cepat = 0;
  if (waktu <= 275) u_waktu_cepat = 0;
  else if (waktu >= 275 && waktu <= 300)
    u_waktu_cepat = (waktu - 275) / (300 - 275);
  else if (waktu >= 300) u_waktu_cepat = 1;

  // PEMAHAMAN
  // rendah
  let u_pemahaman_rendah = 0;
  if (pemahaman <= 30) u_pemahaman_rendah = 1;
  else if (pemahaman >= 30 && pemahaman <= 50)
    u_pemahaman_rendah = (50 - pemahaman) / (50 - 30);
  else if (pemahaman >= 50) u_pemahaman_rendah = 0;
  // sedang
  let u_pemahaman_sedang = 0;
  if (pemahaman <= 30 || pemahaman >= 80) u_pemahaman_sedang = 0;
  else if (pemahaman >= 30 && pemahaman <= 50)
    u_pemahaman_sedang = (pemahaman - 30) / (50 - 30);
  else if (pemahaman >= 50 && pemahaman <= 60) u_pemahaman_sedang = 1;
  else if (pemahaman >= 60 && pemahaman <= 80)
    u_pemahaman_sedang = (80 - pemahaman) / (80 - 60);
  // tinggi
  let u_pemahaman_tinggi = 0;
  if (pemahaman <= 60) u_pemahaman_tinggi = 0;
  else if (pemahaman >= 60 && pemahaman <= 80)
    u_pemahaman_tinggi = (pemahaman - 60) / (80 - 60);
  else if (pemahaman >= 80) u_pemahaman_tinggi = 1;

  // KESULITAN
  // mudah
  let u_kesulitan_mudah = 0;
  if (kesulitan <= 1) u_kesulitan_mudah = 1;
  else if (kesulitan >= 1 && kesulitan <= 2)
    u_kesulitan_mudah = (2 - kesulitan) / (2 - 1);
  else if (kesulitan >= 2) u_kesulitan_mudah = 0;
  // sedang
  let u_kesulitan_sedang = 0;
  if (kesulitan <= 1 || kesulitan >= 3) u_kesulitan_sedang = 0;
  else if (kesulitan >= 1 && kesulitan <= 2)
    u_kesulitan_sedang = (kesulitan - 1) / (2 - 1);
  else if (kesulitan >= 2 && kesulitan <= 3)
    u_kesulitan_sedang = (3 - kesulitan) / (3 - 2);
  // sukar
  let u_kesulitan_sukar = 0;
  if (kesulitan <= 2) u_kesulitan_sukar = 0;
  else if (kesulitan >= 2 && kesulitan <= 3)
    u_kesulitan_sukar = (kesulitan - 1) / (2 - 1);
  else if (kesulitan >= 3) u_kesulitan_sukar = 1;

  // JAWABAN
  // salah
  let u_jawaban_salah = 0;
  if (jawaban <= 1) u_jawaban_salah = 1;
  else if (jawaban >= 1 && jawaban <= 2)
    u_jawaban_salah = (2 - jawaban) / (2 - 1);
  else if (jawaban >= 2) u_jawaban_salah = 0;
  // benar
  let u_jawaban_benar = 0;
  if (jawaban <= 1) u_jawaban_benar = 0;
  else if (jawaban >= 1 && jawaban <= 2)
    u_jawaban_benar = (jawaban - 1) / (2 - 1);
  else if (jawaban >= 2) u_jawaban_benar = 1;

  /* INFERENSI */
  let alpha_1 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_1 = countZRendah(alpha_1);
  let alpha_2 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_2 = countZRendah(alpha_2);
  let alpha_3 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_3 = countZRendah(alpha_3);
  let alpha_4 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_4 = countZTinggi(alpha_4);
  let alpha_5 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_5 = countZTinggi(alpha_5);
  let alpha_6 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_6 = countZTinggi(alpha_6);
  let alpha_7 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_7 = countZTinggi(alpha_7);
  let alpha_8 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_8 = countZTinggi(alpha_8);
  let alpha_9 = Math.min(
    u_waktu_cepat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_9 = countZTinggi(alpha_9);
  let alpha_10 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_10 = countZRendah(alpha_10);
  let alpha_11 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_11 = countZRendah(alpha_11);
  let alpha_12 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_12 = countZRendah(alpha_12);
  let alpha_13 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_13 = countZRendah(alpha_13);
  let alpha_14 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_14 = countZRendah(alpha_14);
  let alpha_15 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_15 = countZRendah(alpha_15);
  let alpha_16 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_16 = countZRendah(alpha_16);
  let alpha_17 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_17 = countZRendah(alpha_17);
  let alpha_18 = Math.min(
    u_waktu_cepat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_18 = countZRendah(alpha_18);
  let alpha_19 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_19 = countZTinggi(alpha_19);
  let alpha_20 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_20 = countZTinggi(alpha_20);
  let alpha_21 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_21 = countZRendah(alpha_21);
  let alpha_22 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_22 = countZTinggi(alpha_22);
  let alpha_23 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_23 = countZTinggi(alpha_23);
  let alpha_24 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_24 = countZRendah(alpha_24);
  let alpha_25 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_25 = countZTinggi(alpha_25);
  let alpha_26 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_26 = countZTinggi(alpha_26);
  let alpha_27 = Math.min(
    u_waktu_sedang,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_27 = countZRendah(alpha_27);
  let alpha_28 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_28 = countZRendah(alpha_28);
  let alpha_29 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_29 = countZRendah(alpha_29);
  let alpha_30 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_30 = countZRendah(alpha_30);
  let alpha_31 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_31 = countZRendah(alpha_31);
  let alpha_32 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_32 = countZRendah(alpha_32);
  let alpha_33 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_33 = countZRendah(alpha_33);
  let alpha_34 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_34 = countZRendah(alpha_34);
  let alpha_35 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_35 = countZRendah(alpha_35);
  let alpha_36 = Math.min(
    u_waktu_sedang,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_36 = countZRendah(alpha_36);
  let alpha_37 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_37 = countZTinggi(alpha_37);
  let alpha_38 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_38 = countZTinggi(alpha_38);
  let alpha_39 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_39 = countZRendah(alpha_39);
  let alpha_40 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_40 = countZTinggi(alpha_40);
  let alpha_41 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_41 = countZTinggi(alpha_41);
  let alpha_42 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_42 = countZRendah(alpha_42);
  let alpha_43 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_43 = countZTinggi(alpha_43);
  let alpha_44 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_44 = countZTinggi(alpha_44);
  let alpha_45 = Math.min(
    u_waktu_lambat,
    u_jawaban_benar,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_45 = countZRendah(alpha_45);
  let alpha_46 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_rendah,
  );
  let z_46 = countZRendah(alpha_46);
  let alpha_47 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_sedang,
  );
  let z_47 = countZRendah(alpha_47);
  let alpha_48 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_mudah,
    u_pemahaman_tinggi,
  );
  let z_48 = countZRendah(alpha_48);
  let alpha_49 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_rendah,
  );
  let z_49 = countZRendah(alpha_49);
  let alpha_50 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_sedang,
  );
  let z_50 = countZRendah(alpha_50);
  let alpha_51 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sedang,
    u_pemahaman_tinggi,
  );
  let z_51 = countZRendah(alpha_51);
  let alpha_52 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_rendah,
  );
  let z_52 = countZRendah(alpha_52);
  let alpha_53 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_sedang,
  );
  let z_53 = countZTinggi(alpha_53);
  let alpha_54 = Math.min(
    u_waktu_lambat,
    u_jawaban_salah,
    u_kesulitan_sukar,
    u_pemahaman_tinggi,
  );
  let z_54 = countZTinggi(alpha_54);

  /* DEFUZIFIKASI */
  let z_star =
    (alpha_1 * z_1 +
      alpha_2 * z_2 +
      alpha_3 * z_3 +
      alpha_4 * z_4 +
      alpha_5 * z_5 +
      alpha_6 * z_6 +
      alpha_7 * z_7 +
      alpha_8 * z_8 +
      alpha_9 * z_9 +
      alpha_10 * z_10 +
      alpha_11 * z_11 +
      alpha_12 * z_12 +
      alpha_13 * z_13 +
      alpha_14 * z_14 +
      alpha_15 * z_15 +
      alpha_16 * z_16 +
      alpha_17 * z_17 +
      alpha_18 * z_18 +
      alpha_19 * z_19 +
      alpha_20 * z_20 +
      alpha_21 * z_21 +
      alpha_22 * z_22 +
      alpha_23 * z_23 +
      alpha_24 * z_24 +
      alpha_25 * z_25 +
      alpha_26 * z_26 +
      alpha_27 * z_27 +
      alpha_28 * z_28 +
      alpha_29 * z_29 +
      alpha_30 * z_30 +
      alpha_31 * z_31 +
      alpha_32 * z_32 +
      alpha_33 * z_33 +
      alpha_34 * z_34 +
      alpha_35 * z_35 +
      alpha_36 * z_36 +
      alpha_37 * z_37 +
      alpha_38 * z_38 +
      alpha_39 * z_39 +
      alpha_40 * z_40 +
      alpha_41 * z_41 +
      alpha_42 * z_42 +
      alpha_43 * z_43 +
      alpha_44 * z_44 +
      alpha_45 * z_45 +
      alpha_46 * z_46 +
      alpha_47 * z_47 +
      alpha_48 * z_48 +
      alpha_49 * z_49 +
      alpha_50 * z_50 +
      alpha_51 * z_51 +
      alpha_52 * z_52 +
      alpha_53 * z_53 +
      alpha_54 * z_54) /
    (alpha_1 +
      alpha_2 +
      alpha_3 +
      alpha_4 +
      alpha_5 +
      alpha_6 +
      alpha_7 +
      alpha_8 +
      alpha_9 +
      alpha_10 +
      alpha_11 +
      alpha_12 +
      alpha_13 +
      alpha_14 +
      alpha_15 +
      alpha_16 +
      alpha_17 +
      alpha_18 +
      alpha_19 +
      alpha_20 +
      alpha_21 +
      alpha_22 +
      alpha_23 +
      alpha_24 +
      alpha_25 +
      alpha_26 +
      alpha_27 +
      alpha_28 +
      alpha_29 +
      alpha_30 +
      alpha_31 +
      alpha_32 +
      alpha_33 +
      alpha_34 +
      alpha_35 +
      alpha_36 +
      alpha_37 +
      alpha_38 +
      alpha_39 +
      alpha_40 +
      alpha_41 +
      alpha_42 +
      alpha_43 +
      alpha_44 +
      alpha_45 +
      alpha_46 +
      alpha_47 +
      alpha_48 +
      alpha_49 +
      alpha_50 +
      alpha_51 +
      alpha_52 +
      alpha_53 +
      alpha_54);
  return z_star;
}

const hintHtmlStyles = {
  body: {
    fontSize: RFValue(13, standardScreenHeigh),
    color: "#92400E",
    lineHeight: 18,
  },
  b: {
    fontWeight: "bold",
    color: "#78350F",
  },
  i: {
    fontStyle: "italic",
  },
};

export default function QuizFillBlankContent({
  item,
  handleNext,
  index,
  length,
  isTest = false,
  testMode = "Pre Test",
  userId,
  sessionId,
  bkt,
  setBKT,
  waktu,
  group,
  firstAttemptedIds,
  onAnswer,
}) {
  const [selected, setSelected] = useState("");
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [isHintVisible, setIsHintVisible] = useState(false);
  const {
    window: { width },
  } = useDimensions();
  const { showFeedback, isShown } = useFeedback();
  const [isChecking, setIsChecking] = useState(false);
  const [isCorrectlyAnswered, setIsCorrectlyAnswered] = useState(false);
  const isProcessing = React.useRef(false);
  const [shuffleAnswers, setShuffleAnswers] = React.useState(() => {
    return shuffle(
      item.content?.answers?.map?.((answer) => {
        return {
          answer,
          backgroundColor: randomColor({
            luminosity: "light",
          }),
        };
      }) ?? [],
    );
  });

  // Shuffle answers on item change
  React.useEffect(() => {
    setShuffleAnswers(
      shuffle(
        item.content?.answers?.map?.((answer) => {
          return {
            answer,
            backgroundColor: randomColor({
              // hue: "#073B4C",
              luminosity: "light",
            }),
          };
        }) ?? [],
      ),
    );
  }, [item.id]);

  // Bug 1: Reset state saat item berubah
  React.useEffect(() => {
    setSelected("");
    setWrongAttempts(0);
    setIsHintVisible(false);
    setIsCorrectlyAnswered(false);
    setIsChecking(false);
    isProcessing.current = false;
  }, [item.id]);

  // Reset state saat panel feedback ditutup (ketika user mencoba ulang soal yang sama)
  React.useEffect(() => {
    if (!isShown) {
      setSelected("");
      setIsChecking(false);
      isProcessing.current = false;
    }
  }, [isShown]);

  const checkAnswer = async () => {
    // Bug 3: Double-tap guard
    if (isProcessing.current || isChecking || isShown) return;
    isProcessing.current = true;
    setIsChecking(true);

    // hitung jumlah kata
    let allWords = `${item.content.question} ${item.content.sentence || ""}`;
    if (item.content?.answers) {
      for (let i = 0; i < item.content.answers.length; i++) {
        allWords = `${allWords} ${item.content.answers[i]}`;
      }
    }
    const jumlahKata = countWords(allWords);

    // hitung waktu
    let endTime = new Date();
    let timeElapsed = endTime - waktu;
    const waktuTempuh = Math.max(1, Math.round(timeElapsed / 1000)); // dalam detik
    const kecepatanMembacaRaw = jumlahKata / (waktuTempuh / 60); // kata per menit
    const kecepatanMembaca = isFinite(kecepatanMembacaRaw)
      ? kecepatanMembacaRaw
      : 0;

    // tingkat kesulitan soal
    const difficulty =
      item.difficulty === "mudah" ? 1 : item.difficulty === "sedang" ? 2 : 3;

    // Guard: jika BKT belum siap (state belum terisi dari Firestore), skip kalkulasi
    if (!bkt || typeof bkt.PL === "undefined") {
      if (!isTest) {
        console.warn(
          "[BKT] SKIP: bkt state belum siap saat checkAnswer dipanggil! Soal:",
          item.id,
        );
      } else {
        console.log(
          "[BKT] Mode Tes: BKT tidak dipakai per-soal, kalkulasi dilakukan di akhir tes. Soal:",
          item.id,
        );
      }
      const isTrue = selected === item.content?.correct;
      if (!isTrue) {
        setWrongAttempts((prev) => prev + 1);
      }
      if (isTest && typeof onAnswer === "function") {
        onAnswer(
          item.id,
          item.activity_id || item.module_id || item.id,
          isTrue,
        );
      }
      showFeedback({
        isCorrect: isTrue,
        correctAnswer: item.content?.correct,
        poin: item.content?.poin ?? 0,
        handleNext,
        index,
        correctSentence:
          item.content?.explanation || item.content?.hint || "Benar",
        type: "fill_in_the_blank",
        feedbackCorrect: item.content?.feedback_correct || "Jawaban Anda Benar",
        feedbackLv1: item.content?.feedback_lv1,
        feedbackLv2: item.content?.feedback_lv2,
        feedbackLv3: item.content?.feedback_lv3,
        bkt: null,
        group,
        question: item.content?.sentence || item.content?.question || "",
        userAnswer: selected,
        explanation: item.content?.explanation || "",
      });
      setIsChecking(false);
      isProcessing.current = false;
      return;
    }

    console.log(
      `[BKT] checkAnswer dipanggil: soal=${item.id}, difficulty=${item.difficulty}, PL sekarang=${bkt.PL.toFixed(4)}`,
    );

    // variabel jawaban
    const isTrue =
      selected.trim().toLowerCase() ===
      String(item.content?.correct).trim().toLowerCase();
    const jawaban = isTrue ? 2 : 1;

    if (isTest && typeof onAnswer === "function") {
      onAnswer(item.id, item.activity_id || item.module_id, isTrue);
    }

    if (isTrue) {
      setIsCorrectlyAnswered(true);
    } else {
      setWrongAttempts((prev) => prev + 1);
    }

    // Cek apakah ini percobaan pertama untuk soal ini di sesi ini
    const soalIdStr = item.id.toString();
    const isFirstAttempt = firstAttemptedIds
      ? !firstAttemptedIds.current.has(soalIdStr)
      : true;

    let bktAfterUpdate = { ...bkt }; // nilai BKT yang akan dicatat di history

    let fuzzySlip = null;
    let fuzzyGuess = null;

    if (isFirstAttempt) {
      // ─── PERCOBAAN PERTAMA: hitung & update BKT ───
      console.log(
        `[BKT] First attempt untuk soal ${soalIdStr} — menghitung BKT update.`,
      );

      // tingkat pemahaman pembelajaran
      const pemahaman = bkt.PL.toFixed(2).toString();

      // hitung fuzzy slip dan guess
      fuzzySlip = countFuzzySlip(
        kecepatanMembaca,
        difficulty,
        pemahaman,
        jawaban,
      );
      fuzzyGuess = countFuzzyGuess(
        kecepatanMembaca,
        difficulty,
        pemahaman,
        jawaban,
      );

      bktAfterUpdate.PS = fuzzySlip;
      bktAfterUpdate.PG = fuzzyGuess;

      // hitung BKT
      let PL = 0;
      if (isTrue) {
        PL =
          (bktAfterUpdate.PL * (1 - bktAfterUpdate.PS)) /
          (bktAfterUpdate.PL * (1 - bktAfterUpdate.PS) +
            (1 - bktAfterUpdate.PL) * bktAfterUpdate.PG);
      } else {
        PL =
          (bktAfterUpdate.PL * bktAfterUpdate.PS) /
          (bktAfterUpdate.PL * bktAfterUpdate.PS +
            (1 - bktAfterUpdate.PL) * (1 - bktAfterUpdate.PG));
      }
      const new_PL = PL + (1 - PL) * bktAfterUpdate.PT;
      bktAfterUpdate.PL = new_PL;

      console.log("new_bkt", bktAfterUpdate);
      if (isNaN(bktAfterUpdate.PL)) {
        console.warn(
          "[BKT] PL bernilai NaN, fallback ke 0.5 untuk keperluan testing",
        );
        bktAfterUpdate.PL = 0.5;
      }
      setBKT(bktAfterUpdate);

      // Tandai soal ini sudah first-attempt
      if (firstAttemptedIds) firstAttemptedIds.current.add(soalIdStr);

      if (isTest || testMode === "DEV_TEST") {
        console.log(`[BKT] DEV_TEST: Skip simpan BKT ke db.`);
      } else {
        // Simpan nilai BKT terbaru ke bkt collection (fire-and-forget)
        console.log(
          `[BKT] Menyimpan ke bkt collection: soal=${item.id}, user=${userId}, PL=${bktAfterUpdate.PL.toFixed(4)}, isTrue=${isTrue}`,
        );
        bktCollection
          .doc(`${item.activity_id}`)
          .set(
            {
              [userId]: bktAfterUpdate,
            },
            {
              merge: true,
            },
          )
          .catch((e) => console.warn("[BKT] Gagal simpan bkt collection:", e));
      }
    } else {
      // ─── RETRY (bukan first attempt): SKIP update BKT ───
      console.log(
        `[BKT] Retry untuk soal ${soalIdStr} — BKT TIDAK diupdate, hanya catat log.`,
      );
      // bktAfterUpdate tetap sama dengan nilai BKT saat ini (tidak berubah)
    }

    showFeedback({
      isCorrect: isTrue,
      correctAnswer: item.content?.correct,
      poin: item.content?.poin ?? 0,
      handleNext,
      index,
      correctSentence:
        item.content?.explanation || item.content?.hint || "Benar",
      type: "fill_in_the_blank",
      feedbackCorrect: item.content?.feedback_correct || "Jawaban Anda Benar",
      feedbackLv1: item.content?.feedback_lv1,
      feedbackLv2: item.content?.feedback_lv2,
      feedbackLv3: item.content?.feedback_lv3,
      bkt: bktAfterUpdate,
      group,
      question: item.content?.question || item.content?.task || "",
      userAnswer: typeof selected !== "undefined" ? selected : "",
    });
    setIsChecking(false);
    isProcessing.current = false;

    // ─── Selalu simpan ke bkt_history (first-attempt maupun retry) ───
    // Untuk retry: field bkt berisi nilai yang SAMA (tidak berubah) → bisa dianalisis item difficulty
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    const formattedTimestamp = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    const docId = `${userId}_${formattedTimestamp}`;

    if (isTest || testMode === "DEV_TEST") {
      console.log(`[BKT] DEV_TEST: Skip simpan history ke bkt_history.`);
    } else {
      bktHistoryCollection
        .doc(docId)
        .set({
          bkt: bktAfterUpdate,
          group: group,
          is_first_attempt: isFirstAttempt ? 1 : 0, // field baru untuk membedakan first-attempt vs retry
          is_true: isTrue ? 1 : 0,
          soal_id: item.id.toString(),
          submodule_id: item.activity_id.toString(),
          timestamp: formattedTimestamp,
          user_id: userId,
          difficulty: item.difficulty || "sedang",
          waktu_tempuh: waktuTempuh,
          jumlah_kata: jumlahKata,
          kecepatan_membaca: kecepatanMembaca,
          fuzzy_slip: fuzzySlip,
          fuzzy_guess: fuzzyGuess,
          timestamp_unix: now.getTime(),
        })
        .then(() => {
          console.log(
            `[BKT] History tersimpan di bkt_history dengan docId: ${docId} | is_first_attempt: ${isFirstAttempt} | PL: ${bktAfterUpdate.PL.toFixed(4)}`,
          );
        })
        .catch((e) => console.warn("[BKT] Gagal simpan bkt_history:", e));
    }
  };

  // Cari teks kalimat rumpang (bisa di content.question atau content.sentence)
  const getSentenceWithBlank = () => {
    const q = item.content?.question || "";
    const s = item.content?.sentence || "";
    const blankRegex = /(\[BLANK\]|\[blank\]|\[Blank\]|\[\.\.\.\]|\.\.\.|__+)/i;

    if (blankRegex.test(q)) return q;
    if (blankRegex.test(s)) return s;
    return q || s || "__________";
  };

  const renderSentenceWithBlank = () => {
    const rawText = getSentenceWithBlank();
    const blankRegex = /(\[BLANK\]|\[blank\]|\[Blank\]|\[\.\.\.\]|\.\.\.|__+)/i;
    const parts = rawText.split(blankRegex);

    if (parts.length <= 1) {
      return <Text style={styles.sentenceText}>{rawText}</Text>;
    }

    return (
      <Text style={styles.sentenceText}>
        {parts.map((part, i) => {
          if (blankRegex.test(part)) {
            if (selected) {
              return (
                <Text key={i} style={styles.filledText}>
                  {` ${selected} `}
                </Text>
              );
            } else {
              return (
                <Text key={i} style={styles.blankText}>
                  {" ____________ "}
                </Text>
              );
            }
          }
          return <Text key={i}>{part}</Text>;
        })}
      </Text>
    );
  };

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "space-around",
        alignItems: "center",
        paddingVertical: 20,
      }}
    >
      {!!item.content?.instruction ? (
        <View style={styles.instructionContainer}>
          <Text style={styles.instructionText}>{item.content.instruction}</Text>
        </View>
      ) : null}

      <View style={styles.questionSection}>
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeText}>
            {length ? `${index + 1}/${length}` : String(index + 1)}
          </Text>
        </View>

        <View style={styles.sentenceContainer}>
          {renderSentenceWithBlank()}
        </View>

        {wrongAttempts > 0 && (
          <View style={styles.hintContainer}>
            <TouchableOpacity
              onPress={() => setIsHintVisible((prev) => !prev)}
              activeOpacity={0.7}
              style={styles.hintButton}
            >
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Icon
                  name="lightbulb-on-outline"
                  size={18}
                  color="#D97706"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.hintTitle}>
                  {wrongAttempts === 1
                    ? "💡 Buka Petunjuk"
                    : "💡 Buka Petunjuk Kunci & Kaidah"}
                </Text>
              </View>
              <Icon
                name={isHintVisible ? "chevron-up" : "chevron-down"}
                size={20}
                color="#D97706"
              />
            </TouchableOpacity>

            {isHintVisible && (
              <View style={styles.hintBody}>
                <RenderHTML
                  source={{
                    html:
                      wrongAttempts === 1
                        ? item.content?.hint ||
                          item.content?.explanation ||
                          "Perhatikan kaidah penulisan ejaan dengan seksama."
                        : item.content?.feedback_lv3 ||
                          item.content?.feedback?.incorrect_lvl3 ||
                          item.content?.feedbackLv3 ||
                          item.content?.hint ||
                          item.content?.explanation ||
                          "Perhatikan kaidah penulisan ejaan dengan seksama.",
                  }}
                  contentWidth={width - 60}
                  tagsStyles={hintHtmlStyles}
                />
              </View>
            )}
          </View>
        )}
      </View>

      <View style={styles.answerContainer}>
        {shuffleAnswers?.map?.(({ answer, backgroundColor }) => {
          const isSelected = selected === answer;
          return (
            <TouchableOpacity
              key={answer}
              onPress={() => setSelected(answer)}
              disabled={isShown || isChecking || isCorrectlyAnswered}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.answer,
                  { backgroundColor },
                  isSelected && styles.selected,
                ]}
              >
                <Text style={styles.textAnswer} numberOfLines={2}>
                  {answer}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <Button
        disabled={!selected || isShown || isChecking || isCorrectlyAnswered}
        onPress={checkAnswer}
        mode="contained"
        color={theme.colors.white}
        style={{ width: width * 0.85, marginVertical: 20 }}
        icon={(props) => <Icon {...props} size={25} name="check" />}
        contentStyle={{ height: RFValue(50, standardScreenHeigh) }}
      >
        Periksa Jawaban
      </Button>
    </ScrollView>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-around",
    alignItems: "center",
    paddingVertical: 10,
  },
  instructionContainer: {
    width: "100%",
    paddingHorizontal: 20,
    marginTop: 5,
    marginBottom: 5,
  },
  instructionText: {
    fontSize: RFValue(17, standardScreenHeigh),
    fontWeight: "bold",
    color: "#000000",
    textAlign: "left",
    lineHeight: RFValue(24, standardScreenHeigh),
  },
  questionSection: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  badgeContainer: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.greyDark,
    paddingVertical: 4,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  badgeText: {
    color: theme.colors.greyDark,
    fontSize: RFValue(14, standardScreenHeigh),
  },
  sentenceContainer: {
    width: "100%",
    paddingHorizontal: 15,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 60,
  },
  sentenceText: {
    fontSize: RFValue(17, standardScreenHeigh),
    color: "#000000",
    textAlign: "center",
    lineHeight: RFValue(28, standardScreenHeigh),
  },
  blankText: {
    fontSize: RFValue(17, standardScreenHeigh),
    color: "#475569",
    fontWeight: "bold",
  },
  filledText: {
    fontSize: RFValue(17, standardScreenHeigh),
    color: theme.colors.primary,
    fontWeight: "bold",
    textDecorationLine: "underline",
  },
  answerContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    width: width,
    paddingHorizontal: 10,
  },
  answer: {
    width: wp("42%"),
    height: wp("21%"),
    justifyContent: "center",
    alignItems: "center",
    margin: 8,
    padding: 10,
    borderRadius: 15,
  },
  selected: {
    borderStyle: "solid",
    borderWidth: 4,
    borderColor: theme.colors.accent,
  },
  textAnswer: {
    fontSize: RFValue(16, standardScreenHeigh),
    color: "#1E293B",
    textAlign: "center",
    fontWeight: "500",
  },
  hintContainer: {
    width: width - 40,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 12,
    padding: 8,
    marginTop: 14,
    shadowColor: "#D97706",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  hintButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  hintTitle: {
    fontSize: RFValue(13, standardScreenHeigh),
    fontWeight: "bold",
    color: "#B45309",
  },
  hintBody: {
    paddingTop: 8,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: "#FDE68A",
    marginTop: 6,
  },
});
