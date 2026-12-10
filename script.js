
import { initializeApp } from
  "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  onAuthStateChanged,
  signOut
} from
  "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  writeBatch
} from
  "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


// FIREBASE CONFIGURATION

const firebaseConfig = {
  apiKey: "AIzaSyD-WJOkJwbwqgH5cGExKlr0A-3tTiR84zs",
  authDomain: "al-ansar-live.firebaseapp.com",
  projectId: "al-ansar-live",
  storageBucket: "al-ansar-live.firebasestorage.app",
  messagingSenderId: "153373596098",
  appId: "1:153373596098:web:978bc80f2751a85e6f5e5b",
  measurementId: "G-E32FFLVVJC"
};


// INITIALIZE FIREBASE

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);


// ADMIN UID

const ADMIN_UID = "nvShkipuF7VGdThyBgBwZotpc822";


// HTML ELEMENTS

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");

const message = document.getElementById("message");
const authForms = document.getElementById("authForms");
const userPanel = document.getElementById("userPanel");

const userInfo = document.getElementById("userInfo");
const logoutBtn = document.getElementById("logoutBtn");


// SHOW MESSAGE

function showMessage(text, success = false) {
  message.textContent = text;
  message.style.color = success ? "#128c7e" : "#d93025";
}


// SWITCH LOGIN FORM

loginTab.addEventListener("click", () => {
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");

  loginTab.classList.add("active");
  signupTab.classList.remove("active");

  message.textContent = "";
});


// SWITCH SIGNUP FORM

signupTab.addEventListener("click", () => {
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");

  signupTab.classList.add("active");
  loginTab.classList.remove("active");

  message.textContent = "";
});


// SIGNUP

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value;

  const button = signupForm.querySelector("button");

  if (!name) {
    showMessage("Please enter your name.");
    return;
  }

  button.disabled = true;
  button.textContent = "Creating account...";

  try {
    const result = await createUserWithEmailAndPassword(
      auth, email, password
    );

    await updateProfile(result.user, {
      displayName: name
    });

    await setDoc(doc(db, "users", result.user.uid), {
      uid: result.user.uid,
      name: name,
      email: result.user.email,
      createdAt: serverTimestamp()
    });

    showMessage("Account created successfully!", true);
    signupForm.reset();

  } catch (error) {
    console.error("Signup error:", error);
    showMessage(error.message);

  } finally {
    button.disabled = false;
    button.textContent = "Create Account";
  }
});


// LOGIN
// LOGIN

console.log("LOGIN SCRIPT LOADED");

loginForm.addEventListener("submit", async (e) => {
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const button = loginForm.querySelector("button");

  button.disabled = true;
  button.textContent = "Logging in...";

  try {
    await signInWithEmailAndPassword(auth, email, password);

    showMessage("Login successful!", true);
    loginForm.reset();

  } catch (error) {
    console.error("Login error:", error);
    showMessage(error.message);

  } finally {
    button.disabled = false;
    button.textContent = "Login";
  }
});


// CHECK LOGIN STATUS

onAuthStateChanged(auth, (user) => {
  if (user) {
    authForms.classList.add("hidden");
    userPanel.classList.remove("hidden");

    userInfo.textContent =
      "Welcome, " + (user.displayName || user.email);

  } else {
    authForms.classList.remove("hidden");
    userPanel.classList.add("hidden");
  }
});


// LOGOUT

logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Logout error:", error);
    alert(error.message);
  }
});


// CHAT ELEMENTS

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");


// SEND CHAT MESSAGE

chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const user = auth.currentUser;
  const text = chatInput.value.trim();

  if (!user || !text) return;

  const sendBtn = document.getElementById("sendBtn");
  sendBtn.disabled = true;

  try {
    await addDoc(collection(db, "messages"), {
      text: text,
      senderId: user.uid,
      senderName: user.displayName || user.email,
      createdAt: serverTimestamp()
    });

    chatInput.value = "";

  } catch (error) {
    console.error("Message error:", error);
    alert("Message അയയ്ക്കാൻ കഴിഞ്ഞില്ല. Firestore Rules പരിശോധിക്കുക.");

  } finally {
    sendBtn.disabled = false;
    chatInput.focus();
  }
});


