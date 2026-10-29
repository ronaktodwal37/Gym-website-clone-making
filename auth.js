import { auth, googleProvider, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signInWithPopup,
    sendPasswordResetEmail,
    onAuthStateChanged,
    signOut,
    updateProfile,
    getAdditionalUserInfo
} from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";

import {
    doc,
    getDoc,
    setDoc,
    collection,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.1.0/firebase-firestore.js";

// Modal elements
const modal = document.getElementById("authModal");
const loginBtn = document.getElementById("loginBtn");
const closeBtn = document.getElementById("closeAuth");
const backdrop = document.getElementById("authBackdrop");

const authForm = document.getElementById("authForm");
const authName = document.getElementById("authName");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authConfirm = document.getElementById("authConfirm");

const nameField = document.getElementById("nameField");
const confirmField = document.getElementById("confirmField");
const forgotBtn = document.getElementById("forgotPassword");
const googleBtn = document.getElementById("googleSignIn");
const submitBtn = document.getElementById("authSubmit");
const messageBox = document.getElementById("authMessage");

const showLoginBtn = document.getElementById("showLogin");
const showSignupBtn = document.getElementById("showSignup");
const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");

let currentMode = "login";
let currentUser = null;
let busy = false;

// Open and close modal
function openModal() {
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    clearMessage();
}

function closeModal() {
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    clearMessage();
}

loginBtn.addEventListener("click", async () => {
    if (currentUser) {
        try {
            await signOut(auth);
            showMessage("You have logged out successfully.", "success");
        } catch (error) {
            showMessage(getFriendlyError(error), "error");
        }
    } else {
        openModal();
    }
});

closeBtn.addEventListener("click", closeModal);
backdrop.addEventListener("click", closeModal);

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" &&
        modal.getAttribute("aria-hidden") === "false") {
        closeModal();
    }
});

// Messages
function showMessage(message, type = "error") {
    messageBox.textContent = message;
    messageBox.className = `auth-message ${type}`;
}

function clearMessage() {
    messageBox.textContent = "";
    messageBox.className = "auth-message";
}

function getFriendlyError(error) {
    const messages = {
        "auth/email-already-in-use":
            "This email is already registered. Please log in.",
        "auth/invalid-email":
            "Please enter a valid email address.",
        "auth/weak-password":
            "Please choose a stronger password.",
        "auth/invalid-credential":
            "Email or password is incorrect.",
        "auth/user-not-found":
            "No account found. Please sign up first.",
        "auth/wrong-password":
            "Email or password is incorrect.",
        "auth/popup-closed-by-user":
            "Google sign-in was cancelled.",
        "auth/popup-blocked":
            "Your browser blocked the popup. Allow popups and try again.",
        "auth/network-request-failed":
            "Network error. Check your internet connection.",
        "auth/too-many-requests":
            "Too many attempts. Please wait and try again.",
        "permission-denied":
            "Firestore access denied. Check your database security rules."
    };

    return messages[error.code] ||
        "Something went wrong. Please try again.";
}

// Switch between Login and Signup
function setMode(mode) {
    currentMode = mode;
    authForm.reset();
    clearMessage();

    const isSignup = mode === "signup";

    nameField.hidden = !isSignup;
    confirmField.hidden = !isSignup;

    authName.required = isSignup;
    authConfirm.required = isSignup;

    authPassword.autocomplete =
        isSignup ? "new-password" : "current-password";

    forgotBtn.hidden = isSignup;

    showLoginBtn.classList.toggle("active", !isSignup);
    showSignupBtn.classList.toggle("active", isSignup);

    authTitle.textContent =
        isSignup ? "Create Your Account" : "Welcome Back";

    authSubtitle.textContent = isSignup
        ? "Join Iron Peak and start your fitness journey."
        : "Sign in to continue your fitness journey.";

    submitBtn.textContent = isSignup ? "Create Account" : "Login";
}

showLoginBtn.addEventListener("click", () => setMode("login"));
showSignupBtn.addEventListener("click", () => setMode("signup"));

// Save the user's profile in Firestore
async function saveUserProfile(user, method, isNewUser = false) {
    const userRef = doc(db, "users", user.uid);
    const snapshot = await getDoc(userRef);

    const profile = {
        uid: user.uid,
        email: user.email || "",
        displayName: user.displayName || "",
        photoURL: user.photoURL || "",
        authProvider: method,
        lastLoginAt: serverTimestamp()
    };

    if (isNewUser || !snapshot.exists()) {
        profile.createdAt = serverTimestamp();
    }

    await setDoc(userRef, profile, { merge: true });

    // Keep a basic history of successful authentication events.
    await addDoc(collection(db, "users", user.uid, "loginEvents"), {
        event: isNewUser ? "signup" : "login",
        provider: method,
        timestamp: serverTimestamp()
    });
}

// Email / password login and signup
authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (busy) return;

    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (currentMode === "signup") {
        if (password !== authConfirm.value) {
            showMessage("Passwords do not match.", "error");
            return;
        }

        if (!authName.value.trim()) {
            showMessage("Please enter your full name.", "error");
            return;
        }
    }

    busy = true;
    submitBtn.disabled = true;
    googleBtn.disabled = true;
    submitBtn.textContent = "Please wait...";

    try {
        let credential;
        let isNewUser = false;

        if (currentMode === "signup") {
            credential = await createUserWithEmailAndPassword(
                auth, email, password
            );

            await updateProfile(credential.user, {
                displayName: authName.value.trim()
            });

            isNewUser = true;
        } else {
            credential = await signInWithEmailAndPassword(
                auth, email, password
            );
        }

        await saveUserProfile(
            credential.user,
            "password",
            isNewUser
        );

        closeModal();
    } catch (error) {
        console.error("Authentication error:", error);
        showMessage(getFriendlyError(error), "error");
    } finally {
        busy = false;
        submitBtn.disabled = false;
        googleBtn.disabled = false;
        submitBtn.textContent =
            currentMode === "signup" ? "Create Account" : "Login";
    }
});

// Google Sign-In
// Google Sign-In
googleBtn.addEventListener("click", async () => {
    if (busy) return;

    busy = true;
    googleBtn.disabled = true;
    submitBtn.disabled = true;

    try {
        const credential = await signInWithPopup(auth, googleProvider);
        const user = credential.user;
        const details = getAdditionalUserInfo(credential);
        const isNewUser = details?.isNewUser === true;

        await saveUserProfile(user, "google", isNewUser);
        closeModal();
    } catch (error) {
        console.error("Google sign-in error:", error);
        showMessage(getFriendlyError(error), "error");
    } finally {
        busy = false;
        googleBtn.disabled = false;
        submitBtn.disabled = false;
    }
});

// Forgot password
forgotBtn.addEventListener("click", async () => {
    const email = authEmail.value.trim();

    if (!email) {
        showMessage("Enter your email address first.", "error");
        authEmail.focus();
        return;
    }

    try {
        await sendPasswordResetEmail(auth, email);
        showMessage(
            "If an account exists for this address, a password reset email will be sent.",
            "success"
        );
    } catch (error) {
        showMessage(getFriendlyError(error), "error");
    }
});

// Keep the navbar in sync with Firebase login state
onAuthStateChanged(auth, (user) => {
    currentUser = user;

    if (user) {
        loginBtn.textContent = `Logout (${user.displayName || user.email || "User"})`;
        loginBtn.setAttribute("aria-label", "Log out of your account");
    } else {
        loginBtn.textContent = "Login / Sign Up";
        loginBtn.setAttribute("aria-label", "Login or create an account");
    }
});

// Start in login mode
setMode("login");

