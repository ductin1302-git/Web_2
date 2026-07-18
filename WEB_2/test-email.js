const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'phantin1302@gmail.com',
    pass: 'ohxt vgvo lywb wkiz' // No spaces might be needed, let's try exactly this string first
  }
});

const mailOptions = {
  from: 'phantin1302@gmail.com',
  to: 'phantin1302@gmail.com',
  subject: 'Test Email from Node',
  text: 'This is a test email to verify SMTP credentials.'
};

transporter.sendMail(mailOptions, function(error, info){
  if (error) {
    console.log("ERROR:", error);
    process.exit(1);
  } else {
    console.log('Email sent: ' + info.response);
    process.exit(0);
  }
});
