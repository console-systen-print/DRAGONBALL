(function(){
	$('.flex-container').waitForImages(function() {
		$('.spinner').fadeOut();
	}, $.noop, true);
	
	$(".flex-slide").each(function(){
		$(this).hover(function(){
			$(this).find('.flex-title').css({
				transform: 'rotate(0deg)',
				top: '10%'
			});
			$(this).find('.flex-about').css({
				opacity: '1'
			});
		}, function(){
			$(this).find('.flex-title').css({
				transform: 'rotate(90deg)',
				top: '15%'
			});
			$(this).find('.flex-about').css({
				opacity: '0'
			});
		});
	});
})();

$(".home, .about, .work").click(function () {
	$("body").append('<div class="fade-screen"></div>');

	setTimeout(() => {
		$(".fade-screen").addClass("show");
	}, 10);

	setTimeout(() => {
		window.location.href = "../jogo/game.html";
	}, 1500);
});
const personagem = document.querySelector(".work");

personagem.addEventListener("click", () => {personagem.classList.remove("active"); void personagem.offsetWidth;  personagem.classList.add("active");
});