// MESSAGES LISTENER

let unsubscribeMessages = null;

onAuthStateChanged(auth, (user) => {

  if (unsubscribeMessages) {
    unsubscribeMessages();
    unsubscribeMessages = null;
  }

  if (!user) {
    chatMessages.replaceChildren();
    return;
  }

  let messagesQuery;

  if (user.uid === ADMIN_UID) {
    messagesQuery = query(
      collection(db, "messages"),
      orderBy("createdAt", "asc")
    );
  } else {
    messagesQuery = query(
      collection(db, "messages"),
      where("senderId", "==", user.uid),
      orderBy("createdAt", "asc")
    );
  }

  unsubscribeMessages = onSnapshot(
    messagesQuery,

    (snapshot) => {
      chatMessages.replaceChildren();

      if (snapshot.empty) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "chat-placeholder";
        emptyMessage.textContent = "No messages yet. Say hello!";
        chatMessages.appendChild(emptyMessage);
        return;
      }

      snapshot.forEach((messageDoc) => {
        const data = messageDoc.data();

        const messageBox = document.createElement("div");
        messageBox.className = "chat-message";

        const sender = document.createElement("strong");
        sender.textContent = data.senderName || "User";

        const messageText = document.createElement("p");
        messageText.textContent = data.text || "";

        messageBox.append(sender, messageText);

        if (data.createdAt) {
          const time = document.createElement("small");
          time.className = "chat-time";
          time.textContent = data.createdAt.toDate().toLocaleString();
          messageBox.appendChild(time);
        }

        chatMessages.appendChild(messageBox);
      });

      chatMessages.scrollTop = chatMessages.scrollHeight;
    },

    (error) => {
      console.error("Messages loading error:", error);
      chatMessages.textContent =
        "Messages load ആയില്ല. Firestore Rules പരിശോധിക്കുക.";
    }
  );
});


// WASTE REPORT SYSTEM

const wasteReportForm =
  document.getElementById("wasteReportForm");

const reportMessage =
  document.getElementById("reportMessage");

wasteReportForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const user = auth.currentUser;

  if (!user) {
    reportMessage.textContent = "ആദ്യം Login ചെയ്യുക.";
    return;
  }

  const location =
    document.getElementById("reportLocation").value.trim();

  const details =
    document.getElementById("reportDetails").value.trim();

  const reportBtn =
    document.getElementById("reportBtn");

  if (!location || location.length > 140 || details.length > 700) {
    reportMessage.textContent = "വിവരങ്ങൾ ശരിയായി നൽകുക.";
    return;
  }

  reportBtn.disabled = true;
  reportBtn.textContent = "Sending...";

  try {
    await addDoc(collection(db, "wasteReports"), {
      location: location,
      details: details,
      photoUrl: "",
      status: "pending",
      createdAt: serverTimestamp(),
      reporterId: user.uid,
      reporterName: user.displayName || user.email
    });

    wasteReportForm.reset();

    reportMessage.textContent =
      "റിപ്പോർട്ട് വിജയകരമായി അയച്ചു! നന്ദി.";

  } catch (error) {
    console.error("Waste report error:", error);
    reportMessage.textContent =
      "റിപ്പോർട്ട് അയയ്ക്കാൻ കഴിഞ്ഞില്ല. Rules പരിശോധിക്കുക.";

  } finally {
    reportBtn.disabled = false;
    reportBtn.textContent = "Report Waste";
  }
});


// STUDENT NOTIFICATIONS

const notificationsList =
  document.getElementById("notificationsList");

let unsubscribeNotifications = null;

