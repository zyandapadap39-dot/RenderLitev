// Only publish verified, live, card-only Stripe Payment Links for recurring PHP prices.
// Set renewalNoticeDays after enabling Stripe's upcoming renewal emails for 2 days.
// Keep all credentials off GitHub Pages.
const billing = {
  renewalNoticeDays: null,
  links: { 100: "", 250: "" },
};

// Use only reusable, verified merchant checkout links with fixed one-time PHP
// amounts. No credentials or links from URL parameters belong in this config.
const cardCheckout = {
  origin: "",
  links: { 50: "", 150: "", 500: "" },
};

function cardLink(amount) {
  const link = cardCheckout.links[amount];
  if (!link || !cardCheckout.origin) return null;
  try {
    const url = new URL(link);
    if (
      url.protocol === "https:" &&
      url.origin === cardCheckout.origin &&
      !url.username && !url.password &&
      url.pathname !== "/"
    ) {
      return url.href;
    }
  } catch {
    // An invalid or incomplete configuration must leave checkout disabled.
  }
  return null;
}

const byId = (id) => document.getElementById(id);
const selected = (name) =>
  document.querySelector(`input[name="${name}"]:checked`).value;
const number = byId("number").textContent.replace(/\s/g, "");
const copy = byId("copy");
const checkout = byId("checkout");
const payOnce = byId("pay-once");
const cardInput = byId("card-option").querySelector("input");
const params = new URLSearchParams(location.search);
const previewCard = params.get("method") === "card";
const cardLinks = Array.from(document.querySelectorAll('input[name="once"]'),
  (option) => cardLink(option.value)
);
const cardsReady = cardLinks.every(Boolean) && new Set(cardLinks).size === cardLinks.length;
const showCards = cardsReady || previewCard;
byId("card-option").hidden = !showCards;
if (cardsReady) byId("use-card").textContent = "Use a card instead";
cardInput.disabled = !showCards;
byId("methods").querySelector(".options").classList.toggle("with-card", showCards);
let timer;

function update() {
  const monthly = selected("plan") === "monthly";
  const bank = !monthly && selected("method") === "bank";
  const oneCard = !monthly && showCards && cardInput.checked;
  const amount = selected(monthly ? "monthly" : "once");
  for (const id of ["once", "methods"]) byId(id).hidden = monthly;
  for (const id of ["monthly", "billing", "card"]) byId(id).hidden = !monthly;
  byId("transfer").hidden = monthly || oneCard;
  byId("one-time-card").hidden = !oneCard;
  byId("card-summary").hidden = !oneCard;
  byId("use-card").hidden = !bank || !showCards;
  byId("bank").hidden = !bank;
  byId("gcash").hidden = monthly || bank || oneCard;
  byId("status").textContent = "";
  byId("payment").textContent = monthly
    ? `₱${amount} per month`
    : oneCard
      ? "One-time sponsorship"
      : `Send ₱${amount} once`;
  payOnce.disabled = true;
  checkout.removeAttribute("href");
  if (monthly) {
    const link = billing.links[amount];
    const available =
      billing.renewalNoticeDays === 2 &&
      /^https:\/\/buy\.stripe\.com\/[a-zA-Z0-9]+$/.test(link);
    byId("ready").hidden = !available;
    byId("pending").hidden = available;
    if (available) checkout.href = link;
    byId("terms").textContent = available
      ? `Your card will be charged ₱${amount} each month. You'll receive an email two days before each renewal.`
      : "Monthly sponsorships will renew automatically. Sponsors will receive an email two days before each renewal.";
    return;
  }

  if (oneCard) {
    byId("card-tier").textContent = document.querySelector(
      'input[name="once"]:checked + span small'
    ).textContent;
    byId("card-total").textContent = `₱${amount}`;
    payOnce.querySelector("span").textContent = `Pay ₱${amount} by card`;
    payOnce.disabled = !(cardsReady && cardLink(amount));
    byId("card-notice").textContent = payOnce.disabled
      ? "Preview only. Card payments aren’t available yet. You can use GCash or bank transfer now."
      : "Enter your card details and confirm the amount on the payment provider’s secure checkout page.";
    return;
  }

  byId("receiver").textContent = bank ? "GCash account number" : "GCash number";
  byId("bank-amount").textContent = `₱${amount}`;
  const file = `qr-${amount}.png`;
  byId("qr").alt = `GCash QR for ₱${amount}`;
  byId("qr").src = file;
  byId("save").href = file;
  byId("save").download = `RenderLite-${amount}.png`;
}

if (params.get("plan") === "monthly") {
  document.querySelector('input[value="monthly"]').checked = true;
} else if (previewCard) {
  cardInput.checked = true;
}
document.querySelector(".plans").addEventListener("change", update);
byId("use-card").addEventListener("click", () => {
  cardInput.checked = true;
  update();
  cardInput.focus();
});
payOnce.addEventListener("click", () => {
  if (!cardsReady || selected("plan") !== "one-time" || !cardInput.checked) return;
  const link = cardLink(selected("once"));
  if (link) location.assign(link);
});
byId("switch").addEventListener("click", () => {
  const once = document.querySelector('input[value="one-time"]');
  once.checked = true;
  update();
  once.focus();
});
copy.addEventListener("click", async () => {
  const text = copy.querySelector("span");
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText(number);
    text.textContent = "Number copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(byId("number"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    text.textContent = "Copy selected number";
  }
  byId("status").textContent = text.textContent;
  timer = setTimeout(() => {
    text.textContent = "Copy number";
  }, 2000);
});
update();
byId("choices").hidden = false;
copy.hidden = false;
window.addEventListener("pageshow", update);
