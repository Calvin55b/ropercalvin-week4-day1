
import { auth, db } from "./firebase.js";

import {
  doc,
  setDoc,
  updateDoc,
  increment
} from "firebase/firestore";

// Create a leaderboard entry
export async function createLeaderboardUser(username) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("You must be logged in!");
  }

  await setDoc(doc(db, "leaderboard", user.uid), {
    username: username,
    score: 0,
    uid: user.uid
  });
}

// Add points to the user's score
export async function addPoints(points) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("You must be logged in!");
  }

  await updateDoc(doc(db, "leaderboard", user.uid), {
    score: increment(points)
  });
}


import {
  collection,
  getDocs,
  query,
  orderBy,
  limit
} from "firebase/firestore";

export async function getLeaderboard() {
  const leaderboardRef = collection(db, "leaderboard");

  const q = query(
    leaderboardRef,
    orderBy("score", "desc"),
    limit(10)
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data()
  }));
}
