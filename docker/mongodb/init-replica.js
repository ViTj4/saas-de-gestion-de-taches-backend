  // Bootstrap idempotent : initialiser le replica set avant les transactions Prisma.
const admin = db.getSiblingDB("admin");
try {
  const status = admin.runCommand({ replSetGetStatus: 1 });
  if (status.ok !== 1) throw status;
} catch (error) {
  if (error.code !== 94 && error.codeName !== "NotYetInitialized") throw error;
  const result = admin.runCommand({
    replSetInitiate: {
      _id    : "rs0",
      members: [{ _id: 0, host: "mongodb:27017" }],
    },
  });
  if (result.ok !== 1) throw new Error("Impossible d'initialiser le replica set");
}

let primary = false;
for (let attempt = 0; attempt < 60; attempt++) {
  if (admin.runCommand({ hello: 1 }).isWritablePrimary) {
    primary = true;
    break;
  }
  sleep(1000);
}
if (!primary) throw new Error("MongoDB n'est pas devenu primaire dans le delai imparti");

const application = db.getSiblingDB("abricot");
if (!application.getUser("abricot")) {
  application.createUser({
    user : "abricot",
    pwd  : process.env.MONGO_APP_PASSWORD,
    roles: [{ role: "readWrite", db: "abricot" }],
  });
}
print("Replica set rs0 et utilisateur applicatif prets.");
