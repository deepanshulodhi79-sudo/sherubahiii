const nodemailer = require("nodemailer");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const {
    senderName,
    gmailId,
    appPassword,
    subject,
    message,
    recipient,
    isHtml,
    replyTo,
  } = req.body;

  if (!gmailId || !appPassword || !recipient || !subject || !message) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const cleanGmail = gmailId.trim().toLowerCase();
    const cleanPass = appPassword.replace(/\s+/g, "");
    const cleanRecipient = recipient.trim().toLowerCase();

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: cleanGmail,
        pass: cleanPass,
      },
    });

    const namePart = cleanRecipient.split("@")[0].replace(/[._-]+/g, " ");
    const personalize = (str) =>
      str
        .replace(/\{\{name\}\}/g, namePart)
        .replace(/\{\{email\}\}/g, cleanRecipient);

    const mailOptions = {
      from: senderName
        ? `"${senderName.replace(/"/g, "")}" <${cleanGmail}>`
        : cleanGmail,
      to: cleanRecipient,
      replyTo: (replyTo || cleanGmail).trim(),
      subject: personalize(subject).trim(),
      ...(isHtml
        ? { html: personalize(message).trim() }
        : { text: personalize(message).trim() }),
    };

    const info = await transporter.sendMail(mailOptions);
    return res.status(200).json({ success: true, id: info.messageId });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to send" });
  }
};
