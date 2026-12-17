/////////////////////////////////////////////////////////////////
// FLANKER SQUARED (Spanish, online version for Qualtrics/Prolific)
/////////////////////////////////////////////////////////////////
/*
Adapted from:
  Liceralde, V.R.T. & Burgoyne, A.P. (2023). Squared tasks of attention control for jsPsych
  (Version 1.0.0) [Computer software]. https://doi.org/10.5281/zenodo.8313315
  Burgoyne, A.P., Tsukahara, J.S., Mashburn, C.A., Pak, R., & Engle, R.W. (2023). Nature and
  measurement of attention control. Journal of Experimental Psychology: General, 152(8), 2369-2402.
  https://doi.org/10.1037/xge0001408
Licence: CC BY-NC-SA 4.0 (see LICENSE.txt). This adaptation is shared under the same licence.

Changes from the original:
  - Flanker Squared only (Stroop and Simon removed).
  - Instructions translated to Spanish.
  - No participant-ID or online/local prompts: the ID comes from the URL (?PROLIFIC_PID=...).
  - No local CSV: at the end the browser is sent back to Qualtrics with the summary scores and a
    compact trial-by-trial string as URL parameters (captured there as embedded data).
  - Window blur/focus events are counted and returned.
Task logic, stimuli, timing (30 s practice, 90 s main) and scoring are unchanged.
*/

/////////////////////////////
// SETTINGS TO EDIT        //
/////////////////////////////

// Address of the Qualtrics survey that receives the data (part 2). Parameters are appended.
var RETURN_URL = "https://YOUR_UNIVERSITY.qualtrics.com/jfe/form/SV_XXXXXXXXXXXXXXX";

var practice_duration = 30000; // ms, as in Burgoyne et al. (2023)
var main_duration = 90000;     // ms

/////////////////////////////
// GENERAL VARIABLES       //
/////////////////////////////

var jsPsych = initJsPsych({});

var pid = jsPsych.data.getURLVariable("PROLIFIC_PID") ||
          ("test_" + jsPsych.randomization.randomID(8));
var study_id = jsPsych.data.getURLVariable("STUDY_ID") || "";
var session_id = jsPsych.data.getURLVariable("SESSION_ID") || "";
jsPsych.data.addProperties({participant_id: pid, study_id: study_id, session_id: session_id});

var total_flanker = 0;
var block_trial_count = 0;
var practice = 1;
var timeout = 0;
var block_time_limit;
var end_timer;
var block_start;
var stay = 1;

var items_flanker = Array.from(Array(16).keys());

function countdown(start, timelimit) {
	var timeleft_bar = document.getElementById("timeleft");
	var timeleft_width = (timelimit - (Date.now() - start)) * 100 / timelimit;
	timeleft_bar.style.width = timeleft_width + "%";
	function shorten_timebar() {
		if (timeleft_width <= 0) {
			clearInterval(update_timeleft);
		} else {
			timeleft_width -= 10 * 100 / timelimit;
			timeleft_bar.style.width = timeleft_width + "%";
		}
	}
	var update_timeleft = setInterval(shorten_timebar, 10);
}

/////////////////////////////
// STIMULI                 //
/////////////////////////////
// ar: all right; al: all left; mr_fl: middle right, flankers left; ml_fr: middle left, flankers right

const ar = "img/ar.PNG";
const al = "img/al.PNG";
const mr_fl = "img/mr_fl.PNG";
const ml_fr = "img/ml_fr.PNG";