onAuthStateChanged(auth, (user) => {

  if (unsubscribeNotifications) {
    unsubscribeNotifications();
    unsubscribeNotifications = null;
  }

  notificationsList.replaceChildren();

  if (!user) {
    notificationsList.textContent = "Login ചെയ്താൽ Notifications കാണാം.";
    return;
  }

  const notificationsQuery = query(
    collection(db, "notifications"),
    where("userId", "==", user.uid)
  );

  unsubscribeNotifications = onSnapshot(
    notificationsQuery,

    (snapshot) => {
      notificationsList.replaceChildren();

      if (snapshot.empty) {
        notificationsList.textContent =
          "ഇപ്പോൾ പുതിയ Notifications ഇല്ല.";
        return;
      }

      const notificationDocs = [...snapshot.docs].sort((a, b) => {
        const dateA = a.data().createdAt?.toMillis() || 0;
        const dateB = b.data().createdAt?.toMillis() || 0;
        return dateB - dateA;
      });

      notificationDocs.forEach((notificationDoc) => {
        const data = notificationDoc.data();

        const card = document.createElement("div");
        card.className = "notification-card";

        const title = document.createElement("h3");
        title.textContent = "🔔 " + (data.title || "Notification");

        const text = document.createElement("p");
        text.textContent = data.message || "";

        card.append(title, text);

        if (data.createdAt) {
          const date = document.createElement("small");
          date.textContent =
            data.createdAt.toDate().toLocaleString();
          card.appendChild(date);
        }

        if (data.read === false) {
          const readBtn = document.createElement("button");
          readBtn.textContent = "Mark as Read";

          readBtn.addEventListener("click", async () => {
            readBtn.disabled = true;

            try {
              await updateDoc(
                doc(db, "notifications", notificationDoc.id),
                { read: true }
              );

            } catch (error) {
              console.error("Notification update error:", error);
              alert("Notification update ചെയ്യാൻ കഴിഞ്ഞില്ല.");
              readBtn.disabled = false;
            }
          });

          card.appendChild(readBtn);

        } else {
          const readStatus = document.createElement("strong");
          readStatus.textContent = "✅ Read";
          card.appendChild(readStatus);
        }

        notificationsList.appendChild(card);
      });
    },

    (error) => {
      console.error("Notifications error:", error);
      notificationsList.textContent =
        "Notifications load ആയില്ല. Firestore Rules പരിശോധിക്കുക.";
    }
  );
});


// ADMIN WASTE DASHBOARD

const adminWastePanel =
  document.getElementById("adminWastePanel");

const wasteReportsList =
  document.getElementById("wasteReportsList");

const totalReports = document.getElementById("totalReports");
const pendingReports = document.getElementById("pendingReports");
const resolvedReports = document.getElementById("resolvedReports");

let unsubscribeWasteReports = null;


// ADMIN LOGIN CHECK

