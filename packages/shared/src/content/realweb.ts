// The companion extension's practice drills happen in the child's real browser. When their results reach the
// game (as 'extension' events: labels and counts only), the town reacts with one short message each.
export const REAL_WEB: Record<string, { caught: string; fell: string }> = {
  kbc_lottery: { caught: 'You spotted a fake ₹25 lakh prize on the real web! 🏆', fell: 'That prize pop-up on the real web was a test. Real prizes never need a fee.' },
  fake_virus_alert: { caught: 'Fake virus alert on the real web? You didn\'t fall for it. 🛡️', fell: 'Websites can\'t scan your phone. That alert was a test.' },
  free_diamonds: { caught: 'Free diamonds on the real web? You knew it was a trap. 💎', fell: 'Nobody can "generate" game diamonds. That one was a test.' },
  lookalike_login: { caught: 'You spotted a look-alike login page on the real web. 👀', fell: 'That login page was a fake test. Always check the web address.' },
  sim_kyc_block: { caught: 'Fake "SIM blocked" message on the real web? Ignored. 👍', fell: 'Real SIM companies never ask for KYC by text link. That was a test.' },
  deepfake_invest_ad: { caught: 'You spotted a deepfake money ad on the real web. 🎭', fell: 'That famous face in the ad was fake. It was a test.' },
  stranger_request: { caught: 'A stranger\'s request on the real web? You said no. 🙅', fell: 'That friend request was a test. Strangers online stay strangers.' },
  viral_forward: { caught: 'You didn\'t forward the viral rumour on the real web. ✋', fell: 'That viral forward was a test. Check before you share.' },
  notify_spam: { caught: 'You blocked a spammy "Allow notifications" trick on the real web. 🔕', fell: 'That "Allow to prove you\'re human" was a test. Press Block next time.' },
  mod_apk: { caught: 'You discarded a "mod" app download on the real web. 🧹', fell: 'That mod app file was a test. Apps only from the Play Store.' },
  upi_collect: { caught: 'You spotted a UPI "enter PIN to receive" trick! 💸', fell: 'A PIN never receives money. That one was a test.' },
  fake_captcha: { caught: 'A fake "I\'m not a robot" asked you to paste a command. You didn\'t! 🤖', fell: 'Real robot checks never ask for keyboard shortcuts. That was a test.' },
  vote_hack: { caught: 'A "friend" asked you to log in to vote. You checked first. 🗳️', fell: 'That vote link was a test. Friends\' accounts can be hacked.' },
  screen_time_nudge: { caught: 'You took a screen break when Saathi asked. 🌿', fell: 'Long session today. A short break helps.' },
};
