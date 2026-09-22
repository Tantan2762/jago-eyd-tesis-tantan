// import PouchDB from '@craftzdog/pouchdb-core-react-native'
// import HttpPouch from 'pouchdb-adapter-http'
// import mapreduce from 'pouchdb-mapreduce'
// import find from "pouchdb-find"
import * as SQLite from "expo-sqlite";
// import SQLiteAdapterFactory from 'pouchdb-adapter-react-native-sqlite'

const SQLiteAdapter = SQLiteAdapterFactory(SQLite);

// export default PouchDB.plugin(HttpPouch)
//   .plugin(mapreduce)
//   .plugin(find)
//   .plugin(SQLiteAdapter);