onAuthStateChanged(auth, (user) => {

  if (unsubscribeWasteReports) {
    unsubscribeWasteReports();
    unsubscribeWasteReports = null;
  }

  if (!user || user.uid !== ADMIN_UID) {
    adminWastePanel.classList.add("hidden");
    wasteReportsList.replaceChildren();

    totalReports.textContent = "0";
    pendingReports.textContent = "0";
    resolvedReports.textContent = "0";

    return;
  }

  adminWastePanel.classList.remove("hidden");

  const reportsQuery = query(
    collection(db, "wasteReports"),
    orderBy("createdAt", "desc")
  );

  unsubscribeWasteReports = onSnapshot(
    reportsQuery,

    (snapshot) => {

      wasteReportsList.replaceChildren();

      const total = snapshot.size;

      const pending = snapshot.docs.filter(
        report => report.data().status === "pending"
      ).length;

      const resolved = snapshot.docs.filter(
        report => report.data().status === "resolved"
      ).length;

      totalReports.textContent = total;
      pendingReports.textContent = pending;
      resolvedReports.textContent = resolved;

      if (snapshot.empty) {
        wasteReportsList.textContent =
          "ഇതുവരെ റിപ്പോർട്ടുകൾ ലഭിച്ചിട്ടില്ല.";
        return;
      }

      snapshot.forEach((reportDoc) => {
        const data = reportDoc.data();

        const card = document.createElement("div");
        card.className = "chat-message";

        const location = document.createElement("h3");
        location.textContent = "📍 " + data.location;

        const details = document.createElement("p");
        details.textContent =
          data.details || "വിവരങ്ങൾ നൽകിയിട്ടില്ല";

        const status = document.createElement("p");
        status.textContent = "Status: " + data.status;

        card.append(location, details, status);

        if (data.reporterName) {
          const reporter = document.createElement("small");
          reporter.textContent =
            "Reported by: " + data.reporterName;
          card.appendChild(reporter);
        }

        if (data.createdAt) {
          const date = document.createElement("small");
          date.textContent =
            data.createdAt.toDate().toLocaleString();
          card.appendChild(date);
        }


        // MARK RESOLVED AND NOTIFY STUDENT

        if (data.status === "pending") {

          const resolveBtn = document.createElement("button");
          resolveBtn.textContent = "Mark Resolved";

          resolveBtn.addEventListener("click", async () => {

            resolveBtn.disabled = true;
            resolveBtn.textContent = "Updating...";

            try {

              if (!data.reporterId) {
                throw new Error("Report അയച്ച വിദ്യാർത്ഥിയുടെ ID ലഭ്യമല്ല.");
              }

              const batch = writeBatch(db);

              const reportRef = doc(
                db, "wasteReports", reportDoc.id
              );

              const notificationRef = doc(
                collection(db, "notifications")
              );

              // Update report status
              batch.update(reportRef, {
                status: "resolved"
              });

              // Create student notification
              batch.set(notificationRef, {
                userId: data.reporterId,
                title: "Report Resolved",
                message:
                  `നിങ്ങൾ അയച്ച "${data.location}" എന്ന സ്ഥലത്തെ മാലിന്യ റിപ്പോർട്ട് പരിഹരിച്ചു.`,
                reportId: reportDoc.id,
                read: false,
                createdAt: serverTimestamp()
              });

              // Save both changes together
              await batch.commit();

            } catch (error) {
              console.error("Update error:", error);

              alert(
                "Status മാറ്റാൻ കഴിഞ്ഞില്ല. Rules പരിശോധിക്കുക."
              );

              resolveBtn.disabled = false;
              resolveBtn.textContent = "Mark Resolved";
            }
          });

          card.appendChild(resolveBtn);

        } else {

          const completed = document.createElement("strong");
          completed.textContent = "✅ Resolved";
          card.appendChild(completed);
        }

        wasteReportsList.appendChild(card);
      });
    },

    (error) => {
      console.error("Waste reports error:", error);

      wasteReportsList.textContent =
        "Reports load ആയില്ല. Firestore Rules പരിശോധിക്കുക.";
    }
  );
});


// ===================================
// PRIVATE CHAT SYSTEM
// ===================================

const privateChatForm =
  document.getElementById("privateChatForm");

const privateChatInput =
  document.getElementById("privateChatInput");

const privateChatMessages =
  document.getElementById("privateChatMessages");

const privateChatTitle =
  document.getElementById("privateChatTitle");

const privateChatStatus =
  document.getElementById("privateChatStatus");

const adminStudentList =
  document.getElementById("adminStudentList");

const studentsList =
  document.getElementById("studentsList");

const privateChatSendBtn =
  document.getElementById("privateChatSendBtn");

let selectedStudentId = null;
let selectedStudentName = "";
let unsubscribePrivateMessages = null;
let unsubscribeStudents = null;

