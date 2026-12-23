// Local demonstration only: never transmit student or staff mail.
async function sendEmail() {
  return { messageId: 'local-demo' };
}
module.exports = { sendEmail };
