const number = "09350284504";
const shade = document.querySelector("#shade");
const drawer = document.querySelector("#drawer");
const close = document.querySelector("#close");

function pesos(amount) {
  return `₱${Number(amount).toLocaleString("en-PH")}`;
}

function openCart(button) {
  const amount = button.dataset.amount;
  const tier = button.dataset.tier;
  const plan = button.dataset.plan;
  const monthly = plan === "Monthly";
  const price = pesos(amount);
  document.querySelector("#drawer-title").textContent = "Thank you";
  document.querySelector("#drawer-kicker").textContent = monthly ? "Monthly card" : "Confirmation";
  document.querySelector("#line-name").textContent = tier;
  document.querySelector("#line-plan").textContent = monthly ? "Auto-charge" : "One-time";
  document.querySelector("#line-price").textContent = monthly ? `${price}/mo` : price;
  document.querySelector("#sub-label").textContent = monthly ? "Auto-charge" : "Subtotal";
  document.querySelector("#total-label").textContent = monthly ? "Every month" : "Total";
  document.querySelector("#subtotal").textContent = monthly ? `${price}/mo` : price;
  document.querySelector("#total").textContent = monthly ? `${price}/mo` : price;
  document.querySelector("#today").textContent = price;
  document.querySelector("#after").textContent = price;
  document.querySelector("#cycle").hidden = !monthly;
  document.querySelector("#settle").hidden = false;
  document.querySelector("#cancel-plan").hidden = !monthly;
  document.querySelector("#thanks-note").textContent = monthly
    ? `Thank you. ${tier} auto-charges ${price} every month. You can cancel anytime.`
    : `${tier} is ${price}, one time. Send it on GCash to finish.`;
  document.querySelector("#settle-note").textContent = monthly
    ? `Send ${price} with GCash to start. The same amount auto-charges each month until you cancel.`
    : "Scan this, or send the total to the number.";
  const qr = document.querySelector("#drawer-qr");
  qr.src = button.dataset.qr;
  qr.alt = `GCash QR, ${tier}, ${amount} pesos, ${plan}`;
  shade.classList.add("open");
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  close.focus();
}

function shut() {
  shade.classList.remove("open");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

document.querySelectorAll(".buy").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".prices li").forEach((item) => item.classList.remove("featured"));
    button.closest("li").classList.add("featured");
    openCart(button);
  });
});

document.querySelector("#cancel-plan").addEventListener("click", () => {
  document.querySelector("#drawer-kicker").textContent = "Cancelled";
  document.querySelector("#drawer-title").textContent = "Cancelled";
  document.querySelector("#thanks-note").textContent =
    "Auto-charge is off. You will not be charged next month.";
  document.querySelector("#line-plan").textContent = "Cancelled";
  document.querySelector("#cancel-plan").hidden = true;
});

close.addEventListener("click", shut);
shade.addEventListener("click", shut);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && drawer.classList.contains("open")) shut();
});

async function copyNumber(button) {
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(number);
    button.textContent = "Copied";
  } catch {
    button.textContent = number;
  }
  setTimeout(() => {
    button.textContent = label;
  }, 1600);
}

document.querySelector("#copy").addEventListener("click", (event) => copyNumber(event.currentTarget));
document.querySelector("#drawer-copy").addEventListener("click", (event) => copyNumber(event.currentTarget));
