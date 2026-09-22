import serviceConfig from "./cloudant";
// import PouchDB from "./pouchdb";

export default function getParticipantDB(dbname = "participants") {
  return new PouchDB(`${serviceConfig.url}/${dbname}`);
}
