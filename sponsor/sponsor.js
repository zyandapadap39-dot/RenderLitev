const number = "09350284504";
const qr = document.querySelector("#qr");
const picked = document.querySelector("#picked");
const copy = document.querySelector("#copy");

document.querySelectorAll(".buy").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".prices li").forEach((item) => item.classList.remove("featured"));
    button.closest("li").classList.add("featured");
    qr.src = button.dataset.qr;
    qr.alt = `GCash QR, ${button.dataset.tier}, ${button.dataset.amount} pesos, ${button.dataset.plan}`;
    picked.hidden = false;
    picked.querySelector("b").textContent = `₱${Number(button.dataset.amount).toLocaleString("en-PH")}`;
    picked.querySelector("span").textContent = `${button.dataset.tier} · ${button.dataset.plan}`;
    document.querySelector("#pay").scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

copy.addEventListener("click", async () => {
  const label = copy.textContent;
  try {
    await navigator.clipboard.writeText(number);
    copy.textContent = "Copied";
  } catch {
    copy.textContent = number;
  }
  setTimeout(() => {
    copy.textContent = label;
  }, 1600);
});
