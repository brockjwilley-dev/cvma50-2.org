// Mobile nav toggle + current year
document.addEventListener("DOMContentLoaded", function () {
  var btn = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  var yr = document.getElementById("year");
  if (yr) yr.textContent = new Date().getFullYear();

  // Photo lightbox: click any .photo img to view it larger with next/prev.
  var photos = Array.prototype.slice.call(document.querySelectorAll(".photo"));
  if (photos.length) {
    var box = document.createElement("div");
    box.className = "lightbox";
    box.innerHTML =
      '<button class="lightbox-close" aria-label="Close">&times;</button>' +
      '<button class="lightbox-nav lightbox-prev" aria-label="Previous photo">&#8249;</button>' +
      '<figure><img alt=""><figcaption><strong class="lb-title"></strong><span class="lb-sub"></span></figcaption></figure>' +
      '<button class="lightbox-nav lightbox-next" aria-label="Next photo">&#8250;</button>';
    document.body.appendChild(box);

    var lbImg = box.querySelector("img");
    var lbTitle = box.querySelector(".lb-title");
    var lbSub = box.querySelector(".lb-sub");
    var current = 0;

    function show(i) {
      current = (i + photos.length) % photos.length;
      var fig = photos[current];
      var img = fig.querySelector("img");
      var strong = fig.querySelector("figcaption strong");
      var span = fig.querySelector("figcaption span");
      lbImg.src = img.src;
      lbImg.alt = img.alt || "";
      lbTitle.textContent = strong ? strong.textContent : "";
      lbSub.textContent = span ? span.textContent : "";
    }
    function close() { box.classList.remove("open"); }

    photos.forEach(function (fig, i) {
      var img = fig.querySelector("img");
      if (img) img.addEventListener("click", function () {
        show(i);
        box.classList.add("open");
      });
    });
    box.querySelector(".lightbox-close").addEventListener("click", close);
    box.querySelector(".lightbox-prev").addEventListener("click", function () { show(current - 1); });
    box.querySelector(".lightbox-next").addEventListener("click", function () { show(current + 1); });
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });
  }
});
