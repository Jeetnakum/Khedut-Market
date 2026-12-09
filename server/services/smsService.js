const axios = require('axios');

const isConfigured = (val) => {
  if (!val) return false;
  const trimmed = String(val).trim();
  return (
    trimmed.length > 6 &&
    !trimmed.startsWith('your_') &&
    !trimmed.startsWith('YOUR_')
  );
};

async function sendViaFast2Sms(cleanMobile, otp) {
  const apiKey = process.env.FAST2SMS_API_KEY.trim();
  const route = process.env.FAST2SMS_ROUTE || 'q';
  const message = `Your KisanBazaar verification OTP is ${otp}. Valid for 5 minutes. Do not share with anyone.`;

  const payload =
    route === 'otp'
      ? { route: 'otp', variables_values: otp, numbers: cleanMobile }
      : { route: 'q', message, language: 'english', flash: 0, numbers: cleanMobile };

  try {
    const { data } = await axios.post('https://www.fast2sms.com/dev/bulkV2', payload, {
      headers: {
        authorization: apiKey,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });
    if (data?.return === true) {
      return { sent: true, provider: 'fast2sms', requestId: data.request_id };
    }
    throw new Error(data?.message?.[0] || data?.message || 'Fast2SMS delivery failed');
  } catch (err) {
    const msg = err.response?.data?.message?.[0] || err.response?.data?.message || err.message;
    throw new Error(msg);
  }
}

async function sendViaTwilio(cleanMobile, otp) {
  const sid = process.env.TWILIO_ACCOUNT_SID.trim();
  const token = process.env.TWILIO_AUTH_TOKEN.trim();
  const from = process.env.TWILIO_PHONE_NUMBER.trim();
  const auth = Buffer.from(`${sid}:${token}`).toString('base64');

  const params = new URLSearchParams();
  params.append('To', `+91${cleanMobile}`);
  params.append('From', from);
  params.append('Body', `KisanBazaar: Your login OTP is ${otp}. Valid for 5 minutes.`);

  try {
    const { data } = await axios.post(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      params.toString(),
      {
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        timeout: 10000,
      }
    );
    return { sent: true, provider: 'twilio', sid: data?.sid };
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    throw new Error(`Twilio: ${msg}`);
  }
}

async function sendVia2Factor(cleanMobile, otp) {
  const apiKey = process.env.TWOFACTOR_API_KEY.trim();
  const channel = (process.env.TWOFACTOR_CHANNEL || 'sms').toLowerCase() === 'voice' ? 'VOICE' : 'SMS';
  const rawTemplate = (process.env.TWOFACTOR_TEMPLATE_NAME || '').trim();
  const hasCustomTemplate =
    rawTemplate && !rawTemplate.startsWith('your_') && !rawTemplate.startsWith('YOUR_');

  const formattedPhone = channel === 'VOICE' ? cleanMobile : `+91${cleanMobile}`;
  const basePath = `https://2factor.in/API/V1/${apiKey}/${channel}/${formattedPhone}/${otp}`;
  const url = hasCustomTemplate && channel === 'SMS'
    ? `${basePath}/${encodeURIComponent(rawTemplate)}`
    : basePath;

  try {
    const { data } = await axios.get(url, { timeout: 10000 });
    if (data?.Status === 'Success') {
      return { sent: true, provider: `2factor-${channel.toLowerCase()}`, messageId: data.Details };
    }
    throw new Error(data?.Details || '2Factor OTP delivery failed');
  } catch (err) {
    const gatewayMsg = err.response?.data?.Details || err.response?.data?.message || err.message;
    throw new Error(gatewayMsg);
  }
}

/**
 * Send real OTP SMS:
 * Priority:
 * 1. If Twilio credentials are configured -> Twilio (Real SMS without Indian DLT)
 * 2. If Fast2SMS API Key is configured -> Fast2SMS (Real SMS via Quick/OTP route)
 * 3. If 2Factor API Key is configured -> 2Factor (SMS with DLT template, else Voice OTP fallback)
 */
exports.sendOtpSms = async (mobile, otp) => {
  const cleanMobile = String(mobile).replace(/\D/g, '').slice(-10);

  if (
    isConfigured(process.env.TWILIO_ACCOUNT_SID) &&
    isConfigured(process.env.TWILIO_AUTH_TOKEN) &&
    isConfigured(process.env.TWILIO_PHONE_NUMBER)
  ) {
    return sendViaTwilio(cleanMobile, otp);
  }

  if (isConfigured(process.env.FAST2SMS_API_KEY)) {
    return sendViaFast2Sms(cleanMobile, otp);
  }

  if (isConfigured(process.env.TWOFACTOR_API_KEY)) {
    return sendVia2Factor(cleanMobile, otp);
  }

  return { sent: false, provider: 'dev_console' };
};
