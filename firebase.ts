import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { getFirestore, doc, getDocFromCache } from "firebase/firestore";
import localConfig from "../../firebase-applet-config.json";

/**
 * JARVIS Neural Link Bridge
 * DIAGNOSTIC MODE: Forcing use of localConfig to bypass potentially stale environment variables.
 */
const firebaseConfig = {
  apiKey: localConfig.apiKey,
  authDomain: localConfig.authDomain,
  projectId: localConfig.projectId,
  storageBucket: localConfig.storageBucket,
  messagingSenderId: localConfig.messagingSenderId,
  appId: localConfig.appId,
  measurementId: localConfig.measurementId,
};

// Validate config with mask
console.log("[BRIDGE] Neural Project:", firebaseConfig.projectId);
console.log("[BRIDGE] API Key (masked):", firebaseConfig.apiKey ? `${firebaseConfig.apiKey.substring(0, 8)}...` : "MISSING");
if (!firebaseConfig.apiKey || firebaseConfig.apiKey.includes("TODO")) {
  console.warn("[BRIDGE] INVALID API KEY DETECTED. Core authorization will fail.");
}

const databaseId = localConfig.firestoreDatabaseId || "(default)";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, databaseId);
export const googleProvider = new GoogleAuthProvider();

// Standardize Google provider
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Connection Test
const testConnection = async () => {
  try {
    console.log("[CORE] Probing neural link connectivity...");
    await getDocFromCache(doc(db, '_internal', 'connectivity_check'));
  } catch (error: any) {
    if (error.message?.includes('the client is offline')) {
      console.error("CRITICAL: Jarvis neural core unreachable. Backend is offline.");
    }
  }
};
testConnection();

export const signInWithGoogle = async () => {
  try {
    console.log("[AUTH] Initiating biometric Google handshake...");
    const result = await signInWithPopup(auth, googleProvider);
    console.log("[AUTH] Handshake successful. Welcome, Administrator.");
    return result.user;
  } catch (error: any) {
    console.error("Authentication error:", error);
    // Specific error handling for API key issues
    if (error.code === 'auth/api-keys-are-not-supported-by-this-api') {
      console.error("CRITICAL ERROR: The Google Cloud project is restricting API Key access for Authentication. Please run 'set_up_firebase' again to reset the project state.");
    }
    throw error;
  }
};