// Open a student's private conversation
function openPrivateChat(studentId, studentName) {
  selectedStudentId = studentId;
  selectedStudentName = studentName;

  privateChatTitle.textContent =
    "Private Chat: " + studentName;

  privateChatMessages.replaceChildren();
  privateChatStatus.textContent = "";
  privateChatSendBtn.disabled = false;

  if (unsubscribePrivateMessages) {
    unsubscribePrivateMessages();
    unsubscribePrivateMessages = null;
  }

  const privateMessagesQuery = query(
    collection(db, "privateMessages", studentId, "messages"),
    orderBy("createdAt", "asc")
  );

  unsubscribePrivateMessages = onSnapshot(
    privateMessagesQuery,
    (snapshot) => {
      privateChatMessages.replaceChildren();

      if (snapshot.empty) {
        privateChatMessages.textContent =
          "No private messages yet.";
        return;
      }

      snapshot.forEach((messageDoc) => {
        const data = messageDoc.data();

        const box = document.createElement("div");
        box.className = "chat-message";

        const sender = document.createElement("strong");
        sender.textContent = data.senderName || "User";

        const text = document.createElement("p");
        text.textContent = data.text || "";

        box.append(sender, text);

        if (data.createdAt) {
          const time = document.createElement("small");
          time.textContent =
            data.createdAt.toDate().toLocaleString();
          box.appendChild(time);
        }

        privateChatMessages.appendChild(box);
      });

      privateChatMessages.scrollTop =
        privateChatMessages.scrollHeight;
    },
    (error) => {
      console.error("Private chat error:", error);
      privateChatMessages.textContent =
        "Private messages load ആയില്ല. Rules പരിശോധിക്കുക.";
    }
  );
}

// Send a private message
privateChatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const user = auth.currentUser;
  const text = privateChatInput.value.trim();

  if (!user || !selectedStudentId || !text) return;

  privateChatSendBtn.disabled = true;

  try {
    await addDoc(
      collection(
        db,
        "privateMessages",
        selectedStudentId,
        "messages"
      ),
      {
        text: text,
        senderId: user.uid,
        senderName: user.displayName || user.email,
        createdAt: serverTimestamp()
      }
    );

    privateChatInput.value = "";
    privateChatStatus.textContent = "Message sent!";
  } catch (error) {
    console.error("Private message send error:", error);
    privateChatStatus.textContent =
      "Message അയയ്ക്കാൻ കഴിഞ്ഞില്ല. Rules പരിശോധിക്കുക.";
  } finally {
    privateChatSendBtn.disabled = false;
    privateChatInput.focus();
  }
});

// Login status for private chat
onAuthStateChanged(auth, (user) => {
  if (unsubscribePrivateMessages) {
    unsubscribePrivateMessages();
    unsubscribePrivateMessages = null;
  }

  if (unsubscribeStudents) {
    unsubscribeStudents();
    unsubscribeStudents = null;
  }

  selectedStudentId = null;
  selectedStudentName = "";

  studentsList.replaceChildren();
  privateChatMessages.replaceChildren();

  if (!user) {
    privateChatTitle.textContent = "Login to use Private Chat";
    privateChatStatus.textContent = "";
    adminStudentList.classList.add("hidden");
    privateChatSendBtn.disabled = true;
    return;
  }

  if (user.uid === ADMIN_UID) {
    adminStudentList.classList.remove("hidden");
    privateChatTitle.textContent =
      "Select a student to start chatting.";

    privateChatSendBtn.disabled = true;

    unsubscribeStudents = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        studentsList.replaceChildren();

        snapshot.forEach((studentDoc) => {
          const student = studentDoc.data();

          if (student.uid === ADMIN_UID) return;

          const studentBtn = document.createElement("button");
          studentBtn.type = "button";
          studentBtn.textContent =
            student.name || student.email || student.uid;

          studentBtn.addEventListener("click", () => {
            openPrivateChat(
              student.uid,
              student.name || student.email || "Student"
            );
          });

          studentsList.appendChild(studentBtn);
        });

        if (studentsList.children.length === 0) {
          studentsList.textContent = "No students found.";
        }
      },
      (error) => {
        console.error("Students loading error:", error);
        studentsList.textContent =
          "Students load ആയില്ല. Users Rules പരിശോധിക്കുക.";
      }
    );

  } else {
    adminStudentList.classList.add("hidden");

    openPrivateChat(
      user.uid,
      user.displayName || user.email || "Student"
    );
  }
});












