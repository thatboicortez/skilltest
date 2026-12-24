// /methodology on phones: the trend / range / impulse row.
(function () {
  const buttons = [...document.querySelectorAll(".t3b")];
  const panel = document.querySelector(".t3p");
  const notes = [...document.querySelectorAll(".t3p p")];
  buttons.forEach((button, i) => button.addEventListener("click", () => {
    const expand = button.getAttribute("aria-expanded") !== "true";
    buttons.forEach((b, j) => b.setAttribute("aria-expanded", String(expand && i === j)));
    if (expand) notes.forEach((note, j) => note.setAttribute("data-on", String(i === j)));
    panel.setAttribute("data-open", String(expand));
  }));
})();