// condition: 1 fully congruent; 2 stimulus congruent, response incongruent;
//            3 stimulus incongruent, response congruent; 4 fully incongruent
var stimuli_flanker = [
	{stim: al, stimsign: "<<<<<", resp1: ar, resp1sign: ">>>>>", resp2: al, resp2sign: "<<<<<", correct_response: 1, condition: 1},
	{stim: al, stimsign: "<<<<<", resp1: al, resp1sign: "<<<<<", resp2: ar, resp2sign: ">>>>>", correct_response: 0, condition: 1},
	{stim: ar, stimsign: ">>>>>", resp1: ar, resp1sign: ">>>>>", resp2: al, resp2sign: "<<<<<", correct_response: 0, condition: 1},
	{stim: ar, stimsign: ">>>>>", resp1: al, resp1sign: "<<<<<", resp2: ar, resp2sign: ">>>>>", correct_response: 1, condition: 1},
	{stim: al, stimsign: "<<<<<", resp1: ml_fr, resp1sign: ">><>>", resp2: mr_fl, resp2sign: "<<><<", correct_response: 0, condition: 2},
	{stim: al, stimsign: "<<<<<", resp1: mr_fl, resp1sign: "<<><<", resp2: ml_fr, resp2sign: ">><>>", correct_response: 1, condition: 2},
	{stim: ar, stimsign: ">>>>>", resp1: ml_fr, resp1sign: ">><>>", resp2: mr_fl, resp2sign: "<<><<", correct_response: 1, condition: 2},
	{stim: ar, stimsign: ">>>>>", resp1: mr_fl, resp1sign: "<<><<", resp2: ml_fr, resp2sign: ">><>>", correct_response: 0, condition: 2},
	{stim: mr_fl, stimsign: "<<><<", resp1: al, resp1sign: "<<<<<", resp2: ar, resp2sign: ">>>>>", correct_response: 0, condition: 3},
	{stim: mr_fl, stimsign: "<<><<", resp1: ar, resp1sign: ">>>>>", resp2: al, resp2sign: "<<<<<", correct_response: 1, condition: 3},
	{stim: ml_fr, stimsign: ">><>>", resp1: al, resp1sign: "<<<<<", resp2: ar, resp2sign: ">>>>>", correct_response: 1, condition: 3},
	{stim: ml_fr, stimsign: ">><>>", resp1: ar, resp1sign: ">>>>>", resp2: al, resp2sign: "<<<<<", correct_response: 0, condition: 3},
	{stim: mr_fl, stimsign: "<<><<", resp1: mr_fl, resp1sign: "<<><<", resp2: ml_fr, resp2sign: ">><>>", correct_response: 1, condition: 4},
	{stim: mr_fl, stimsign: "<<><<", resp1: ml_fr, resp1sign: ">><>>", resp2: mr_fl, resp2sign: "<<><<", correct_response: 0, condition: 4},
	{stim: ml_fr, stimsign: ">><>>", resp1: mr_fl, resp1sign: "<<><<", resp2: ml_fr, resp2sign: ">><>>", correct_response: 0, condition: 4},
	{stim: ml_fr, stimsign: ">><>>", resp1: ml_fr, resp1sign: ">><>>", resp2: mr_fl, resp2sign: "<<><<", correct_response: 1, condition: 4}
];

var practice_flanker = jsPsych.randomization.sampleWithReplacement(items_flanker, 100);
var main_flanker = jsPsych.randomization.sampleWithReplacement(items_flanker, 500);

/////////////////////////////
// SCREENS                 //
/////////////////////////////

var header_html = function(score) {
	return "<div style='font-size: 10pt; display: flex; align-items: center; justify-content: center;'>Tiempo restante<div id='countdownbar' style='margin: 0px 25px;'><div id='timeleft'></div></div><div style='align-self: baseline;'>Puntos<br><span style='font-size:27pt;'><b>" + score + "</b></span></div></div>";
};

var example_html =
	`<div style='height: 50px;'></div>
	<span style='font-size: 9pt;'>LAS FLECHAS EXTERIORES APUNTAN A LA IZQUIERDA</span><br>
	<img src='` + mr_fl + `' width='290'><p><br></p>
	<div><button class="choiceStyle" style="font-family: Open Sans;"><div style="color: red; font-size: 34pt; font-weight: 200;">&#10008;</div><img src='` + mr_fl + `' width='290'><div style="font-size: 9pt; color: white; font-weight: normal;">RESPUESTA INCORRECTA<br>(la flecha central apunta a la derecha)</div></button><div class="space"></div>
	<button class="choiceStyle" style="font-family: Open Sans;"><div style="color: #1ED760; font-size: 34pt; font-weight: 200;">&#10004;</div><img src='` + ml_fr + `' width='290'><div style="font-size: 9pt; color: white; font-weight: normal;">RESPUESTA CORRECTA<br>(la flecha central apunta a la izquierda)</div></button></div>`;

