const video = document.getElementById("introVideo");

video.addEventListener("ended", () => {
    window.location.href= "../menu/tela-menu.html";
});