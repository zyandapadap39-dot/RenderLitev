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
  const price = pesos(amount);
  document.querySelector("#line-name").textContent = tier;
  document.querySelector("#line-plan").textContent = plan;
  document.querySelector("#line-price").textContent = price;
  document.querySelector("#subtotal").textContent = price;
  document.querySelector("#total").textContent = price;
  document.querySelector("#thanks-note").textContent =
    plan === "Monthly"
      ? `${tier} is ${price} every month. Send it on GCash to finish.`
      : `${tier} is ${price}, one time. Send it on GCash to finish.`;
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