var rule_text =
	`Fíjate en hacia dónde apuntan las flechas exteriores de arriba. De las dos opciones de abajo,
	elige la que tiene la flecha central apuntando en esa misma dirección. NO prestes atención
	a la flecha central de arriba ni a las flechas exteriores de las opciones de abajo. Lo importante
	es que la dirección de las flechas exteriores de arriba coincida con la de la flecha central de la opción
	que elijas. Cada acierto suma un punto y cada error resta un punto: intenta ser rápido/a y preciso/a.`;

var enter_fullscreen = {
	type: jsPsychFullscreen,
	fullscreen_mode: true,
	message: "<p style='font-size: 18pt;'>La tarea se mostrará a pantalla completa.</p><p style='font-size: 14pt;'>Por favor, no cambies de ventana ni de pestaña hasta terminar (unos 4 minutos).</p>",
	button_label: "Continuar"
};

var welcome = {
	type: jsPsychHtmlButtonResponse,
	stimulus: "<p style='font-size:25px;'><b>Tarea de flechas</b></p>" +
			  "<p style='font-size:18px;'>Pulsa EMPEZAR para leer las instrucciones.</p>",
	choices: ["EMPEZAR"],
	button_html: `<div style='height: 40px;'></div><button class="defaultButton">%choice%</button>`
};

var instructions_flanker_1 = {
	type: jsPsychHtmlButtonResponse,
	stimulus: "<div style='max-width: 820px; margin: auto;'><p style='font-size: 15pt; text-align: left;'>" + rule_text +
			  " Empezaremos con una ronda de práctica. Tendrás 30 segundos para conseguir tantos puntos como puedas.</p></div>" + example_html,
	choices: ["Empezar la práctica"],
	button_html: `<div style='height: 50px;'></div><button class="defaultButton">%choice%</button>`,
	on_finish: function(data) { data.task = "flanker_instructions"; }
};

var prepare_practice_flanker = {
	type: jsPsychHtmlButtonResponse,
	stimulus: header_html(0) + "<div style='height: 150px;'></div><p style='font-size: 54pt; font-weight: 1000; color: black;'>_</p>",
	choices: ["Volver a leer las instrucciones", "Empezar la práctica"],
	button_html: `<div style='height: 70px;'></div><button class="defaultButton">%choice%</button>`,
	on_finish: function(data) {
		stay = data.response == 0 ? 1 : 0;
		data.task = "flanker_instructions";
		practice = 1;
	}
};

var intro_flanker = {
	timeline: [instructions_flanker_1, prepare_practice_flanker],
	on_timeline_start: function() { stay = 1; timeout = 0; },
	loop_function: function() { return stay; },
	on_timeline_end: function() { stay = 1; }
};

var threetwoone = {
	timeline: [{
		type: jsPsychHtmlKeyboardResponse,
		stimulus: function() {
			return header_html(0) + "<div style='height: 89px;'></div>" +
				   "<p style='font-size: 120pt; font-weight: 1000;'>" + jsPsych.timelineVariable("num") + "</p>";
		},
		choices: "NO_KEYS",
		trial_duration: 1000
	}],
	timeline_variables: [{num: 3}, {num: 2}, {num: 1}]
};

var instructions_flanker_2 = {
	type: jsPsychHtmlButtonResponse,
	stimulus: "<div style='max-width: 820px; margin: auto;'><p style='font-size: 15pt; text-align: left;'>Fin de la práctica. Repasa las instrucciones una última vez. " + rule_text +
			  " Ahora tendrás 90 segundos para conseguir tantos puntos como puedas.</p></div>" + example_html,
	choices: ["Entendido"],
	button_html: `<div style='height: 50px;'></div><button class="defaultButton">%choice%</button>`,
	on_finish: function(data) { data.task = "flanker_instructions"; }
};

var prepare_main_flanker = {
	type: jsPsychHtmlButtonResponse,
	stimulus: header_html(0) + "<div style='height: 150px;'></div><p style='font-size: 54pt; font-weight: 1000; color: black;'>_</p>",
	choices: ["Volver a leer las instrucciones", "Empezar la tarea"],
	button_html: `<div style='height: 70px;'></div><button class="defaultButton">%choice%</button>`,
	on_finish: function(data) {
		stay = data.response == 0 ? 1 : 0;
		data.task = "flanker_instructions";
		practice = 0;
		clearTimeout(end_timer);
	}
};

