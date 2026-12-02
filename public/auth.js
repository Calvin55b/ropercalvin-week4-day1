import { doc, setDoc } from "firebase/firestore";
const userCredential = await createUserWithEmailAndPassword(
  auth,
  email,
  password
);

const user = userCredential.user;

await setDoc(doc(db, "users", user.uid), {
  email: user.email,
  score: 0,
  gamesPlayed: 0,
  upgrades: []
});