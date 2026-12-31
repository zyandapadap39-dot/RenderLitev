// Only publish verified, live, card-only Stripe Payment Links for recurring PHP prices.
// Set renewalNoticeDays after enabling Stripe's upcoming renewal emails for 2 days.
// Keep all credentials off GitHub Pages.
const billing = {
  renewalNoticeDays: null,
  links: { 100: "", 250: "" },
};

const byId = (id) => document.getElementById(id);
const selected = (name) =>
  document.querySelector(`input[name="${name}"]:checked`).value;
const number = byId("number").textContent.replace(/\s/g, "");
const copy = byId("copy");
const checkout = byId("checkout");
let timer;

function update() {
  const monthly = selected("plan") === "monthly";
  const bank = !monthly && selected("method") === "bank";
  const amount = selected(monthly ? "monthly" : "once");
  for (const id of ["once", "methods", "transfer"]) byId(id).hidden = monthly;
  for (const id of ["monthly", "billing", "card"]) byId(id).hidden = !monthly;
  byId("bank").hidden = !bank;
  byId("gcash").hidden = monthly || bank;
  byId("status").textContent = "";
  byId("payment").textContent = monthly
    ? `₱${amount} per month`
    : `Send ₱${amount} once`;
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

  byId("receiver").textContent = bank ? "GCash account number" : "GCash number";
  byId("bank-amount").textContent = `₱${amount}`;
  const file = `qr-${amount}.png`;
  byId("qr").alt = `GCash QR for ₱${amount}`;
  byId("qr").src = file;
  byId("save").href = file;
  byId("save").download = `RenderLite-${amount}.png`;
}

if (new URLSearchParams(location.search).get("plan") === "monthly") {
  document.querySelector('input[value="monthly"]').checked = true;
}
document.querySelector(".plans").addEventListener("change", update);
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