var premain_flanker = {
	timeline: [instructions_flanker_2, prepare_main_flanker],
	on_timeline_start: function() { total_flanker = 0; timeout = 0; },
	loop_function: function() { return stay; },
	on_timeline_end: function() { stay = 1; }
};

var display_flanker = function(stimulus) {
	return header_html(total_flanker) + "<div style='height: 130px;'></div>" +
		   "<img src='" + stimuli_flanker[stimulus].stim + "' width='290'><p><br></p>";
};

/////////////////////////////
// TRIAL BLOCKS            //
/////////////////////////////

var createFlankerBlock = function(flanker) {
	var trial_flanker = {
		type: jsPsychHtmlButtonResponse,
		stimulus: function() { return display_flanker(flanker[block_trial_count]); },
		choices: function() { return [stimuli_flanker[flanker[block_trial_count]].resp1, stimuli_flanker[flanker[block_trial_count]].resp2]; },
		button_html: function() {
			var c = '<button class="choiceStyle" style="font-family: Open Sans; font-weight: 1000;"><div style="color: black; font-size: 34pt; font-weight: 200;">_</div><img src=%choice% width="290"></button>';
			return [c, c];
		},
		margin_horizontal: '53px',
		on_start: function() {
			if (block_trial_count == 0) {
				block_time_limit = practice == 1 ? practice_duration : main_duration;
				block_start = Date.now();
				end_timer = setTimeout(function() {
					block_trial_count = 0;
					timeout = 1;
					jsPsych.endCurrentTimeline();
				}, block_time_limit);
			}
		},
		on_load: function() { countdown(block_start, block_time_limit); },
		on_finish: function(data) {
			var s = stimuli_flanker[flanker[block_trial_count]];
			data.block_trial_count = timeout == 1 ? block_trial_count : block_trial_count + 1;
			data.task = "flanker";
			data.practice = practice;
			data.item = flanker[block_trial_count];
			data.stim = s.stimsign;
			data.resp1 = s.resp1sign;
			data.resp2 = s.resp2sign;
			data.correct_response = s.correct_response;
			data.condition = s.condition;
			data.accuracy = data.response == s.correct_response ? 1 : 0;
			data.timeout = timeout;
			if (timeout == 0) {
				total_flanker = data.accuracy == 1 ? total_flanker + 1 : total_flanker - 1;
			}
			data.score_after_trial = total_flanker;
		}
	};

	var feedback_flanker = {
		type: jsPsychHtmlButtonResponse,
		stimulus: function() { return display_flanker(flanker[block_trial_count]); },
		choices: function() { return [stimuli_flanker[flanker[block_trial_count]].resp1, stimuli_flanker[flanker[block_trial_count]].resp2]; },
		button_html: function() {
			var last = jsPsych.data.get().last(1).values()[0];
			var ok = '<div style="color: #1ED760; font-size: 34pt; font-weight: 200;">&#10004;</div>';
			var bad = '<div style="color: red; font-size: 34pt; font-weight: 200;">&#10008;</div>';
			var blank = '<div style="color: black; font-size: 34pt; font-weight: 200;">_</div>';
			var f1 = blank, f2 = blank;
			if (last.response == 0) { f1 = last.correct_response == 0 ? ok : bad; }
			if (last.response == 1) { f2 = last.correct_response == 1 ? ok : bad; }
			return ['<button class="choiceStyle" style="font-family: Open Sans; font-weight: 1000;">' + f1 + '<img src=%choice% width="290"></button>',
					'<button class="choiceStyle" style="font-family: Open Sans; font-weight: 1000;">' + f2 + '<img src=%choice% width="290"></button>'];
		},
		margin_horizontal: '53px',
		on_start: function() { block_trial_count++; },
		on_load: function() { countdown(block_start, block_time_limit); },
		trial_duration: 500,
		response_ends_trial: false
	};

	return {
		timeline: [trial_flanker, feedback_flanker],
		loop_function: function() { return true; }
	};
};

