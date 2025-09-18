// backend/state.js
let lastEmail = null;
let lastTs = 0;

module.exports = {
  setLastEmail(email) {
    lastEmail = String(email || "");
    lastTs = Date.now();
    console.log(
      `[STATE] setLastEmail: ${lastEmail} at ${new Date(lastTs).toISOString()}`
    );
  },
  getLastEmail() {
    return { email: lastEmail, ts: lastTs };
  },
  clearLastEmail() {
    lastEmail = null;
    lastTs = 0;
    console.log("[STATE] cleared lastEmail");
  },
};
