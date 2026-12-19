import { getDatabase } from "firebase-admin/database";
let db;
export const getDb = () => (db ||= getDatabase());

/* function getDb() {db = db || getDatabase();
  return db;
}
//export { getDb };*/