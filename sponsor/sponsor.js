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
const transfer = byId("transfer");
const number = byId("number").textContent.replace(/\s/g, "");
const copy = byId("copy");
const checkout = byId("checkout");
const payOnce = byId("pay-once");
const cardInput = byId("card-option").querySelector("input");
const params = new URLSearchParams(location.search);
const previewCard = params.get("method") === "card";
const cardLinks = Array.from(
  document.querySelectorAll('input[name="once"]'),
  (option) => cardLink(option.value)
);
const cardsReady =
  cardLinks.every(Boolean) && new Set(cardLinks).size === cardLinks.length;
let timer;

function showCardMethod() {
  byId("card-option").hidden = false;
  cardInput.disabled = false;
}

function monthlyLink(amount) {
  const link = billing.links[amount];
  return billing.renewalNoticeDays === 2 &&
    /^https:\/\/buy\.stripe\.com\/[a-zA-Z0-9]+$/.test(link)
    ? link : null;
}

function updateCardSummary(monthly, amount, tier) {
  byId("card-tier").textContent = tier;
  byId("cycle").textContent = monthly ? "Monthly" : "One-time";
  byId("card-total").textContent = `₱${amount}`;
  byId("total-label").textContent = monthly ? "Monthly total" : "Total";
  byId("payment").textContent = "Sponsorship summary";

  let available;
  if (monthly) {
    const link = monthlyLink(amount);
    available = Boolean(link);
    byId("ready").hidden = !available;
    byId("pending").hidden = available;
    if (available) checkout.href = link;
    byId("terms").textContent = available
      ? `Your card will be charged ₱${amount} each month. You'll receive an email two days before each renewal.`
      : "Planned monthly billing includes an email reminder two days before each automatic renewal.";
    byId("subscribe").textContent = `Subscribe for ₱${amount} / month`;
  } else {
    available = cardsReady && Boolean(cardLink(amount));
    payOnce.disabled = !available;
    payOnce.querySelector("span").textContent = `Pay ₱${amount} by card`;
    byId("terms").textContent = "This is a one-time contribution. There’s no automatic renewal.";
    byId("card-notice").textContent = available
      ? "Review the amount and confirm your payment at checkout."
      : "Card payments aren’t available yet. You can sponsor RenderLite with GCash or a bank transfer.";
  }

  // Preview fields are static illustrations. Never show them in an active checkout.
  for (const id of ["billing-example", "card-example", "preview-hint"]) {
    byId(id).hidden = available;
  }
  byId("hosted-hint").hidden = !available;
  byId("switch").hidden = available;
  byId("switch").textContent = monthly ? "View one-time options" : "Switch to GCash";
}

function update() {
  const monthly = selected("plan") === "monthly";
  const bank = !monthly && selected("method") === "bank";
  const oneCard = !monthly && !cardInput.disabled && cardInput.checked;
  const card = monthly || oneCard;
  const group = monthly ? "monthly" : "once";
  const amount = selected(group);
  const tier = document.querySelector(
    `input[name="${group}"]:checked + span small`
  ).textContent.trim();
  byId("scan-symbol").toggleAttribute("hidden", card || bank);
  byId("bank-symbol").toggleAttribute("hidden", !bank);
  byId("card-symbol").toggleAttribute("hidden", !card);
  byId("payment-caption").textContent = `${tier} · One-time`;
  byId("payment-caption").hidden = card;
  byId("pay-amount").textContent = `₱${amount}`;
  byId("pay-amount").hidden = card;
  for (const id of ["once", "methods"]) byId(id).hidden = monthly;
  for (const id of ["monthly", "monthly-method", "card"]) byId(id).hidden = !monthly;
  // Use the same manual number and copy action in both payment methods.
  transfer.hidden = card;
  byId("one-time-card").hidden = !oneCard;
  byId("card-summary").hidden = !card;
  byId("use-card").hidden = !bank;
  byId("bank").hidden = !bank;
  byId("gcash").hidden = card || bank;
  byId("status").textContent = "";
  payOnce.disabled = true;
  checkout.removeAttribute("href");
  if (card) {
    updateCardSummary(monthly, amount, tier);
    return;
  }

  for (const id of ["billing-example", "card-example", "preview-hint", "hosted-hint"]) {
    byId(id).hidden = true;
  }
  byId("payment").textContent = bank ? "Bank transfer" : "Pay with GCash";
  const anchor = byId(bank ? "choices" : "save");
  if (anchor.nextElementSibling !== transfer) anchor.after(transfer);
  byId("receiver").textContent = bank ? "GCash number for bank transfers" : "Or send by number";
  byId("bank-amount").textContent = `₱${amount}`;
  if (bank) return;

  const file = `qr-${amount}.png?v=2`;
  const qr = byId("qr");
  if (qr.getAttribute("src") !== file) {
    // Never leave the previous amount's QR visible while a new image loads.
    const next = qr.cloneNode(false);
    next.alt = `GCash QR for ₱${amount}`;
    next.src = file;
    qr.replaceWith(next);
  }
  byId("save").href = file;
  byId("save").download = `RenderLite-${amount}.png`;
}

byId("monthly-tag").hidden = Array.from(
  document.querySelectorAll('input[name="monthly"]')
).every((option) => monthlyLink(option.value));
byId("method-tag").hidden = cardsReady;
if (cardsReady || previewCard) showCardMethod();
if (cardsReady) byId("use-card").textContent = "Use a card instead";
if (params.get("plan") === "monthly") {
  document.querySelector('input[value="monthly"]').checked = true;
} else if (previewCard) {
  cardInput.checked = true;
}
document.querySelector(".plans").addEventListener("change", update);
byId("use-card").addEventListener("click", () => {
  showCardMethod();
  cardInput.checked = true;
  update();
  cardInput.focus({ preventScroll: true });
  const target = cardsReady ? "methods" : "billing-example";
  byId(target).scrollIntoView({ block: "nearest" });
});
payOnce.addEventListener("click", () => {
  if (!cardsReady || selected("plan") !== "one-time" || !cardInput.checked) return;
  const link = cardLink(selected("once"));
  if (link) location.assign(link);
});
byId("switch").addEventListener("click", () => {
  const next = selected("plan") === "monthly" ? "one-time" : "gcash";
  const input = document.querySelector(`input[value="${next}"]`);
  input.checked = true;
  update();
  input.focus();
});
copy.addEventListener("click", async () => {
  const text = copy.querySelector("span");
  const icon = copy.querySelector("use");
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText(number);
    text.textContent = "Copied";
    icon.setAttribute("href", "../icons.svg#check");
  } catch {
    const range = document.createRange();
    range.selectNodeContents(byId("number"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    text.textContent = "Copy selection";
    icon.setAttribute("href", "../icons.svg#copy");
  }
  byId("status").textContent = text.textContent;
  timer = setTimeout(() => {
    text.textContent = "Copy number";
    icon.setAttribute("href", "../icons.svg#copy");
  }, 2000);
});
update();
byId("choices").hidden = false;
copy.hidden = false;
window.addEventListener("pageshow", update);