var block_flanker_practice = createFlankerBlock(practice_flanker);
var block_flanker_main = createFlankerBlock(main_flanker);

/////////////////////////////
// SUMMARY AND RETURN      //
/////////////////////////////

// Summary for one phase (practice 1/0), excluding the trial cut by the timeout, as in the original.
function summarise(ph) {
	var d = jsPsych.data.get().filter({task: "flanker", practice: ph, timeout: 0});
	var out = {n: d.count()};
	out.score = out.n > 0 ? d.last(1).values()[0].score_after_trial : 0;
	out.acc = out.n > 0 ? +(d.select("accuracy").mean()).toFixed(3) : "";
	out.meanrt = out.n > 0 ? Math.round(d.select("rt").mean()) : "";
	for (var c = 1; c <= 4; c++) {
		var dc = d.filter({condition: c});
		out["score_" + c] = dc.filter({accuracy: 1}).count() - dc.filter({accuracy: 0}).count();
		out["meanrt_" + c] = dc.count() > 0 ? Math.round(dc.select("rt").mean()) : "";
	}
	return out;
}

// Compact main-phase trials: item (hex 0-f) + accuracy (0/1) + rt in ms, separated by "."
// e.g. "a1712.30655" = item 10 correct 712 ms, item 3 wrong 655 ms. Item -> condition via stimuli_flanker.
function trial_string() {
	return jsPsych.data.get().filter({task: "flanker", practice: 0, timeout: 0}).values()
		.map(function(t) { return t.item.toString(16) + t.accuracy + Math.round(t.rt); })
		.join(".");
}

var summary = {};

var conclusion_flanker = {
	type: jsPsychHtmlButtonResponse,
	on_start: function() { clearTimeout(end_timer); },
	stimulus: function() {
		return "<p>Has conseguido " + total_flanker + " puntos en esta tarea. ¡Muy bien!</p>" +
			   "<p style='font-size: 18px;'>Pulsa CONTINUAR para volver al cuestionario y terminar el estudio.</p>";
	},
	choices: ["CONTINUAR"],
	button_html: `<div style='height: 50px;'></div><button class="defaultButton">%choice%</button>`,
	on_finish: function() {
		var m = summarise(0), p = summarise(1);
		var blur = jsPsych.data.getInteractionData().filter({event: "blur"}).count();
		var fs_exit = jsPsych.data.getInteractionData().filter({event: "fullscreenexit"}).count();
		summary = {
			PROLIFIC_PID: pid, STUDY_ID: study_id, SESSION_ID: session_id,
			flk_done: 1,
			flk_score: m.score, flk_n: m.n, flk_acc: m.acc, flk_meanrt: m.meanrt,
			flk_s1: m.score_1, flk_s2: m.score_2, flk_s3: m.score_3, flk_s4: m.score_4,
			flk_rt1: m.meanrt_1, flk_rt2: m.meanrt_2, flk_rt3: m.meanrt_3, flk_rt4: m.meanrt_4,
			flk_prac_score: p.score, flk_prac_n: p.n,
			flk_blur: blur, flk_fsexit: fs_exit,
			flk_trials: trial_string()
		};
	}
};

var exit_fullscreen = {
	type: jsPsychFullscreen,
	fullscreen_mode: false,
	delay_after: 0
};

function go_back() {
	var q = Object.keys(summary).map(function(k) {
		return encodeURIComponent(k) + "=" + encodeURIComponent(summary[k]);
	}).join("&");
	var url = RETURN_URL + (RETURN_URL.indexOf("?") >= 0 ? "&" : "?") + q;
	if (window.FLANKER_TEST_HOOK) { window.FLANKER_TEST_HOOK(url); return; } // used only for local testing
	window.location.replace(url);
}

var preload = {
	type: jsPsychPreload,
	images: [al, ar, ml_fr, mr_fl],
	message: "Cargando...",
	error_message: "No se han podido cargar las imágenes. Recarga la página, por favor."
};

var timeline = [preload, welcome, enter_fullscreen,
				intro_flanker, threetwoone, block_flanker_practice,
				premain_flanker, threetwoone, block_flanker_main,
				conclusion_flanker, exit_fullscreen,
				{type: jsPsychCallFunction, func: go_back}];
jsPsych.run(timeline);
