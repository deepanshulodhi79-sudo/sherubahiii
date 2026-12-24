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
  } = req.body;

  if (!gmailId || !appPassword || !recipient || !subject || !message) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: gmailId.trim(),
        pass: appPassword.replace(/\s+/g, ""),
      },
    });

    const namePart = recipient.split("@")[0];
    const finalSubject = subject
      .replace(/\{\{name\}\}/g, namePart)
      .replace(/\{\{email\}\}/g, recipient);
    const finalBody = message
      .replace(/\{\{name\}\}/g, namePart)
      .replace(/\{\{email\}\}/g, recipient);

    const mailOptions = {
      from: senderName ? `"${senderName}" <${gmailId.trim()}>` : gmailId.trim(),
      to: recipient.trim(),
      subject: finalSubject,
      ...(isHtml ? { html: finalBody } : { text: finalBody }),
    };

    const info = await transporter.sendMail(mailOptions);
    return res.status(200).json({ success: true, id: info.messageId });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to send" });
  }
};
