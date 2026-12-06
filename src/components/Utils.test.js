import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import {
  addNote,
  deleteNote,
  restoreNote,
  signIn,
  signUp,
  subscribeToNotes,
  updateNote,
} from "./Utils";
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
} from "../firebase";

jest.mock("../firebase", () => ({
  __esModule: true,
  default: "db",
  getAuth: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
}));

jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  doc: jest.fn(),
  query: jest.fn(),
  orderBy: jest.fn(),
  onSnapshot: jest.fn(),
  addDoc: jest.fn(),
  setDoc: jest.fn(),
  deleteDoc: jest.fn(),
  Timestamp: { now: () => ({ seconds: 1700000000 }) },
}));

// Create React App resets every mock before each test, so the fakes are set up here.
beforeEach(() => {
  collection.mockImplementation((db, path) => ({ path }));
  doc.mockImplementation((db, path, id) => ({ path: `${path}/${id}` }));
  query.mockImplementation((source, ...constraints) => ({ source, constraints }));
  orderBy.mockImplementation((field, direction) => ({ field, direction }));
  addDoc.mockResolvedValue(undefined);
  setDoc.mockResolvedValue(undefined);
  deleteDoc.mockResolvedValue(undefined);
});

test("subscribeToNotes delivers notes with their ids and returns the unsubscribe function", () => {
  const unsubscribe = jest.fn();
  onSnapshot.mockImplementation((q, next) => {
    next({
      docs: [
        { id: "a", data: () => ({ title: "T", content: "C", createdTimestamp: 5 }) },
      ],
    });
    return unsubscribe;
  });
  const onNotes = jest.fn();

  expect(subscribeToNotes("u1", onNotes, jest.fn())).toBe(unsubscribe);
  expect(collection).toHaveBeenCalledWith("db", "users/u1/notes");
  expect(query).toHaveBeenCalledWith(
    { path: "users/u1/notes" },
    { field: "createdTimestamp", direction: "desc" }
  );
  expect(orderBy).toHaveBeenCalledWith("createdTimestamp", "desc");
  expect(onNotes).toHaveBeenCalledWith([
    { id: "a", title: "T", content: "C", createdTimestamp: 5 },
  ]);
});

test("subscribeToNotes reports listener errors", () => {
  const failure = new Error("Missing or insufficient permissions.");
  onSnapshot.mockImplementation((q, next, error) => {
    error(failure);
    return jest.fn();
  });
  const onError = jest.fn();

  subscribeToNotes("u1", jest.fn(), onError);

  expect(onError).toHaveBeenCalledWith(failure);
});

test("addNote saves the title, content and a timestamp", async () => {
  await addNote("u1", { title: "Shop", content: "Milk" });

  expect(addDoc).toHaveBeenCalledWith(
    { path: "users/u1/notes" },
    { title: "Shop", content: "Milk", createdTimestamp: 1700000000 }
  );
});

test("addNote passes a failed write on to the caller", async () => {
  addDoc.mockRejectedValueOnce(new Error("offline"));

  await expect(addNote("u1", { title: "Shop", content: "Milk" })).rejects.toThrow(
    "offline"
  );
});

test("updateNote saves the new text with a new timestamp", async () => {
  await updateNote("u1", "a", { title: "T2", content: "C2" });

  expect(setDoc).toHaveBeenCalledWith(
    { path: "users/u1/notes/a" },
    { title: "T2", content: "C2", createdTimestamp: 1700000000 }
  );
});

test("deleteNote deletes the note's document", async () => {
  await deleteNote("u1", "a");

  expect(deleteDoc).toHaveBeenCalledWith({ path: "users/u1/notes/a" });
});

test("restoreNote puts a deleted note back under its id with its original timestamp", async () => {
  await restoreNote("u1", { id: "a", title: "T", content: "C", createdTimestamp: 5 });

  expect(setDoc).toHaveBeenCalledWith(
    { path: "users/u1/notes/a" },
    { title: "T", content: "C", createdTimestamp: 5 }
  );
});

// Old versions of the app could save a note without a title or body field.
// Firestore refuses undefined, and throws before it returns a promise.
test("restoreNote writes a missing title or body back as empty text", async () => {
  await restoreNote("u1", { id: "a", content: "C", createdTimestamp: 5 });
  await restoreNote("u1", { id: "b", title: "T", createdTimestamp: 6 });

  expect(setDoc).toHaveBeenCalledWith(
    { path: "users/u1/notes/a" },
    { title: "", content: "C", createdTimestamp: 5 }
  );
  expect(setDoc).toHaveBeenCalledWith(
    { path: "users/u1/notes/b" },
    { title: "T", content: "", createdTimestamp: 6 }
  );
});

test("signIn signs in to Firebase Auth and passes on its result", () => {
  getAuth.mockReturnValue("auth");
  const result = Promise.resolve("credential");
  signInWithEmailAndPassword.mockReturnValue(result);

  expect(signIn("me@example.com", "hunter22")).toBe(result);
  expect(signInWithEmailAndPassword).toHaveBeenCalledWith("auth", "me@example.com", "hunter22");
});

test("signUp creates the account in Firebase Auth and passes on its result", () => {
  getAuth.mockReturnValue("auth");
  const result = Promise.resolve("credential");
  createUserWithEmailAndPassword.mockReturnValue(result);

  expect(signUp("new@example.com", "secret1")).toBe(result);
  expect(createUserWithEmailAndPassword).toHaveBeenCalledWith("auth", "new@example.com", "secret1");
  expect(signInWithEmailAndPassword).not.toHaveBeenCalled();
});
